// The world: night brick wall, concrete alley floor, old tags and posters,
// the flickering streetlamp, its light map, wet-floor reflections and rain.
import { W, H, C, FONT, TAU, rng, hash, noise1, makeCanvas, ctx2d, hexA, mix, lerp, clamp, tornRect, tagText } from './core.js';

export const WALL_W = 1200, WALL_H = 2060; // oversize for camera push / parallax
export const OX = (WALL_W - W) / 2, OY = (WALL_H - H) / 2;
export const BASE_Y = 1395; // screen y where wall meets the floor
export const PAINT_FLOOR = 1330; // painted "ground line" characters stand on

const TAGS = ['ZEKO', 'R4M', 'KRYL', 'NOVA', 'BLK', 'ESKE', 'MOTH', 'VEX', 'DUSK', 'OKAY', 'SIRO', 'TOX', 'ZAP', 'KOI', 'RUNE', 'FLUX'];

function bricks(x, wy0, wy1, seed, tone) {
  const r = rng(seed);
  const bw = 118, bh = 50, m = 7;
  for (let row = 0, y = wy0; y < wy1; row++, y += bh) {
    const off = (row % 2) * bw / 2 - bw / 2;
    for (let bx = off; bx < WALL_W + bw; bx += bw) {
      const v = r();
      const base = mix(C.brick, v < 0.5 ? '#6e2a22' : '#b9553f', Math.abs(v - 0.5) * 1.3 * tone.var);
      const dark = mix(base, '#1c1012', tone.dark + r() * 0.12);
      x.fillStyle = dark;
      const w = bw - m, h = bh - m;
      x.beginPath(); x.roundRect(bx + m / 2 + (r() - 0.5) * 2, y + m / 2 + (r() - 0.5) * 2, w, h, 4 + r() * 4); x.fill();
      // top lit edge, bottom shadow
      x.fillStyle = 'rgba(255,220,200,0.07)'; x.fillRect(bx + m / 2 + 3, y + m / 2 + 1, w - 6, 4);
      x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(bx + m / 2 + 2, y + m / 2 + h - 6, w - 4, 6);
      // speckle texture
      for (let k = 0; k < 26; k++) {
        x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,200,170,0.08)';
        x.fillRect(bx + m / 2 + r() * w, y + m / 2 + r() * h, 1 + r() * 3, 1 + r() * 2);
      }
      // chipped corner
      if (r() < 0.18) {
        x.fillStyle = 'rgba(30,25,25,0.85)';
        const cx = bx + m / 2 + (r() < 0.5 ? 0 : w), cy = y + m / 2 + (r() < 0.5 ? 0 : h);
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (r() - 0.5) * 30, cy); x.lineTo(cx, cy + (r() - 0.5) * 22); x.fill();
      }
    }
  }
}

