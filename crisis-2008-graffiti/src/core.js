// Core utilities: constants, deterministic randomness, GSAP-driven easing and
// keyframe tracks, spring follow-through, canvas helpers, graffiti primitives
// (spray reveal, drips, overspray, halftone shading, marker outlines).
// Every function here is a pure function of time so any frame renders alone.

export const W = 1080, H = 1920, FPS = 30, DUR = 38;
export const SAFE = 120;

export const C = {
  concrete: '#2B2B2E', brick: '#A63D2F', mag: '#FF2E88', cyan: '#12E0FF',
  yel: '#E8FF3A', org: '#FF7A1A', chalk: '#F5F5F0', ink: '#0B0B0D',
  green: '#2FBF71', gold: '#F2B632', blood: '#D7263D',
};

export const FONT = {
  ar: '"Cairo"', marker: '"Permanent Marker"', comic: '"Bangers"', sign: '"Anton"',
};

// ---------------------------------------------------------------- math
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / (b - a));
export const TAU = Math.PI * 2;
export const D2R = Math.PI / 180;

export function hash(n) {
  n = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash(i + seed * 57.3), b = hash(i + 1 + seed * 57.3);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

// ---------------------------------------------------------------- easing (GSAP)
const easeCache = new Map();
export function ease(name) {
  if (typeof name === 'function') return name;
  if (!name) name = 'power2.inOut';
  let e = easeCache.get(name);
  if (!e) { e = window.gsap.parseEase(name); easeCache.set(name, e); }
  return e;
}
// Eased progress of t through [a, b].
export const prog = (t, a, b, e = 'power2.inOut') => ease(e)(inv(a, b, t));

// Keyframe track: keys = [[time, value, easeIntoThisKey?], ...]
// Values may be numbers or arrays of numbers.
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k[0]) {
      const p = keys[i - 1];
      const u = ease(k[2] || 'power2.inOut')((t - p[0]) / (k[0] - p[0] || 1e-6));
      if (Array.isArray(k[1])) return k[1].map((v, j) => lerp(p[1][j], v, u));
      return lerp(p[1], k[1], u);
    }
  }
  return keys[keys.length - 1][1];
}

// Damped spring that chases fn(t). Simulated over a fixed window before t so it
// stays a pure function of t (frames can render in any order).
export function follow(fn, t, k = 140, d = 12, win = 1.6, dt = 1 / 240) {
  let tt = t - win, x = fn(tt), v = 0;
  const n = Math.ceil(win / dt);
  for (let i = 0; i < n; i++) {
    tt += dt;
    const a = k * (fn(tt) - x) - d * v;
    v += a * dt; x += v * dt;
  }
  return x;
}
// Follow-through offset: how far the lagging value trails the driver.
export const lagOffset = (fn, t, k, d) => follow(fn, t, k, d) - fn(t);

// Camera-style shake made of decaying hits. hits = [[time, amp], ...]
export function shake(t, hits, seed = 1) {
  let x = 0, y = 0;
  for (const [ht, amp, dec = 9] of hits) {
    const a = t - ht;
    if (a < 0 || a > 1.2) continue;
    const m = amp * Math.exp(-a * dec);
    x += m * Math.sin(a * 71 + seed) * (0.6 + 0.4 * Math.sin(a * 23));
    y += m * Math.cos(a * 63 + seed * 2.1);
  }
  return [clamp(x, -8, 8), clamp(y, -8, 8)];
}
// Small panic jitter (2-3 px at ~0.2s period wobble).
export function jitter(t, amp = 2.5, seed = 0) {
  const q = Math.floor(t * 30);
  return [(hash(q * 1.7 + seed) - 0.5) * 2 * amp, (hash(q * 2.9 + seed + 4) - 0.5) * 2 * amp];
}

