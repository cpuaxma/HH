/* =====================================================================
   HOT PEPPER MEDIA — "ARE YOU INVISIBLE?"  (30s, 1080x1920, 30fps)
   Pop-art ad. Everything is drawn in code; every sound is synthesized.
   The picture is a pure function of time t (renderFrame(t)) and the
   soundtrack is scheduled from the same CONFIG.t timeline.
   ===================================================================== */

/* ============================== CONFIG ============================== */
const CONFIG = {
  width: 1080, height: 1920, fps: 30, duration: 30,

  brand: {
    wordmark: ['HOT PEPPER', 'MEDIA'],
    tagline: 'Marketing with a kick.',
    cta: "Stop being invisible. Let's talk.",
  },
  contact: {
    phone: '+961 81 899 896',
    email: 'joekaoun@gmail.com',
    services: 'Brand Strategy • Social Media • Paid Ads',
  },

  text: {
    bam: 'BAM!',
    title: ['ARE', 'YOU', 'INVISIBLE?'],
    caption: ['MAIN STREET.', '9:00 AM.'],
    sign: ["WE'RE", 'OPEN!!!'],
    shop: "SAL'S SHOP",
    ghostBubble: '...',
    pfft: 'PFFT.',
    counterLabel: 'CUSTOMERS TODAY:',
    help: 'HELP!!!',
    kapow: 'KA-POW!',
    relax: ['RELAX.', 'WE GOT THE HEAT.'],
    kaching: 'KA-CHING!',
    badges: [
      { lines: ['BRAND', 'STRATEGY'], icon: 'target' },
      { lines: ['SOCIAL', 'MEDIA'], icon: 'social' },
      { lines: ['PAID', 'ADS'], icon: 'megaphone' },
    ],
    ding: 'DING!',
    payoff: ['FROM GHOST', 'TO HOTTEST', 'SPOT IN TOWN.'],
    billboards: ["SAL'S!", '★★★★★'],
  },

  counter: { start: 0, glitch: -1, final: 1284 },

  colors: {
    ink: '#111111', red: '#FF2D2D', yellow: '#FFD60A', cyan: '#00B8F0', magenta: '#FF2E93',
    cream: '#FFF4D6', white: '#FFFFFF',
    // supporting tones (skin, stem, money, wood, asphalt)
    skin: '#FFD3B0', skin2: '#E2A273', skin3: '#A8683F', green: '#2BBF4B', money: '#8CDB6E',
    wood: '#C98B3A', asphalt: '#34304A',
  },
  grey: { bg: '#E2DBC6', light: '#BDBDBD', mid: '#8C8C8C', dark: '#5A5A5A' },

  // Font stack: first installed family wins. If none is found a bold sans is used.
  fonts: ['Impact', 'Haettenschweiler', 'Anton', 'Bebas Neue', 'Arial Black', 'Franklin Gothic Heavy'],
  safe: 80,

  /* ---- Master timeline (seconds). Visuals AND sound effects read these. ---- */
  t: {
    scratch: 0.0, bam: 0.3, split: 1.05, words: [1.15, 1.4, 1.7], hookOut: 2.75, pain: 3.0,
    caption: 3.1, captionOut: 4.55, counterIn: 3.25,
    waveStart: 3.2, waveEnd: 4.0, waveHz: 2.2,
    ghost: 4.0, ghostDots: 4.4, ghostEnd: 5.2,
    tumbleweed: 5.3, cricket: 5.5, deadpan: 5.9, cricketEnd: 6.6,
    pigeonIn: 6.72, pigeonLand: 7.0, pigeonLook: 7.2, pfft: 7.75, pigeonOff: 8.15, wide: 8.7,
    glitch: 9.0, jawDrop: 9.45,
    help: 10.0, kapow: 11.0, skidEnd: 11.55, glint: 11.7, relax: 12.0, relaxOut: 13.05,
    snap: 13.0, burst: 13.5, pops: [14.0, 14.2, 14.4, 14.6, 14.8], popsOut: 15.9,
    heads: 15.0, stampede: 16.0, squish: 16.5,
    counterFlip: 17.5, counterSpinEnd: 18.8,
    badges: [19.0, 20.1, 21.2], badgesOut: 22.6,
    salPop: 23.0, wink: 23.7, pigeonBack: 24.1, pigeonDing: 24.9, pigeonLeave: 25.2,
    payoff: [25.2, 25.45, 25.7],
    endCard: 27.0, logo: 27.8, tagline: 28.0, cta: 28.25, contacts: [28.4, 28.5, 28.6], hold: 28.5,
    crowdGap: 1.2, crowdBack: 7.4, crowdHappy: 22.7,
  },

  fx: { ink: 1.5, inkFps: 12, grain: 0.22, outline: 7, shake: 1 },

  audio: {
    sampleRate: 48000, targetLUFS: -14, ceilingDb: -2.0,
    // per-effect trims in dB (0 = as designed)
    trim: { scratch: 0, boom: 0, impact: 0, whoosh: 0, pop: 0, boing: 0, squish: 0, kaching: 0, coins: 0,
      snap: 0, ghost: 0, cricket: 0, trombone: 0, screech: 0, rumble: 0, sizzle: 0, ding: 0, squeak: 0,
      flap: 0, pfft: 0, tick: 0, thump: 0, ting: 0, glitch: 0, clonk: 0, crash: 0, rustle: 0, poof: 0, riser: 0, coo: 0, scuffle: 0, honk: 0 },
  },
};

/* ============================== UTILS ============================== */
const W = CONFIG.width, H = CONFIG.height, TAU = Math.PI * 2;
const T = CONFIG.t;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOutCubic = k => 1 - Math.pow(1 - k, 3);
const eInCubic = k => k * k * k;
const eInQuad = k => k * k;
const eInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eOutBack = (k, s = 1.70158) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const eInBack = (k, s = 1.70158) => (s + 1) * k * k * k - s * k * k;
const frac = x => x - Math.floor(x);
function hash(n) {
  n = (Math.floor(n) | 0) ^ 0x9e3779b9;
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
const rnd = (i, s = 0) => hash(i * 7919 + s * 104729 + 13);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Pop-in: 0 -> 1.25 -> 1 with damped overshoot
function slam(dt, peak = 1.25) {
  if (dt <= 0) return 0;
  if (dt < 0.09) return eOutCubic(dt / 0.09) * peak;
  const u = dt - 0.09;
  return 1 + (peak - 1) * Math.exp(-u * 10) * Math.cos(u * 24);
}
// Visible scale of an element that slams in at a and pops out (with a little anticipation) at b
function life(t, a, b, dur = 0.18) {
  if (t < a) return 0;
  const s = slam(t - a);
  if (b === undefined || t < b) return s;
  const k = (t - b) / dur; if (k >= 1) return 0;
  return s * (1 - eInBack(k, 2.2));
}
function wob(dt, amp = 0.12) { return dt <= 0 ? 0 : amp * Math.exp(-dt * 7) * Math.sin(dt * 28); }
function squash(dt, amt = 0.25) { if (dt <= 0) return [1, 1]; const v = amt * Math.exp(-dt * 9) * Math.sin(dt * 30 + 0.7); return [1 + v, 1 - v]; }
function fmtNum(n) { const s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (n < 0 ? '-' : '') + s; }

/* ============================ CANVAS ============================ */
let canvas, ctx, mainCtx, curT = 0;
const OL = CONFIG.fx.outline;
function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
let layerC, maskC, ghostC;

/* ---- font detection ---- */
let FONT = { family: 'sans-serif', weight: 'bold', condense: 0.88 };
function detectFont() {
  const c = makeCanvas(10, 10).getContext('2d');
  const probe = 'WWMMIIllOO@@ 0123';
  for (const fam of ['monospace', 'serif']) { /* warm */ c.font = `40px ${fam}`; c.measureText(probe); }
  for (const f of CONFIG.fonts) {
    let found = false;
    for (const base of ['monospace', 'serif']) {
      c.font = `40px ${base}`; const w0 = c.measureText(probe).width;
      c.font = `40px "${f}", ${base}`; const w1 = c.measureText(probe).width;
      if (Math.abs(w1 - w0) > 0.5) found = true;
    }
    if (found) { FONT = { family: `"${f}"`, weight: 'normal', condense: /Arial Black|Franklin/.test(f) ? 0.9 : 1 }; return FONT; }
  }
  FONT = { family: '"Arial Narrow", "Liberation Sans", "Helvetica Neue", Arial, sans-serif', weight: 'bold', condense: 0.86 };
  return FONT;
}
const fontStr = size => `${FONT.weight} ${Math.round(size)}px ${FONT.family}`;
function textW(str, size) { ctx.font = fontStr(size); return ctx.measureText(str).width * FONT.condense; }
function fit(str, size, maxW) { if (!maxW) return size; const w = textW(str, size); return w > maxW ? size * maxW / w : size; }

/* ---- ink wobble: outlines jitter 1-2px at 12fps ---- */
let inkStep = 0, inkN = 0;
function ink() {
  inkN++;
  const a = CONFIG.fx.ink;
  return [(hash(inkStep * 977 + inkN * 131) - 0.5) * 2 * a, (hash(inkStep * 613 + inkN * 71 + 7) - 0.5) * 2 * a];
}

/* ---- palettes ---- */
const COLOR = Object.assign({ name: 'color', sky: CONFIG.colors.cyan, skyDot: '#FFFFFF', paper: CONFIG.colors.cream, dot: CONFIG.colors.red, glass: '#7FDBFF', screen: '#E9FBFF' }, CONFIG.colors);
const G = CONFIG.grey;
const GREY = {
  name: 'grey', ink: '#111111', red: G.mid, yellow: G.light, cyan: G.light, magenta: G.dark, cream: G.bg, white: '#E9E4D6',
  skin: G.light, skin2: G.light, skin3: G.mid, green: G.mid, money: G.light, wood: G.mid, asphalt: G.dark,
  sky: G.bg, skyDot: G.light, paper: G.bg, dot: G.mid, glass: '#CFCFCF', screen: '#F2F2F2',
};
let C = GREY;
const INK = '#111111';

/* ---- patterns & cached textures ---- */
const patCache = new Map();
function dotPat(color, sp = 14, r = 3.2) {
  const key = (ctx.canvas.__id || (ctx.canvas.__id = Math.random())) + color + sp + r;
  if (patCache.has(key)) return patCache.get(key);
  const c = makeCanvas(sp * 2, sp * 2); const g = c.getContext('2d');
  g.fillStyle = color;
  for (const [x, y] of [[sp * 0.5, sp * 0.5], [sp * 1.5, sp * 1.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  const p = ctx.createPattern(c, 'repeat'); patCache.set(key, p); return p;
}
const texCache = {};
function skyTex(pal) {
  if (texCache['sky' + pal.name]) return texCache['sky' + pal.name];
  const c = makeCanvas(W + 400, 1500); const g = c.getContext('2d');
  g.fillStyle = pal.sky; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = pal.skyDot; g.globalAlpha = pal.name === 'color' ? 0.55 : 0.6;
  const sp = 26;
  for (let y = 0, row = 0; y < c.height; y += sp * 0.866, row++) {
    const r = clamp((y - 80) / 1100) * 9 + 0.6;
    for (let x = (row % 2) * sp / 2; x < c.width; x += sp) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  return (texCache['sky' + pal.name] = c);
}
function grainTex() {
  if (texCache.grain) return texCache.grain;
  const c = makeCanvas(560, 990); const g = c.getContext('2d');
  const img = g.createImageData(c.width, c.height); const r = mulberry32(42);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 255 - Math.pow(r(), 4) * 120 - r() * 18;
    img.data[i] = v; img.data[i + 1] = v * 0.985; img.data[i + 2] = v * 0.95; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return (texCache.grain = c);
}

/* ============================ PRIMITIVES ============================ */
function E(x, y, rx, ry, rot = 0) { ctx.moveTo(x + Math.abs(rx) * Math.cos(rot), y + Math.abs(rx) * Math.sin(rot)); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); }
function circ(x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, Math.abs(r), 0, TAU); }
function RR(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function poly(pts) { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
// fill + jittered thick ink outline
function paint(fill, path, lw = OL, stroke = INK) {
  ctx.beginPath(); path();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0) {
    const [jx, jy] = ink();
    ctx.save(); ctx.translate(jx, jy); ctx.beginPath(); path();
    ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
}
// union outline: one merged ink edge around overlapping shapes (clouds, puffs)
function paintU(fill, path, lw = OL) {
  const [jx, jy] = ink();
  ctx.save(); ctx.translate(jx, jy); ctx.beginPath(); path(); ctx.lineWidth = lw * 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill();
}
function fillOnly(fill, path, alpha = 1) { ctx.save(); ctx.globalAlpha *= alpha; ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
// Ben-Day shading inside a clip path
function shade(clipPath, area, color = INK, sp = 12, r = 3, alpha = 0.35) {
  ctx.save(); ctx.beginPath(); clipPath(); ctx.clip();
  ctx.globalAlpha *= alpha; ctx.beginPath(); area(); ctx.fillStyle = dotPat(color, sp, r); ctx.fill(); ctx.restore();
}
// thick limb: ink tube + colored tube (quadratic through control)
function limb(x1, y1, cx, cy, x2, y2, w, color) {
  const path = () => { ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const [jx, jy] = ink();
  ctx.save(); ctx.translate(jx, jy); ctx.beginPath(); path(); ctx.strokeStyle = INK; ctx.lineWidth = w + OL * 2; ctx.stroke(); ctx.restore();
  ctx.beginPath(); path(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
function burstPath(r1, r2, n, seed = 1, rot = 0) {
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * Math.PI / n + (rnd(i, seed) - 0.5) * 0.18;
    const r = i % 2 === 0 ? r1 * (0.86 + 0.28 * rnd(i, seed + 3)) : r2 * (0.9 + 0.18 * rnd(i, seed + 5));
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function heartPath(x, y, s) {
  ctx.moveTo(x, y + 0.75 * s);
  ctx.bezierCurveTo(x - 1.25 * s, y - 0.1 * s, x - 0.6 * s, y - 1.0 * s, x, y - 0.38 * s);
  ctx.bezierCurveTo(x + 0.6 * s, y - 1.0 * s, x + 1.25 * s, y - 0.1 * s, x, y + 0.75 * s);
  ctx.closePath();
}
function starPath(x, y, r1, r2, n = 5, rot = -Math.PI / 2) {
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
}
function sparkle(x, y, s, alpha = 1, color = '#FFFFFF') {
  if (s <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  paint(color, () => { ctx.moveTo(0, -40); ctx.quadraticCurveTo(4, -4, 40, 0); ctx.quadraticCurveTo(4, 4, 0, 40); ctx.quadraticCurveTo(-4, 4, -40, 0); ctx.quadraticCurveTo(-4, -4, 0, -40); ctx.closePath(); }, 4);
  ctx.restore();
}

/* ---- comic text ---- */
// opts: fill, stroke, lw, shadow, sh, maxW, align, alpha, rot, sx, sy, noStroke
function txt(str, x, y, size, o = {}) {
  const f = fit(str, size, o.maxW);
  ctx.save(); ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.sx || 1) * FONT.condense, o.sy || 1);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.font = fontStr(f); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  const lw = o.lw !== undefined ? o.lw : Math.max(6, f * 0.12);
  if (o.shadow) {
    const sh = o.sh || clamp(f * 0.055, 6, 12);
    ctx.save(); ctx.translate(sh / FONT.condense, sh);
    ctx.fillStyle = o.shadow; ctx.strokeStyle = o.shadow; ctx.lineWidth = lw;
    ctx.strokeText(str, 0, 0); ctx.fillText(str, 0, 0); ctx.restore();
  }
  if (!o.noStroke) {
    const [jx, jy] = ink();
    ctx.save(); ctx.translate(jx, jy); ctx.strokeStyle = o.stroke || INK; ctx.lineWidth = lw; ctx.strokeText(str, 0, 0); ctx.restore();
  }
  if (o.fillAlpha !== undefined) ctx.globalAlpha *= o.fillAlpha;
  ctx.fillStyle = o.fill || '#FFFFFF'; ctx.fillText(str, 0, 0);
  ctx.restore();
  return f;
}
// letter-by-letter shaking text
function txtShake(str, x, y, size, amp, seed, o = {}) {
  const f = fit(str, size, o.maxW);
  const total = textW(str, f);
  let cx = x - total / 2;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]; const w = textW(ch, f);
    const k = Math.floor(curT * 24);
    const dx = (hash(k * 31 + i * 7 + seed) - 0.5) * amp * 2, dy = (hash(k * 17 + i * 13 + seed) - 0.5) * amp * 2;
    txt(ch, cx + w / 2 + dx, y + dy, f, Object.assign({}, o, { maxW: 0, rot: (hash(k + i * 3 + seed) - 0.5) * 0.25 }));
    cx += w;
  }
}

/* ---- speech bubble (world or screen space) ---- */
function bubble(cx, cy, w, h, tx, ty, sc, lines, o = {}) {
  if (sc <= 0.01) return;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.rot || 0); ctx.scale(sc, sc);
  const ltx = tx - cx, lty = ty - cy;
  const ang = Math.atan2(lty, ltx); const bw = Math.min(w, h) * 0.16;
  const tail = () => {
    const bx = Math.cos(ang) * w * 0.3, by = Math.sin(ang) * h * 0.3;
    const px = -Math.sin(ang) * bw, py = Math.cos(ang) * bw;
    ctx.moveTo(bx + px, by + py); ctx.quadraticCurveTo((bx + ltx) / 2 + px * 0.2, (by + lty) / 2, ltx, lty);
    ctx.quadraticCurveTo((bx + ltx) / 2 - px * 0.6, (by + lty) / 2 - py * 0.6, bx - px, by - py); ctx.closePath();
  };
  const body = o.shout
    ? () => { const n = 22; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n; const k = i % 2 ? 1 : 1.14 + 0.06 * rnd(i, 3); const x = Math.cos(a) * w / 2 * k, y = Math.sin(a) * h / 2 * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); }
    : () => E(0, 0, w / 2, h / 2);
  const fill = o.fill || '#FFFFFF';
  // stroke both, then fill both: merged outline
  paint(null, tail, OL + 1); paint(null, body, OL + 1);
  fillOnly(fill, tail); fillOnly(fill, body);
  if (o.dots) shade(body, () => ctx.rect(-w, h * 0.05, w * 2, h), o.dots, 12, 2.6, 0.35);
  const n = lines.length; const lh = o.size * 1.05;
  lines.forEach((ln, i) => {
    const y = (i - (n - 1) / 2) * lh;
    if (o.shake) txtShake(ln, 0, y, o.size, o.shake, i * 11, { fill: o.color || INK, lw: 0, noStroke: true, maxW: w * 0.78 });
    else txt(ln, 0, y, o.size, { fill: o.color || INK, noStroke: true, maxW: w * 0.78 });
  });
  ctx.restore();
}

/* ---- comic FX ---- */
function speedLinesRadial(cx, cy, rIn, alpha = 1, n = 44, seed = 1) {
  if (alpha <= 0) return;
  const k = Math.floor(curT * 12);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = INK; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (hash(k * 13 + i + seed) - 0.5) * 0.12;
    const w = 0.012 + hash(k * 7 + i * 3 + seed) * 0.02;
    const r0 = rIn * (0.85 + hash(k + i * 5 + seed) * 0.5), r1 = 2200;
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
    ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1); ctx.closePath();
  }
  ctx.fill(); ctx.restore();
}
function speedLinesH(y0, y1, alpha, dir = 1, seed = 2, color = INK) {
  if (alpha <= 0) return;
  const k = Math.floor(curT * 15);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const y = lerp(y0, y1, hash(k * 11 + i * 3 + seed)); const len = 120 + hash(k + i * 7 + seed) * 380;
    const x = hash(k * 5 + i + seed) * (W + 300) - 150; const th = 3 + hash(i * 9 + k) * 7;
    ctx.moveTo(x, y); ctx.lineTo(x + len * dir, y - th / 2); ctx.lineTo(x + len * dir, y + th / 2); ctx.closePath();
  }
  ctx.fill(); ctx.restore();
}
function dustPuff(x, y, r, k, color) { // k 0..1 life
  if (k <= 0 || k >= 1) return;
  const s = eOutCubic(k) * r, a = 1 - eInQuad(k);
  ctx.save(); ctx.globalAlpha *= a;
  paintU(color || C.cream, () => { circ(x, y, s); circ(x + s * 0.7, y + s * 0.2, s * 0.7); circ(x - s * 0.7, y + s * 0.25, s * 0.65); }, 5);
  ctx.restore();
}
function panelBorder(inset, lw = 14) {
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = lw; const [jx, jy] = ink();
  ctx.strokeRect(inset + jx, inset + jy, W - inset * 2, H - inset * 2);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(0, inset * 2 - lw); ctx.strokeRect(inset / 2 - lw / 2, inset / 2 - lw / 2, W - inset + lw, H - inset + lw);
  ctx.restore();
}

/* ============================ CAMERA / SHAKE ============================ */
// [time, centerX, centerY, zoom, duration, ease]   (world point at screen centre)
const CAM_KEYS = [
  [0, 470, 1150, 0.9, 0, 'io'],
  [T.hookOut, 540, 960, 1, 0.35, 'io'],
  [T.ghost, 400, 1080, 1.3, 0.14, 'snap'],
  [T.ghostEnd + 0.1, 540, 960, 1, 0.2, 'io'],
  [T.deadpan, 385, 1050, 2.2, 0.12, 'snap'],
  [T.wide, 540, 960, 1, 0.16, 'snap'],
  [T.jawDrop, 385, 1060, 1.6, 0.1, 'snap'],
  [T.help, 420, 1060, 1.35, 0.12, 'snap'],
  [T.kapow - 0.05, 620, 980, 1.0, 0.1, 'snap'],
  [T.relax, 600, 1040, 1.1, 0.6, 'io'],
  [T.snap, 560, 980, 0.97, 0.35, 'io'],
  [T.heads, 540, 960, 1.08, 0.08, 'snap'],
  [T.stampede, 540, 975, 1.0, 0.15, 'io'],
  [T.salPop, 430, 1130, 1.25, 0.15, 'snap'],
];
function getCam(t) {
  let v = { cx: CAM_KEYS[0][1], cy: CAM_KEYS[0][2], z: CAM_KEYS[0][3] };
  for (let i = 1; i < CAM_KEYS.length; i++) {
    const [kt, cx, cy, z, d, ease] = CAM_KEYS[i];
    if (t < kt) break;
    const p = seg(t, kt, kt + d);
    const e = ease === 'snap' ? eOutBack(p, 1.3) : eInOut(p);
    v = { cx: lerp(v.cx, cx, e), cy: lerp(v.cy, cy, e), z: lerp(v.z, z, e) };
  }
  // slow drift for parallax in long wide stretches
  const drift = Math.sin(t * 0.75) * 34 * (seg(t, 3, 3.6) - seg(t, 26.5, 27));
  v.cx += drift;
  v.z *= 1 + 0.012 * Math.sin(t * 1.3); // tiny breathing so the frame is never dead
  // hook: world sits in the lower comic panel
  const hk = eInOut(seg(t, T.hookOut, T.hookOut + 0.35));
  v.sx = 540; v.sy = lerp(1350, 960, hk);
  return v;
}
function applyLayer(cam, f) {
  ctx.translate(cam.sx, cam.sy);
  const z = f < 1 ? 1 + (cam.z - 1) * f : cam.z;
  ctx.scale(z, z);
  const cx = 540 + (cam.cx - 540) * f;
  const cy = f < 1 ? 960 + (cam.cy - 960) * f : cam.cy;
  ctx.translate(-cx, -cy);
}
function worldToScreen(cam, x, y) { return [(x - cam.cx) * cam.z + cam.sx, (y - cam.cy) * cam.z + cam.sy]; }

const SHAKES = [ // time, amplitude(px), decay
  [T.bam, 42, 7], [T.words[0], 14, 10], [T.words[1], 16, 10], [T.words[2], 26, 8], [T.counterIn, 6, 12],
  [T.ghost, 8, 10], [T.deadpan, 6, 12], [T.glitch, 14, 9], [T.jawDrop, 14, 9], [T.kapow, 46, 6], [T.skidEnd, 12, 10],
  [T.relax, 12, 10], [T.snap, 6, 14], [T.burst, 32, 6], [T.heads, 12, 10], [T.squish, 26, 8], [T.counterSpinEnd, 18, 8],
  [T.badges[0], 20, 9], [T.badges[1], 20, 9], [T.badges[2], 20, 9], [T.salPop, 20, 9], [T.pigeonDing, 6, 12],
  [T.payoff[0], 8, 12], [T.payoff[1], 8, 12], [T.payoff[2], 10, 12], [T.logo, 22, 8], [T.tagline, 10, 12],
];
function getShake(t) {
  let x = 0, y = 0, r = 0;
  SHAKES.forEach(([st, a, d], i) => {
    const dt = t - st; if (dt < 0 || dt > 1.2) return;
    const k = a * Math.exp(-dt * d);
    x += k * Math.sin(dt * 71 + i * 1.7); y += k * Math.cos(dt * 63 + i * 2.3); r += k * 0.0006 * Math.sin(dt * 47 + i);
  });
  // continuous rumbles: panic + stampede
  const rum = (seg(t, T.help, T.help + 0.1) - seg(t, T.kapow - 0.1, T.kapow)) * 5 + (seg(t, T.stampede, T.stampede + 0.2) - seg(t, T.stampede + 1.2, T.stampede + 1.4)) * 11;
  if (rum > 0) { x += rum * Math.sin(t * 93); y += rum * Math.cos(t * 81); }
  const s = CONFIG.fx.shake; return [x * s, y * s, r * s];
}

/* ============================ ENVIRONMENT ============================ */
const FAR_BLDG = (() => {
  const out = []; let x = -340, i = 0;
  const cols = ['magenta', 'yellow', 'red', 'cyan', 'white'];
  while (x < W + 360) {
    const w = 120 + rnd(i, 4) * 110; const top = 170 + rnd(i, 5) * 260;
    out.push({ x, w, top, col: cols[i % cols.length], win: rnd(i, 6) > 0.35, ant: rnd(i, 8) > 0.7 });
    x += w + 6; i++;
  }
  return out;
})();
const BILLBOARDS = [{ x: 40, y: 250, w: 300, h: 150, bi: 0, rot: -0.04 }, { x: 760, y: 220, w: 290, h: 150, bi: 1, rot: 0.04 }];

function drawSky(pal) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); // screen space (shake applied separately below)
  ctx.restore();
  const tex = skyTex(pal);
  ctx.drawImage(tex, -200, -200);
}
function drawClouds(t, pal) {
  for (let i = 0; i < 3; i++) {
    const x = ((i * 430 + t * (18 + i * 9)) % (W + 500)) - 250, y = 120 + i * 140;
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + i * 0.15, 1 + i * 0.15);
    paintU(pal.name === 'color' ? '#FFFFFF' : '#ECE6D6', () => { circ(0, 0, 46); circ(50, -16, 56); circ(105, 0, 44); RR(-40, 0, 180, 44, 22); }, 6);
    ctx.restore();
  }
}
function drawFar(t, pal, colorK) {
  FAR_BLDG.forEach((b, i) => {
    const col = pal[b.col] || pal.white;
    paint(col, () => ctx.rect(b.x, b.top, b.w, 1100 - b.top), 6);
    shade(() => ctx.rect(b.x, b.top, b.w, 1100 - b.top), () => ctx.rect(b.x + b.w * 0.62, b.top, b.w, 1100), INK, 10, 2.6, 0.28);
    if (b.win) {
      ctx.fillStyle = pal.name === 'color' ? (i % 2 ? COLOR.cream : COLOR.yellow) : '#D3CCB8';
      for (let wy = b.top + 26; wy < 1000; wy += 56) for (let wx = b.x + 16; wx < b.x + b.w - 30; wx += 40) {
        const lit = hash(i * 97 + wx * 3 + wy) > 0.45; if (!lit && pal.name === 'color') continue;
        ctx.fillRect(wx, wy, 20, 28);
      }
    }
    if (b.ant) paint(null, () => { ctx.moveTo(b.x + b.w / 2, b.top); ctx.lineTo(b.x + b.w / 2, b.top - 60); }, 5);
  });
  // billboards pop in on the skyline after the colour burst
  if (colorK) BILLBOARDS.forEach((bb, i) => {
    const t0 = T.pops[2 + i]; const s = slam(t - t0); if (s <= 0) return;
    ctx.save(); ctx.translate(bb.x + bb.w / 2, bb.y + bb.h); ctx.rotate(bb.rot + wob(t - t0, 0.2)); ctx.scale(s, s);
    paint(null, () => { ctx.moveTo(-bb.w * 0.3, 0); ctx.lineTo(-bb.w * 0.3, 140); ctx.moveTo(bb.w * 0.3, 0); ctx.lineTo(bb.w * 0.3, 140); }, 10);
    paint(i ? COLOR.magenta : COLOR.yellow, () => RR(-bb.w / 2, -bb.h, bb.w, bb.h, 10), 7);
    shade(() => RR(-bb.w / 2, -bb.h, bb.w, bb.h, 10), () => ctx.rect(-bb.w / 2, -bb.h, bb.w, bb.h), i ? COLOR.white : COLOR.red, 12, 2.4, 0.35);
    const blink = Math.floor(t * 4) % 2;
    txt(CONFIG.text.billboards[bb.bi], 0, -bb.h / 2, 74, { fill: i ? (blink ? COLOR.yellow : COLOR.white) : COLOR.red, maxW: bb.w * 0.84, lw: 8 });
    ctx.restore();
  });
}

