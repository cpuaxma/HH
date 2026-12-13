/* kit.js — drawing toolkit for the sketchbook look.
   Everything that moves is a Node (plain-object transform state) so GSAP
   tweens numbers and the frame loop writes the SVG transform. Rendering is
   fully deterministic: seek(t) always gives the same frame. */

const NS = 'http://www.w3.org/2000/svg';
const C = {
  cream: '#FFF6E5', ink: '#2B2B2B', red: '#FF5A4D', yellow: '#FFC93C',
  blue: '#3BA7FF', mint: '#4ADE9C', purple: '#7C5CFF', gold: '#D4AF37',
  skin: '#FFD9B8', blush: '#FF8A7A', white: '#FFFFFF', page: '#FFFDF6',
  wood: '#F2CF94', gray: '#B9B2A6'
};

function E(tag, a, p) {
  const e = document.createElementNS(NS, tag);
  if (a) for (const k in a) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
}
function H(tag, cls, p) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (p) p.appendChild(e);
  return e;
}

/* seeded PRNG so every build draws the same wobbles */
let _seed = 20261213;
function rnd() {
  _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + (b - a) * rnd();
const r1 = n => Math.round(n * 10) / 10;
const r3 = n => Math.round(n * 1000) / 1000;

/* Catmull-Rom -> cubic bezier */
function smooth(pts, closed) {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${r1(P[1][0])} ${r1(P[1][1])}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1], [x3, y3] = P[i + 2];
    const c1x = x1 + (x2 - x0) / 6, c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6, c2y = y2 - (y3 - y1) / 6;
    d += ` C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(x2)} ${r1(y2)}`;
  }
  return closed ? d + ' Z' : d;
}
/* hand-drawn ellipse: slightly lumpy, the pen overshoots its start */
function wob(cx, cy, rx, ry, o = {}) {
  const over = o.over ?? 0.07, w = o.w ?? 0.03, n = o.n ?? 16, a0 = o.a0 ?? rr(0, Math.PI * 2);
  const pts = [], tot = Math.PI * 2 * (1 + over);
  for (let i = 0; i <= n; i++) {
    const a = a0 + tot * i / n, k = 1 + (rnd() * 2 - 1) * w;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts, false);
}
/* hand-drawn rectangle (each side slightly bowed, corners overshoot) */
function wrect(x, y, w, h, o = {}) {
  const j = o.j ?? 3, ov = o.ov ?? 6;
  const p = (a, b) => `${r1(a + rr(-j, j))} ${r1(b + rr(-j, j))}`;
  return `M${p(x - ov * .3, y)} Q${p(x + w / 2, y - j)} ${p(x + w, y)} ` +
    `Q${p(x + w + j, y + h / 2)} ${p(x + w, y + h)} ` +
    `Q${p(x + w / 2, y + h + j)} ${p(x, y + h)} ` +
    `Q${p(x - j, y + h / 2)} ${p(x + ov * .2, y - ov * .4)}`;
}
function rrect(x, y, w, h, r) {
  return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
}

/* ---------- Nodes: tweenable transform state ---------- */
const NODES = [];
class N {
  constructor(el, o = {}) {
    this.el = el;
    this.px = o.px || 0; this.py = o.py || 0;           // pivot (local coords)
    this.x = o.x || 0; this.y = o.y || 0;
    this.s = o.s ?? 1; this.sx = o.sx ?? 1; this.sy = o.sy ?? 1;
    this.r = o.r || 0; this.o = o.o ?? 1;
    // procedural layer (written by per-frame updaters, never by GSAP)
    this.bx = 0; this.by = 0; this.br = 0; this.bs = 1; this.bsy = 1;
    this._k = ''; this._o = -1;
    NODES.push(this);
  }
  apply() {
    const s = this.s * this.bs;
    const k = `translate(${r1(this.x + this.bx + this.px)} ${r1(this.y + this.by + this.py)}) rotate(${r3(this.r + this.br)}) scale(${r3(s * this.sx)} ${r3(s * this.sy * this.bsy)}) translate(${-this.px} ${-this.py})`;
    if (k !== this._k) { this.el.setAttribute('transform', k); this._k = k; }
    const o = r3(Math.max(0, Math.min(1, this.o)));
    if (o !== this._o) { this.el.style.opacity = o; this._o = o; }
  }
}
function G(parent, o) { return new N(E('g', {}, parent), o); }