// ---------------------------------------------------------------- canvas
export function makeCanvas(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
export function ctx2d(c) { return c.getContext('2d', { willReadFrequently: false }); }

const scratchPool = [];
export function scratch(i) {
  while (scratchPool.length <= i) {
    const c = makeCanvas();
    scratchPool.push({ c, x: ctx2d(c) });
  }
  return scratchPool[i];
}
let scratchDepth = 0;

export function clearCtx(x) {
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.restore();
}

export function withT(ctx, x, y, r, sx, sy, fn) {
  ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy); fn(); ctx.restore();
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
export function mix(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

// ---------------------------------------------------------------- halftone
const htCache = new Map();
export function halftone(ctx, color = 'rgba(0,0,0,0.38)', step = 9, r = 2.6) {
  const key = color + step + r;
  let p = htCache.get(key);
  if (!p) {
    const c = makeCanvas(step * 2, step * 2), x = ctx2d(c);
    x.fillStyle = color;
    for (const [cx, cy] of [[0, 0], [step, step], [step * 2, 0], [0, step * 2], [step * 2, step * 2]]) {
      x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
    }
    p = ctx.createPattern(c, 'repeat');
    htCache.set(key, p);
  }
  return p;
}

// Fill a path graffiti-style: flat fill, halftone shadow crescent, rim highlight
// and a thick black marker outline.
const BIG = (() => { const p = new Path2D(); p.rect(-6000, -6000, 12000, 12000); return p; })();
export function paint(ctx, path, fill, o = {}) {
  const lw = o.lw ?? 8;
  if (o.glow) { ctx.save(); ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur ?? 30; ctx.fillStyle = fill; ctx.fill(path); ctx.restore(); }
  ctx.fillStyle = fill; ctx.fill(path);
  if (o.shade !== false) {
    const dx = o.sx ?? 12, dy = o.sy ?? -10;
    const shifted = new Path2D(); shifted.addPath(path, new DOMMatrix().translate(-dx, -dy));
    const cut = new Path2D(); cut.addPath(BIG); cut.addPath(shifted);
    ctx.save(); ctx.clip(path);
    ctx.fillStyle = halftone(ctx, o.shadeCol || 'rgba(0,0,0,0.42)', o.ht ?? 9, o.htr ?? 2.8);
    ctx.fill(cut, 'evenodd');
    if (o.hl !== false) {
      const rim = new Path2D(); rim.addPath(path, new DOMMatrix().translate(dx * 0.45, dy * 0.45));
      ctx.strokeStyle = o.hlCol || 'rgba(255,255,255,0.55)'; ctx.lineWidth = o.hlw ?? 5;
      ctx.setLineDash(o.hlDash || [60, 26, 14, 40]);
      ctx.stroke(rim); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  if (lw > 0) {
    ctx.lineWidth = lw; ctx.strokeStyle = o.stroke || C.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.stroke(path);
  }
}

// Thick outlined capsule (limb segment)
export function limb(ctx, x1, y1, x2, y2, w, col, o = {}) {
  const lw = o.lw ?? 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = w + lw * 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // halftone on one side
  if (o.shade !== false) {
    const ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang), ny = Math.cos(ang);
    const off = w * 0.24;
    ctx.save();
    ctx.strokeStyle = halftone(ctx, 'rgba(0,0,0,0.4)', 8, 2.4); ctx.lineWidth = w * 0.42;
    ctx.beginPath(); ctx.moveTo(x1 - nx * off, y1 - ny * off); ctx.lineTo(x2 - nx * off, y2 - ny * off); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(3, w * 0.12);
    const l = Math.hypot(x2 - x1, y2 - y1);
    if (l > 10) {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w * 0.26 + (x2 - x1) * 0.15, y1 + ny * w * 0.26 + (y2 - y1) * 0.15);
      ctx.lineTo(x1 + nx * w * 0.26 + (x2 - x1) * 0.6, y1 + ny * w * 0.26 + (y2 - y1) * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Two-bone IK: returns knee/elbow point. bend = +1/-1 chooses side.
export function ik(ax, ay, tx, ty, l1, l2, bend = 1) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxd = l1 + l2 - 0.5;
  if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const a = Math.atan2(dy, dx);
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const b = a - bend * Math.acos(c);
  return [ax + Math.cos(b) * l1, ay + Math.sin(b) * l1, ax + dx, ay + dy];
}

// ---------------------------------------------------------------- spray paint
// Soft-edged spray stroke along a polyline with speckle overspray.
export function sprayLine(ctx, pts, w, col, o = {}) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.halo !== false) {
    ctx.strokeStyle = hexA(col, o.haloA ?? 0.16); ctx.lineWidth = w * 2.6;
    ctx.filter = `blur(${Math.round(w * 0.5)}px)`;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
    ctx.filter = 'none';
  }
  ctx.strokeStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
  // speckles
  const r = rng(o.seed ?? 7);
  ctx.fillStyle = col;
  const n = o.speck ?? Math.min(120, pts.length * 6);
  for (let i = 0; i < n; i++) {
    const p = pts[Math.floor(r() * pts.length)];
    const a = r() * TAU, d = w * (0.55 + r() * 0.9);
    ctx.globalAlpha = 0.25 + r() * 0.5;
    ctx.fillRect(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, 1.6 + r() * 2, 1.6 + r() * 2);
  }
  ctx.restore();
}

// Polyline helpers
export function polyLen(pts) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L;
}
export function polyPart(pts, p) {
  if (p >= 1) return pts.slice();
  const L = polyLen(pts) * p; let acc = 0; const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + s >= L) { const u = (L - acc) / (s || 1); out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); return out; }
    acc += s; out.push(pts[i]);
  }
  return out;
}
export function polyAt(pts, p) { const q = polyPart(pts, clamp(p, 0.0001, 1)); return q[q.length - 1]; }

