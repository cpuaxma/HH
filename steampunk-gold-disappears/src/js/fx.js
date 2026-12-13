// Atmosphere: steam, dust, sparks, grain, vignette and the warm/cold grade.
// All particle systems are closed-form functions of time (no stored state).
'use strict';

const PUFFS = [];
function bakePuffs() {
  for (let k = 0; k < 6; k++) {
    const s = 256, c = makeCanvas(s, s), g = c.getContext('2d');
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = (x / s) * 2 - 1, dy = (y / s) * 2 - 1;
      const d = Math.sqrt(dx * dx + dy * dy);
      const n = fbm2(x / 34 + k * 7, y / 34, 4, k);
      const edge = clamp(1 - d * (0.95 + (n - 0.5) * 0.9));
      const a = Math.pow(edge, 1.6) * (0.55 + n * 0.65);
      const i = (y * s + x) * 4;
      const v = 232 + n * 23;
      img.data[i] = v; img.data[i + 1] = v - 3; img.data[i + 2] = v - 10;
      img.data[i + 3] = clamp(a) * 255;
    }
    g.putImageData(img, 0, 0);
    PUFFS.push(c);
  }
}

const _tinted = {};
/** A puff sprite recoloured to `col` (cached). */
function tintedPuff(k, col) {
  const key = k + ':' + col.map((v) => Math.round(v / 8)).join(',');
  if (_tinted[key]) return _tinted[key];
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  g.drawImage(PUFFS[k], 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = rgba(col);
  g.fillRect(0, 0, 256, 256);
  _tinted[key] = c;
  return c;
}

/**
 * A steam emitter. Puffs rise, expand, swirl in turbulence and fade.
 * e: {x, y, dir (rad), speed, spread, rate (puffs/s), life, r0, r1, t0, t1, seed, buoy, wind, alpha, tint}
 * `on(t)` gives emission strength 0..1 (puffs emitted while it is 0 are skipped).
 */
function steam(ctx, t, e) {
  const rate = e.rate || 10;
  const life = e.life || 2.2;
  const first = Math.floor(((e.t0 == null ? -life : e.t0) - life) * rate);
  const last = Math.floor(Math.min(t, e.t1 == null ? 1e9 : e.t1) * rate);
  const tint = e.tint || null;
  ctx.save();
  for (let i = Math.max(first, Math.floor((t - life) * rate)); i <= last; i++) {
    const jitter = hash1(i * 1.37 + (e.seed || 0)) / rate;
    const born = i / rate + jitter;
    const age = t - born;
    if (age < 0 || age > life) continue;
    if (e.t0 != null && born < e.t0) continue;
    if (e.t1 != null && born > e.t1) continue;
    const str = e.on ? e.on(born) : 1;
    if (str <= 0.01) continue;
    const u = age / life;
    const h = hash1(i * 7.13 + (e.seed || 0) * 3);
    const dir = (e.dir == null ? -Math.PI / 2 : e.dir) + (h - 0.5) * (e.spread || 0.5);
    const sp = (e.speed || 120) * (0.7 + 0.6 * hash1(i * 3.1 + 9)) * str;
    // initial jet slows down (drag), buoyancy takes over
    const drag = (1 - Math.exp(-age * 2.2)) / 2.2;
    let px = e.x + Math.cos(dir) * sp * drag;
    let py = e.y + Math.sin(dir) * sp * drag - (e.buoy == null ? 40 : e.buoy) * age * age;
    px += (e.wind || 0) * age;
    // turbulence grows with age
    px += noise1(age * 1.3 + i * 0.71, 2) * 40 * u * (e.turb || 1);
    py += noise1(age * 1.1 + i * 0.37, 5) * 22 * u * (e.turb || 1);
    const r = lerp(e.r0 || 20, e.r1 || 120, Math.pow(u, 0.6)) * (0.8 + 0.4 * h);
    const a = (e.alpha || 0.5) * str * Math.min(1, age / 0.12) * Math.pow(1 - u, 1.5);
    if (a < 0.004) continue;
    const spr = PUFFS[((i % PUFFS.length) + PUFFS.length) % PUFFS.length];
    ctx.globalAlpha = a;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(h * TAU + age * (h - 0.5) * 0.8);
    ctx.drawImage(spr, -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  if (tint) {
    // optional warm/cool tint pass handled by caller's grade
  }
  ctx.restore();
}

/** Floating dust motes in a box, lit warm (or cold). */
function dust(ctx, t, box, n, seed, col, size = 2.2, alpha = 0.6) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const hx = hash1(i * 1.7 + seed), hy = hash1(i * 2.9 + seed + 1), hz = hash1(i * 4.3 + seed + 2);
    const sp = 6 + hz * 14;
    let x = box.x + hx * box.w + noise1(t * 0.25 + i, seed) * 30 + t * sp * 0.4;
    let y = box.y + hy * box.h + noise1(t * 0.2 + i * 1.3, seed + 3) * 30 + t * sp * 0.35; // settle slowly
    x = box.x + (((x - box.x) % box.w) + box.w) % box.w;
    y = box.y + (((y - box.y) % box.h) + box.h) % box.h;
    const tw = 0.55 + 0.45 * Math.sin(t * (1.5 + hz * 2) + i);
    const r = size * (0.5 + hz * 1.2);
    ctx.globalAlpha = alpha * tw * (0.4 + hz * 0.6);
    ctx.fillStyle = rgba(col);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** A burst of sparks from (x, y) at time t0: ballistic with gravity, cooling white -> orange -> red. */
function sparks(ctx, t, t0, x, y, n, seed, opts = {}) {
  const age = t - t0;
  if (age < 0 || age > (opts.life || 0.9)) return;
  const g = opts.g == null ? 1500 : opts.g;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const h1 = hash1(i * 3.3 + seed), h2 = hash1(i * 5.1 + seed + 1), h3 = hash1(i * 7.7 + seed + 2);
    const life = (opts.life || 0.9) * (0.45 + h3 * 0.55);
    if (age > life) continue;
    const ang = (opts.dir == null ? -Math.PI / 2 : opts.dir) + (h1 - 0.5) * (opts.spread || 2.6);
    const sp = (opts.speed || 520) * (0.4 + h2 * 0.8);
    const vx = Math.cos(ang) * sp + noise1(age * 4 + i, 1) * 20, vy = Math.sin(ang) * sp;
    const px = x + vx * age, py = y + vy * age + 0.5 * g * age * age;
    const cvx = vx, cvy = vy + g * age;
    const k = age / life;
    const col = k < 0.25 ? [255, 250, 220] : k < 0.6 ? [255, 190, 90] : [230, 90, 30];
    const L = 0.022;
    ctx.globalAlpha = (1 - k) * (opts.alpha || 1);
    ctx.strokeStyle = rgba(col);
    ctx.lineWidth = (opts.w || 2.4) * (1 - k * 0.6);
    ctx.beginPath();
    ctx.moveTo(px - cvx * L, py - cvy * L);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  ctx.globalAlpha = Math.max(0, 1 - age / 0.12) * 0.8;
  if (age < 0.12) drawGlow(ctx, x, y, 60 * (opts.flash || 1), [255, 220, 150], 0.9 * (1 - age / 0.12));
  ctx.restore();
}

/** Light shafts (god rays) — additive soft quads. */
function godRays(ctx, x, y, ang, len, width, col, alpha, n = 5, seed = 1, t = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const h = hash1(i * 2.3 + seed);
    const a = ang + (h - 0.5) * 0.35;
    const wv = width * (0.4 + h * 0.8);
    const al = alpha * (0.5 + 0.5 * Math.sin(t * 0.6 + i * 1.7)) * (0.5 + h * 0.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, rgba(col, al));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -wv * 0.15);
    ctx.lineTo(len, -wv);
    ctx.lineTo(len, wv);
    ctx.lineTo(0, wv * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Anamorphic flare streak + glow. */
function flare(ctx, x, y, r, col, a) {
  if (a <= 0.003) return;
  drawGlow(ctx, x, y, r, col, a * 0.8);
  drawGlow(ctx, x, y, r * 0.3, [255, 250, 230], a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - r * 2.4, y, x + r * 2.4, y);
  g.addColorStop(0, rgba(col, 0));
  g.addColorStop(0.5, rgba(col, a * 0.55));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 2.4, y - r * 0.025, r * 4.8, r * 0.05);
  ctx.restore();
}

/** Chiaroscuro: darken everything away from a light source (multiply). */
function lightPool(ctx, x, y, r0, r1, dark, alpha = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, rgba(dark));
  ctx.fillStyle = g;
  ctx.fillRect(-200, -200, W + 400, H + 400);
  ctx.restore();
}

// ---- Colour grade ------------------------------------------------------------------------
let _gradeBuf = null;
/**
 * Pushes the frame toward the lifeless cold grey-teal look by `cold` (0..1), or toward the
 * warm amber look when cold is 0. If `mask` is given (fn(ctx) that fills the area to grade
 * with opaque alpha), only that area goes cold — used for the wave that rolls over the city.
 */
function applyGrade(ctx, cold, warm, mask) {
  if (warm > 0.001) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = warm * 0.2;
    ctx.fillStyle = '#E8A450';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (cold <= 0.001) return;
  let target = ctx;
  if (mask) {
    if (!_gradeBuf) _gradeBuf = makeCanvas(W, H);
    target = _gradeBuf.getContext('2d');
    target.save();
    target.globalCompositeOperation = 'copy';
    target.drawImage(ctx.canvas, 0, 0);
    target.restore();
  }
  target.save();
  target.globalCompositeOperation = 'saturation';
  target.globalAlpha = cold * 0.82;
  target.fillStyle = '#808080';
  target.fillRect(0, 0, W, H);
  target.globalCompositeOperation = 'color';
  target.globalAlpha = cold * 0.3;
  target.fillStyle = rgba(PAL.teal);
  target.fillRect(0, 0, W, H);
  target.globalCompositeOperation = 'multiply';
  target.globalAlpha = cold * 0.28;
  target.fillStyle = '#6f8a8c';
  target.fillRect(0, 0, W, H);
  target.restore();
  if (mask) {
    target.save();
    target.globalCompositeOperation = 'destination-in';
    mask(target);
    target.restore();
    ctx.drawImage(_gradeBuf, 0, 0);
  }
}

function finishFrame(ctx, t, frame) {
  // vignette
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(TEX.vignette, 0, 0);
  ctx.restore();
  // film grain
  const tile = TEX.grain[frame % TEX.grain.length];
  const ox = Math.floor(hash1(frame * 1.3) * 360), oy = Math.floor(hash1(frame * 2.1) * 640);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.13;
  for (let y = -oy; y < H; y += 640 * 2) for (let x = -ox; x < W; x += 360 * 2) ctx.drawImage(tile, x, y, 720, 1280);
  ctx.restore();
}