export function buildWall(seed = 1, opt = {}) {
  const c = makeCanvas(WALL_W, WALL_H), x = ctx2d(c);
  const r = rng(seed);
  const base = BASE_Y + OY;
  // mortar
  x.fillStyle = '#3a3634'; x.fillRect(0, 0, WALL_W, base);
  const tone = { var: opt.var ?? 1, dark: opt.dark ?? 0.18 };
  if (opt.concrete) {
    // concrete panels with seams
    x.fillStyle = mix(C.concrete, '#4a4a4e', 0.5); x.fillRect(0, 0, WALL_W, base);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.04)';
      const s = 2 + r() * 40; x.beginPath(); x.arc(r() * WALL_W, r() * base, s, 0, TAU); x.fill();
    }
    x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 5;
    for (let px = 60; px < WALL_W; px += 380) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, base); x.stroke(); }
    for (let py = 260; py < base; py += 520) { x.beginPath(); x.moveTo(0, py); x.lineTo(WALL_W, py); x.stroke(); }
    // brick strip at bottom
    bricks(x, base - 260, base, seed + 9, tone);
  } else {
    bricks(x, -20, base, seed, tone);
  }
  // buffed paint patches (old graffiti painted over)
  for (let i = 0; i < 6; i++) {
    const pw = 160 + r() * 320, ph = 90 + r() * 260;
    x.fillStyle = hexA(['#4b4a52', '#5b3a33', '#3d4448', '#55524a'][i % 4], 0.55 + r() * 0.3);
    x.beginPath(); x.roundRect(r() * WALL_W - 80, r() * (base - 200), pw, ph, 10); x.fill();
  }
  // water streaks / grime
  for (let i = 0; i < 40; i++) {
    const sx = r() * WALL_W, sy = r() * base * 0.7, sl = 200 + r() * 600;
    const g = x.createLinearGradient(0, sy, 0, sy + sl);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(0,0,0,${0.12 + r() * 0.15})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(sx, sy, 6 + r() * 22, sl);
  }
  // old wheatpaste poster remnants with torn edges
  for (let i = 0; i < 5; i++) {
    const pw = 150 + r() * 160, ph = 190 + r() * 180;
    const px = r() * (WALL_W - pw), py = 120 + r() * (base - 600);
    x.save(); x.translate(px + pw / 2, py + ph / 2); x.rotate((r() - 0.5) * 0.12);
    const p = tornRect(-pw / 2, -ph / 2, pw, ph, seed * 10 + i, 18);
    x.fillStyle = ['#c9c1aa', '#b7ad94', '#d7cfb6', '#9fb2b5'][i % 4]; x.globalAlpha = 0.33; x.fill(p);
    x.globalAlpha = 0.22; x.fillStyle = '#222';
    for (let k = 0; k < 6; k++) x.fillRect(-pw / 2 + 16, -ph / 2 + 24 + k * 26, pw * (0.4 + r() * 0.5), 9);
    x.restore();
  }
  // background tags & scribbles (generic)
  x.lineJoin = 'round';
  for (let i = 0; i < 16; i++) {
    const tx = r() * WALL_W, ty = 80 + r() * (base - 180);
    const col = [C.mag, C.cyan, C.yel, C.org, C.chalk, C.green][Math.floor(r() * 6)];
    x.save(); x.translate(tx, ty); x.rotate((r() - 0.5) * 0.5); x.globalAlpha = 0.09 + r() * 0.1;
    tagText(x, TAGS[Math.floor(r() * TAGS.length)], 0, 0, 44 + r() * 70, col, { font: r() < 0.5 ? FONT.marker : FONT.comic, lw: 6 });
    x.restore();
  }
  for (let i = 0; i < 26; i++) {
    x.save(); x.globalAlpha = 0.12 + r() * 0.15;
    x.strokeStyle = [C.chalk, C.mag, C.cyan, C.yel][Math.floor(r() * 4)]; x.lineWidth = 2 + r() * 4; x.lineCap = 'round';
    let sx = r() * WALL_W, sy = r() * (base - 100);
    x.beginPath(); x.moveTo(sx, sy);
    for (let k = 0; k < 8; k++) { sx += (r() - 0.3) * 40; sy += (r() - 0.5) * 30; x.quadraticCurveTo(sx + (r() - 0.5) * 30, sy - 20, sx, sy); }
    x.stroke(); x.restore();
  }
  // small stickers
  for (let i = 0; i < 9; i++) {
    x.save(); x.translate(r() * WALL_W, 200 + r() * (base - 300)); x.rotate((r() - 0.5) * 0.6); x.globalAlpha = 0.3;
    x.fillStyle = [C.chalk, C.yel, C.cyan, C.mag][i % 4]; x.beginPath(); x.roundRect(-34, -22, 68, 44, 8); x.fill();
    x.fillStyle = '#111'; x.fillRect(-24, -8, 48, 6); x.fillRect(-24, 4, 30, 5);
    x.restore();
  }
  // cracks
  x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 2.2;
  for (let i = 0; i < 7; i++) {
    let cx = r() * WALL_W, cy = r() * base; x.beginPath(); x.moveTo(cx, cy);
    for (let k = 0; k < 9; k++) { cx += (r() - 0.5) * 50; cy += 10 + r() * 30; x.lineTo(cx, cy); }
    x.stroke();
  }
  // wall-base grime gradient
  const gb = x.createLinearGradient(0, base - 380, 0, base);
  gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,0.5)');
  x.fillStyle = gb; x.fillRect(0, base - 380, WALL_W, 380);
  // floor: wet concrete / asphalt
  const fg = x.createLinearGradient(0, base, 0, WALL_H);
  fg.addColorStop(0, '#1d1d20'); fg.addColorStop(0.25, '#2b2b2e'); fg.addColorStop(1, '#19191b');
  x.fillStyle = fg; x.fillRect(0, base, WALL_W, WALL_H - base);
  // curb line
  x.fillStyle = '#3e3d40'; x.fillRect(0, base, WALL_W, 16);
  x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(0, base + 16, WALL_W, 8);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.05)';
    x.fillRect(r() * WALL_W, base + 24 + r() * (WALL_H - base), 1 + r() * 3, 1 + r() * 2);
  }
  // floor cracks + perspective seams
  x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3;
  for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(WALL_W / 2 + i * 120, base + 24); x.lineTo(WALL_W / 2 + i * 420, WALL_H); x.stroke(); }
  for (let i = 0; i < 6; i++) {
    let cx = r() * WALL_W, cy = base + 40 + r() * 400; x.beginPath(); x.moveTo(cx, cy);
    for (let k = 0; k < 6; k++) { cx += (r() - 0.5) * 80; cy += (r() - 0.3) * 30; x.lineTo(cx, cy); } x.stroke();
  }
  // puddles (dark, glossy; the live reflection is added per frame)
  x.fillStyle = 'rgba(8,10,14,0.55)';
  for (const [px, py, rx, ry] of PUDDLES) { x.beginPath(); x.ellipse(px + OX, py + OY, rx, ry, 0, 0, TAU); x.fill(); }
  // night darkening of whole wall (the lamp adds light back)
  x.fillStyle = 'rgba(8,10,20,0.3)'; x.fillRect(0, 0, WALL_W, WALL_H);
  return c;
}
export const PUDDLES = [[250, 1560, 190, 34], [820, 1690, 230, 40], [470, 1810, 160, 26]];