// Zig-zag spray sweep path covering a box (the way a writer fills an area).
export function sweepPath(x, y, w, h, rows, vertical = false) {
  const pts = [];
  for (let i = 0; i < rows; i++) {
    const v = (i + 0.5) / rows;
    if (!vertical) { const yy = y + h * v; pts.push(i % 2 ? [x + w + 30, yy] : [x - 30, yy]); pts.push(i % 2 ? [x - 30, yy + h / rows * 0.4] : [x + w + 30, yy + h / rows * 0.4]); }
    else { const xx = x + w * v; pts.push(i % 2 ? [xx, y + h + 30] : [xx, y - 30]); pts.push(i % 2 ? [xx + w / rows * 0.4, y - 30] : [xx + w / rows * 0.4, y + h + 30]); }
  }
  return pts;
}

// Reveal anything drawn by fn through a growing spray mask.
// mode 'sweep' (zig-zag fill) | 'wipe' (directional soft edge) | 'path' (along given pts)
export function reveal(ctx, p, box, fn, o = {}) {
  if (p <= 0) return null;
  if (p >= 1) { fn(ctx); return null; }
  const d = scratchDepth++;
  const A = scratch(d * 2 + 1), M = scratch(d * 2 + 2);
  const m = ctx.getTransform();
  clearCtx(A.x); clearCtx(M.x);
  A.x.setTransform(m); A.x.globalAlpha = 1; fn(A.x);
  M.x.setTransform(m);
  let head = null;
  const [bx, by, bw, bh] = box;
  if (o.mode === 'wipe') {
    // directional wipe with a ragged spray edge; dir: 'rtl' | 'ltr' | 'ttb' | 'btt'
    const dir = o.dir || 'rtl', soft = o.soft ?? 40;
    const g = (dir === 'rtl' || dir === 'ltr')
      ? M.x.createLinearGradient(dir === 'rtl' ? bx + bw : bx, 0, dir === 'rtl' ? bx : bx + bw, 0)
      : M.x.createLinearGradient(0, dir === 'ttb' ? by : by + bh, 0, dir === 'ttb' ? by + bh : by);
    const span = (dir === 'rtl' || dir === 'ltr') ? bw : bh;
    const e = p * (1 + soft / span * 2) - soft / span;
    g.addColorStop(0, '#000'); g.addColorStop(clamp(e), '#000');
    g.addColorStop(clamp(e + soft / span), 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    M.x.fillStyle = g; M.x.fillRect(bx - 20, by - 20, bw + 40, bh + 40);
    // ragged speckle edge
    const r = rng(o.seed ?? 3), ex = dir === 'rtl' ? bx + bw - bw * clamp(e + soft / span * 0.5) : bx + bw * clamp(e + soft / span * 0.5);
    M.x.fillStyle = '#000';
    for (let i = 0; i < 160; i++) {
      if (dir === 'rtl' || dir === 'ltr') M.x.fillRect(ex + (r() - 0.5) * soft * 2.4, by + r() * bh, 2 + r() * 3, 2 + r() * 3);
    }
    head = (dir === 'rtl' || dir === 'ltr') ? [ex, by + bh / 2] : [bx + bw / 2, by + bh * p];
  } else {
    const pts = o.pts || sweepPath(bx, by, bw, bh, o.rows || Math.max(2, Math.round(bh / (o.brush || 70))), o.vertical);
    const part = polyPart(pts, p);
    const brush = o.brush || bh / (o.rows || Math.max(2, Math.round(bh / 70))) * 1.5;
    M.x.lineCap = 'round'; M.x.lineJoin = 'round'; M.x.strokeStyle = '#000';
    M.x.filter = `blur(${Math.round(brush * 0.12)}px)`;
    M.x.lineWidth = brush;
    M.x.beginPath(); M.x.moveTo(part[0][0], part[0][1]); for (const q of part) M.x.lineTo(q[0], q[1]); M.x.stroke();
    M.x.filter = 'none';
    head = part[part.length - 1];
  }
  A.x.save(); A.x.setTransform(1, 0, 0, 1, 0, 0); A.x.globalCompositeOperation = 'destination-in'; A.x.drawImage(M.c, 0, 0); A.x.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A.c, 0, 0); ctx.restore();
  scratchDepth--;
  if (head && o.mist !== false) mist(ctx, head[0], head[1], o.mistCol || '#ffffff', o.mistR || 46, o.seed ?? 1, p);
  return head;
}