/* ---------- drawable parts: marker/watercolour fill + pencil ink ---------- */
function part(parent, d, o = {}) {
  const g = E('g', {}, parent), p = { g };
  const hid = o.shown ? '' : 'opacity:0;';
  if (o.fill) {
    if (o.base !== false) p.base = E('path', { d, fill: o.baseColor || C.page, style: hid }, g);
    const off = o.off || [6, 5];
    const fg = E('g', { transform: `translate(${off[0]} ${off[1]})` }, g);
    p.fill = E('path', {
      d, fill: o.fill, 'fill-opacity': o.fo ?? 0.88, stroke: o.fill, 'stroke-width': o.edge ?? 5,
      'stroke-opacity': 0.5, 'stroke-linejoin': 'round', style: hid
    }, fg);
  }
  if (o.sw !== 0) {
    p.ink = E('path', {
      d, fill: 'none', stroke: o.stroke || C.ink, 'stroke-width': o.sw || 6,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1,
      style: o.shown ? 'stroke-dasharray:1 2;stroke-dashoffset:0' : 'opacity:0;stroke-dasharray:1 2;stroke-dashoffset:1'
    }, g);
  }
  if (o.list) o.list.push(p);
  return p;
}
/* draw the ink on stroke by stroke, then bleed the colour in slightly offset */
function drawIn(tl, parts, t, o = {}) {
  const dur = o.dur ?? 0.4, st = o.st ?? 0.07, ease = o.ease || 'power2.inOut';
  let end = t;
  parts.forEach((p, i) => {
    const ti = t + i * st;
    if (p.ink) {
      tl.set(p.ink, { opacity: 1 }, ti);
      tl.to(p.ink, { strokeDashoffset: 0, duration: dur, ease }, ti);
    }
    const tf = p.ink ? ti + dur * 0.55 : ti;
    if (p.base) tl.to(p.base, { opacity: 1, duration: 0.18, ease: 'power2.out' }, tf);
    if (p.fill) tl.fromTo(p.fill, { scale: 0.86, transformOrigin: '50% 50%' },
      { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' }, tf + 0.05);
    end = Math.max(end, tf + 0.55);
  });
  return end;
}
/* un-draw (stroke retracts from its start) */
function drawOut(tl, parts, t, o = {}) {
  const dur = o.dur ?? 0.3, st = o.st ?? 0.03;
  parts.forEach((p, i) => {
    const ti = t + i * st;
    if (p.ink) tl.to(p.ink, { strokeDashoffset: -1, duration: dur, ease: 'power2.in' }, ti);
    if (p.fill) tl.to(p.fill, { opacity: 0, duration: dur, ease: 'power2.in' }, ti);
    if (p.base) tl.to(p.base, { opacity: 0, duration: dur, ease: 'power2.in' }, ti);
  });
}

/* ---------- doodle decorations ---------- */
function starD(x, y, r) {
  const k = r * 0.2;
  return `M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z`;
}
function star5D(x, y, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    pts.push(`${r1(x + Math.cos(a) * rad)} ${r1(y + Math.sin(a) * rad)}`);
  }
  return 'M' + pts.join(' L') + ' Z';
}
/* pop-in sparkle; life = seconds before it twinkles out (Infinity = stays) */
function sparkle(tl, parent, x, y, r, t, o = {}) {
  const n = G(parent, { px: x, py: y });
  const p = part(n.el, o.five ? star5D(x, y, r) : starD(x, y, r),
    { fill: o.color || C.yellow, sw: o.sw || Math.max(3, r * 0.14), base: false, off: [3, 3] });
  tl.fromTo(n, { s: 0.2, r: -50 }, { s: 1, r: 0, duration: 0.5, ease: 'back.out(2.2)' }, t);
  drawIn(tl, [p], t, { dur: 0.2 });
  const life = o.life ?? 0.9;
  if (life !== Infinity) tl.to(n, { s: 0, r: 70, duration: 0.35, ease: 'back.in(2)' }, t + life);
  n.twinkle = o.twinkle;
  return n;
}
/* radial burst of short pencil lines that shoot out then retract */
function burst(tl, parent, x, y, r1_, r2_, n, t, o = {}) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = (o.a0 ?? -Math.PI / 2) + i * Math.PI * 2 / n + rr(-0.12, 0.12);
    const k1 = r1_ * rr(0.9, 1.1), k2 = r2_ * rr(0.85, 1.15);
    parts.push(part(parent, `M${r1(x + Math.cos(a) * k1)} ${r1(y + Math.sin(a) * k1)} L${r1(x + Math.cos(a) * k2)} ${r1(y + Math.sin(a) * k2)}`,
      { sw: o.sw || 6, stroke: o.color || C.ink }));
  }
  parts.forEach((p, i) => {
    tl.set(p.ink, { opacity: 1 }, t + i * 0.012);
    tl.to(p.ink, { strokeDashoffset: 0, duration: 0.18, ease: 'power3.out' }, t + i * 0.012);
    tl.to(p.ink, { strokeDashoffset: -1, duration: 0.25, ease: 'power2.in' }, t + (o.hold ?? 0.3) + i * 0.012);
  });
  return parts;
}
/* motion "speed lines" */
function speedLines(tl, parent, lines, t, o = {}) {
  const parts = lines.map(d => part(parent, d, { sw: o.sw || 5, stroke: o.color || C.ink }));
  parts.forEach((p, i) => {
    tl.set(p.ink, { opacity: 1 }, t + i * 0.03);
    tl.to(p.ink, { strokeDashoffset: 0, duration: 0.15, ease: 'power3.out' }, t + i * 0.03);
    tl.to(p.ink, { strokeDashoffset: -1, duration: 0.22, ease: 'power2.in' }, t + (o.hold ?? 0.25) + i * 0.03);
  });
  return parts;
}

