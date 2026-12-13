// Shared math, easing, noise, colour and canvas helpers. Everything here is deterministic:
// the video is a pure function of time, so any frame can be rendered on its own, in any order.
'use strict';

const W = 1080, H = 1920, FPS = 30, DURATION = 38;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (x) => x * x * (3 - 2 * x);

// ---- Easing: GSAP's own ease functions, cached by name ----------------------------------
const _ez = {};
function EZ(name) {
  if (!_ez[name]) _ez[name] = gsap.parseEase(name);
  return _ez[name];
}
/** Eased progress of t through [a, b]. */
function seg(t, a, b, e = 'power2.inOut') {
  return EZ(e)(inv(a, b, t));
}
/** 0 -> 1 on [a, b] then 1 -> 0 on [c, d]. */
function envelope(t, a, b, c, d, e1 = 'power2.out', e2 = 'power2.in') {
  if (t < c) return seg(t, a, b, e1);
  return 1 - seg(t, c, d, e2);
}

// ---- Seeded random -----------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash1(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}
/** Smooth 1D value noise in [-1, 1]. */
function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i + seed * 57.3), hash1(i + 1 + seed * 57.3), u) * 2 - 1;
}
/** Smooth 2D value noise in [0, 1]. */
function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const s = seed * 17.17;
  const a = hash2(ix + s, iy), b = hash2(ix + 1 + s, iy);
  const c = hash2(ix + s, iy + 1), d = hash2(ix + 1 + s, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function fbm2(x, y, oct = 4, seed = 0) {
  let v = 0, amp = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) {
    v += amp * noise2(x * f, y * f, seed + o * 3.1);
    n += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return v / n;
}

// ---- Colour -----------------------------------------------------------------------------
function hex(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mixc(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function rgba(c, a = 1) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}
function grey(c, amt) {
  const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return mixc(c, [l, l, l], amt);
}
function shade(c, k) {
  return [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)];
}

const PAL = {
  brass: hex('#B5893B'),
  gold: hex('#E8B84A'),
  copper: hex('#B8643A'),
  bronze: hex('#4A3320'),
  soot: hex('#14100C'),
  parchment: hex('#E9D8B4'),
  steam: hex('#F2EDE0'),
  teal: hex('#2F6F73'),
};

// ---- Canvas helpers ---------------------------------------------------------------------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/** A radial "light" sprite, drawn additively for glows and flares. */
const _glowCache = {};
function glowSprite(col, size = 256, falloff = 2.2) {
  const key = col.join(',') + size + falloff;
  if (_glowCache[key]) return _glowCache[key];
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1, dy = (y + 0.5) / size * 2 - 1;
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy));
      const a = Math.pow(1 - d, falloff);
      const i = (y * size + x) * 4;
      img.data[i] = col[0];
      img.data[i + 1] = col[1];
      img.data[i + 2] = col[2];
      img.data[i + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0);
  _glowCache[key] = c;
  return c;
}
function drawGlow(ctx, x, y, r, col, alpha, falloff = 2.2) {
  if (alpha <= 0.002 || r <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha);
  ctx.drawImage(glowSprite(col, 256, falloff), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Camera: per-scene push-in and drift, applied per depth layer for parallax. */
function layer(ctx, cam, depth, fn) {
  ctx.save();
  const z = 1 + (cam.zoom - 1) * depth;
  ctx.translate(W / 2 + cam.shakeX, H / 2 + cam.shakeY);
  ctx.scale(z, z);
  ctx.translate(-W / 2 - cam.x * depth, -H / 2 - cam.y * depth);
  fn();
  ctx.restore();
}
function makeCam(zoom, x, y, shake) {
  return { zoom, x, y, shakeX: shake ? shake[0] : 0, shakeY: shake ? shake[1] : 0 };
}

/** Integrates an angular-speed function so stops and spin-ups stay physically continuous. */
function integrator(omega, t0, t1, dt = 1 / 600) {
  const n = Math.ceil((t1 - t0) / dt) + 2;
  const tab = new Float64Array(n);
  let a = 0;
  tab[0] = 0;
  for (let i = 1; i < n; i++) {
    const ta = t0 + (i - 1) * dt, tb = t0 + i * dt;
    a += 0.5 * (omega(ta) + omega(tb)) * dt;
    tab[i] = a;
  }
  return function (t) {
    const f = (clamp(t, t0, t1) - t0) / dt;
    const i = Math.floor(f);
    if (i >= n - 1) return tab[n - 1];
    return lerp(tab[i], tab[i + 1], f - i);
  };
}

/** Damped shudder used when a mechanism locks: decays to zero. */
function shudder(t, t0, amp, freq = 14, decay = 9) {
  if (t < t0) return 0;
  const u = t - t0;
  return amp * Math.exp(-u * decay) * Math.sin(u * freq * TAU);
}

/** Camera shake for impacts: max 6px, ~0.3s decay. */
function shakeAt(t, hits) {
  let x = 0, y = 0;
  for (const h of hits) {
    const u = t - h.t;
    if (u < 0 || u > 0.4) continue;
    const a = Math.min(6, h.amp) * Math.exp(-u / 0.09);
    x += a * noise1(u * 38, h.t * 10);
    y += a * noise1(u * 41, h.t * 10 + 5);
  }
  return [x, y];
}