function drawStreet(t, pal) {
  // sidewalk
  fillOnly(pal.name === 'color' ? COLOR.cream : '#D2CAB4', () => ctx.rect(-600, 1330, W + 1200, 480));
  ctx.save(); ctx.strokeStyle = pal.name === 'color' ? 'rgba(0,184,240,0.45)' : 'rgba(90,90,90,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 1400; y < 1800; y += 95) { ctx.moveTo(-600, y); ctx.lineTo(W + 600, y); }
  for (let x = -600; x < W + 600; x += 180) { ctx.moveTo(x, 1330); ctx.lineTo(x - 60, 1800); }
  ctx.stroke(); ctx.restore();
  shade(() => ctx.rect(-600, 1330, W + 1200, 480), () => ctx.rect(-600, 1330, W + 1200, 70), INK, 12, 3, 0.25);
  // curb & road
  paint(pal.name === 'color' ? COLOR.white : '#C9C2AE', () => ctx.rect(-600, 1800, W + 1200, 34), 6);
  fillOnly(pal.asphalt, () => ctx.rect(-600, 1834, W + 1200, 600));
  ctx.fillStyle = pal.name === 'color' ? COLOR.yellow : G.light;
  for (let x = -600; x < W + 600; x += 220) ctx.fillRect(x, 1900, 120, 16);
}

function drawNeighbors(t, pal) {
  // left building
  paint(pal.magenta, () => ctx.rect(-500, 260, 610, 1070), 7);
  shade(() => ctx.rect(-500, 260, 610, 1070), () => ctx.rect(-500, 260, 610, 1070), INK, 11, 2.6, 0.18);
  for (let y = 330; y < 1250; y += 210) paint(pal.name === 'color' ? COLOR.cyan : G.light, () => RR(-60, y, 120, 150, 8), 6);
  // right building (Pepper bursts through it)
  paint(pal.cyan, () => ctx.rect(970, 300, 560, 1030), 7);
  ctx.save(); ctx.strokeStyle = 'rgba(17,17,17,0.25)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let y = 330, r = 0; y < 1330; y += 36, r++) { ctx.moveTo(970, y); ctx.lineTo(1530, y); for (let x = 970 + (r % 2) * 40; x < 1530; x += 80) { ctx.moveTo(x, y); ctx.lineTo(x, y + 36); } }
  ctx.stroke(); ctx.restore();
  paint(pal.name === 'color' ? COLOR.yellow : G.light, () => RR(1010, 380, 110, 150, 8), 6);
  if (t >= T.kapow) {
    const s = clamp(slam(t - T.kapow, 1.12));
    ctx.save(); ctx.translate(1045, 1150); ctx.scale(Math.max(s, 0.001), Math.max(s, 0.001));
    paint('#1a1a1a', () => burstPath(175, 120, 11, 9), 8);
    // jagged bricks around the hole
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; paint(pal.cyan, () => { ctx.save(); ctx.translate(Math.cos(a) * 168, Math.sin(a) * 160); ctx.rotate(a); ctx.rect(-26, -14, 52, 28); ctx.restore(); }, 5); }
    ctx.restore();
  }
}

function drawShop(t, pal, colorOn) {
  const col = pal.name === 'color';
  // facade
  paint(col ? COLOR.yellow : G.light, () => ctx.rect(110, 430, 860, 900), 8);
  shade(() => ctx.rect(110, 430, 860, 900), () => ctx.rect(110, 430, 860, 900), col ? COLOR.red : INK, 13, 2.8, col ? 0.22 : 0.16);
  paint(col ? COLOR.red : G.mid, () => ctx.rect(92, 400, 896, 44), 7); // cornice
  for (let x = 120; x < 960; x += 70) paint(col ? COLOR.white : '#D4CDB9', () => ctx.rect(x, 444, 34, 22), 4);
  // sign board
  const neonOn = colorOn && (t > T.burst + 0.15) && !(t < T.burst + 1.4 && Math.floor((t - T.burst) * 9) % 3 === 0);
  paint(col ? COLOR.red : G.mid, () => RR(165, 520, 750, 170, 18), 8);
  paint(null, () => RR(185, 538, 710, 134, 12), 5, col ? COLOR.yellow : G.light);
  ctx.save();
  if (neonOn) { ctx.shadowColor = COLOR.yellow; ctx.shadowBlur = 40 + 14 * Math.sin(t * 20); }
  txt(CONFIG.text.shop, 540, 607, 118, { fill: col ? (neonOn ? '#FFF7B0' : COLOR.yellow) : '#D9D9D9', maxW: 650, lw: 10, shadow: col ? COLOR.magenta : null });
  ctx.restore();
  // awning
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    const x0 = lerp(140, 940, i / stripes), x1 = lerp(140, 940, (i + 1) / stripes);
    const b0 = lerp(110, 970, i / stripes), b1 = lerp(110, 970, (i + 1) / stripes);
    const fc = i % 2 ? (col ? COLOR.white : '#E6E0D0') : (col ? COLOR.red : G.mid);
    fillOnly(fc, () => { ctx.moveTo(x0, 712); ctx.lineTo(x1, 712); ctx.lineTo(b1, 818); ctx.arc((b0 + b1) / 2, 818, (b1 - b0) / 2, 0, Math.PI); ctx.closePath(); });
  }
  paint(null, () => { ctx.moveTo(140, 712); ctx.lineTo(940, 712); ctx.lineTo(970, 818); for (let i = stripes - 1; i >= 0; i--) { const b0 = lerp(110, 970, i / stripes), b1 = lerp(110, 970, (i + 1) / stripes); ctx.arc((b0 + b1) / 2, 818, (b1 - b0) / 2, 0, Math.PI); } ctx.closePath(); }, 8);
  shade(() => ctx.rect(110, 860, 860, 50), () => ctx.rect(110, 860, 860, 50), INK, 10, 3.2, 0.4);
  // window
  paint(col ? COLOR.white : '#D8D1BE', () => ctx.rect(150, 880, 520, 380), 8);
  paint(pal.glass, () => ctx.rect(172, 900, 476, 340), 6);
  // goods on shelves
  const goods = [COLOR.red, COLOR.magenta, COLOR.yellow, COLOR.cyan, COLOR.green, COLOR.red, COLOR.yellow];
  for (let s = 0; s < 2; s++) {
    const sy = 1040 + s * 140;
    paint(col ? COLOR.wood : G.dark, () => ctx.rect(172, sy, 476, 14), 5);
    for (let i = 0; i < 7; i++) {
      const gx = 200 + i * 66, h = 50 + rnd(i + s * 9, 3) * 50, kind = (i + s) % 3;
      const gc = col ? goods[(i + s * 3) % goods.length] : [G.light, G.mid, '#A5A5A5'][(i + s) % 3];
      const bob = colorOn ? Math.sin(t * 8 + i) * 3 : 0;
      if (kind === 0) paint(gc, () => RR(gx - 22, sy - h + bob, 44, h, 8), 5);
      else if (kind === 1) paint(gc, () => { E(gx, sy - h * 0.45 + bob, 24, h * 0.45); }, 5);
      else paint(gc, () => ctx.rect(gx - 26, sy - h * 0.8 + bob, 52, h * 0.8), 5);
    }
  }
  // glass reflections
  ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
  const rs = colorOn ? ((t * 300) % 900) - 300 : 0;
  ctx.moveTo(200 + rs, 1240); ctx.lineTo(290 + rs, 900); ctx.lineTo(330 + rs, 900); ctx.lineTo(240 + rs, 1240); ctx.closePath();
  ctx.moveTo(270 + rs, 1240); ctx.lineTo(360 + rs, 900); ctx.lineTo(375 + rs, 900); ctx.lineTo(285 + rs, 1240); ctx.closePath();
  ctx.save(); ctx.beginPath(); ctx.rect(172, 900, 476, 340); ctx.clip(); ctx.fill(); ctx.restore();
  ctx.restore();
  // door
  paint(col ? COLOR.magenta : G.dark, () => ctx.rect(705, 880, 200, 450), 8);
  paint(pal.glass, () => RR(730, 905, 150, 200, 10), 6);
  paint(col ? COLOR.yellow : G.light, () => circ(870, 1120, 13), 5);
  // "OPEN" plate
  const sw = Math.sin(t * 3) * 0.06 + (colorOn ? Math.sin(t * 14) * 0.08 * seg(t, T.burst, T.burst + 0.2) * (1 - seg(t, T.burst + 1, T.burst + 2)) : 0);
  ctx.save(); ctx.translate(805, 930); ctx.rotate(sw);
  paint(null, () => { ctx.moveTo(-30, 0); ctx.lineTo(0, -24); ctx.lineTo(30, 0); }, 4);
  paint(col ? COLOR.white : '#E6E0D0', () => RR(-62, 0, 124, 56, 8), 5);
  txt('OPEN', 0, 29, 40, { fill: col ? COLOR.red : G.dark, noStroke: true, maxW: 100 });
  ctx.restore();
  paint(col ? COLOR.yellow : G.light, () => { ctx.arc(805, 872, 16, Math.PI, 0); ctx.closePath(); }, 5); // bell
  paint(col ? COLOR.white : '#D6CFBC', () => ctx.rect(690, 1318, 230, 20), 6); // step
}

/* ============================ CHARACTERS ============================ */
const EXPR = {
  hopeful: { brow: 0.2, browY: -14, lid: 0, mouth: 'grin', eye: 1, pupil: 1 },
  deflated: { brow: 0.55, browY: 6, lid: 0.42, mouth: 'frown', eye: 1, pupil: 1, look: [0, 8] },
  deadpan: { brow: 0, browY: 10, lid: 0.55, mouth: 'flat', eye: 1, pupil: 1 },
  panicked: { brow: 0.65, browY: -24, lid: 0, mouth: 'shout', eye: 1.25, pupil: 0.55 },
  jaw: { brow: 0.5, browY: -30, lid: 0, mouth: 'jaw', eye: 1.45, pupil: 0.45 },
  amazed: { brow: 0.15, browY: -22, lid: 0, mouth: 'grin', eye: 1.2, pupil: 1.1 },
  smug: { brow: -0.35, browY: 0, lid: 0.35, mouth: 'smirk', eye: 1, pupil: 1 },
  up: { brow: 0.3, browY: -10, lid: 0.3, mouth: 'flat', eye: 1, pupil: 1, look: [6, -14] },
};

function signBoard(hx, hy, rot, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(rot); ctx.scale(sx, sy);
  paint(C.wood, () => RR(-9, -250, 18, 330, 6), 6);
  paint(C.white, () => RR(-140, -390, 300, 175, 14), 8);
  shade(() => RR(-140, -390, 300, 175, 14), () => ctx.rect(60, -390, 120, 200), INK, 10, 2.4, 0.25);
  const l = CONFIG.text.sign;
  txt(l[0], 10, -340, 58, { fill: C.red, maxW: 250, lw: 7 });
  txt(l[1], 10, -268, 76, { fill: C.red, maxW: 260, lw: 8 });
  ctx.restore();
}