// Spray nozzle mist cloud at the paint head.
export function mist(ctx, x, y, col, r = 40, seed = 1, p = 0) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.4);
  g.addColorStop(0, hexA(col.length === 7 ? col : '#ffffff', 0.35)); g.addColorStop(1, hexA(col.length === 7 ? col : '#ffffff', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.4, 0, TAU); ctx.fill();
  const rr = rng(Math.floor(p * 400) + seed * 13);
  ctx.fillStyle = col;
  for (let i = 0; i < 40; i++) {
    const a = rr() * TAU, d = Math.pow(rr(), 0.6) * r;
    ctx.globalAlpha = 0.3 + rr() * 0.6;
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + rr() * 2.5, 2 + rr() * 2.5);
  }
  ctx.restore();
}

// Overspray halo behind a painted element.
export function overspray(ctx, x, y, w, h, col, a = 0.22) {
  ctx.save();
  ctx.filter = `blur(${Math.round(Math.min(w, h) * 0.12 + 10)}px)`;
  ctx.fillStyle = hexA(col, a);
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w * 0.62, h * 0.6, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

// A gravity paint drip: starts slow, runs, then stops as paint runs out.
// t0 = when the paint landed. Returns current length.
export function drip(ctx, x, y, t, t0, o = {}) {
  const age = t - t0; if (age <= 0) return 0;
  const len = o.len ?? 60, w = o.w ?? 7, sp = o.speed ?? 1;
  // accelerate (gravity) then saturate (paint runs out)
  const k = sp * 1.6;
  const L = len * (1 - Math.exp(-Math.pow(age * k, 1.7)));
  if (L < 1) return L;
  const col = o.col || C.ink;
  ctx.save();
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  // tapering body
  ctx.beginPath();
  const wob = (o.seed ?? 0) * 3.1;
  ctx.moveTo(x - w * 0.7, y - 2);
  ctx.quadraticCurveTo(x - w * 0.45 + Math.sin(wob) * 1.5, y + L * 0.5, x - w * 0.38, y + L);
  ctx.arc(x, y + L, w * 0.38, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + w * 0.45 + Math.sin(wob + 1) * 1.5, y + L * 0.5, x + w * 0.7, y - 2);
  ctx.closePath(); ctx.fill();
  // bulb
  const bulb = w * (0.62 + 0.18 * Math.min(1, age));
  ctx.beginPath(); ctx.ellipse(x, y + L + bulb * 0.2, bulb * 0.82, bulb, 0, 0, TAU); ctx.fill();
  if (o.hl !== false) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(x - bulb * 0.3, y + L, bulb * 0.22, 0, TAU); ctx.fill();
  }
  ctx.restore();
  return L;
}
// Several drips along a span: spec = {x0,x1,y,t0,n,seed,col,w,len}
export function drips(ctx, t, s) {
  const r = rng(s.seed ?? 11);
  for (let i = 0; i < s.n; i++) {
    const x = lerp(s.x0, s.x1, (i + 0.2 + r() * 0.6) / s.n);
    const ty = typeof s.y === 'function' ? s.y(x) : s.y;
    drip(ctx, x, ty, t, s.t0 + r() * (s.spread ?? 0.35), {
      len: (s.len ?? 60) * (0.35 + r() * 0.9), w: (s.w ?? 8) * (0.6 + r() * 0.6), col: s.col, speed: 0.5 + r() * 1.1, seed: i,
    });
  }
}