/* ---------- monoline hand-lettered capitals (single strokes so they "write") ---------- */
const GLYPHS = {
  B: { w: 54, s: ['M0 100 L0 0', 'M0 0 L28 0 C58 0 58 47 28 47 L0 47', 'M0 47 L32 47 C66 47 66 100 32 100 L0 100'] },
  L: { w: 46, s: ['M0 0 L0 100 L46 100'] },
  O: { w: 66, s: ['M33 0 C-6 0 -6 100 33 100 C72 100 72 0 33 0'] },
  C: { w: 58, s: ['M58 18 C47 -5 0 -8 0 50 C0 108 47 106 58 82'] },
  K: { w: 56, s: ['M0 0 L0 100', 'M56 0 L2 58', 'M20 38 L58 100'] },
  H: { w: 56, s: ['M0 0 L0 100', 'M56 0 L56 100', 'M0 50 L56 50'] },
  A: { w: 64, s: ['M0 100 L32 0 L64 100', 'M14 62 L50 62'] },
  I: { w: 22, s: ['M11 0 L11 100', 'M0 0 L22 0', 'M0 100 L22 100'] },
  N: { w: 56, s: ['M0 100 L0 0 L56 100 L56 0'] }
};
/* returns {parts, shadow, width}; letters laid out LTR (English) centred on cx */
function letterWord(parent, word, cx, cy, h, o = {}) {
  const k = h / 100, gap = 20;
  let W = 0;
  for (const ch of word) W += GLYPHS[ch].w + gap;
  W -= gap;
  let x = cx - W * k / 2;
  const parts = [], shadow = [];
  const sh = o.shadow ?? 7;
  for (const ch of word) {
    const g = GLYPHS[ch], rot = rr(-5, 5), dy = rr(-5, 5) * k;
    const lg = E('g', { transform: `translate(${r1(x)} ${r1(cy - h / 2 + dy)}) rotate(${r1(rot)} ${r1(g.w * k / 2)} ${r1(h / 2)}) scale(${r3(k)})` }, parent);
    const strokes = [];
    for (const d of g.s) {
      if (o.shadowColor) shadow.push(part(lg, d, { sw: (o.sw || 14) / k, stroke: o.shadowColor, list: null }));
      strokes.push(d);
    }
    for (const d of strokes) parts.push(part(lg, d, { sw: (o.sw || 14) / k, stroke: o.color || C.ink }));
    if (o.shadowColor) shadow.slice(-g.s.length).forEach(p => p.g.setAttribute('transform', `translate(${sh / k} ${sh / k})`));
    x += (g.w + gap) * k;
  }
  return { parts, shadow, width: W * k };
}