function glove(x, y, rot, type = 'open', s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  paint('#FFFFFF', () => RR(-20, 18, 40, 22, 8), 5); // cuff
  if (type === 'thumb') {
    // fist with curled fingers facing camera, thumb up on the left edge (tilted outward)
    ctx.save(); ctx.translate(-20, -10); ctx.rotate(-0.45); paint('#FFFFFF', () => RR(-11, -46, 22, 48, 11), 6); ctx.restore();
    paint('#FFFFFF', () => RR(-26, -18, 58, 44, 16), 6);
    paint(null, () => { for (const y of [-6, 6, 17]) { ctx.moveTo(4, y); ctx.lineTo(30, y); } }, 4);
  } else if (type === 'snap') {
    // thumb and middle finger pinched together (OK-style) + palm
    paint('#FFFFFF', () => circ(0, 0, 27), 6);
    ctx.save(); ctx.translate(14, -18); ctx.rotate(-0.8); paint('#FFFFFF', () => RR(-9, -34, 18, 36, 9), 6); ctx.restore();
    ctx.save(); ctx.translate(-12, -20); ctx.rotate(0.9); paint('#FFFFFF', () => RR(-9, -34, 18, 36, 9), 6); ctx.restore();
    paint('#FFFFFF', () => circ(4, -44, 11), 5);
  } else if (type === 'point') {
    paint('#FFFFFF', () => circ(0, 0, 26), 6);
    paint('#FFFFFF', () => RR(10, -10, 46, 18, 9), 6);
  } else {
    paint('#FFFFFF', () => { circ(0, 0, 27); circ(-18, -24, 11); circ(0, -30, 11); circ(18, -25, 11); circ(30, -2, 10); }, 6);
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-8, 14); ctx.moveTo(8, 2); ctx.lineTo(8, 14); ctx.stroke();
  ctx.restore();
}

function sunglasses(cx, cy, w, glint = 0) {
  const lens = (s) => () => { ctx.moveTo(cx + s * 8, cy - 22); ctx.lineTo(cx + s * w * 0.5, cy - 26); ctx.quadraticCurveTo(cx + s * w * 0.52, cy + 18, cx + s * w * 0.28, cy + 22); ctx.quadraticCurveTo(cx + s * 12, cy + 22, cx + s * 8, cy - 22); ctx.closePath(); };
  paint(INK, () => { ctx.rect(cx - 12, cy - 24, 24, 10); }, 4);
  paint('#1b1b1b', lens(-1), 5); paint('#1b1b1b', lens(1), 5);
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * w * 0.18, cy - 18); ctx.lineTo(cx + s * w * 0.26, cy - 18); ctx.lineTo(cx + s * w * 0.15, cy + 12); ctx.lineTo(cx + s * w * 0.1, cy + 12); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  if (glint > 0) sparkle(cx + w * 0.38, cy - 18, glint * 1.2);
}

/* ---------- SAL ---------- */
function drawSal(o) {
  if ((o.ghost || 0) > 0.01) return drawSalGhost(o);
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1));
  salBody(o); ctx.restore();
}
function drawSalGhost(o) {
  if (!ghostC) ghostC = makeCanvas(900, 1000);
  const g = ghostC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 900, 1000);
  const prev = ctx; ctx = g; ctx.save(); ctx.translate(450, 940); salBody(Object.assign({}, o, { ghost: 0 })); ctx.restore(); ctx = prev;
  const s = o.s || 1, k = o.ghost;
  ctx.save(); ctx.globalAlpha *= 1 - 0.62 * k;
  for (let y = 0; y < 1000; y += 6) {
    const dx = Math.sin(y * 0.035 + curT * 11) * 14 * k;
    ctx.drawImage(ghostC, 0, y, 900, 6, o.x - 450 * s + dx * s, o.y - 940 * s + y * s, 900 * s, 6 * s + 0.5);
  }
  ctx.restore();
}
function salBody(o) {
  const e = EXPR[o.expr] || EXPR.hopeful;
  const t = curT;
  // floor shadow
  fillOnly(dotPat(INK, 10, 3.4), () => E(0, 2, 150, 22), 0.5);
  // legs + shoes
  paint(C.asphalt, () => { RR(-62, -150, 54, 140, 16); RR(8, -150, 54, 140, 16); }, OL);
  paint(INK, () => { E(-42, -12, 50, 22); E(42, -12, 50, 22); }, 4);
  fillOnly('#FFFFFF', () => { E(-52, -20, 14, 5); E(32, -20, 14, 5); }, 0.8);
  // back arm (screen left)
  const la = o.leftArm || 'down';
  const LS = [-100, -350];
  let L = { down: [-150, -190, -165, -300], hip: [-118, -235, -195, -300], up: [-175 + Math.sin(t * 30) * 22, -575, -200, -430], cheer: [-170, -560, -210, -420] }[la];
  limb(LS[0], LS[1], L[2], L[3], L[0], L[1], 44, C.red);
  paint(C.skin, () => circ(L[0], L[1], 27), OL);
  // torso (red shirt)
  paint(C.red, () => { ctx.moveTo(-112, -330); ctx.quadraticCurveTo(-118, -392, -55, -398); ctx.lineTo(55, -398); ctx.quadraticCurveTo(118, -392, 112, -330); ctx.lineTo(118, -170); ctx.quadraticCurveTo(110, -120, 60, -120); ctx.lineTo(-60, -120); ctx.quadraticCurveTo(-110, -120, -118, -170); ctx.closePath(); }, OL);
  shade(() => ctx.rect(-120, -400, 240, 290), () => ctx.rect(40, -400, 100, 300), INK, 10, 2.6, 0.3);
  // apron
  const apron = () => { ctx.moveTo(-62, -338); ctx.lineTo(62, -338); ctx.lineTo(70, -262); ctx.quadraticCurveTo(96, -252, 96, -220); ctx.lineTo(100, -108); ctx.lineTo(-100, -108); ctx.lineTo(-96, -220); ctx.quadraticCurveTo(-96, -252, -70, -262); ctx.closePath(); };
  paint(C.white, apron, OL);
  shade(apron, () => ctx.rect(30, -340, 90, 240), INK, 10, 2.4, 0.28);
  paint(null, () => { ctx.moveTo(-56, -338); ctx.lineTo(-38, -392); ctx.moveTo(56, -338); ctx.lineTo(38, -392); }, 6);
  paint(C.white, () => RR(-38, -215, 76, 52, 8), 5); // pocket
  paint(C.red, () => RR(14, -238, 10, 34, 4), 3); // pen
  // collar + neck
  paint(C.skin, () => RR(-30, -408, 60, 30, 10), 5);
  paint(C.white, () => { ctx.moveTo(-44, -398); ctx.lineTo(-6, -398); ctx.lineTo(-26, -372); ctx.closePath(); ctx.moveTo(44, -398); ctx.lineTo(6, -398); ctx.lineTo(26, -372); ctx.closePath(); }, 5);
  // ---- head ----
  const jaw = o.expr === 'jaw' ? (o.jawK !== undefined ? o.jawK : 1) : 0;
  const HY = -470;
  paint(C.skin, () => { circ(-100, HY + 8, 23); circ(100, HY + 8, 23); }, OL);
  const headPath = () => { ctx.moveTo(-100, HY); ctx.arc(0, HY, 100, Math.PI, 0); ctx.ellipse(0, HY, 100, 100 + jaw * 120, 0, 0, Math.PI); ctx.closePath(); };
  paint(C.skin, headPath, OL);
  shade(headPath, () => ctx.rect(30, HY - 120, 90, 360), C.dot, 9, 2.4, 0.45);
  // hair
  paint(INK, () => { E(-88, HY - 34, 20, 34, -0.3); E(88, HY - 34, 20, 34, 0.3); }, 0);
  paint(null, () => { ctx.moveTo(-40, HY - 98); ctx.quadraticCurveTo(0, HY - 120, 46, HY - 94); ctx.moveTo(-30, HY - 99); ctx.quadraticCurveTo(10, HY - 132, 30, HY - 99); }, 8);
  // cheeks
  if (C === COLOR || C.name === 'color') fillOnly(dotPat(COLOR.red, 9, 3), () => { circ(-62, HY + 42 + jaw * 30, 26); circ(62, HY + 42 + jaw * 30, 26); }, 0.7);
  // eyes
  const es = e.eye * (o.eyeScale || 1);
  const look = o.look || e.look || [0, 0];
  for (const s of [-1, 1]) {
    const ex = s * 38, ey = HY - 30;
    const closed = o.wink && s === 1 && o.wink > 0.5;
    if (closed) { paint(null, () => { ctx.moveTo(ex - 22, ey + 4); ctx.quadraticCurveTo(ex, ey - 14, ex + 22, ey + 4); }, 7); continue; }
    paint('#FFFFFF', () => E(ex, ey, 24 * es, 30 * es), 6);
    const pr = 11 * e.pupil;
    paint(INK, () => circ(ex + look[0], ey + look[1] + 2, pr), 0);
    fillOnly('#FFFFFF', () => circ(ex + look[0] + pr * 0.35, ey + look[1] - pr * 0.3, pr * 0.32));
    const lid = o.lid !== undefined ? o.lid : e.lid;
    if (lid > 0) {
      ctx.save(); ctx.beginPath(); E(ex, ey, 24 * es, 30 * es); ctx.clip();
      paint(C.skin, () => ctx.rect(ex - 40, ey - 40, 80, 10 + 60 * lid), 0);
      ctx.restore();
      paint(null, () => { ctx.moveTo(ex - 24 * es, ey - 30 + 60 * lid * es); ctx.lineTo(ex + 24 * es, ey - 30 + 60 * lid * es); }, 6);
    }
  }
  // brows
  const by = HY - 76 + e.browY;
  for (const s of [-1, 1]) {
    const bInner = -e.brow * 16 * (o.smugBrow && s === 1 ? -1.6 : 1), bOuter = e.brow * 16;
    paint(INK, () => { ctx.moveTo(s * 14, by + bInner - 6); ctx.lineTo(s * 64, by + bOuter - 8); ctx.lineTo(s * 64, by + bOuter + 8); ctx.lineTo(s * 14, by + bInner + 8); ctx.closePath(); }, 5);
  }
  // sunglasses
  if (o.glasses) sunglasses(0, HY - 30 + (o.glassesDrop || 0) * 34, 190, o.glint || 0);
  // mouth
  const my = HY + 70;
  if (e.mouth === 'grin') paint('#FFFFFF', () => { ctx.moveTo(-54, my - 10); ctx.quadraticCurveTo(0, my - 4, 54, my - 10); ctx.quadraticCurveTo(46, my + 34, 0, my + 36); ctx.quadraticCurveTo(-46, my + 34, -54, my - 10); ctx.closePath(); }, 6);
  else if (e.mouth === 'frown') paint(null, () => { ctx.moveTo(-30, my + 18); ctx.quadraticCurveTo(0, my, 30, my + 18); }, 7);
  else if (e.mouth === 'flat') paint(null, () => { ctx.moveTo(-26, my + 8); ctx.lineTo(26, my + 8); }, 7);
  else if (e.mouth === 'smirk') paint('#FFFFFF', () => { ctx.moveTo(-34, my + 6); ctx.quadraticCurveTo(10, my + 18, 46, my - 10); ctx.quadraticCurveTo(30, my + 24, -34, my + 6); ctx.closePath(); }, 6);
  else if (e.mouth === 'shout') {
    const op = 0.8 + 0.2 * Math.sin(t * 40);
    paint(INK, () => RR(-40, my - 10, 80, 60 * op, 22), 5);
    fillOnly(C.red, () => E(0, my + 34 * op, 24, 12));
    fillOnly('#FFFFFF', () => ctx.rect(-28, my - 8, 56, 10));
  } else if (e.mouth === 'jaw') {
    paint(INK, () => E(0, my + 20 + jaw * 60, 42 + jaw * 10, 26 + jaw * 80), 5);
    fillOnly(C.red, () => E(0, my + 30 + jaw * 120, 26, 14 + jaw * 10));
  }
  // nose + mustache
  paint(C.skin, () => E(0, HY + 10, 28, 24), 6);
  fillOnly(dotPat(C.dot, 7, 2), () => E(6, HY + 14, 20, 16), 0.6);
  const mus = () => { for (const s of [1, -1]) { ctx.moveTo(0, HY + 22); ctx.bezierCurveTo(s * 25, HY + 4, s * 72, HY + 4, s * 92, HY + 28); ctx.bezierCurveTo(s * 104, HY + 40, s * 114, HY + 26, s * 112, HY + 10); ctx.bezierCurveTo(s * 124, HY + 44, s * 96, HY + 64, s * 60, HY + 58); ctx.bezierCurveTo(s * 34, HY + 56, s * 14, HY + 50, 0, HY + 50); ctx.closePath(); } };
  paint(INK, mus, 4);
  fillOnly('rgba(255,255,255,0.35)', () => { E(-46, HY + 30, 18, 5, -0.2); E(46, HY + 30, 18, 5, 0.2); });
  // sweat drops
  if (o.sweat > 0) for (let i = 0; i < 7; i++) {
    const k = frac(t * 2.3 + i * 0.37); const side = i % 2 ? 1 : -1;
    const dx = side * (90 + 230 * k), dy = HY - 70 - 160 * k + 340 * k * k;
    const ang = Math.atan2(-160 + 680 * k, side * 230);
    ctx.save(); ctx.globalAlpha *= o.sweat * (1 - k * 0.6); ctx.translate(dx, dy); ctx.rotate(ang - Math.PI / 2);
    paint(C.name === 'color' ? COLOR.cyan : '#FFFFFF', () => { ctx.moveTo(0, -24); ctx.quadraticCurveTo(15, 4, 0, 12); ctx.quadraticCurveTo(-15, 4, 0, -24); ctx.closePath(); }, 4);
    ctx.restore();
  }
  // front arm (screen right): sign, cash, up
  const RS = [100, -350];
  const ra = o.rightArm || 'sign';
  if (ra === 'sign') {
    const wave = o.wave || 0; const bounce = o.bounce || 0;
    const hx = 185 + wave * 40, hy = -360 - bounce;
    signBoard(hx + 10, hy + 30, wave * 0.55 + (o.signTilt || 0), 1 + (o.signSq || 0), 1 - (o.signSq || 0));
    limb(RS[0], RS[1], 200, -270, hx, hy, 44, C.red);
    paint(C.skin, () => circ(hx, hy, 28), OL);
  } else if (ra === 'up') {
    const hx = 175 - Math.sin(t * 30) * 22, hy = -575;
    limb(RS[0], RS[1], 200, -430, hx, hy, 44, C.red);
    paint(C.skin, () => circ(hx, hy, 28), OL);
  } else if (ra === 'cash') {
    const hx = 175, hy = -380 + Math.sin(t * 6) * 6;
    for (let i = 0; i < 5; i++) {
      const a = -0.75 + i * 0.37 + Math.sin(t * 8 + i) * 0.04;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(a);
      paint(C.money, () => RR(-32, -150, 64, 140, 6), 5);
      paint(null, () => RR(-22, -138, 44, 116, 4), 3, C.green);
      txt('$', 0, -82, 56, { fill: C.green, noStroke: true });
      ctx.restore();
    }
    limb(RS[0], RS[1], 210, -280, hx, hy, 44, C.red);
    paint(C.skin, () => circ(hx, hy, 28), OL);
  } else {
    limb(RS[0], RS[1], 165, -300, 150, -190, 44, C.red);
    paint(C.skin, () => circ(150, -190, 27), OL);
  }
}

/* ---------- PEPPER (always in colour) ---------- */
function pepperBodyPath() {
  ctx.moveTo(-100, -395);
  ctx.bezierCurveTo(-128, -270, -104, -150, -44, -112);
  ctx.bezierCurveTo(-4, -88, 42, -96, 70, -70);
  ctx.bezierCurveTo(86, -56, 74, -42, 60, -54);
  ctx.bezierCurveTo(46, -70, 96, -130, 106, -220);
  ctx.bezierCurveTo(116, -300, 112, -360, 100, -395);
  ctx.bezierCurveTo(64, -432, -64, -432, -100, -395);
  ctx.closePath();
}
function drawPepperIcon(face = true, glint = 0) {
  const prevC = C; C = COLOR;
  paint(COLOR.red, pepperBodyPath, OL + 1);
  shade(pepperBodyPath, () => ctx.rect(30, -440, 120, 420), COLOR.magenta, 11, 3.4, 0.75);
  ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.globalAlpha = 0.9; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-78, -350); ctx.quadraticCurveTo(-92, -260, -66, -190); ctx.stroke(); ctx.beginPath(); circ(-62, -160, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.restore();
  // stem + calyx
  paint(null, () => { ctx.moveTo(0, -415); ctx.quadraticCurveTo(-8, -470, 30, -492); }, 30, INK);
  paint(null, () => { ctx.moveTo(0, -415); ctx.quadraticCurveTo(-8, -470, 30, -492); }, 16, COLOR.green);
  paint(COLOR.green, () => { ctx.moveTo(-92, -398); for (let i = 0; i < 5; i++) { const x0 = -92 + i * 37, x1 = x0 + 37; ctx.quadraticCurveTo((x0 + x1) / 2, -350 - (i % 2) * 14, x1, -398); } ctx.quadraticCurveTo(0, -446, -92, -398); ctx.closePath(); }, 6);
  if (face) {
    sunglasses(4, -312, 200, glint);
    paint(INK, () => { ctx.moveTo(-74, -352); ctx.lineTo(-22, -358); ctx.lineTo(-22, -346); ctx.lineTo(-74, -340); ctx.closePath(); ctx.moveTo(30, -372); ctx.lineTo(82, -360); ctx.lineTo(82, -348); ctx.lineTo(30, -360); ctx.closePath(); }, 4);
    paint('#FFFFFF', () => { ctx.moveTo(-36, -246); ctx.quadraticCurveTo(10, -232, 52, -266); ctx.quadraticCurveTo(40, -230, -36, -246); ctx.closePath(); }, 6);
    paint(null, () => { ctx.moveTo(48, -276); ctx.lineTo(58, -258); }, 5);
  }
  C = prevC;
}
function drawPepper(o) {
  const prevC = C; C = COLOR;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale((o.s || 1) * (o.sx || 1) * (o.flip || 1), (o.s || 1) * (o.sy || 1));
  // shadow
  fillOnly(dotPat(INK, 10, 3.4), () => E(0, 4, 170, 20), 0.5);
  // skateboard
  if (o.board !== false) {
    paint(COLOR.cyan, () => { circ(-100, -16, 17); circ(100, -16, 17); }, 6);
    paint(INK, () => { ctx.rect(-118, -40, 36, 10); ctx.rect(82, -40, 36, 10); }, 0);
    paint(COLOR.yellow, () => { ctx.moveTo(-150, -58); ctx.quadraticCurveTo(-138, -40, -120, -40); ctx.lineTo(120, -40); ctx.quadraticCurveTo(140, -40, 152, -60); ctx.lineTo(160, -52); ctx.quadraticCurveTo(146, -24, 120, -24); ctx.lineTo(-120, -24); ctx.quadraticCurveTo(-146, -24, -158, -50); ctx.closePath(); }, 6);
    fillOnly(COLOR.red, () => { ctx.rect(-60, -38, 20, 12); ctx.rect(-10, -38, 20, 12); ctx.rect(40, -38, 20, 12); });
  }
  const bob = o.bob || 0;
  ctx.translate(0, -bob);
  // legs + sneakers
  paint(null, () => { ctx.moveTo(-34, -108); ctx.lineTo(-52, -52); ctx.moveTo(26, -100); ctx.lineTo(46, -52); }, 13);
  paint('#FFFFFF', () => { E(-58, -50, 30, 14); E(52, -50, 30, 14); }, 5);
  fillOnly(COLOR.red, () => { ctx.rect(-70, -56, 22, 6); ctx.rect(40, -56, 22, 6); });
  // arms (behind? no: in front for readability, drawn after body)
  const pose = o.pose || 'stand';
  const P = {
    stand: [[-150, -170, 'open', 0.4], [150, -170, 'open', -0.4]],
    skid: [[-190, -300, 'open', -0.6], [180, -240, 'open', 0.6]],
    snap: [[-140, -160, 'open', 0.5], [175, -430, 'snap', 0.2]],
    thumb: [[-140, -160, 'open', 0.5], [175, -320, 'thumb', 0]],
    point: [[-140, -160, 'open', 0.5], [-215, -300, 'point', Math.PI]],
    cross: [[60, -220, 'open', -1.2], [-60, -230, 'open', 1.2]],
  }[pose];
  const P2 = o.pose2 ? { stand: [[-150, -170, 'open', 0.4], [150, -170, 'open', -0.4]], thumb: [[-140, -160, 'open', 0.5], [175, -320, 'thumb', 0]] }[o.pose2] : null;
  drawPepperIcon(true, o.glint || 0);
  [[-96, -250], [96, -250]].forEach(([sx, sy], i) => {
    let [hx, hy, type, rot] = P[i];
    if (P2 && o.poseK) { hx = lerp(hx, P2[i][0], o.poseK); hy = lerp(hy, P2[i][1], o.poseK); if (o.poseK > 0.5) { type = P2[i][2]; rot = P2[i][3]; } }
    hy += Math.sin(curT * 5 + i) * 4;
    paint(null, () => { ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + hx) / 2, (sy + hy) / 2 + 30, hx, hy); }, 12);
    glove(hx, hy, rot, type, 1);
  });
  if (o.snapFx > 0) { // snap spark lines
    ctx.save(); ctx.globalAlpha *= o.snapFx; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45, r0 = 50 + (1 - o.snapFx) * 40; ctx.beginPath(); ctx.moveTo(185 + Math.cos(a) * r0, -470 + Math.sin(a) * r0); ctx.lineTo(185 + Math.cos(a) * (r0 + 40), -470 + Math.sin(a) * (r0 + 40)); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  C = prevC;
}