// Marker-scribble text tag (Latin), outlined.
export function tagText(ctx, txt, x, y, size, fill, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || ''} ${size}px ${o.font || FONT.marker}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(txt, x + size * 0.07, y + size * 0.07); }
  if (o.outline !== false) { ctx.strokeStyle = o.outCol || C.ink; ctx.lineWidth = o.lw ?? size * 0.16; ctx.strokeText(txt, x, y); }
  ctx.fillStyle = fill; ctx.fillText(txt, x, y);
  if (o.inner) { ctx.strokeStyle = o.inner; ctx.lineWidth = Math.max(2, size * 0.035); ctx.strokeText(txt, x, y); }
  ctx.restore();
}

// Rough (hand-cut) rectangle path, deterministic.
export function roughRect(x, y, w, h, j = 6, seed = 1, seg = 9) {
  const r = rng(seed), p = new Path2D();
  const pts = [];
  for (let i = 0; i < seg; i++) pts.push([x + w * i / seg, y + (r() - 0.5) * j]);
  for (let i = 0; i < seg; i++) pts.push([x + w + (r() - 0.5) * j, y + h * i / seg]);
  for (let i = 0; i < seg; i++) pts.push([x + w - w * i / seg, y + h + (r() - 0.5) * j]);
  for (let i = 0; i < seg; i++) pts.push([x + (r() - 0.5) * j, y + h - h * i / seg]);
  p.moveTo(pts[0][0], pts[0][1]); for (const q of pts) p.lineTo(q[0], q[1]); p.closePath();
  return p;
}
// Torn-paper edge rectangle (for posters / calendar).
export function tornRect(x, y, w, h, seed = 1, tear = 14) {
  const r = rng(seed), p = new Path2D(); const pts = [];
  const N = 22;
  for (let i = 0; i <= N; i++) pts.push([x + w * i / N, y + (r() < 0.5 ? r() * tear : r() * 4)]);
  for (let i = 1; i <= 14; i++) pts.push([x + w - r() * 5, y + h * i / 14]);
  for (let i = 1; i <= N; i++) pts.push([x + w - w * i / N, y + h - (r() < 0.6 ? r() * tear * 1.3 : r() * 4)]);
  for (let i = 1; i < 14; i++) pts.push([x + r() * 5, y + h - h * i / 14]);
  p.moveTo(pts[0][0], pts[0][1]); for (const q of pts) p.lineTo(q[0], q[1]); p.closePath();
  return p;
}

// ---------------------------------------------------------------- physics
// Precomputed rigid-ish bodies: gravity, ground bounce, spin damping.
// body: {t0, x, y, vx, vy, r, vr, e (restitution), ground, flat (settle angle step)}
export function simulate(body, tEnd, dt = 1 / 240) {
  const out = []; let { x, y, vx, vy, r, vr } = body;
  const g = body.g ?? 2600, e = body.e ?? 0.35, gy = body.ground ?? 1e9, fr = body.fr ?? 0.6;
  let t = body.t0, rest = false;
  const step = Math.round((1 / 120) / dt);
  let i = 0;
  while (t <= tEnd + 1e-9) {
    if (i % step === 0) out.push([x, y, r]);
    if (!rest) {
      vy += g * dt; x += vx * dt; y += vy * dt; r += vr * dt;
      vx *= (1 - (body.drag ?? 0) * dt); vy *= (1 - (body.drag ?? 0) * dt);
      if (y > gy) {
        y = gy;
        if (Math.abs(vy) < 160) { vy = 0; vx *= 0.82; vr *= 0.7; if (Math.abs(vx) < 8) rest = true; }
        else { vy = -vy * e; vx *= fr; vr = vr * 0.55 + (Math.random ? 0 : 0); }
        if (body.flat) { const f = body.flat; const tgt = Math.round(r / f) * f; r = lerp(r, tgt, 0.35); }
      }
    }
    t += dt; i++;
  }
  return { t0: body.t0, data: out };
}
export function sample(sim, t) {
  const i = (t - sim.t0) * 120;
  if (i <= 0) return sim.data[0];
  const a = Math.floor(i), f = i - a;
  if (a >= sim.data.length - 1) return sim.data[sim.data.length - 1];
  const p = sim.data[a], q = sim.data[a + 1];
  return [lerp(p[0], q[0], f), lerp(p[1], q[1], f), lerp(p[2], q[2], f)];
}

