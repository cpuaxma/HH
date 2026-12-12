// ---------------------------------------------------------------------------
// Shared helpers: easing (GSAP), tweens, noise, colour, path builder, ink.
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, u) => a + (b - a) * u;
const EASES = {};
const ease = (n) => EASES[n] || (EASES[n] = gsap.parseEase(n));
const P = (t, a, b) => clamp((t - a) / (b - a));
const tw = (t, a, b, e = 'power3.inOut') => ease(e)(P(t, a, b));
// in/out window: rises over [a,b], holds, falls over [c,d]
const win = (t, a, b, c, d, e1 = 'power2.out', e2 = 'power2.in') =>
  t < c ? tw(t, a, b, e1) : 1 - tw(t, c, d, e2);

// keyframe track [[time, value, ease], ...]
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const u = ease(keys[i][2] || 'power2.inOut')(P(t, keys[i - 1][0], keys[i][0]));
      return lerp(keys[i - 1][1], keys[i][1], u);
    }
  }
  return keys[keys.length - 1][1];
}

// deterministic RNG
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
}
const fbm = (x, s = 0) => noise1(x, s) * 0.6 + noise1(x * 2.1, s + 3) * 0.3 + noise1(x * 4.3, s + 7) * 0.1;

// colour
function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
function rgba(h, a = 1) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function mixc(h1, h2, u) {
  const a = hex2rgb(h1), b = hex2rgb(h2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], clamp(u))).toString(16).padStart(2, '0')).join('');
}

// Path builder that tracks an approximate length for stroke-dash drawing
class PB {
  constructor() { this.p = new Path2D(); this.len = 0; this.x = 0; this.y = 0; this.sx = 0; this.sy = 0; }
  M(x, y) { this.p.moveTo(x, y); this.x = this.sx = x; this.y = this.sy = y; return this; }
  L(x, y) { this.p.lineTo(x, y); this.len += Math.hypot(x - this.x, y - this.y); this.x = x; this.y = y; return this; }
  Q(cx, cy, x, y) {
    this.p.quadraticCurveTo(cx, cy, x, y);
    const ch = Math.hypot(x - this.x, y - this.y), pl = Math.hypot(cx - this.x, cy - this.y) + Math.hypot(x - cx, y - cy);
    this.len += (ch + pl) / 2; this.x = x; this.y = y; return this;
  }
  C(ax, ay, bx, by, x, y) {
    this.p.bezierCurveTo(ax, ay, bx, by, x, y);
    const ch = Math.hypot(x - this.x, y - this.y);
    const pl = Math.hypot(ax - this.x, ay - this.y) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by);
    this.len += (ch + pl) / 2; this.x = x; this.y = y; return this;
  }
  Z() { this.p.closePath(); this.len += Math.hypot(this.sx - this.x, this.sy - this.y); this.x = this.sx; this.y = this.sy; return this; }
  circle(cx, cy, r) { this.p.moveTo(cx + r, cy); this.p.arc(cx, cy, r, 0, TAU); this.len += TAU * r; return this; }
  ellipse(cx, cy, rx, ry, rot = 0) { this.p.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot)); this.p.ellipse(cx, cy, rx, ry, rot, 0, TAU); this.len += Math.PI * (rx + ry); return this; }
  arc(cx, cy, r, a0, a1, ccw = false) {
    const sx = cx + r * Math.cos(a0), sy = cy + r * Math.sin(a0);
    this.p.moveTo(sx, sy); this.p.arc(cx, cy, r, a0, a1, ccw); this.len += Math.abs(a1 - a0) * r;
    this.x = cx + r * Math.cos(a1); this.y = cy + r * Math.sin(a1); return this;
  }
  // Catmull-Rom smooth curve through points
  smooth(pts, closed = false, tension = 1) {
    const n = pts.length; if (!n) return this;
    const get = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    this.M(pts[0][0], pts[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const k = tension / 6;
      this.C(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k,
        p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
    }
    if (closed) this.Z();
    return this;
  }
}
const pb = () => new PB();

// ---------------------------------------------------------------------------
// INK: line-draw then colour-bloom system used by all card illustrations.
//   INK.p  0..1 contour progress     INK.c  0..1 colour bloom progress
//   o      0..1 order of an element inside the drawing (stagger)
// ---------------------------------------------------------------------------
const OUT = '#24150c';
const INK = { p: 1, c: 1, g: null, lw: 1 };
const lineU = (o) => clamp((INK.p - o * 0.62) / 0.38);
const fillU = (o) => clamp((INK.c - o * 0.5) / 0.5);

function ink(path, o = 0, fill = null, lw = 1.6, stroke = OUT, alpha = 1) {
  const g = INK.g;
  const b = fillU(o) * alpha;
  if (fill && b > 0) { g.globalAlpha = b; g.fillStyle = fill; g.fill(path.p); }
  const l = lineU(o);
  if (lw > 0 && l > 0) {
    g.globalAlpha = alpha; g.strokeStyle = stroke; g.lineWidth = lw * INK.lw;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (l < 1) g.setLineDash([path.len * l + 0.01, path.len + 20]);
    g.stroke(path.p);
    if (l < 1) g.setLineDash([]);
  }
  g.globalAlpha = 1;
}
// fill-only layer (shadows, highlights) that blooms with colour
function wash(path, o, fill, alpha = 1, op = null) {
  const g = INK.g, b = fillU(o) * alpha; if (b <= 0) return;
  if (op) g.globalCompositeOperation = op;
  g.globalAlpha = b; g.fillStyle = fill; g.fill(path.p); g.globalAlpha = 1;
  if (op) g.globalCompositeOperation = 'source-over';
}
// stroke-only (hatching, details) that draws on with the contours
function line(path, o, lw = 1, stroke = OUT, alpha = 1) { ink(path, o, null, lw, stroke, alpha); }
// engraving hatching inside a path
function hatch(path, o, ang, gap, lw = 0.7, col = OUT, alpha = 0.35, box = [-50, -50, 600, 700]) {
  const g = INK.g, l = lineU(o); if (l <= 0) return;
  g.save(); g.clip(path.p);
  g.globalAlpha = alpha * l; g.strokeStyle = col; g.lineWidth = lw;
  const [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  g.beginPath();
  for (let d = -R; d <= R; d += gap) {
    const px = cx - sa * d, py = cy + ca * d;
    g.moveTo(px - ca * R, py - sa * R); g.lineTo(px + ca * R, py + sa * R);
  }
  g.stroke(); g.restore(); g.globalAlpha = 1;
}
function lin(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr;
}
function rad(g, x, y, r0, r1, stops, x1, y1) {
  const gr = g.createRadialGradient(x1 ?? x, y1 ?? y, r0, x, y, r1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 4-point sparkle star
function sparkle(g, x, y, r, col, a = 1) {
  if (a <= 0 || r <= 0) return;
  g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath();
  g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore();
}
// generic star polygon path
function starPath(cx, cy, r1, r2, n, rot = -Math.PI / 2) {
  const p = pb();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + (i * Math.PI) / n;
    i ? p.L(cx + r * Math.cos(a), cy + r * Math.sin(a)) : p.M(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return p.Z();
}
// rotate point about pivot
function rot(x, y, px, py, a) {
  const c = Math.cos(a), s = Math.sin(a), dx = x - px, dy = y - py;
  return [px + dx * c - dy * s, py + dx * s + dy * c];
}