/* ---------- PEDESTRIANS ---------- */
const PED_HATS = 5, PED_BAGS = 4;
function pedVariant(id) {
  return {
    coat: ['yellow', 'magenta', 'cyan', 'red', 'white', 'cyan', 'magenta', 'yellow'][id % 8],
    hat: Math.floor(rnd(id, 1) * PED_HATS), bag: Math.floor(rnd(id, 2) * PED_BAGS),
    skin: ['skin', 'skin2', 'skin3'][Math.floor(rnd(id, 3) * 3)], h: 0.92 + rnd(id, 4) * 0.16, w: 0.9 + rnd(id, 5) * 0.25,
    hair: rnd(id, 6) > 0.5, eyes: rnd(id, 7) > 0.5 ? 'heart' : 'dollar', shop: ['red', 'magenta', 'cyan', 'yellow'][id % 4],
  };
}
function drawPed(o) {
  const v = o.v; const mode = o.mode || 'zombie'; const ph = o.phase || 0;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.s || 1) * v.w * 0.95, (o.s || 1) * v.h);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  fillOnly(dotPat(INK, 10, 3.2), () => E(0, 2, 70, 14), 0.45);
  const run = mode === 'run';
  ctx.save(); ctx.scale(o.dir || 1, 1);
  const bob = -Math.abs(Math.sin(ph)) * (run ? 18 : 10);
  if (run) ctx.rotate(0.18);
  const sw = run ? 60 : 40;
  // legs
  const f1 = [Math.sin(ph) * sw, -Math.max(0, Math.cos(ph)) * 14], f2 = [-Math.sin(ph) * sw, -Math.max(0, -Math.cos(ph)) * 14];
  const pants = C.asphalt;
  for (const f of [f2, f1]) { limb(0, -175 + bob, f[0] * 0.5 + 6, -90 + bob, f[0], f[1] - 12, 30, pants); paint(INK, () => E(f[0] + 12, f[1] - 8, 26, 12), 3); }
  ctx.translate(0, bob);
  // backpack
  if (v.bag === 3) paint(C.red, () => RR(-72, -335, 42, 120, 14), 6);
  // back arm
  const happy = mode === 'happy';
  if (run) { const a = Math.sin(ph * 1.0) * 40; limb(-10, -320, -50, -330, -60 + a, -410, 22, C[v.coat]); paint(C[v.skin], () => circ(-60 + a, -410, 15), 5); }
  // coat
  const coat = () => { RR(-46, -350, 96, 190, 34); };
  paint(C[v.coat], coat, OL);
  shade(coat, () => ctx.rect(-60, -360, 40, 210), INK, 9, 2.4, 0.3);
  paint(null, () => { ctx.moveTo(14, -348); ctx.lineTo(14, -175); }, 4);
  if (v.bag === 1) { paint(null, () => { ctx.moveTo(-30, -345); ctx.lineTo(40, -200); }, 7, INK); paint(C.wood, () => RR(-70, -230, 56, 46, 8), 6); }
  // head
  const front = o.front || 0;
  const hx = run ? 22 : (front ? 6 : 16), hy = (mode === 'zombie' ? -392 : -400);
  ctx.save(); ctx.translate(hx, hy); if (mode === 'zombie') ctx.rotate(0.3);
  paint(C[v.skin], () => circ(0, 0, 50), OL);
  if (!front) {
    paint(C[v.skin], () => circ(46, 8, 13), 5); // nose
    if (mode === 'zombie') {
      paint(null, () => { ctx.moveTo(14, -6); ctx.lineTo(36, -4); }, 6);
      fillOnly('rgba(17,17,17,0.35)', () => E(26, 6, 10, 4));
      paint(null, () => { ctx.moveTo(18, 28); ctx.lineTo(34, 27); }, 5);
    } else {
      paint(null, () => { ctx.moveTo(14, -4); ctx.quadraticCurveTo(25, -18, 36, -4); }, 6);
      paint('#FFFFFF', () => { ctx.moveTo(10, 20); ctx.quadraticCurveTo(28, 22, 42, 16); ctx.quadraticCurveTo(32, 40, 10, 20); ctx.closePath(); }, 4);
    }
  } else {
    // front-facing: heart / dollar eyes, gasp
    for (const s of [-1, 1]) {
      const ex = s * 20, ey = -6, pop = 1 + 0.18 * Math.sin(curT * 18 + s);
      if (v.eyes === 'heart') paint(COLOR.red, () => heartPath(ex, ey, 17 * pop), 4);
      else { paint(COLOR.yellow, () => circ(ex, ey, 17 * pop), 4); txt('$', ex, ey + 1, 30 * pop, { fill: COLOR.green, lw: 0, noStroke: true }); }
    }
    paint(INK, () => E(0, 28, 12, run ? 16 : 11), 3);
  }
  // hats / hair
  const hat = v.hat;
  if (hat === 1) paint(C.red, () => { ctx.arc(0, -16, 52, Math.PI, 0); ctx.closePath(); circ(0, -70, 12); }, 6);
  else if (hat === 2) paint(C.cyan, () => { ctx.arc(0, -14, 51, Math.PI, 0); ctx.lineTo(80, -14); ctx.lineTo(80, -4); ctx.lineTo(-51, -4); ctx.closePath(); }, 6);
  else if (hat === 3) paint(INK, () => { ctx.rect(-36, -112, 72, 80); ctx.rect(-58, -38, 116, 14); }, 4);
  else if (hat === 4) paint(INK, () => { ctx.arc(0, -4, 52, Math.PI, 0); circ(-36, -50, 24); }, 0);
  else if (v.hair) paint(INK, () => { ctx.arc(0, -6, 52, Math.PI * 1.02, -0.1); ctx.closePath(); }, 0);
  ctx.restore();
  // front arm + phone / shopping bag
  if (mode === 'zombie') {
    limb(6, -322, 40, -262, 62, -300, 22, C[v.coat]);
    ctx.save(); ctx.translate(70, -318); ctx.rotate(-0.35);
    paint(INK, () => RR(-15, -28, 30, 54, 6), 4); fillOnly(C.screen, () => RR(-10, -22, 20, 40, 3));
    if (o.adK) fillOnly(COLOR.red, () => heartPath(0, -2, 8 * o.adK));
    ctx.restore();
    paint(C[v.skin], () => circ(62, -300, 15), 5);
    if (v.bag === 2) { limb(-6, -322, -16, -250, -10, -180, 20, C[v.coat]); paint(C.wood, () => RR(-46, -176, 70, 50, 6), 6); }
  } else if (run) {
    const a = -Math.sin(ph) * 40; limb(10, -320, 60, -330, 70 + a, -410, 22, C[v.coat]); paint(C[v.skin], () => circ(70 + a, -410, 15), 5);
  } else {
    const swing = Math.sin(ph) * 0.35;
    const hx2 = 20 + Math.sin(swing) * 80, hy2 = -330 + Math.cos(swing) * 120;
    limb(6, -322, 10, -270, hx2, hy2, 22, C[v.coat]);
    if (happy) {
      ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(-swing * 0.6);
      paint(null, () => { ctx.arc(0, 8, 16, Math.PI, 0); }, 5);
      paint(C[v.shop], () => { ctx.moveTo(-34, 10); ctx.lineTo(34, 10); ctx.lineTo(40, 86); ctx.lineTo(-40, 86); ctx.closePath(); }, 6);
      paint(COLOR.white, () => heartPath(0, 46, 12), 3);
      ctx.restore();
    }
    paint(C[v.skin], () => circ(hx2, hy2, 15), 5);
  }
  ctx.restore();
  // exclamation / hearts above head (not mirrored)
  if (o.bang > 0) {
    const s = o.bang; ctx.save(); ctx.translate(16 * (o.dir || 1), -560); ctx.scale(s, s);
    paint(COLOR.yellow, () => burstPath(58, 40, 9, 3), 5);
    txt('!', 0, 2, 82, { fill: COLOR.red, lw: 7 });
    ctx.restore();
  }
  if (happy && o.hearts) {
    const k = frac(curT * 0.9 + o.id * 0.3);
    ctx.save(); ctx.globalAlpha *= 1 - k; paint(COLOR.magenta, () => heartPath(20 + Math.sin(k * 9) * 14, -520 - k * 90, 20), 4); ctx.restore();
  }
  ctx.restore();
}

/* ---------- PIGEON ---------- */
function drawPigeon(o) {
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale((o.s || 1) * (o.dir || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1));
  const col = o.colorful; const P = col ? COLOR : C;
  const body = col ? COLOR.cyan : (C.name === 'color' ? '#A9B4C2' : G.light);
  const fly = o.fly;
  // legs
  if (!fly) paint(null, () => { ctx.moveTo(-6, -16); ctx.lineTo(-10, 0); ctx.lineTo(-22, 2); ctx.moveTo(10, -16); ctx.lineTo(12, 0); ctx.lineTo(26, 2); }, 5, col ? COLOR.red : INK);
  // tail
  paint(col ? COLOR.magenta : G.mid, () => { ctx.moveTo(-34, -52); ctx.lineTo(-92, -70); ctx.lineTo(-90, -40); ctx.closePath(); }, 5);
  // body
  paint(body, () => E(0, -52, 52, 38), 6);
  shade(() => E(0, -52, 52, 38), () => ctx.rect(-60, -40, 120, 40), INK, 8, 2.2, 0.3);
  // wing
  const fa = fly ? Math.sin(o.flap || 0) * 1.0 : 0.1;
  ctx.save(); ctx.translate(-4, -64); ctx.rotate(-fa);
  paint(col ? COLOR.magenta : G.mid, () => { ctx.moveTo(10, 0); ctx.quadraticCurveTo(-30, fly ? -60 : -6, -60, fly ? -50 : 10); ctx.quadraticCurveTo(-20, 22, 10, 0); ctx.closePath(); }, 5);
  ctx.restore();
  // head
  ctx.save(); ctx.translate(34, -92); ctx.rotate(o.headRot || 0);
  paint(col ? COLOR.yellow : (C.name === 'color' ? COLOR.magenta : G.dark), () => { ctx.ellipse(-6, 22, 22, 14, -0.4, 0, TAU); }, 4); // neck sheen
  paint(body, () => circ(0, 0, 25), 6);
  paint(col ? COLOR.yellow : G.dark, () => { ctx.moveTo(22, -4); ctx.lineTo(42, 2); ctx.lineTo(22, 8); ctx.closePath(); }, 4);
  if (o.glasses) { paint(INK, () => { RR(-6, -14, 34, 16, 6); ctx.rect(-26, -10, 22, 4); }, 3); fillOnly('#FFFFFF', () => ctx.rect(4, -12, 4, 10)); }
  else {
    paint('#FFFFFF', () => circ(8, -5, 8), 3); fillOnly(INK, () => circ(10, -5, 4));
    if (o.squint) paint(null, () => { ctx.moveTo(-2, -14); ctx.lineTo(18, -8); }, 4);
  }
  if (o.bag) { // tiny shopping bag hanging from beak
    paint(null, () => { ctx.moveTo(34, 4); ctx.lineTo(30, 22); ctx.moveTo(40, 4); ctx.lineTo(46, 22); }, 3);
    paint(COLOR.red, () => { ctx.moveTo(18, 22); ctx.lineTo(58, 22); ctx.lineTo(62, 62); ctx.lineTo(14, 62); ctx.closePath(); }, 4);
    fillOnly(COLOR.yellow, () => heartPath(38, 42, 7));
  }
  if (o.coin) { paint(COLOR.yellow, () => circ(34, 6, 13), 4); }
  ctx.restore();
  ctx.restore();
}

/* ---------- TUMBLEWEED ---------- */
function drawTumbleweed(x, y, r, rot, pal) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  for (const pass of [0, 1]) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a0 = rnd(i, 21) * TAU, rr = r * (0.35 + rnd(i, 22) * 0.6), ox = Math.cos(a0) * r * 0.3, oy = Math.sin(a0) * r * 0.3;
      const s = rnd(i, 23) * TAU; ctx.moveTo(ox + Math.cos(s) * rr, oy + Math.sin(s) * rr); ctx.arc(ox, oy, rr, s, s + 2 + rnd(i, 24) * 2.5);
    }
    ctx.strokeStyle = pass ? (pal.name === 'color' ? COLOR.wood : G.mid) : INK; ctx.lineWidth = pass ? 5 : 11; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- BRAWL PILE ---------- */
function drawPile(x, y, k, t) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const step = Math.floor(t * 12);
  // limbs poking out
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI + (hash(step * 3 + i) - 0.5) * 0.5; const len = 300 + hash(step + i * 7) * 80;
    const px = Math.cos(a) * len, py = Math.sin(a) * len * 0.75 - 60;
    const vcol = C[['yellow', 'magenta', 'cyan', 'red'][i % 4]];
    if (i % 3 === 0) { // arm with fist / bag
      limb(Math.cos(a) * 120, Math.sin(a) * 90 - 60, px * 0.8, py * 0.8 - 30, px, py, 24, vcol);
      if (i === 3) paint(C.magenta, () => RR(px - 30, py - 10, 60, 64, 6), 5); else paint(C.skin, () => circ(px, py, 18), 5);
    } else if (i % 3 === 1) { // leg with shoe
      limb(Math.cos(a) * 120, Math.sin(a) * 90 - 60, px * 0.85, py * 0.85, px, py, 26, C.asphalt);
      paint(INK, () => E(px, py, 24, 12, a), 3);
    } else { // flying hat
      const hy = py - 40 - hash(step + i) * 40;
      paint(C.red, () => { ctx.arc(px, hy, 30, Math.PI, 0); ctx.closePath(); }, 5);
    }
  }
  // cloud
  const cloud = () => { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + t * 2.2; const r = 150 + 22 * Math.sin(t * 9 + i * 2); circ(Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.62 - 70, 80 + 12 * Math.sin(t * 7 + i)); } circ(0, -70, 170); };
  paintU(C.cream === GREY.cream ? '#F2EEE2' : COLOR.white, cloud, OL + 1);
  shade(cloud, () => ctx.rect(-400, -40, 800, 300), INK, 10, 2.8, 0.25);
  // stars & spirals
  for (let i = 0; i < 4; i++) {
    const a = t * 5 + i * TAU / 4; const sx = Math.cos(a) * 150, sy = -80 + Math.sin(a) * 70;
    paint(COLOR.yellow, () => starPath(sx, sy, 26, 11), 4);
  }
  ctx.restore();
}

/* ============================ CROWD ============================ */
const ROWS = [
  { y: 1575, s: 0.82, dir: 1, speed: 330, f: 1.1 },
  { y: 1765, s: 1.0, dir: -1, speed: 385, f: 1.22 },
];
const CROWD = (() => {
  const peds = []; let id = 0;
  const add = (t0, row, wave, extra = {}) => peds.push(Object.assign({ id: id, t0, row, wave, v: pedVariant(id++) }, extra));
  for (let tt = -5, k = 0; tt <= T.crowdGap + 0.6; tt += 0.48, k++) { const row = k % 2; if (row === 0 && tt > T.crowdGap) continue; add(tt + rnd(k, 9) * 0.12, row, 1); }
  for (let tt = T.crowdBack, k = 0; tt <= T.heads; tt += 0.46, k++) add(tt + rnd(k, 10) * 0.12, k % 2, 2);
  // happy shoppers after the payoff (some burst out of the pile)
  for (let k = 0; k < 4; k++) add(T.salPop + 0.05 + k * 0.08, k % 2, 3, { fromX: 400 + (k % 2 ? -40 : 40), dirOverride: k < 2 ? -1 : 1 });
  for (let tt = T.crowdHappy, k = 0; tt <= 27; tt += 0.62, k++) add(tt, k % 2, 3);
  return peds;
})();
function pedX(p, t) {
  const r = ROWS[p.row]; const dir = p.dirOverride || r.dir; const sp = r.speed * (p.wave === 3 ? 0.75 : 1);
  const x0 = p.fromX !== undefined ? p.fromX : (dir > 0 ? -160 : W + 160);
  return x0 + dir * sp * (t - p.t0);
}
function drawCrowd(t, cam, row, colorK) {
  ctx.save(); applyLayer(cam, ROWS[row].f);
  const r = ROWS[row];
  for (const p of CROWD) {
    if (p.row !== row || t < p.t0) continue;
    const dir = p.dirOverride || r.dir;
    let x, mode = 'zombie', front = 0, bang = 0, phase, y = r.y, s = r.s, alpha;
    if (p.wave === 3) {
      x = pedX(p, t); mode = 'happy'; phase = (t - p.t0) * 9 + p.id;
    } else if (p.wave === 2 && t >= T.heads) {
      x = pedX(p, T.heads); if (x < -140 || x > W + 140) continue;
      phase = (T.heads - p.t0) * 10 + p.id;
      front = 1; mode = 'alert'; bang = slam(t - T.heads - (p.id % 3) * 0.02);
      if (t >= T.stampede) {
        const d = 0.08 + rnd(p.id, 31) * 0.22, dur = 0.42 + rnd(p.id, 32) * 0.18;
        const k = eInCubic(seg(t, T.stampede + d, T.stampede + d + dur));
        if (k >= 1) continue;
        mode = 'run'; bang = 0; front = 1;
        const tx = 380 + (rnd(p.id, 33) - 0.5) * 120;
        x = lerp(x, tx, k); y = lerp(r.y, 1460, k); s = lerp(r.s, 0.8, k);
        phase = t * 26 + p.id;
        if (t > T.stampede + d) { // dust + speed lines
          for (let j = 0; j < 3; j++) dustPuff(x - Math.sign(tx - x) * (60 + j * 50), y - 10, 40, frac(t * 3 + j * 0.33 + p.id * 0.1), C.cream);
        }
      }
    } else {
      x = pedX(p, t); phase = (t - p.t0) * 10 + p.id;
      if (p.wave === 2 && t >= T.burst) { /* phones now show the ad */ }
    }
    if (x < -220 || x > W + 220) continue;
    const runDir = mode === 'run' ? Math.sign(380 - pedX(p, T.heads)) || 1 : dir;
    drawPed({ x, y, s, dir: runDir, phase, v: p.v, mode, front, bang, alpha, id: p.id, hearts: mode === 'happy', adK: (colorK && p.wave === 2) ? 1 : 0 });
  }
  ctx.restore();
}
// the one pedestrian who walks straight through Sal
function ghostWalker(t) {
  const t0 = T.ghost - 1.4; if (t < t0 || t > T.ghost + 3) return null;
  return { x: -200 + 400 * (t - t0), y: 1452, s: 1.0, dir: 1, phase: (t - t0) * 10, v: pedVariant(77), mode: 'zombie' };
}