// ---------------------------------------------------------------- lamp
// Deterministic flicker: mostly steady with occasional quick dips.
export function lampLevel(t) {
  if (t < 0.12) return 0.05;
  if (t < 0.32) { const q = Math.floor(t * 60); return [0.05, 0.9, 0.2, 1, 0.4, 1, 0.95, 0.3, 1, 1, 1, 1][q % 12]; }
  let v = 0.94 + 0.06 * noise1(t * 3.1, 4);
  const q = Math.floor(t * 30);
  if (hash(q * 0.37 + 9) > 0.985) v *= 0.55;
  if (hash(q * 0.13 + 2) > 0.993) v *= 0.3;
  return v;
}
export const LAMP = { x: 150, y: 170 };

// Light map multiplied over the world: dark night ambient + warm lamp pool.
const lm = { c: null, x: null };
export function lightMap(level, ambient = 0.6, tint = '#ffd9a0') {
  if (!lm.c) { lm.c = makeCanvas(W / 4, H / 4); lm.x = ctx2d(lm.c); }
  const x = lm.x, s = 0.25;
  const amb = Math.round(255 * ambient);
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = `rgb(${amb * 0.86 | 0},${amb * 0.9 | 0},${amb})`; x.fillRect(0, 0, W * s, H * s);
  x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(LAMP.x * s + 40, (LAMP.y + 520) * s, 10, LAMP.x * s + 60, (LAMP.y + 640) * s, 1150 * s);
  const a = 0.75 * level;
  g.addColorStop(0, hexA(tint, a)); g.addColorStop(0.45, hexA(tint, a * 0.55)); g.addColorStop(1, hexA(tint, 0));
  x.fillStyle = g; x.fillRect(0, 0, W * s, H * s);
  x.globalCompositeOperation = 'source-over';
  return lm.c;
}