// Expanding dust puff cluster
export function dust(ctx, x, y, t, t0, o = {}) {
  const a = t - t0; if (a < 0 || a > (o.life ?? 1.8)) return;
  const life = o.life ?? 1.8, n = o.n ?? 14, R = o.r ?? 120, col = o.col || '#9a958c';
  const r = rng(o.seed ?? 5);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI * (0.05 + r() * 0.9) + (o.down ? Math.PI : 0);
    const sp = (0.4 + r() * 0.8) * R;
    const grow = 1 - Math.exp(-a * (3 + r() * 2));
    const px = x + Math.cos(ang) * sp * grow * (o.spread ?? 1.6);
    const py = y + Math.sin(ang) * sp * grow * 0.7 - a * (o.rise ?? 30);
    const rad = (0.35 + r() * 0.5) * R * (0.4 + grow * 0.9);
    const alpha = (o.a ?? 0.55) * (1 - a / life) * (0.6 + r() * 0.4);
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, hexA(col, alpha)); g.addColorStop(0.6, hexA(col, alpha * 0.55)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- SFX cue registry
export const CUES = [];
export function cue(t, name, gain = 1, extra = {}) { CUES.push({ t: +t.toFixed(4), name, gain, ...extra }); }

// ---------------------------------------------------------------- cartoon dust
// Outlined puffy cloud: union of circles with a black rim, halftone shade and
// a chalk highlight, the way dust is painted in graffiti cartoons.
export function puffs(ctx, list, col = '#9c978f', o = {}) {
  if (!list.length) return;
  const lw = o.lw ?? 7;
  ctx.save();
  ctx.globalAlpha = o.a ?? 1;
  ctx.fillStyle = o.out || C.ink;
  ctx.beginPath(); for (const [x, y, r] of list) { if (r <= 0) continue; ctx.moveTo(x + r + lw, y); ctx.arc(x, y, r + lw, 0, TAU); } ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); for (const [x, y, r] of list) { if (r <= 0) continue; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
  ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.3)', 10, 3);
  ctx.beginPath(); for (const [x, y, r] of list) { if (r <= 4) continue; ctx.moveTo(x + r * 0.2 + r * 0.72, y + r * 0.28); ctx.arc(x + r * 0.2, y + r * 0.28, r * 0.72, 0, TAU); } ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [x, y, r] of list) { if (r < 22) continue; ctx.beginPath(); ctx.arc(x, y, r * 0.7, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke(); }
  ctx.restore();
}
// Expanding, then shrinking cartoon dust burst
export function dustPuffs(ctx, x, y, t, t0, o = {}) {
  const a = t - t0, life = o.life ?? 1.6;
  if (a < 0 || a > life) return;
  const r = rng(o.seed ?? 5), n = o.n ?? 9, R = o.r ?? 90, list = [];
  for (let i = 0; i < n; i++) {
    const ang = Math.PI + (i / (n - 1)) * Math.PI * (o.arc ?? 1) + (r() - 0.5) * 0.4 - (o.arc ? (o.arc - 1) * Math.PI / 2 : 0);
    const sp = (0.6 + r() * 0.7) * R * (o.spread ?? 1.4);
    const grow = 1 - Math.exp(-a * (5 + r() * 3));
    const shrink = clamp((a / life - 0.45) / 0.55);
    const px = x + Math.cos(ang) * sp * grow, py = y + Math.sin(ang) * sp * grow * 0.45 - a * (o.rise ?? 40) * (0.5 + r());
    const rad = R * (0.35 + r() * 0.4) * (0.35 + 0.65 * grow) * (1 - shrink * shrink);
    list.push([px, py, rad]);
  }
  puffs(ctx, list, o.col || '#9c978f', { a: o.a ?? 1, lw: o.lw ?? 6 });
}