/* ============================ STATE OF CHARACTERS ============================ */
function salState(t) {
  const o = { x: 360, y: 1450, s: 1, expr: 'hopeful', rightArm: 'sign', leftArm: 'down' };
  if (t < T.pain) { o.bounce = Math.abs(Math.sin(t * 9)) * 26; o.signSq = Math.abs(Math.cos(t * 9)) * 0.05; o.leftArm = 'cheer'; o.sy = 1 - Math.abs(Math.sin(t * 9)) * 0.02; }
  else if (t < T.ghost) {
    const k = seg(t, T.waveStart, T.waveEnd); const ramp = Math.min(1, k * 2.5);
    o.wave = Math.sin((t - T.waveStart) * TAU * T.waveHz) * ramp * (0.7 + k * 0.5); o.leftArm = 'cheer';
    if (t > T.waveEnd) o.wave = Math.sin((t - T.waveStart) * TAU * T.waveHz) * Math.max(0, 1 - (t - T.waveEnd) * 4);
  }
  else if (t < T.ghostEnd + 0.2) {
    o.expr = t < T.ghost + 0.25 ? 'amazed' : 'deflated';
    const g = seg(t, T.ghost - 0.06, T.ghost + 0.06) * (1 - seg(t, T.ghostEnd, T.ghostEnd + 0.15));
    o.ghost = t > T.ghostEnd && Math.floor(t * 30) % 2 ? 0 : g;
  }
  else if (t < T.deadpan) { o.expr = 'deflated'; o.signTilt = -0.15; }
  else if (t < T.wide) {
    o.expr = 'deadpan';
    if (t > T.pigeonLand && t < T.pigeonLook + 0.45) { o.expr = 'up'; }
    if (t > T.pigeonLand) { const [sx, sy] = squash(t - T.pigeonLand, 0.06); o.sx = sx; o.sy = sy; }
  }
  else if (t < T.jawDrop) { o.expr = 'deflated'; o.look = [0, 4]; }
  else if (t < T.help) { o.expr = 'jaw'; o.jawK = eOutBack(seg(t, T.jawDrop, T.jawDrop + 0.15), 2); }
  else if (t < T.kapow + 0.5) { o.expr = 'panicked'; o.sweat = 1; o.rightArm = 'up'; o.leftArm = 'up'; o.x += Math.sin(t * 50) * 4; if (t > T.kapow) o.look = [10, 0]; }
  else if (t < T.snap) { o.expr = t < T.relax ? 'amazed' : 'hopeful'; o.rightArm = 'none'; o.leftArm = 'down'; o.look = [8, 0]; o.sweat = Math.max(0, 1 - (t - T.kapow) * 1.5); }
  else if (t < T.stampede) { o.expr = 'amazed'; o.rightArm = t > T.burst ? 'up' : 'none'; o.leftArm = t > T.burst ? 'cheer' : 'down'; o.look = t > T.heads ? [14, 6] : [0, -6]; }
  else if (t < T.squish) { o.expr = 'panicked'; o.rightArm = 'up'; o.leftArm = 'up'; o.look = [14, 4]; }
  else if (t < T.salPop) { const k = seg(t, T.squish, T.squish + 0.08); o.sx = lerp(1, 1.6, k); o.sy = lerp(1, 0.22, k); o.expr = 'panicked'; o.hidden = t > T.squish + 0.12; o.rightArm = 'none'; }
  else {
    const dt = t - T.salPop; const s = slam(dt, 1.2); const [sx, sy] = squash(dt, 0.25);
    o.s = s; o.sx = sx; o.sy = sy; o.expr = 'smug'; o.glasses = true; o.rightArm = 'cash'; o.leftArm = 'hip'; o.smugBrow = true;
    const wk = seg(t, T.wink - 0.15, T.wink) * (1 - seg(t, T.wink + 0.45, T.wink + 0.6));
    o.glassesDrop = wk; o.wink = (t > T.wink && t < T.wink + 0.4) ? 1 : 0; o.glint = t > T.wink ? Math.max(0, 1 - (t - T.wink) * 2.5) * 1.3 : 0;
    o.y += -Math.abs(Math.sin(t * 4)) * 6;
  }
  return o;
}
function pepperState(t) {
  if (t < T.kapow) return null;
  const o = { x: 805, y: 1480, s: 1.02, pose: 'stand', bob: Math.sin(t * 4) * 4 };
  if (t < T.skidEnd + 0.3) {
    const k = seg(t, T.kapow + 0.05, T.skidEnd);
    o.x = lerp(1150, 805, eOutCubic(k)); o.pose = 'skid';
    o.rot = -0.28 * (1 - k) + wob(t - T.skidEnd, 0.18); o.sx = 1 + 0.25 * (1 - k) * (k > 0 ? 1 : 0); o.sy = 1 - 0.08 * (1 - k);
    o.y = lerp(1300, 1480, eOutCubic(seg(t, T.kapow, T.kapow + 0.2)));
  } else if (t < T.snap) { o.pose = 'stand'; o.pose2 = 'thumb'; o.poseK = seg(t, T.relax, T.relax + 0.15) * (1 - seg(t, T.relaxOut - 0.1, T.relaxOut)); }
  else if (t < T.burst + 0.4) { o.pose = 'snap'; o.snapFx = Math.max(0, 1 - (t - T.snap) * 3); }
  else if (t < T.stampede) o.pose = 'cross';
  else if (t < T.salPop) {
    const j = seg(t, T.stampede + 0.15, T.stampede + 0.75); o.y -= Math.sin(j * Math.PI) * 220; o.rot = Math.sin(j * Math.PI) * -0.4;
    o.pose = t > T.counterSpinEnd ? 'thumb' : 'skid';
  } else o.pose = 'thumb';
  o.glint = t > T.glint ? Math.max(0, 1 - (t - T.glint) * 2.2) * 1.4 : 0;
  return o;
}
function pigeonState(t) {
  const head = [360, 880]; // top of Sal's head
  if (t >= T.pigeonIn && t < T.wide) {
    const o = { s: 0.95, dir: 1 };
    if (t < T.pigeonLand) { const k = seg(t, T.pigeonIn, T.pigeonLand); o.x = lerp(-120, head[0], eOutCubic(k)); o.y = lerp(560, head[1], eOutCubic(k)) - Math.sin(k * Math.PI) * 60; o.fly = true; o.flap = t * 40; }
    else if (t < T.pigeonOff) {
      o.x = head[0]; o.y = head[1]; const [sx, sy] = squash(t - T.pigeonLand, 0.3); o.sx = sx; o.sy = sy;
      if (t > T.pigeonLook && t < T.pfft - 0.25) { o.dir = -1; o.headRot = -0.45; }
      if (t > T.pfft - 0.25) { o.squint = true; o.headRot = 0.1; }
    } else { const k = seg(t, T.pigeonOff, T.pigeonOff + 0.55); o.x = lerp(head[0], 1250, eInQuad(k)); o.y = head[1] - eOutCubic(k) * 500; o.fly = true; o.flap = t * 45; }
    return o;
  }
  if (t >= T.pigeonBack && t < T.pigeonLeave + 0.8) {
    const o = { s: 0.95, dir: -1, colorful: true, glasses: true, bag: true };
    if (t < T.pigeonBack + 0.4) { const k = seg(t, T.pigeonBack, T.pigeonBack + 0.4); o.x = lerp(1200, head[0], eOutCubic(k)); o.y = lerp(500, head[1], eOutCubic(k)) - Math.sin(k * Math.PI) * 60; o.fly = true; o.flap = t * 40; }
    else if (t < T.pigeonLeave) {
      o.x = head[0]; o.y = head[1]; const [sx, sy] = squash(t - T.pigeonBack - 0.4, 0.3); o.sx = sx; o.sy = sy;
      o.coin = t < T.pigeonDing - 0.25; o.headRot = t > T.pigeonDing - 0.3 && t < T.pigeonDing ? 0.5 : 0;
    } else { const k = seg(t, T.pigeonLeave, T.pigeonLeave + 0.6); o.x = lerp(head[0], -200, eInQuad(k)); o.y = head[1] - eOutCubic(k) * 420; o.fly = true; o.flap = t * 45; }
    return o;
  }
  return null;
}

/* ============================ WORLD ============================ */
function drawWorld(t, cam, pal) {
  C = pal;
  const colorOn = pal.name === 'color';
  // sky (screen space, behind everything)
  drawSky(pal);
  ctx.save(); applyLayer(cam, 0.15); drawClouds(t, pal); ctx.restore();
  // far skyline
  ctx.save(); applyLayer(cam, 0.35); drawFar(t, pal, colorOn); ctx.restore();
  // mid street layer
  ctx.save(); applyLayer(cam, 1);
  drawStreet(t, pal);
  drawNeighbors(t, pal);
  drawShop(t, pal, colorOn);
  // spotlight pool on the shop (just before the colour burst)
  if (t > T.snap && t < T.burst + 0.6) {
    const k = eOutCubic(seg(t, T.snap + 0.05, T.burst)); const a = 1 - seg(t, T.burst + 0.2, T.burst + 0.6);
    ctx.save(); ctx.globalAlpha = 0.45 * a;
    const ax = lerp(-250, 540, k), tx = lerp(-100, 540, k);
    ctx.fillStyle = COLOR.red; ctx.beginPath(); ctx.moveTo(ax - 40, -300); ctx.lineTo(ax + 40, -300); ctx.lineTo(tx + 470, 1340); ctx.lineTo(tx - 470, 1340); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.5 * a; ctx.fillStyle = dotPat(COLOR.red, 14, 4.5); ctx.fill();
    ctx.restore();
  }
  // fallen sign (Sal drops it when he panics)
  if (t >= T.help && t < T.salPop) {
    const k = seg(t, T.help, T.help + 0.32); const ang = -1.45 * eOutBack(k, 2.4) * (k > 0 ? 1 : 0);
    ctx.save(); ctx.translate(470, 1460); ctx.rotate(ang); ctx.translate(-10, 70); signBoard(0, -70, 0); ctx.restore();
  }
  // Sal-depth actors
  const gw = ghostWalker(t);
  const sal = salState(t);
  if (gw) { C = pal; drawPed(gw); }
  if (!sal.hidden && !(t >= T.squish + 0.12 && t < T.salPop)) drawSal(sal);
  const pep = pepperState(t);
  if (pep) {
    if (t < T.skidEnd) { // smear streaks + sparks
      const k = seg(t, T.kapow + 0.05, T.skidEnd);
      ctx.save(); ctx.globalAlpha = 0.9 * (1 - k); ctx.fillStyle = INK;
      for (let i = 0; i < 7; i++) { const yy = pep.y - 60 - i * 62; ctx.fillRect(pep.x + 120 + (i % 3) * 30, yy, 260 - i * 14, 7); }
      ctx.restore();
      for (let i = 0; i < 8; i++) { const sk = frac(t * 6 + i * 0.13); ctx.save(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 6; ctx.globalAlpha = 1 - sk; ctx.beginPath(); ctx.moveTo(pep.x - 90, pep.y - 8); ctx.lineTo(pep.x - 90 + 160 * sk + i * 6, pep.y - 8 - 120 * sk + i * 8); ctx.stroke(); ctx.restore(); }
    }
    for (let j = 0; j < 4; j++) dustPuff(pep.x + 130 + j * 40, pep.y - 20, 40, seg(t, T.kapow + 0.1 + j * 0.08, T.kapow + 0.8 + j * 0.08), pal.cream);
    drawPepper(pep);
    C = pal;
  }
  // brawl pile
  if (t >= T.squish && t < T.salPop + 0.35) {
    const k = t < T.salPop ? slam(t - T.squish, 1.15) : 1;
    if (t < T.salPop) {
      drawPile(370, 1400, k, t);
      const tw = Math.sin(t * 30) * 0.25; // Sal's feet twitching under the pile
      for (const sd of [-1, 1]) { ctx.save(); ctx.translate(370 + sd * 175, 1505); ctx.rotate(sd * (1.25 + tw)); paint(C.asphalt, () => RR(-22, -70, 44, 80, 12), 6); paint(INK, () => E(sd * 4, -78, 36, 20), 3); fillOnly('#FFFFFF', () => E(sd * 4 - 10, -84, 10, 4)); ctx.restore(); }
    }
    else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dustPuff(370 + Math.cos(a) * 200 * seg(t, T.salPop, T.salPop + 0.35), 1300 + Math.sin(a) * 120 * seg(t, T.salPop, T.salPop + 0.35), 90, seg(t, T.salPop, T.salPop + 0.35), COLOR.white); }
  }
  // wall burst debris
  if (t >= T.kapow && t < T.kapow + 1.2) {
    for (let i = 0; i < 14; i++) {
      const dt = t - T.kapow; const vx = -300 - rnd(i, 41) * 700, vy = -600 - rnd(i, 42) * 700;
      const x = 1040 + vx * dt, y = 1150 + vy * dt + 1600 * dt * dt; if (y > 1900) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(dt * (6 + i));
      paint(i % 3 ? pal.cyan : COLOR.yellow, () => ctx.rect(-24, -13, 48, 26), 5); ctx.restore();
    }
  }
  // pigeon
  const pg = pigeonState(t); if (pg) drawPigeon(pg);
  // coin from the pigeon into Sal's cash
  if (t > T.pigeonDing - 0.25 && t < T.pigeonDing) { const k = seg(t, T.pigeonDing - 0.25, T.pigeonDing); paint(COLOR.yellow, () => circ(lerp(398, 535, k), lerp(800, 1030, k) - Math.sin(k * Math.PI) * 80, 14), 4); }
  // tumbleweed
  if (t > T.tumbleweed && t < T.pigeonLand) {
    const k = (t - T.tumbleweed); const x = 1200 - 820 * k; const bounce = Math.abs(Math.sin(k * 5.2)) * 70;
    drawTumbleweed(x, 1455 - bounce, 85, -x / 85, pal);
    dustPuff(x + 60, 1530, 30, frac(k * 2.6), pal.cream);
  }
  ctx.restore();
  // crowd rows (back then front) with parallax
  drawCrowd(t, cam, 0, colorOn);
  drawCrowd(t, cam, 1, colorOn);
  // world-space bubbles & bursts (drawn last so they sit above the crowd)
  ctx.save(); applyLayer(cam, 1);
  drawWorldText(t, sal);
  ctx.restore();
}

function drawWorldText(t, sal) {
  // "..." while ghosted
  if (t > T.ghostDots && t < T.ghostEnd + 0.4) bubble(560, 760, 220, 130, 440, 870, life(t, T.ghostDots, T.ghostEnd + 0.2), [CONFIG.text.ghostBubble], { size: 90 });
  // PFFT.
  if (t > T.pfft && t < T.wide + 0.3) bubble(265, 790, 200, 110, 335, 850, life(t, T.pfft, T.wide + 0.1), [CONFIG.text.pfft], { size: 54 });
  // HELP!!!
  if (t > T.help && t < T.kapow + 0.2) bubble(560, 690, 460, 230, 440, 860, life(t, T.help, T.kapow), [CONFIG.text.help], { size: 110, shout: true, shake: 7, color: COLOR.red });
  // KA-POW!
  if (t > T.kapow && t < T.relax + 0.2) {
    const s = life(t, T.kapow, T.relax - 0.02); if (s > 0) {
      ctx.save(); ctx.translate(790, 590); ctx.rotate(-0.12 + wob(t - T.kapow, 0.25)); ctx.scale(s * 0.92, s * 0.92);
      paint(COLOR.yellow, () => burstPath(290, 200, 13, 4), OL + 2);
      paint(COLOR.red, () => burstPath(220, 160, 13, 6), 0);
      txt(CONFIG.text.kapow, 0, 6, 128, { fill: COLOR.yellow, shadow: INK, maxW: 400, lw: 12 });
      ctx.restore();
    }
  }
  // RELAX. WE GOT THE HEAT.
  if (t > T.relax && t < T.relaxOut + 0.2) bubble(600, 710, 600, 250, 740, 920, life(t, T.relax, T.relaxOut), CONFIG.text.relax, { size: 66, color: INK, dots: COLOR.cyan });
  // DING!
  if (t > T.pigeonDing && t < T.pigeonDing + 1.05) {
    const s = life(t, T.pigeonDing, T.pigeonDing + 0.9); ctx.save(); ctx.translate(215, 960); ctx.rotate(-0.15 + wob(t - T.pigeonDing, 0.2)); ctx.scale(s, s);
    paint(COLOR.yellow, () => burstPath(110, 78, 10, 12), OL); txt(CONFIG.text.ding, 0, 4, 66, { fill: COLOR.red, maxW: 160, lw: 8 }); ctx.restore();
  }
  // tiny "!" when Sal gets trampled
  if (t > T.stampede && t < T.squish) { const s = slam(t - T.stampede); ctx.save(); ctx.translate(360, 830); ctx.scale(s, s); paint(COLOR.yellow, () => burstPath(70, 46, 9, 3), 5); txt('!!', 0, 3, 80, { fill: COLOR.red, lw: 7 }); ctx.restore(); }
}