// Foreground lamp post (drawn in the foreground layer).
export function drawLamp(ctx, t, level) {
  ctx.save();
  // pole from left edge
  ctx.fillStyle = '#121216'; ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-60, LAMP.y - 30, 96, 30, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, LAMP.y - 18); ctx.quadraticCurveTo(110, LAMP.y - 70, LAMP.x + 10, LAMP.y - 22);
  ctx.lineWidth = 16; ctx.strokeStyle = '#18181c'; ctx.stroke();
  // lamp head
  ctx.beginPath(); ctx.moveTo(LAMP.x - 70, LAMP.y - 10); ctx.lineTo(LAMP.x + 80, LAMP.y - 10); ctx.lineTo(LAMP.x + 46, LAMP.y - 44); ctx.lineTo(LAMP.x - 36, LAMP.y - 44); ctx.closePath();
  ctx.fillStyle = '#26262c'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
  // bulb glow
  const b = ctx.createRadialGradient(LAMP.x + 5, LAMP.y - 4, 2, LAMP.x + 5, LAMP.y, 150);
  b.addColorStop(0, `rgba(255,236,190,${0.95 * level})`); b.addColorStop(0.15, `rgba(255,210,140,${0.55 * level})`); b.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = b; ctx.beginPath(); ctx.arc(LAMP.x + 5, LAMP.y, 150, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,245,215,${0.4 + 0.6 * level})`; ctx.beginPath(); ctx.ellipse(LAMP.x + 5, LAMP.y - 8, 60, 9, 0, 0, TAU); ctx.fill();
  // light cone
  const cg = ctx.createLinearGradient(0, LAMP.y, 0, LAMP.y + 1300);
  cg.addColorStop(0, `rgba(255,220,160,${0.10 * level})`); cg.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(LAMP.x - 60, LAMP.y - 4); ctx.lineTo(LAMP.x + 70, LAMP.y - 4); ctx.lineTo(LAMP.x + 760, LAMP.y + 1300); ctx.lineTo(LAMP.x - 400, LAMP.y + 1300); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Foreground alley debris (static clutter + wind-nudged scraps).
export function drawDebris(ctx, t, seed = 3, wind = 1) {
  const r = rng(seed);
  ctx.save();
  // crumpled papers
  for (let i = 0; i < 5; i++) {
    const x = r() * W, y = 1760 + r() * 140, s = 18 + r() * 22;
    const dx = Math.sin(t * 1.3 + i) * 3 * wind;
    ctx.save(); ctx.translate(x + dx, y); ctx.rotate(r() * TAU);
    ctx.fillStyle = '#cfc8b8'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = s * (0.7 + r() * 0.4); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.3, -s * 0.2); ctx.stroke();
    ctx.restore();
  }
  // a crushed can
  ctx.save(); ctx.translate(960, 1840); ctx.rotate(-0.3);
  ctx.fillStyle = C.cyan; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-34, -16, 68, 32, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ddd'; ctx.fillRect(-36, -16, 10, 32);
  ctx.restore();
  ctx.restore();
}

// Rain streaks (foreground) + splashes on the floor.
export function drawRain(ctx, t, amt, seed = 2) {
  if (amt <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = `rgba(200,210,225,${0.35 * amt})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
  const N = Math.round(140 * amt);
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    const sp = 2600 + hash(i * 3.1 + seed) * 900;
    const x0 = hash(i * 7.7 + seed) * (W + 300) - 150;
    const ph = hash(i * 1.3 + seed);
    const y = ((t * sp + ph * 2400) % 2400) - 200;
    const x = x0 + y * 0.18;
    ctx.moveTo(x, y); ctx.lineTo(x + 9, y + 50);
  }
  ctx.stroke();
  // floor splashes
  ctx.strokeStyle = `rgba(210,220,235,${0.45 * amt})`; ctx.lineWidth = 2;
  for (let i = 0; i < Math.round(26 * amt); i++) {
    const per = 0.35 + hash(i * 2.2) * 0.3;
    const ph = ((t + hash(i * 5.1) * per) % per) / per;
    const x = hash(i * 9.3 + Math.floor((t + hash(i * 5.1) * per) / per) * 1.7) * W;
    const y = BASE_Y + 40 + hash(i * 4.4 + Math.floor((t + hash(i * 5.1) * per) / per)) * 480;
    if (ph < 0.5) {
      const rr = 4 + ph * 30;
      ctx.globalAlpha = 1 - ph * 2;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.3, 0, 0, TAU); ctx.stroke();
    }
  }
  ctx.restore();
}

// Live reflection of the scene in the floor puddles.
export function puddleReflect(ctx, src, t, alpha = 0.32) {
  ctx.save();
  const p = new Path2D();
  for (const [px, py, rx, ry] of PUDDLES) p.ellipse(px, py, rx, ry, 0, 0, TAU);
  ctx.clip(p);
  ctx.globalAlpha = alpha;
  ctx.translate(0, BASE_Y * 2 + 30);
  ctx.scale(1, -1);
  ctx.filter = 'blur(3px)';
  ctx.drawImage(src, 0, BASE_Y - 520, W, 520, Math.sin(t * 2) * 2, BASE_Y - 520, W, 520);
  ctx.filter = 'none';
  ctx.restore();
  // ripple highlights
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
  for (const [px, py, rx, ry] of PUDDLES) {
    for (let k = 0; k < 2; k++) {
      const ph = (t * 0.6 + k * 0.5 + px * 0.001) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.ellipse(px + 20 - k * 40, py, rx * 0.25 * (0.3 + ph), ry * 0.25 * (0.3 + ph), 0, 0, TAU); ctx.stroke();
    }
  }
  ctx.restore();
}