/* hand-drawn arrow: body path + 2 head strokes at the end */
function arrowParts(parent, pts, o = {}) {
  const d = smooth(pts, false);
  const [xa, ya] = pts[pts.length - 2], [xb, yb] = pts[pts.length - 1];
  const a = Math.atan2(yb - ya, xb - xa), L = o.head || 34;
  const h1 = `M${r1(xb + Math.cos(a + 2.55) * L)} ${r1(yb + Math.sin(a + 2.55) * L)} L${r1(xb)} ${r1(yb)} L${r1(xb + Math.cos(a - 2.55) * L)} ${r1(yb + Math.sin(a - 2.55) * L)}`;
  return [part(parent, d, { sw: o.sw || 8, stroke: o.color || C.ink }), part(parent, h1, { sw: o.sw || 8, stroke: o.color || C.ink })];
}

/* a tape strip (semi-transparent masking tape with torn ends) */
function tape(parent, x, y, w, rot, o = {}) {
  const h = o.h || 46;
  const g = E('g', { transform: `translate(${x} ${y}) rotate(${rot})` }, parent);
  let d = `M${-w / 2} ${-h / 2} L${w / 2} ${-h / 2}`;
  for (let i = 1; i <= 6; i++) d += ` L${r1(w / 2 + (i % 2 ? 5 : -3))} ${r1(-h / 2 + i * h / 6)}`;
  d += ` L${-w / 2} ${h / 2}`;
  for (let i = 5; i >= 1; i--) d += ` L${r1(-w / 2 + (i % 2 ? -5 : 3))} ${r1(-h / 2 + i * h / 6)}`;
  d += ' Z';
  E('path', { d, fill: o.color || '#EADBB8', 'fill-opacity': 0.78, stroke: '#CDB98F', 'stroke-width': 1.5, 'stroke-opacity': 0.6 }, g);
  E('path', { d: `M${-w / 2 + 8} ${-h / 2 + 8} L${w / 2 - 8} ${-h / 2 + 8}`, stroke: '#fff', 'stroke-opacity': 0.35, 'stroke-width': 4 }, g);
  return g;
}
/* a coffee ring stain */
function coffeeRing(parent, x, y, r, o = {}) {
  const g = E('g', { opacity: o.op ?? 0.32 }, parent);
  E('path', { d: wob(x, y, r, r * 0.97, { over: 0.04, w: 0.015, n: 22 }), fill: 'none', stroke: '#B07A3E', 'stroke-width': 7, 'stroke-opacity': 0.55 }, g);
  E('path', { d: wob(x + 3, y + 2, r - 7, r * 0.95 - 7, { over: -0.2, w: 0.02, n: 18 }), fill: 'none', stroke: '#B07A3E', 'stroke-width': 3, 'stroke-opacity': 0.4 }, g);
  E('circle', { cx: x + 2, cy: y, r: r - 4, fill: '#C89052', 'fill-opacity': 0.08 }, g);
  E('circle', { cx: x + r * 0.95, cy: y - r * 0.5, r: 6, fill: '#B07A3E', 'fill-opacity': 0.35 }, g);
  return g;
}