/* ============================ HUD / OVERLAYS ============================ */
function drawCounter(t) {
  if (t < T.counterIn || t >= T.endCard + 0.45) return;
  const colorOn = t > T.burst + 0.3;
  let val = CONFIG.counter.start, glitch = 0;
  if (t >= T.glitch) val = CONFIG.counter.glitch;
  if (t >= T.glitch && t < T.glitch + 0.4) { glitch = 1; val = hash(Math.floor(t * 30)) > 0.45 ? CONFIG.counter.glitch : CONFIG.counter.start; }
  const fs = T.counterFlip, spinA = fs + 0.22, spinB = T.counterSpinEnd;
  let flipSy = 1;
  if (t >= fs) { const k = seg(t, fs, spinA); flipSy = Math.abs(Math.cos(k * Math.PI)); val = k < 0.5 ? CONFIG.counter.glitch : 0; }
  if (t >= spinA) { const k = seg(t, spinA, spinB); val = Math.round(CONFIG.counter.final * eInQuad(k)); }
  // size/position: corner, enlarged on the gags
  const big = Math.max(seg(t, T.glitch, T.glitch + 0.12) * (1 - seg(t, T.jawDrop + 0.1, T.jawDrop + 0.3)), seg(t, fs - 0.1, fs) * (1 - seg(t, T.badges[0] - 0.25, T.badges[0])));
  const s0 = slam(t - T.counterIn, 1.2) * (1 - eInBack(seg(t, T.payoff[0] - 0.2, T.payoff[0] - 0.02), 2.2));
  if (t > T.payoff[0] - 0.02) return;
  const bx = lerp(W - CONFIG.safe - 210, W / 2, big), by = lerp(CONFIG.safe + 95, 300, big);
  const sc = s0 * lerp(1, 1.55, big) * (t > spinB ? slam(t - spinB + 0.2, 1.15) : 1);
  ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.03 + wob(t - T.counterIn, 0.12) + (glitch ? (hash(Math.floor(t * 30)) - 0.5) * 0.1 : 0)); ctx.scale(sc, sc);
  const bw = 420, bh = 190;
  paint(INK, () => RR(-bw / 2 + 10, -bh / 2 + 10, bw, bh, 18), 0);
  paint(colorOn ? COLOR.yellow : '#F1ECDF', () => RR(-bw / 2, -bh / 2, bw, bh, 18), OL);
  shade(() => RR(-bw / 2, -bh / 2, bw, bh, 18), () => ctx.rect(-bw / 2, -bh / 2, bw, bh), colorOn ? COLOR.red : INK, 12, 2.4, 0.22);
  txt(CONFIG.text.counterLabel, 0, -52, 40, { fill: colorOn ? COLOR.red : '#5A5A5A', noStroke: true, maxW: bw - 40 });
  ctx.save(); ctx.scale(1, flipSy);
  const numFill = colorOn ? COLOR.red : (val < 0 ? '#5A5A5A' : '#8C8C8C');
  if (glitch) { // RGB split
    for (const [c, dx] of [[COLOR.cyan, -10], [COLOR.magenta, 10]]) txt(fmtNum(val), dx + (hash(t * 99) - 0.5) * 20, 28, 108, { fill: c, noStroke: true, alpha: 0.8, maxW: bw - 40 });
  }
  txt(fmtNum(val), 0, 28, 108, { fill: numFill, shadow: colorOn ? COLOR.magenta : INK, maxW: bw - 40, lw: 9 });
  ctx.restore();
  if (glitch) { ctx.fillStyle = 'rgba(17,17,17,0.85)'; for (let i = 0; i < 4; i++) { const y = (hash(Math.floor(t * 30) * 7 + i) - 0.5) * bh; ctx.fillRect(-bw / 2 + hash(i + t * 50) * 100, y, bw * 0.6, 6); } }
  ctx.restore();
  // KA-CHING burst under the counter
  if (t > spinB && t < spinB + 1.05) {
    const s = life(t, spinB, spinB + 0.9);
    ctx.save(); ctx.translate(W - 290, 610); ctx.rotate(0.08 + wob(t - spinB, 0.25)); ctx.scale(s * 0.9, s * 0.9);
    paint(COLOR.cyan, () => burstPath(240, 160, 12, 8), OL + 1);
    txt(CONFIG.text.kaching, 0, 4, 92, { fill: COLOR.yellow, shadow: COLOR.magenta, maxW: 380, lw: 10 });
    ctx.restore();
  }
}
function drawCaption(t) {
  if (t < T.caption || t > T.captionOut + 0.25) return;
  const s = life(t, T.caption, T.captionOut);
  ctx.save(); ctx.translate(CONFIG.safe + 200, CONFIG.safe + 95); ctx.rotate(0.02); ctx.scale(s, s);
  paint(INK, () => ctx.rect(-190, -78, 400, 170), 0);
  paint('#EFE7CF', () => ctx.rect(-200, -88, 400, 170), OL);
  CONFIG.text.caption.forEach((l, i) => txt(l, 0, -36 + i * 72, 58, { fill: INK, noStroke: true, maxW: 350 }));
  ctx.restore();
}
function drawPhones(t) {
  const P = [[175, 420, -0.18, 0], [905, 560, 0.14, 1], [560, 300, 0.05, 4]];
  P.forEach(([x, y, r, i]) => {
    const t0 = T.pops[i]; if (t < t0 || t > T.popsOut + 0.25) return;
    const s = life(t, t0, T.popsOut + (i * 0.04));
    ctx.save(); ctx.translate(x, y + Math.sin(t * 5 + i) * 10); ctx.rotate(r + wob(t - t0, 0.25)); ctx.scale(s, s);
    paint(INK, () => RR(-80, -140, 160, 280, 26), 0);
    paint(COLOR.cyan, () => RR(-66, -118, 132, 236, 12), 4);
    shade(() => RR(-66, -118, 132, 236, 12), () => ctx.rect(-66, -118, 132, 236), COLOR.white, 12, 3, 0.45);
    ctx.save(); ctx.translate(0, -20); ctx.scale(0.22, 0.22); drawPepperIcon(false); ctx.restore();
    paint(COLOR.red, () => heartPath(-28, 64, 18 + 4 * Math.sin(t * 12)), 4);
    paint(COLOR.yellow, () => starPath(28, 66, 22, 9), 4);
    ctx.restore();
  });
}
function drawBadges(t) {
  const POS = [[310, 560, -0.08], [770, 830, 0.07], [310, 1100, -0.05]];
  const fills = [COLOR.yellow, COLOR.magenta, COLOR.cyan];
  CONFIG.text.badges.forEach((b, i) => {
    const t0 = T.badges[i]; if (t < t0 || t > T.badgesOut + 0.35) return;
    const out = seg(t, T.badgesOut + i * 0.06, T.badgesOut + i * 0.06 + 0.25);
    const s = slam(t - t0, 1.28) * (1 - eInBack(out, 2)) * (1 + 0.035 * Math.sin((t - t0) * 6 + i));
    if (s <= 0) return;
    const [x, y, r] = POS[i];
    ctx.save(); ctx.translate(x, y); ctx.rotate(r + wob(t - t0, 0.2) + out * 1.5); const [sqx, sqy] = squash(t - t0, 0.12); ctx.scale(s * sqx, s * sqy);
    paint(INK, () => burstPath(232, 196, 14, 20 + i), 0);
    ctx.save(); ctx.translate(-8, -8); paint(fills[i], () => burstPath(232, 196, 14, 20 + i), OL + 1); ctx.restore();
    paint(COLOR.cream, () => circ(-8, -8, 172), OL);
    shade(() => circ(-8, -8, 172), () => ctx.rect(-180, 40, 360, 200), fills[i], 11, 3, 0.5);
    ctx.save(); ctx.translate(-8, -78);
    const dt = t - t0;
    if (b.icon === 'target') {
      const pulse = 1 + 0.06 * Math.sin(dt * 10);
      paint(COLOR.red, () => circ(0, 0, 62 * pulse), 6); paint('#FFFFFF', () => circ(0, 0, 42 * pulse), 5); paint(COLOR.red, () => circ(0, 0, 20 * pulse), 5);
      const k = eOutCubic(seg(dt, 0.25, 0.45)); const ax = lerp(-160, 0, k), ay = lerp(-110, 0, k);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(0.6 + wob(dt - 0.45, 0.25));
      paint(null, () => { ctx.moveTo(0, 0); ctx.lineTo(-90, 0); }, 8); paint(COLOR.cyan, () => { ctx.moveTo(-90, 0); ctx.lineTo(-110, -14); ctx.lineTo(-104, 0); ctx.lineTo(-110, 14); ctx.closePath(); }, 4);
      ctx.restore();
    } else if (b.icon === 'social') {
      const beat = 1 + 0.18 * Math.max(0, Math.sin(dt * 9));
      paint(COLOR.red, () => heartPath(0, 4, 46 * beat), 6);
      for (let j = 0; j < 3; j++) {
        const k = frac(dt * 0.8 + j / 3); const bx = (j - 1) * 70 + Math.sin(k * 8 + j) * 10, by = 30 - k * 110;
        ctx.save(); ctx.globalAlpha *= Math.sin(k * Math.PI); paint(j === 1 ? COLOR.cyan : COLOR.magenta, () => { circ(bx, by, 22); ctx.moveTo(bx - 6, by + 18); ctx.lineTo(bx - 16, by + 34); ctx.lineTo(bx + 4, by + 20); }, 4);
        fillOnly('#FFFFFF', () => heartPath(bx, by + 2, 9)); ctx.restore();
      }
    } else {
      ctx.save(); ctx.rotate(-0.15 + Math.sin(dt * 12) * 0.04);
      paint(COLOR.red, () => { ctx.moveTo(-60, -22); ctx.lineTo(30, -58); ctx.lineTo(30, 58); ctx.lineTo(-60, 22); ctx.closePath(); }, 6);
      paint(COLOR.yellow, () => RR(-78, -26, 26, 52, 6), 5);
      paint(INK, () => RR(-40, 20, 18, 40, 6), 0);
      for (let j = 0; j < 3; j++) { const k = frac(dt * 1.6 + j / 3); ctx.save(); ctx.globalAlpha *= 1 - k; paint(null, () => { ctx.arc(40, 0, 20 + k * 70, -0.7, 0.7); }, 7); ctx.restore(); }
      ctx.restore();
    }
    ctx.restore();
    b.lines.forEach((ln, j) => txt(ln, -8, 30 + j * 62, 64, { fill: INK, noStroke: true, maxW: 270 }));
    ctx.restore();
  });
}
function drawCoins(t) {
  const t0 = T.counterSpinEnd + 0.05; if (t < t0 || t > t0 + 2.2) return;
  for (let i = 0; i < 40; i++) {
    const d = rnd(i, 51) * 1.1, dt = t - t0 - d; if (dt < 0) continue;
    const x = rnd(i, 52) * W, y = -60 + dt * (700 + rnd(i, 53) * 500) + dt * dt * 900; if (y > H + 60) continue;
    const spin = Math.cos(dt * (8 + i % 5) + i);
    ctx.save(); ctx.translate(x + Math.sin(dt * 3 + i) * 30, y); ctx.scale(Math.max(0.15, Math.abs(spin)), 1);
    paint(spin > 0 ? COLOR.yellow : '#F2B705', () => circ(0, 0, 30), 5);
    if (spin > 0.4) txt('$', 0, 1, 38, { fill: COLOR.red, noStroke: true });
    ctx.restore();
  }
}
function drawPayoffText(t) {
  const L = CONFIG.text.payoff; if (t < T.payoff[0] || t >= T.endCard + 0.45) return;
  // each line on its own slanted print strip: [strip, text, shadow]
  const STY = [[INK, COLOR.yellow, COLOR.magenta], [COLOR.yellow, COLOR.red, INK], [COLOR.magenta, COLOR.white, INK]];
  L.forEach((ln, i) => {
    const t0 = T.payoff[i]; if (t < t0) return;
    const s = slam(t - t0, 1.25); const [sx, sy] = squash(t - t0, 0.18);
    const [strip, fill, sh] = STY[i % 3];
    ctx.save(); ctx.translate(540 + (i - 1) * 18, 220 + i * 150); ctx.rotate([-0.05, 0.03, -0.03][i % 3] + wob(t - t0, 0.12)); ctx.scale(s * sx, s * sy);
    const f = fit(ln, 118, W - CONFIG.safe * 2 - 60); const w = textW(ln, f) + 70;
    paint(INK, () => ctx.rect(-w / 2 + 10, -f * 0.55 + 10, w, f * 1.1), 0);
    paint(strip, () => ctx.rect(-w / 2, -f * 0.55, w, f * 1.1), OL);
    txt(ln, 0, 2, f, { fill, shadow: sh, lw: 10 });
    ctx.restore();
  });
}

/* ============================ HOOK ============================ */
function drawIntroBlack(t) {
  ctx.fillStyle = INK; ctx.fillRect(-100, -100, W + 200, H + 200);
  // flickering vinyl scratch line
  const k = Math.floor(t * 30);
  ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.globalAlpha = 0.85; ctx.beginPath();
  const y = 960 + (hash(k) - 0.5) * 300;
  for (let x = -20, i = 0; x < W + 40; x += 60, i++) ctx.lineTo(x, y + (hash(k * 31 + i) - 0.5) * 120);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.6; ctx.beginPath(); circ(540, 960, 30 + 20 * hash(k + 3)); ctx.fill();
  ctx.restore();
}
function bamPanel(t, scale = 1, bgOnly = false) {
  fillOnly(COLOR.red, () => ctx.rect(-100, -100, W + 200, H + 200));
  ctx.save(); ctx.translate(540, 900); ctx.rotate(t * 0.6);
  ctx.fillStyle = 'rgba(255,214,10,0.35)'; ctx.beginPath();
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; ctx.moveTo(0, 0); ctx.arc(0, 0, 2400, a, a + TAU / 36); ctx.closePath(); }
  ctx.fill(); ctx.restore();
  fillOnly(dotPat(COLOR.magenta, 22, 6), () => ctx.rect(-100, -100, W + 200, H + 200), 0.55);
  if (bgOnly) return;
  const s = slam(t - T.bam, 1.3) * scale;
  ctx.save(); ctx.translate(540, 900); ctx.rotate(-0.1 + wob(t - T.bam, 0.2)); const [sx, sy] = squash(t - T.bam, 0.2); ctx.scale(s * sx, s * sy);
  paint(INK, () => burstPath(520, 360, 15, 2), 0);
  ctx.translate(-14, -14);
  paint(COLOR.yellow, () => burstPath(520, 360, 15, 2), OL + 4);
  paint(COLOR.white, () => burstPath(330, 260, 15, 7), 0);
  txt(CONFIG.text.bam, 0, 10, 300, { fill: COLOR.red, shadow: INK, maxW: 720, lw: 22 });
  ctx.restore();
}
function drawHookTop(t, top) {
  // top panel (title). `top` = panel bottom edge in screen px
  ctx.save(); ctx.beginPath(); ctx.rect(-100, -100, W + 200, top + 100); ctx.clip();
  fillOnly(COLOR.yellow, () => ctx.rect(-100, -100, W + 200, top + 200));
  fillOnly(dotPat(COLOR.red, 20, 4.5), () => ctx.rect(-100, -100, W + 200, top + 200), 0.5);
  speedLinesRadial(540, 380, 340, 0.12, 40, 5);
  // the BAM burst gets knocked off to the corner
  const out = seg(t, T.split, T.split + 0.25);
  if (out < 1) { ctx.save(); ctx.translate(lerp(540, -200, eInCubic(out)), lerp(900, -100, eInCubic(out))); ctx.rotate(-out * 2.5); ctx.scale(1 - out * 0.6, 1 - out * 0.6); paint(COLOR.yellow, () => burstPath(520, 360, 15, 2), OL + 4); txt(CONFIG.text.bam, 0, 10, 300, { fill: COLOR.red, shadow: INK, maxW: 720, lw: 22 }); ctx.restore(); }
  const ys = [190, 400, 612], sizes = [235, 255, 240];
  const wordsOut = seg(t, T.hookOut, T.hookOut + 0.3);
  CONFIG.text.title.forEach((w, i) => {
    const t0 = T.words[i]; if (t < t0) return;
    const s = slam(t - t0, 1.25); const [sx, sy] = squash(t - t0, 0.22);
    ctx.save(); ctx.translate(540 + (i - 1) * 40 * (i === 2 ? 0 : 1), ys[i] - wordsOut * 900); ctx.rotate([-0.06, 0.04, -0.03][i] + wob(t - t0, 0.16)); ctx.scale(s * sx, s * sy);
    if (i < 2) txt(w, 0, 0, sizes[i], { fill: COLOR.red, shadow: COLOR.magenta, maxW: 900, lw: 16 });
    else {
      // INVISIBLE?: ghost flicker
      const fl = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 17)) * (hash(Math.floor(t * 12)) > 0.25 ? 1 : 0.35);
      txt(w, -18 + Math.sin(t * 9) * 10, 8, sizes[i], { fill: '#FFFFFF', noStroke: true, alpha: 0.28, maxW: 920 });
      txt(w, 0, 0, sizes[i], { fill: '#FFFFFF', fillAlpha: fl, shadow: COLOR.magenta, maxW: 920, lw: 14, alpha: 0.55 + 0.45 * fl });
    }
    ctx.restore();
  });
  ctx.restore();
  // panel border line
  ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-100, top - 10, W + 200, 20); ctx.fillStyle = INK; ctx.fillRect(-100, top - 20, W + 200, 12); ctx.fillRect(-100, top + 8, W + 200, 12); ctx.restore();
}

/* ============================ END CARD ============================ */
function drawEndCard(t) {
  const dt = t - T.endCard;
  const settle = 1 - seg(t, T.hold - 0.2, T.hold + 0.5); // rays slow to a stop for the final hold
  // background
  fillOnly(COLOR.red, () => ctx.rect(-100, -100, W + 200, H + 200));
  const rot = (Math.min(t, T.hold + 0.5) - T.endCard) * 0.35 - (1 - settle) * 0;
  ctx.save(); ctx.translate(540, 620); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath();
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; ctx.moveTo(0, 0); ctx.arc(0, 0, 2600, a, a + TAU / 40); ctx.closePath(); }
  ctx.fill(); ctx.restore();
  // radial halftone (dots bigger towards the edges)
  ctx.save(); ctx.fillStyle = '#C8102E'; ctx.globalAlpha = 0.55; ctx.beginPath();
  for (let y = -20, r = 0; y < H + 40; y += 34, r++) for (let x = (r % 2) * 17 - 20; x < W + 40; x += 34) {
    const d = Math.hypot(x - 540, y - 640) / 1200; const rr = clamp(d, 0, 1) * 13 + 1; ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU);
  }
  ctx.fill(); ctx.restore();
  // flames swirl in and form the logo
  const LX = 540, LY = 610, form = seg(t, T.endCard + 0.05, T.logo);
  if (t < T.logo + 0.4) {
    for (let i = 0; i < 26; i++) {
      const k = clamp(form * 1.05 - rnd(i, 61) * 0.05);
      const a = i / 26 * TAU + k * 7 + rnd(i, 62);
      const r = (1 - eInQuad(k)) * (520 + rnd(i, 63) * 300);
      const burst = seg(t, T.logo, T.logo + 0.4); const rb = burst * 700;
      const x = LX + Math.cos(a) * (r + rb), y = LY + Math.sin(a) * (r + rb) * 0.9;
      const fs = (1.2 + rnd(i, 64) * 1.1) * (1 - burst) * (1 - 0.4 * k) * (0.85 + 0.15 * Math.sin(t * 30 + i));
      if (fs <= 0.02) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI); ctx.scale(fs, fs);
      paint(i % 3 === 0 ? COLOR.white : COLOR.yellow, () => { ctx.moveTo(0, -60); ctx.bezierCurveTo(36, -20, 34, 30, 0, 40); ctx.bezierCurveTo(-34, 30, -36, -20, 0, -60); ctx.closePath(); }, 5);
      fillOnly(COLOR.red, () => { ctx.moveTo(0, -16); ctx.bezierCurveTo(14, 4, 12, 26, 0, 30); ctx.bezierCurveTo(-12, 26, -14, 4, 0, -16); });
      ctx.restore();
    }
  }
  if (t >= T.logo) {
    const s = slam(t - T.logo, 1.3); const pulse = 1 + 0.025 * Math.sin((t - T.logo) * 5);
    // flash ring
    const fr = seg(t, T.logo, T.logo + 0.35); if (fr < 1) { ctx.save(); ctx.globalAlpha = 1 - fr; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 40 * (1 - fr) + 4; ctx.beginPath(); circ(LX, LY - 40, 120 + fr * 600); ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.translate(LX, LY - 80); ctx.scale(s * pulse, s * pulse); ctx.rotate(wob(t - T.logo, 0.15) - 0.12);
    paint(COLOR.yellow, () => burstPath(215, 175, 16, 40), OL + 1);
    ctx.save(); ctx.translate(-8, 205); ctx.scale(0.72, 0.72); drawPepperIcon(true, Math.max(0, 1 - (t - T.logo - 0.3) * 2) * (t > T.logo + 0.3 ? 1 : 0)); ctx.restore();
    ctx.restore();
    const ws = slam(t - T.logo - 0.08, 1.25);
    ctx.save(); ctx.translate(LX, LY + 230); ctx.scale(ws, ws); ctx.rotate(-0.03);
    txt(CONFIG.brand.wordmark[0], 0, 0, 150, { fill: COLOR.yellow, shadow: INK, maxW: W - CONFIG.safe * 2, lw: 14, sh: 10 });
    txt(CONFIG.brand.wordmark[1], 0, 130, 120, { fill: '#FFFFFF', shadow: INK, maxW: 520, lw: 12, sh: 9 });
    ctx.restore();
  }
  // tagline
  if (t >= T.tagline) {
    const s = slam(t - T.tagline, 1.25); ctx.save(); ctx.translate(540, 1155); ctx.rotate(-0.02 + wob(t - T.tagline, 0.1)); ctx.scale(s, s);
    paint(INK, () => RR(-430 + 10, -62 + 10, 860, 124, 20), 0);
    paint(COLOR.yellow, () => RR(-430, -62, 860, 124, 20), OL);
    txt(CONFIG.brand.tagline, 0, 2, 84, { fill: COLOR.red, maxW: 800, lw: 0, noStroke: true });
    ctx.restore();
  }
  if (t >= T.cta) {
    const s = slam(t - T.cta, 1.2) * (1 + 0.04 * Math.sin((t - T.cta) * 7)); ctx.save(); ctx.translate(540, 1310); ctx.scale(s, s);
    txt(CONFIG.brand.cta, 0, 0, 70, { fill: '#FFFFFF', shadow: INK, maxW: W - CONFIG.safe * 2, lw: 10 });
    ctx.restore();
  }
  // contacts
  const rows = [
    { icon: 'phone', text: CONFIG.contact.phone, y: 1470 },
    { icon: 'mail', text: CONFIG.contact.email, y: 1590 },
    { icon: null, text: CONFIG.contact.services, y: 1725 },
  ];
  rows.forEach((r, i) => {
    const t0 = T.contacts[i]; if (t < t0) return;
    const s = slam(t - t0, 1.2) * (1 + (i < 2 ? 0.012 * Math.sin((t - t0) * 4 + i) : 0));
    ctx.save(); ctx.translate(540, r.y); ctx.scale(s, s);
    if (r.icon) {
      const bw = 820;
      paint(INK, () => RR(-bw / 2 + 8, -48 + 8, bw, 96, 48), 0);
      paint('#FFFFFF', () => RR(-bw / 2, -48, bw, 96, 48), OL);
      paint(COLOR.cyan, () => circ(-bw / 2 + 52, 0, 34), 5);
      if (r.icon === 'phone') paint(INK, () => { ctx.save(); ctx.translate(-bw / 2 + 52, 0); ctx.rotate(-0.6); RR(-8, -20, 16, 40, 6); ctx.rect(-14, -22, 28, 10); ctx.rect(-14, 12, 28, 10); ctx.restore(); }, 0);
      else paint('#FFFFFF', () => { ctx.rect(-bw / 2 + 32, -14, 40, 28); ctx.moveTo(-bw / 2 + 32, -14); ctx.lineTo(-bw / 2 + 52, 4); ctx.lineTo(-bw / 2 + 72, -14); }, 4);
      txt(r.text, 30, 2, 62, { fill: INK, noStroke: true, maxW: bw - 150 });
    } else txt(r.text, 0, 0, 50, { fill: COLOR.yellow, shadow: INK, lw: 8, maxW: W - CONFIG.safe * 2, sh: 5 });
    ctx.restore();
  });
}
// halftone dissolve: dots grow from bottom to top and reveal `drawB`
function halftoneReveal(k, drawB, color) {
  const sp = 60; ctx.save(); ctx.beginPath();
  for (let y = 0, r = 0; y < H + sp; y += sp * 0.866, r++) {
    const delay = 1 - y / H; const kk = clamp((k * 1.6 - delay * 0.6));
    const rad = eInQuad(kk) * sp * 0.75; if (rad <= 0.5) continue;
    for (let x = (r % 2) * sp / 2; x < W + sp; x += sp) { ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, TAU); }
  }
  ctx.clip(); drawB(); ctx.restore();
}

/* ============================ FRAME ============================ */
function renderFrame(t) {
  t = clamp(t, 0, CONFIG.duration - 1e-6);
  curT = t; inkStep = Math.floor(t * CONFIG.fx.inkFps); inkN = 0;
  ctx = mainCtx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
  const [sx, sy, sr] = getShake(t);
  ctx.save(); ctx.translate(540 + sx, 960 + sy); ctx.rotate(sr); ctx.translate(-540, -960);

  if (t < T.bam) drawIntroBlack(t);
  else if (t < T.split) bamPanel(t);
  else if (t < T.endCard + 0.45) {
    const cam = getCam(t);
    const hookTop = t < T.hookOut + 0.36 ? lerp(760, -40, eInOut(seg(t, T.hookOut, T.hookOut + 0.35))) : null;
    // bottom panel slams up from below on the split
    const slideUp = t < T.split + 0.2 ? (1 - eOutBack(seg(t, T.split, T.split + 0.2), 1.4)) * 1200 : 0;
    if (hookTop !== null) { cam.sy += slideUp; ctx.save(); ctx.beginPath(); ctx.rect(-100, hookTop + slideUp, W + 200, H + 200); ctx.clip(); }
    drawWorldComposite(t, cam);
    if (hookTop !== null) { ctx.restore(); bamPanelBehind(t, hookTop, slideUp); drawHookTop(t, hookTop + slideUp * 0); }
    // overlays
    if (t > T.heads && t < T.heads + 0.4) speedLinesRadial(540, 1000, 520, 0.5 * (1 - seg(t, T.heads + 0.2, T.heads + 0.4)), 50, 9);
    if (t > T.jawDrop && t < T.jawDrop + 0.45) speedLinesRadial(540, 820, 430, 0.45 * (1 - seg(t, T.jawDrop + 0.25, T.jawDrop + 0.45)), 50, 3);
    if (t > T.stampede + 0.05 && t < T.squish + 0.3) speedLinesH(1200, 1900, 0.5, 1, 4);
    if (t > T.kapow && t < T.skidEnd) speedLinesH(1150, 1500, 0.5, 1, 6);
    // comic panel border slams in on the deadpan close-up
    if (t > T.deadpan && t < T.wide) { const k = eOutBack(seg(t, T.deadpan, T.deadpan + 0.15), 2); panelBorder(lerp(-40, 26, k) - 20 * seg(t, T.wide - 0.12, T.wide)); }
    drawCaption(t);
    drawPhones(t);
    drawCounter(t);
    drawCoins(t);
    drawBadges(t);
    drawPayoffText(t);
    if (t >= T.endCard) halftoneReveal(seg(t, T.endCard, T.endCard + 0.42), () => drawEndCard(t));
  } else drawEndCard(t);
  ctx.restore();
  // paper grain (12fps jitter)
  const g = grainTex(); const gk = Math.floor(t * 12);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = CONFIG.fx.grain;
  ctx.drawImage(g, -hash(gk) * 40, -hash(gk + 9) * 40, W + 60, H + 60); ctx.restore();
}
function bamPanelBehind(t, top, slideUp) {
  if (slideUp <= 0.5) return;
  ctx.save(); ctx.beginPath(); ctx.rect(-100, top, W + 200, slideUp); ctx.clip(); bamPanel(t, 1, true); ctx.restore();
}
function drawWorldComposite(t, cam) {
  if (t < T.burst) { drawWorld(t, cam, GREY); return; }
  const k = seg(t, T.burst, T.burst + 0.55);
  if (k >= 1) { drawWorld(t, cam, COLOR); return; }
  drawWorld(t, cam, GREY);
  // render the colour world to a layer and reveal it through a halftone starburst
  if (!layerC) { layerC = makeCanvas(W, H); maskC = makeCanvas(W, H); }
  const lc = layerC.getContext('2d'), mc = maskC.getContext('2d');
  const prev = ctx, saveInk = inkN;
  ctx = lc; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); drawWorld(t, cam, COLOR);
  ctx = mc; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
  const [cx, cy] = worldToScreen(cam, 540, 900);
  const R = eOutCubic(k) * 2300;
  ctx.fillStyle = '#000';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * 0.6); ctx.beginPath(); burstPath(R, R * 0.78, 14, 77); ctx.fill(); ctx.restore();
  ctx.beginPath();
  const sp = 46;
  for (let y = 0, r = 0; y < H + sp; y += sp * 0.866, r++) for (let x = (r % 2) * sp / 2; x < W + sp; x += sp) {
    const d = Math.hypot(x - cx, y - cy); const rr = (1 - (d - R * 0.8) / 320) * sp * 0.6; if (rr > 0.5) { ctx.moveTo(x + Math.min(rr, sp), y); ctx.arc(x, y, Math.min(rr, sp), 0, TAU); }
  }
  ctx.fill();
  ctx.globalCompositeOperation = 'source-in'; ctx.drawImage(layerC, 0, 0); ctx.globalCompositeOperation = 'source-over';
  ctx = prev; inkN = saveInk;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const [sx, sy, sr] = getShake(t); ctx.translate(540 + sx, 960 + sy); ctx.rotate(sr); ctx.translate(-540, -960);
  ctx.drawImage(maskC, 0, 0);
  // inked burst edge + yellow flash ring
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * 0.6); ctx.globalAlpha = 1 - k;
  ctx.beginPath(); burstPath(R * 0.98, R * 0.76, 14, 77); ctx.lineWidth = 26; ctx.strokeStyle = COLOR.yellow; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore(); ctx.restore();
}

/* ============================ AUDIO ============================ */
function buildSfxList() {
  const L = []; const add = (time, fn, o = {}) => L.push([time, fn, o]);
  add(T.scratch, 'scratch');
  add(T.bam, 'boom', { size: 1.2 });
  T.words.forEach((w, i) => add(w, 'impact', { pitch: [1, 1.15, 0.85][i], g: i === 2 ? 1 : 0.8 }));
  add(T.words[2] + 0.05, 'ghost', { dur: 0.9, g: 0.35 });
  add(T.split, 'whoosh', { dur: 0.22, up: true, g: 0.6 });
  add(T.hookOut, 'whoosh', { dur: 0.35, up: false, g: 0.8 });
  add(T.caption, 'pop', { f: 520, g: 0.6 });
  add(T.counterIn, 'pop', { f: 760 });
  // sign waves: one whoosh per swing (zero crossings of the wave)
  for (let k = 0; ; k++) { const tt = T.waveStart + k / (2 * T.waveHz) + 0.05; if (tt > T.waveEnd) break; add(tt, 'whoosh', { dur: 0.2, up: k % 2 === 0, g: 0.45 + k * 0.12, pan: k % 2 ? 0.25 : -0.05 }); }
  add(T.ghost - 0.08, 'whoosh', { dur: 0.3, up: true, g: 0.8 });
  add(T.ghost + 0.02, 'ghost', { dur: 1.3, g: 0.9 });
  add(T.ghostDots, 'pop', { f: 420, g: 0.5 });
  add(T.ghostEnd + 0.05, 'pop', { f: 900, g: 0.5 });
  add(T.tumbleweed, 'rustle', { dur: 1.6 });
  add(T.cricket, 'cricket', { dur: T.cricketEnd - T.cricket });
  add(T.deadpan, 'tick', { f: 1800, g: 1.6 });
  add(T.pigeonIn + 0.05, 'flap', { n: 4, g: 0.7 });
  add(T.pigeonLand, 'pop', { f: 300, g: 0.4 });
  add(T.pigeonLook + 0.05, 'coo', { n: 2, g: 0.8 });
  add(T.pfft, 'pfft');
  add(T.pigeonOff, 'flap', { n: 5, g: 0.8 });
  add(T.wide, 'whoosh', { dur: 0.18, up: false, g: 0.4 });
  add(T.glitch, 'glitch');
  add(T.glitch + 0.1, 'trombone');
  add(T.jawDrop + 0.1, 'clonk');
  add(T.help, 'squeak'); add(T.help + 0.38, 'squeak', { g: 0.8, pitch: 1.12 });
  add(T.help + 0.05, 'clonk', { g: 0.6, pitch: 0.7 });
  add(T.kapow, 'boom', { size: 1.3 }); add(T.kapow, 'crash');
  add(T.kapow + 0.06, 'screech', { dur: T.skidEnd - T.kapow });
  add(T.glint, 'ting');
  add(T.relax, 'thump');
  add(T.relax + 0.2, 'pop', { f: 1200, g: 0.5 });
  add(T.relax + 0.35, 'sizzle', { dur: 0.55, g: 0.45 });
  add(T.relaxOut, 'pop', { f: 500, g: 0.45 });
  add(T.snap, 'snap');
  add(T.snap + 0.05, 'riser', { dur: T.burst - T.snap - 0.03 });
  add(T.burst, 'boom', { size: 1.25 }); add(T.burst + 0.02, 'whoosh', { dur: 0.5, up: true, g: 0.7 });
  T.pops.forEach((p, i) => add(p, 'pop', { f: 600 + i * 120, g: 0.9, pan: [-0.5, 0.5, -0.3, 0.4, 0][i] }));
  add(T.heads, 'boing');
  add(T.stampede, 'rumble', { dur: 1.4 });
  add(T.squish, 'squish');
  add(T.squish + 0.35, 'scuffle', { dur: T.salPop - T.squish - 0.4, g: 0.2 });
  add(T.popsOut, 'pop', { f: 1100, g: 0.45 });
  add(T.counterFlip, 'pop', { f: 500, g: 0.7 });
  { const a = T.counterFlip + 0.22, b = T.counterSpinEnd; let tt = a, i = 0; while (tt < b - 0.02) { add(tt, 'tick', { f: 2200 + i * 30, g: 0.8 }); tt += lerp(0.075, 0.028, (tt - a) / (b - a)); i++; } }
  add(T.counterSpinEnd, 'kaching');
  add(T.counterSpinEnd + 0.08, 'coins', { dur: 1.6 });
  T.badges.forEach((b, i) => { add(b, 'impact', { pitch: [1, 1.1, 1.2][i], g: 1 }); add(b + 0.3, 'pop', { f: 900 + i * 200, g: 0.5 }); });
  add(T.badges[0] + 0.33, 'tick', { f: 900, g: 1.4 });
  add(T.badges[1] + 0.5, 'pop', { f: 1300, g: 0.4 }); add(T.badges[1] + 0.85, 'pop', { f: 1500, g: 0.35 });
  add(T.badges[2] + 0.3, 'honk', { g: 0.8 });
  add(T.badgesOut, 'whoosh', { dur: 0.3, up: true, g: 0.7 });
  add(T.salPop, 'poof'); add(T.salPop + 0.02, 'boing', { g: 0.7, f: 260 });
  add(T.wink, 'ting');
  add(T.pigeonBack, 'flap', { n: 4, g: 0.6 });
  add(T.pigeonBack + 0.42, 'coo', { n: 1, g: 0.8 });
  add(T.pigeonDing, 'ding', { g: 0.8 });
  add(T.pigeonLeave, 'flap', { n: 5, g: 0.6 });
  T.payoff.forEach((p, i) => add(p, 'impact', { pitch: 1.2 + i * 0.1, g: 0.6 }));
  add(T.payoff[2] + 0.45, 'coins', { dur: 0.8, g: 0.6 });
  add(T.payoff[2] + 1.0, 'kaching', { g: 0.35 });
  add(T.endCard, 'whoosh', { dur: 0.4, up: true, g: 0.8 });
  add(T.endCard + 0.05, 'sizzle', { dur: T.logo - T.endCard + 0.25 });
  add(T.logo, 'ding', { big: true, g: 1 });
  add(T.logo, 'thump', { g: 0.8 });
  add(T.tagline, 'impact', { pitch: 1.1, g: 0.8 });
  add(T.cta, 'pop', { f: 700, g: 0.6 });
  T.contacts.forEach((c, i) => add(c, 'pop', { f: 800 + i * 150, g: 0.45 }));
  return L;
}

const SFX = {
  scratch(S, t) {
    const n = S.noise(t, 0.4), bp = S.filt('bandpass', 900, 5);
    bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(3800, t + 0.09); bp.frequency.exponentialRampToValueAtTime(500, t + 0.2); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.3);
    const g = S.env(t, 0.005, 0.38, 1.4); n.connect(bp).connect(g).connect(S.out);
    const o = S.osc('sawtooth', 300, t, 0.38); o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(950, t + 0.09); o.frequency.exponentialRampToValueAtTime(180, t + 0.2); o.frequency.exponentialRampToValueAtTime(700, t + 0.3);
    o.connect(S.filt('lowpass', 2200, 1)).connect(S.env(t, 0.005, 0.36, 0.22)).connect(S.out);
  },
  boom(S, t, o) {
    const sz = o.size || 1;
    const s = S.osc('sine', 120, t, 0.9); s.frequency.setValueAtTime(130 * sz, t); s.frequency.exponentialRampToValueAtTime(34, t + 0.6);
    s.connect(S.env(t, 0.004, 0.85, 1.3 * sz)).connect(S.out);
    S.noise(t, 0.4).connect(S.filt('lowpass', 500, 0.7)).connect(S.env(t, 0.002, 0.35, 1.1 * sz)).connect(S.out);
    S.noise(t, 0.06).connect(S.filt('highpass', 2500, 0.7)).connect(S.env(t, 0.001, 0.05, 0.45)).connect(S.out);
  },
  impact(S, t, o) {
    const p = o.pitch || 1;
    const s = S.osc('sine', 180, t, 0.4); s.frequency.setValueAtTime(190 * p, t); s.frequency.exponentialRampToValueAtTime(55, t + 0.25);
    s.connect(S.env(t, 0.003, 0.32, 1.0)).connect(S.out);
    S.noise(t, 0.12).connect(S.filt('bandpass', 1400 * p, 0.9)).connect(S.env(t, 0.001, 0.11, 0.7)).connect(S.out);
  },
  whoosh(S, t, o) {
    const d = o.dur || 0.3; const n = S.noise(t, d + 0.05); const bp = S.filt('bandpass', 600, 1.3);
    const [a, b] = o.up === false ? [2600, 350] : [350, 2600];
    bp.frequency.setValueAtTime(a, t); bp.frequency.exponentialRampToValueAtTime(b, t + d);
    const g = S.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(3.4, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    n.connect(bp).connect(g).connect(S.pan(o.pan || 0));
  },
  pop(S, t, o) {
    const f = o.f || 700; const s = S.osc('sine', f, t, 0.12); s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 2.3, t + 0.05);
    s.connect(S.env(t, 0.002, 0.09, 0.8)).connect(S.pan(o.pan || 0));
    S.noise(t, 0.02).connect(S.filt('highpass', 3000, 0.7)).connect(S.env(t, 0.001, 0.015, 0.25)).connect(S.out);
  },
  boing(S, t, o) {
    const f = o.f || 190; const s = S.osc('triangle', f, t, 0.8); s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * 1.7, t + 0.6);
    const lfo = S.osc('sine', 17, t, 0.8); const lg = S.ac.createGain(); lg.gain.setValueAtTime(f * 0.35, t); lg.gain.linearRampToValueAtTime(0, t + 0.7); lfo.connect(lg).connect(s.frequency);
    s.connect(S.env(t, 0.004, 0.7, 0.9)).connect(S.out);
  },
  squish(S, t) {
    const n = S.noise(t, 0.4); const lp = S.filt('lowpass', 3000, 3); lp.frequency.setValueAtTime(3500, t); lp.frequency.exponentialRampToValueAtTime(180, t + 0.3);
    n.connect(lp).connect(S.env(t, 0.003, 0.35, 1.5)).connect(S.out);
    const s = S.osc('sine', 300, t, 0.35); s.frequency.setValueAtTime(320, t); s.frequency.exponentialRampToValueAtTime(70, t + 0.3);
    const lfo = S.osc('sine', 28, t, 0.35); const lg = S.ac.createGain(); lg.gain.value = 60; lfo.connect(lg).connect(s.frequency);
    s.connect(S.env(t, 0.003, 0.3, 0.8)).connect(S.out);
  },
  kaching(S, t) {
    S.noise(t, 0.05).connect(S.filt('highpass', 1800, 1)).connect(S.env(t, 0.001, 0.05, 0.9)).connect(S.out);
    S.osc('square', 180, t, 0.05).connect(S.env(t, 0.001, 0.04, 0.25)).connect(S.out);
    for (const [dt, gg] of [[0.07, 1], [0.15, 0.7]]) [2093, 2637, 3136, 4186, 5274].forEach((f, i) => {
      S.osc('sine', f * (1 + i * 0.002), t + dt, 1.4).connect(S.env(t + dt, 0.002, 1.3, 0.22 * gg / (1 + i * 0.4))).connect(S.out);
    });
  },
  coins(S, t, o) {
    const r = mulberry32(99);
    for (let i = 0; i < 34; i++) {
      const tt = t + r() * (o.dur || 1.5), f = 3000 + r() * 3200, p = r() * 1.6 - 0.8, g = 0.12 + r() * 0.12;
      const pn = S.pan(p);
      S.osc('sine', f, tt, 0.2).connect(S.env(tt, 0.001, 0.16, g)).connect(pn);
      S.osc('sine', f * 1.51, tt, 0.12).connect(S.env(tt, 0.001, 0.09, g * 0.5)).connect(pn);
    }
  },
  snap(S, t) {
    S.noise(t, 0.06).connect(S.filt('bandpass', 3200, 1.2)).connect(S.env(t, 0.0008, 0.045, 2.2)).connect(S.out);
    S.osc('sine', 1600, t, 0.03).connect(S.env(t, 0.0005, 0.02, 0.4)).connect(S.out);
  },
  ghost(S, t, o) {
    const d = o.dur || 1.3;
    const s = S.osc('triangle', 300, t, d + 0.1); s.frequency.setValueAtTime(280, t); s.frequency.linearRampToValueAtTime(560, t + d * 0.35); s.frequency.linearRampToValueAtTime(240, t + d);
    const lfo = S.osc('sine', 6, t, d + 0.1); const lg = S.ac.createGain(); lg.gain.value = 22; lfo.connect(lg).connect(s.frequency);
    const g = S.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.18); g.gain.setValueAtTime(0.45, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const lp = S.filt('lowpass', 1400, 1);
    const dl = S.ac.createDelay(1); dl.delayTime.value = 0.13; const fb = S.ac.createGain(); fb.gain.value = 0.38; dl.connect(fb).connect(dl);
    s.connect(lp).connect(g); g.connect(S.out); g.connect(dl); dl.connect(S.trimNode(0.6));
  },
  cricket(S, t, o) {
    const d = o.dur || 1;
    for (let c = 0; c < 2; c++) for (let tt = t + c * 0.22; tt < t + d; tt += 0.48) for (let p = 0; p < 3; p++) {
      const ts = tt + p * 0.045; const f = c ? 4300 : 4700;
      S.osc('sine', f, ts, 0.04).connect(S.env(ts, 0.004, 0.03, c ? 0.4 : 0.5)).connect(S.pan(c ? 0.45 : -0.35));
    }
  },
  trombone(S, t) {
    const notes = [[293.66, 0.26], [277.18, 0.26], [261.63, 0.26], [246.94, 0.95]]; let tt = t;
    notes.forEach(([f, d], i) => {
      const o = S.osc('sawtooth', f, tt, d + 0.05);
      if (i === 3) { o.frequency.setValueAtTime(f, tt); o.frequency.linearRampToValueAtTime(f * 0.85, tt + d); const lfo = S.osc('sine', 5.5, tt, d); const lg = S.ac.createGain(); lg.gain.value = 6; lfo.connect(lg).connect(o.frequency); }
      const lp = S.filt('lowpass', 600, 4); lp.frequency.setValueAtTime(350, tt); lp.frequency.linearRampToValueAtTime(1500, tt + 0.1); lp.frequency.linearRampToValueAtTime(700, tt + d);
      const g = S.ac.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.32, tt + 0.03); g.gain.setValueAtTime(0.32, tt + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
      o.connect(lp).connect(g).connect(S.out); tt += d + 0.03;
    });
  },
  screech(S, t, o) {
    const d = o.dur || 0.5;
    const s = S.osc('sawtooth', 1900, t, d + 0.1); s.frequency.setValueAtTime(2100, t); s.frequency.linearRampToValueAtTime(1300, t + d);
    const lfo = S.osc('sine', 38, t, d + 0.1); const lg = S.ac.createGain(); lg.gain.value = 140; lfo.connect(lg).connect(s.frequency);
    const pn = S.ac.createStereoPanner(); pn.pan.setValueAtTime(0.7, t); pn.pan.linearRampToValueAtTime(0.15, t + d); pn.connect(S.out);
    s.connect(S.filt('bandpass', 2200, 3)).connect(S.envH(t, 0.02, d, 0.22)).connect(pn);
    S.noise(t, d + 0.1).connect(S.filt('bandpass', 3200, 2)).connect(S.envH(t, 0.02, d, 0.5)).connect(pn);
    S.noise(t, d + 0.1).connect(S.filt('lowpass', 220, 0.7)).connect(S.envH(t, 0.02, d, 0.7)).connect(pn);
  },
  rumble(S, t, o) {
    const d = o.dur || 1.3;
    const g = S.envH(t, 0.15, d, 1.6);
    const tr = S.ac.createGain(); tr.gain.value = 0.6; const lfo = S.osc('sine', 9, t, d + 0.4); const lg = S.ac.createGain(); lg.gain.value = 0.4; lfo.connect(lg).connect(tr.gain);
    S.noise(t, d + 0.4).connect(S.filt('lowpass', 140, 0.8)).connect(tr).connect(g).connect(S.out);
    S.osc('sine', 48, t, d + 0.4).connect(S.envH(t, 0.15, d, 0.5)).connect(S.out);
    const r = mulberry32(5); for (let tt = t; tt < t + d; tt += 0.07 + r() * 0.05) S.osc('sine', 90 + r() * 40, tt, 0.1).connect(S.env(tt, 0.002, 0.08, 0.35)).connect(S.pan(r() - 0.5));
  },
  sizzle(S, t, o) {
    const d = o.dur || 0.9;
    const g = S.ac.createGain(); g.gain.setValueAtTime(0.0001, t); const r = mulberry32(17);
    for (let tt = t; tt < t + d; tt += 0.012) g.gain.setValueAtTime((0.1 + r() * 0.35) * Math.min(1, (tt - t) * 6) * Math.min(1, (t + d - tt) * 5), tt);
    g.gain.setValueAtTime(0, t + d);
    S.noise(t, d + 0.05).connect(S.filt('highpass', 3500, 0.7)).connect(g).connect(S.out);
    for (let i = 0; i < 26; i++) { const tt = t + r() * d; S.noise(tt, 0.01).connect(S.filt('bandpass', 2000 + r() * 4000, 2)).connect(S.env(tt, 0.0005, 0.008, 0.6)).connect(S.pan(r() * 1.4 - 0.7)); }
  },
  ding(S, t, o) {
    const big = o.big; const base = big ? [659.25, 830.61, 987.77, 1318.5] : [1318.5];
    base.forEach((f, j) => {
      const tt = t + j * 0.025;
      [[1, 0.5], [2.0, 0.22], [2.76, 0.12], [5.4, 0.05]].forEach(([m, g]) => S.osc('sine', f * m, tt, big ? 2.4 : 1.6).connect(S.env(tt, 0.002, big ? 2.2 : 1.4, g * (big ? 0.55 : 0.8))).connect(S.out));
    });
  },
  squeak(S, t, o) {
    const p = o.pitch || 1; const s = S.osc('square', 900 * p, t, 0.3);
    s.frequency.setValueAtTime(900 * p, t); s.frequency.linearRampToValueAtTime(1750 * p, t + 0.07); s.frequency.linearRampToValueAtTime(1250 * p, t + 0.14); s.frequency.linearRampToValueAtTime(1850 * p, t + 0.24);
    s.connect(S.filt('lowpass', 3000, 1)).connect(S.envH(t, 0.01, 0.26, 0.13)).connect(S.out);
  },
  flap(S, t, o) {
    for (let i = 0; i < (o.n || 3); i++) { const tt = t + i * 0.085; S.noise(tt, 0.07).connect(S.filt('bandpass', 700, 0.8)).connect(S.env(tt, 0.004, 0.06, 1.8)).connect(S.out); }
  },
  pfft(S, t) {
    S.noise(t, 0.06).connect(S.filt('bandpass', 1500, 1)).connect(S.env(t, 0.002, 0.05, 0.9)).connect(S.out);
    const s = S.osc('sawtooth', 75, t + 0.03, 0.4); const am = S.ac.createGain(); am.gain.value = 0.5; const lfo = S.osc('square', 32, t, 0.45); const lg = S.ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
    s.connect(S.filt('lowpass', 900, 1)).connect(am).connect(S.envH(t + 0.03, 0.02, 0.32, 0.7)).connect(S.out);
    S.noise(t + 0.03, 0.4).connect(S.filt('bandpass', 900, 1)).connect(S.envH(t + 0.03, 0.02, 0.32, 0.35)).connect(S.out);
  },
  tick(S, t, o) {
    S.osc('square', o.f || 2200, t, 0.02).connect(S.filt('highpass', 1200, 0.7)).connect(S.env(t, 0.0005, 0.012, 0.18)).connect(S.out);
  },
  thump(S, t) {
    const s = S.osc('sine', 150, t, 0.5); s.frequency.setValueAtTime(160, t); s.frequency.exponentialRampToValueAtTime(45, t + 0.14);
    s.connect(S.env(t, 0.002, 0.42, 1.4)).connect(S.out);
    S.noise(t, 0.15).connect(S.filt('bandpass', 2400, 0.8)).connect(S.env(t, 0.001, 0.12, 0.55)).connect(S.out);
  },
  ting(S, t) {
    [[3520, 0.22], [3527, 0.16], [5280, 0.1], [7040, 0.06]].forEach(([f, g]) => S.osc('sine', f, t, 0.9).connect(S.env(t, 0.001, 0.8, g)).connect(S.out));
  },
  glitch(S, t) {
    const s = S.osc('square', 400, t, 0.4); const r = mulberry32(3); const g = S.ac.createGain(); g.gain.setValueAtTime(0, t);
    for (let tt = t; tt < t + 0.36; tt += 0.03) { s.frequency.setValueAtTime(150 + r() * 1800, tt); g.gain.setValueAtTime(r() > 0.3 ? 0.12 : 0, tt); }
    g.gain.setValueAtTime(0, t + 0.37); s.connect(g).connect(S.out);
    S.noise(t, 0.36).connect(S.filt('highpass', 4000, 0.7)).connect(S.env(t, 0.001, 0.35, 0.2)).connect(S.out);
  },
  clonk(S, t, o) {
    const p = o.pitch || 1; const s = S.osc('sine', 520 * p, t, 0.2); s.frequency.setValueAtTime(540 * p, t); s.frequency.exponentialRampToValueAtTime(420 * p, t + 0.1);
    s.connect(S.env(t, 0.001, 0.15, 0.8)).connect(S.out);
    S.noise(t, 0.04).connect(S.filt('bandpass', 1100, 2)).connect(S.env(t, 0.001, 0.03, 0.6)).connect(S.out);
  },
  crash(S, t) {
    S.noise(t, 0.8).connect(S.filt('lowpass', 2600, 0.7)).connect(S.env(t, 0.002, 0.7, 0.9)).connect(S.pan(0.5));
    const r = mulberry32(11); for (let i = 0; i < 22; i++) { const tt = t + 0.03 + r() * 0.7; S.noise(tt, 0.03).connect(S.filt('bandpass', 1200 + r() * 3000, 3)).connect(S.env(tt, 0.001, 0.025, 0.6 * (1 - (tt - t)))).connect(S.pan(r() * 0.8)); }
  },
  rustle(S, t, o) {
    const d = o.dur || 1.5; const g = S.ac.createGain(); g.gain.setValueAtTime(0, t);
    for (let k = 0; k < d * 5.2 / Math.PI; k++) { const tt = t + k * Math.PI / 5.2; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.35, tt + 0.03); g.gain.linearRampToValueAtTime(0.05, tt + 0.2); }
    g.gain.setValueAtTime(0, t + d);
    const pn = S.ac.createStereoPanner(); pn.pan.setValueAtTime(0.7, t); pn.pan.linearRampToValueAtTime(-0.7, t + d); pn.connect(S.out);
    S.noise(t, d).connect(S.filt('bandpass', 2600, 0.7)).connect(g).connect(pn);
  },
  coo(S, t, o) {
    for (let i = 0; i < (o.n || 2); i++) {
      const tt = t + i * 0.24, s = S.osc('sine', 430, tt, 0.22); s.frequency.setValueAtTime(440, tt); s.frequency.exponentialRampToValueAtTime(350, tt + 0.18);
      const am = S.ac.createGain(); am.gain.value = 0.6; const lfo = S.osc('sine', 24, tt, 0.22); const lg = S.ac.createGain(); lg.gain.value = 0.4; lfo.connect(lg).connect(am.gain);
      s.connect(S.filt('lowpass', 1200, 1)).connect(am).connect(S.envH(tt, 0.03, 0.19, 0.5)).connect(S.out);
    }
  },
  scuffle(S, t, o) {
    const r = mulberry32(23), d = o.dur || 5;
    for (let tt = t; tt < t + d; tt += 0.06 + r() * 0.12) {
      const len = 0.04 + r() * 0.09;
      S.noise(tt, len).connect(S.filt('lowpass', 400 + r() * 700, 1)).connect(S.env(tt, 0.004, len, 0.25 + r() * 0.25)).connect(S.pan(r() * 0.8 - 0.4));
      if (r() < 0.25) S.osc('sine', 80 + r() * 60, tt, 0.12).connect(S.env(tt, 0.002, 0.1, 0.35)).connect(S.out);
    }
  },
  honk(S, t) {
    for (let i = 0; i < 2; i++) {
      const tt = t + i * 0.2;
      for (const f of [233, 294]) S.osc('sawtooth', f, tt, 0.17).connect(S.filt('bandpass', 900, 1.5)).connect(S.envH(tt, 0.01, 0.15, 0.22)).connect(S.out);
    }
  },
  poof(S, t) {
    const n = S.noise(t, 0.5); const lp = S.filt('lowpass', 1600, 1); lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(250, t + 0.4);
    n.connect(lp).connect(S.env(t, 0.005, 0.45, 1.3)).connect(S.out);
  },
  riser(S, t, o) {
    const d = o.dur || 0.45;
    const n = S.noise(t, d + 0.02); const bp = S.filt('bandpass', 300, 1.5); bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(4000, t + d);
    const g = S.ac.createGain(); g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(2.2, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.02);
    n.connect(bp).connect(g).connect(S.out);
    const s = S.osc('sawtooth', 200, t, d + 0.02); s.frequency.setValueAtTime(180, t); s.frequency.exponentialRampToValueAtTime(900, t + d);
    const g2 = S.ac.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.12, t + d); g2.gain.linearRampToValueAtTime(0, t + d + 0.02);
    s.connect(S.filt('lowpass', 2000, 1)).connect(g2).connect(S.out);
  },
};

class Synth {
  constructor(ac) { this.ac = ac; this.master = ac.createGain(); this.master.connect(ac.destination); this.out = this.master; this.nb = Synth.noiseBuffer(ac); this.no = 0; }
  static noiseBuffer(ac) { const len = ac.sampleRate * 3; const b = ac.createBuffer(1, len, ac.sampleRate); const d = b.getChannelData(0); const r = mulberry32(7); for (let i = 0; i < len; i++) d[i] = r() * 2 - 1; return b; }
  noise(t, dur) { const s = this.ac.createBufferSource(); s.buffer = this.nb; s.loop = true; this.no = (this.no + 0.377) % 2.5; s.start(Math.max(0, t), this.no); s.stop(t + dur + 0.05); return s; }
  osc(type, f, t, dur) { const o = this.ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(Math.max(0, t)); o.stop(t + dur + 0.05); return o; }
  filt(type, f, q = 1) { const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  env(t, a, d, peak) { const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.gain.setValueAtTime(0, t + a + d + 0.01); return g; }
  envH(t, a, d, peak) { const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, d - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.gain.setValueAtTime(0, t + d + 0.01); return g; }
  pan(p) { const n = this.ac.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(this.out); return n; }
  trimNode(g) { const n = this.ac.createGain(); n.gain.value = g; n.connect(this.out); return n; }
}

// ITU-R BS.1770 integrated loudness (K-weighting coefficients for 48 kHz)
function measureLUFS(chs, sr) {
  const n = chs[0].length, block = Math.round(sr * 0.4), hop = Math.round(sr * 0.1);
  const kw = chs.map(x => {
    const y = new Float32Array(n);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const s1 = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585];
    const s2 = [1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621];
    const tmp = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = s1[0] * x[i] + s1[1] * x1 + s1[2] * x2 - s1[3] * y1 - s1[4] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; tmp[i] = v; }
    x1 = x2 = y1 = y2 = 0;
    for (let i = 0; i < n; i++) { const v = s2[0] * tmp[i] + s2[1] * x1 + s2[2] * x2 - s2[3] * y1 - s2[4] * y2; x2 = x1; x1 = tmp[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  });
  const z = [];
  for (let s = 0; s + block <= n; s += hop) { let sum = 0; for (const y of kw) { let a = 0; for (let i = s; i < s + block; i++) a += y[i] * y[i]; sum += a / block; } z.push(sum); }
  const L = v => -0.691 + 10 * Math.log10(v + 1e-12);
  const abs = z.filter(v => L(v) > -70); if (!abs.length) return -70;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const g = abs.filter(v => L(v) > rel);
  return L(g.reduce((a, b) => a + b, 0) / g.length);
}
// look-ahead peak limiter
function limit(chs, sr, ceiling) {
  const n = chs[0].length, L = Math.round(sr * 0.003), rel = 1 / (sr * 0.08);
  const req = new Float32Array(n);
  for (let i = 0; i < n; i++) { let p = 0; for (const c of chs) p = Math.max(p, Math.abs(c[i])); req[i] = p > ceiling ? ceiling / p : 1; }
  // min over [i-L, i+L]
  const m = new Float32Array(n); const dq = new Int32Array(n); let h = 0, tl = 0;
  for (let i = 0; i < n + L; i++) {
    if (i < n) { while (tl > h && req[dq[tl - 1]] >= req[i]) tl--; dq[tl++] = i; }
    const c = i - L; if (c < 0) continue;
    while (dq[h] < c - L) h++;
    m[c] = req[dq[h]];
  }
  // smooth: box filter, then release
  const g = new Float32Array(n); let acc = 0; const B = L;
  for (let i = 0; i < n; i++) { acc += m[i]; if (i >= B) acc -= m[i - B]; g[i] = acc / Math.min(i + 1, B); }
  let prev = 1;
  for (let i = 0; i < n; i++) { const target = Math.min(g[Math.min(n - 1, i + (B >> 1))], m[i]); prev = Math.min(target, prev + rel); for (const c of chs) { c[i] *= prev; if (c[i] > ceiling) c[i] = ceiling; if (c[i] < -ceiling) c[i] = -ceiling; } }
}
let audioCache = null;
async function renderAudio() {
  if (audioCache) return audioCache;
  const A = CONFIG.audio, sr = A.sampleRate;
  const Ctor = (typeof OfflineAudioContext !== 'undefined') ? OfflineAudioContext : webkitOfflineAudioContext;
  const ac = new Ctor(2, Math.round(sr * CONFIG.duration), sr);
  const S = new Synth(ac);
  for (const [time, fn, o] of buildSfxList()) {
    if (!SFX[fn] || time >= CONFIG.duration) continue;
    const trim = Math.pow(10, ((A.trim[fn] || 0)) / 20) * (o.g !== undefined ? o.g : 1);
    const g = ac.createGain(); g.gain.value = trim; g.connect(S.master);
    const prev = S.out; S.out = g; SFX[fn](S, time, o); S.out = prev;
  }
  const buf = await ac.startRendering();
  const chs = [buf.getChannelData(0), buf.getChannelData(1)];
  const ceiling = Math.pow(10, A.ceilingDb / 20);
  for (let pass = 0; pass < 4; pass++) {
    const lufs = measureLUFS(chs, sr); const gain = Math.pow(10, (A.targetLUFS - lufs) / 20);
    if (Math.abs(A.targetLUFS - lufs) < 0.2) break;
    for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= gain;
    limit(chs, sr, ceiling);
  }
  // 5 ms fade at both ends
  const f = Math.round(sr * 0.005); for (const c of chs) for (let i = 0; i < f; i++) { c[i] *= i / f; c[c.length - 1 - i] *= i / f; }
  buf.__lufs = measureLUFS(chs, sr);
  audioCache = buf; return buf;
}
function encodeWav(buf) {
  const nCh = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length;
  const ab = new ArrayBuffer(44 + n * nCh * 2); const v = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * nCh * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, nCh, true); v.setUint32(24, sr, true); v.setUint32(28, sr * nCh * 2, true); v.setUint16(32, nCh * 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, n * nCh * 2, true);
  const chs = []; for (let c = 0; c < nCh; c++) chs.push(buf.getChannelData(c));
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < nCh; c++) { const s = clamp(chs[c][i], -1, 1); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Uint8Array(ab);
}
async function renderWavBase64() {
  const bytes = encodeWav(await renderAudio());
  let s = ''; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}

/* ============================ API ============================ */
function init(cnv) {
  canvas = cnv; canvas.width = W; canvas.height = H; mainCtx = ctx = canvas.getContext('2d');
  detectFont();
  renderFrame(0);
}
window.AD = { CONFIG, init, renderFrame, renderAudio, renderWavBase64, sfxList: buildSfxList, get canvas() { return canvas; }, get font() { return FONT; } };
