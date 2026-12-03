// Paper-textured PLACEHOLDER layers (transparent PNGs) for every scene, so the pipeline runs
// before the real image-tool layers exist. Each layer is procedural SVG "cut paper": slightly
// wobbly hand-cut edges, paper grain, and soft shadows between pieces inside the layer.
// (Shadows BETWEEN layers are added live in Remotion, so real PNGs get them too.)
//
//   node scripts/make-placeholders.mjs            -> writes assets/layers/<scene>/<layer>.png
//   node scripts/make-placeholders.mjs --force    -> also overwrites PNGs that aren't placeholders
//
// A real layer is never overwritten unless --force: placeholders are tracked in
// assets/layers/placeholders.json.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {ROOT} from './lib.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const OUT = path.join(ROOT, 'assets/layers');
const FORCE = process.argv.includes('--force');

// ---------- palette ----------
const C = {
  skyTop: '#A52A1E', sky1: '#C33B22', sky2: '#DA5623', sky3: '#E8752B', sky4: '#F09A3E', sky5: '#F6C06A',
  sun: '#F8DC93', sunRing: '#F3B85C',
  cloud: '#F4E4C4', cloudShade: '#EDB27A',
  rust: '#8A2E22', rustDark: '#651F1B', maroon: '#4E1A1C', ochre: '#B8642C', clay: '#9C4526',
  teal0: '#0B4A47', teal1: '#11605A', teal2: '#1B7A6C', teal3: '#26957F', teal4: '#3DAF93', crest: '#EFE2C4',
  gold0: '#8E6222', gold1: '#B9862F', gold2: '#D9A441', gold3: '#F0CB6E', gold4: '#FFF0B8',
  cream: '#F3E7CF', cream2: '#E7D6B2', cream3: '#CDB78E',
  navy: '#1B2A44', navy2: '#14203A', navy3: '#253A5E',
  red: '#C7372B', skin: '#EBCDA6', hair: '#2A1B17', white: '#FBF6EA',
  stone: '#E3D4B4', stone2: '#C8B48D', stone3: '#A9946C',
};

// ---------- deterministic randomness ----------
let seed = 1;
const rnd = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();
const f = (n) => Math.round(n * 10) / 10;

// ---------- shape helpers ----------
/** Densify a closed polygon and jitter its vertices: the hand-cut scissor edge. */
function cutPoly(pts, amp = 1.6, step = 26) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const j = k === 0 ? amp * 0.4 : amp;
      out.push([x1 + (x2 - x1) * t + rr(-j, j), y1 + (y2 - y1) * t + rr(-j, j)]);
    }
  }
  return 'M' + out.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
}
const poly = (pts, fill, extra = '', amp) => `<path d="${cutPoly(pts, amp)}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '', amp) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, extra, amp);
/** Slightly irregular circle. */
function circ(cx, cy, r, fill, extra = '', amp = 1.2) {
  const n = Math.max(18, Math.round(r / 5));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(pts, fill, extra, amp);
}
/** Ring as one path (even-odd). */
function ring(cx, cy, r1, r2, fill) {
  const n = Math.max(24, Math.round(r1 / 5));
  const seg = (r) =>
    'M' + Array.from({length: n}, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return `${f(cx + Math.cos(a) * (r + rr(-1, 1)))} ${f(cy + Math.sin(a) * (r + rr(-1, 1)))}`;
    }).join('L') + 'Z';
  return `<path d="${seg(r1)}${seg(r2)}" fill="${fill}" fill-rule="evenodd"/>`;
}
/** Rolling paper wave/hill from x=-60..W+60, filled down to `bottom`. */
function wave(W, y, amp, len, phase, bottom, fill, extra = '') {
  let d = `M -60 ${bottom} L -60 ${f(y)}`;
  const n = Math.ceil((W + 120) / len) * 2;
  for (let i = 0; i < n; i++) {
    const x0 = -60 + (i * len) / 2;
    const x1 = x0 + len / 2;
    const up = (i + phase) % 2 === 0 ? -1 : 1;
    const a = amp * rr(0.75, 1.2);
    d += ` Q ${f(x0 + len / 4)} ${f(y + up * a * 2)} ${f(x1)} ${f(y + rr(-3, 3))}`;
  }
  d += ` L ${W + 60} ${bottom} Z`;
  return `<path d="${d}" fill="${fill}" ${extra}/>`;
}
/** A wave plus a thin cream "crest" strip cut just above it. */
const waveWithCrest = (W, y, amp, len, phase, bottom, fill) =>
  g([wave(W, y - 7, amp, len, phase, bottom, C.crest), wave(W, y, amp, len, phase, bottom, fill)].join(''));

const g = (inner, filter = 'cut', extra = '') => `<g filter="url(#${filter})" ${extra}>${inner}</g>`;

// ---------- motifs ----------
function goldBar(x, y, w, tone = 0) {
  // x,y = bottom-left of the bar's front face
  const h = w * 0.3;
  const inset = w * 0.1;
  const top = h * 0.42;
  const front = [[x, y], [x + w, y], [x + w - inset, y - h], [x + inset, y - h]];
  const lid = [[x + inset, y - h], [x + w - inset, y - h], [x + w - inset * 1.7, y - h - top], [x + inset * 1.7, y - h - top]];
  const shades = [[C.gold2, C.gold3], [C.gold1, C.gold3], [C.gold2, C.gold4]][tone % 3];
  return (
    poly(front, shades[0], '', 0.8) +
    poly(lid, shades[1], '', 0.6) +
    `<path d="M ${f(x + inset * 1.6)} ${f(y - h * 0.55)} L ${f(x + w - inset * 1.6)} ${f(y - h * 0.55)}" stroke="${C.gold4}" stroke-width="${f(w * 0.025)}" opacity="0.7" stroke-linecap="round"/>`
  );
}
/** Pyramid of bars; returns one <g> per row so rows cast shadows on each other. */
function goldStack(cx, baseY, rows, w) {
  const h = w * 0.3 + w * 0.3 * 0.42 - 2;
  let s = '';
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    const x0 = cx - (n * w) / 2;
    let row = '';
    for (let i = 0; i < n; i++) row += goldBar(x0 + i * w + 2, baseY - r * h, w - 4, (i + r) % 3);
    s += g(row);
  }
  return s;
}
function flag(x, y, colors, s = 1) {
  const w = 34 * s, h = 22 * s;
  let st = rect(x - 1.5 * s, y - 4, 3 * s, 46 * s, C.navy2, '', 0.4);
  colors.forEach((c, i) => {
    st += rect(x + 1.5 * s, y - 4 + (i * h) / colors.length, w, h / colors.length + 0.5, c, '', 0.5);
  });
  return st;
}
/** Little paper person in a suit. (x, y) = feet centre. */
function person(x, y, s = 1, {dir = 1, back = false, push = false, lookUp = false, suit = C.navy, tie = C.gold2} = {}) {
  const S = (v) => v * s;
  let p = '';
  // legs + shoes
  p += rect(x - S(13), y - S(52), S(11), S(48), C.navy2, '', 0.5) + rect(x + S(2), y - S(52), S(11), S(48), C.navy2, '', 0.5);
  p += rect(x - S(15) + (dir > 0 ? S(3) : -S(3)), y - S(6), S(15), S(6), C.hair, '', 0.3) +
    rect(x + S(1) + (dir > 0 ? S(3) : -S(3)), y - S(6), S(15), S(6), C.hair, '', 0.3);
  // jacket
  p += poly([[x - S(22), y - S(54)], [x + S(22), y - S(54)], [x + S(19), y - S(112)], [x - S(19), y - S(112)]], suit, '', 0.6);
  if (!back) {
    p += poly([[x - S(7), y - S(112)], [x + S(7), y - S(112)], [x, y - S(86)]], C.white, '', 0.3);
    p += poly([[x - S(2.5), y - S(108)], [x + S(2.5), y - S(108)], [x + S(3), y - S(90)], [x, y - S(86)], [x - S(3), y - S(90)]], tie, '', 0.2);
  }
  // arms
  if (push) {
    p += poly([[x + dir * S(8), y - S(106)], [x + dir * S(46), y - S(88)], [x + dir * S(44), y - S(78)], [x + dir * S(6), y - S(94)]], suit, '', 0.4);
    p += circ(x + dir * S(48), y - S(83), S(5.5), C.skin, '', 0.3);
  } else {
    p += rect(x - S(27), y - S(108), S(9), S(46), suit, '', 0.4) + rect(x + S(18), y - S(108), S(9), S(46), suit, '', 0.4);
    p += circ(x - S(22.5), y - S(60), S(5), C.skin, '', 0.3) + circ(x + S(22.5), y - S(60), S(5), C.skin, '', 0.3);
  }
  // head
  const hy = y - S(128) - (lookUp ? S(2) : 0);
  p += rect(x - S(5), y - S(118), S(10), S(8), C.skin, '', 0.2);
  if (back) {
    p += circ(x, hy, S(17), C.hair, '', 0.5);
    p += circ(x, hy + S(9), S(12), C.skin, '', 0.3) + circ(x, hy - (lookUp ? S(3) : 0), S(16), C.hair, '', 0.5);
  } else {
    p += circ(x, hy, S(16), C.skin, '', 0.4);
    p += `<path d="M ${f(x - S(16))} ${f(hy - S(2))} Q ${f(x)} ${f(hy - S(26))} ${f(x + S(16))} ${f(hy - S(2))} Q ${f(x + dir * S(4))} ${f(hy - S(12))} ${f(x - S(16))} ${f(hy - S(2))} Z" fill="${C.hair}"/>`;
  }
  return g(p, 'cutsm');
}
function cart(x, y, w, s = 1) {
  // x,y = left of deck at wheel-top level
  let c = '';
  c += rect(x, y - 14 * s, w, 14 * s, C.teal1, '', 0.6);
  c += circ(x + 22 * s, y + 6 * s, 12 * s, C.navy2, '', 0.6) + circ(x + w - 22 * s, y + 6 * s, 12 * s, C.navy2, '', 0.6);
  c += circ(x + 22 * s, y + 6 * s, 4 * s, C.gold3, '', 0.2) + circ(x + w - 22 * s, y + 6 * s, 4 * s, C.gold3, '', 0.2);
  let bars = '';
  const bw = w / 3.2;
  for (let r = 0; r < 3; r++) {
    const n = 3 - r;
    for (let i = 0; i < n; i++) bars += goldBar(x + (w - n * bw) / 2 + i * bw + 1, y - 14 * s - r * bw * 0.38, bw - 2, i + r);
  }
  return g(c) + g(bars);
}
/** Vault compartment: back panel, gold inside, bars, frame. */
function cage(x, y, w, h, rows = 3) {
  let s = '';
  s += g(rect(x, y, w, h, '#3A2121', '', 1) + `<rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" fill="url(#cageGlow)"/>`);
  s += goldStack(x + w / 2, y + h - 14, rows, Math.min(56, (w - 40) / rows));
  let bars = '';
  for (let bx = x + 18; bx < x + w - 10; bx += 26) bars += rect(bx, y + 6, 6, h - 12, C.navy, '', 0.5);
  s += g(bars, 'cutsm');
  s += g(
    rect(x - 10, y - 10, w + 20, 18, C.teal1) + rect(x - 10, y + h - 8, w + 20, 18, C.teal1) +
      rect(x - 10, y - 10, 18, h + 18, C.teal2) + rect(x + w - 8, y - 10, 18, h + 18, C.teal2) +
      circ(x + w - 26, y + h / 2, 9, C.gold3, '', 0.4),
  );
  return s;
}
function vaultDoor(cx, cy, r) {
  let s = '';
  s += g(circ(cx, cy, r * 1.08, C.gold0, '', 1.5));
  s += g(circ(cx, cy, r, C.gold1, '', 1.2) + ring(cx, cy, r * 0.96, r * 0.86, C.gold2));
  let bolts = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    bolts += circ(cx + Math.cos(a) * r * 0.91, cy + Math.sin(a) * r * 0.91, r * 0.035, C.gold4, '', 0.3);
  }
  s += g(bolts, 'cutsm');
  s += g(circ(cx, cy, r * 0.74, C.gold2, '', 1) + ring(cx, cy, r * 0.62, r * 0.56, C.gold3));
  let wheel = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ex = cx + Math.cos(a) * r * 0.42, ey = cy + Math.sin(a) * r * 0.42;
    wheel += `<path d="M ${f(cx)} ${f(cy)} L ${f(ex)} ${f(ey)}" stroke="${C.gold0}" stroke-width="${f(r * 0.06)}" stroke-linecap="round"/>`;
    wheel += circ(ex, ey, r * 0.06, C.gold4, '', 0.3);
  }
  wheel += circ(cx, cy, r * 0.13, C.gold3, '', 0.5) + circ(cx, cy, r * 0.06, C.gold0, '', 0.3);
  s += g(wheel, 'cutsm');
  return s;
}
function cloud(cx, cy, s) {
  const blobs = [[0, 0, 60], [-62, 14, 44], [62, 12, 48], [-24, -26, 46], [30, -22, 40], [-100, 28, 30], [104, 26, 32]];
  let a = '', b = '';
  blobs.forEach(([dx, dy, r]) => {
    b += circ(cx + dx * s, cy + dy * s + 8 * s, r * s, C.cloudShade, '', 0.8);
    a += circ(cx + dx * s, cy + dy * s, r * s, C.cloud, '', 0.8);
  });
  return g(b + rect(cx - 130 * s, cy + 10 * s, 260 * s, 40 * s, C.cloudShade, '', 0.8)) + g(a + rect(cx - 125 * s, cy + 2 * s, 250 * s, 36 * s, C.cloud, '', 0.8));
}
/** Banded papercut sunset sky with sun + clouds. */
function sky(W, H, {sunX, sunY, sunR = 150, horizon = H * 0.55, clouds = []} = {}) {
  let s = `<rect width="${W}" height="${H}" fill="url(#skyGrad)"/>`;
  s += `<circle cx="${sunX}" cy="${sunY}" r="${sunR * 2.6}" fill="url(#sunGlow)"/>`;
  s += g(circ(sunX, sunY, sunR * 1.32, C.sunRing, 'opacity="0.55"', 1) + circ(sunX, sunY, sunR * 1.14, C.sunRing, '', 1) + circ(sunX, sunY, sunR, C.sun, '', 1));
  const bands = [C.sky4, C.sky3, C.sky2];
  bands.forEach((col, i) => {
    const y = horizon - 150 + i * 120;
    s += g(wave(W, y, 18, 520 + i * 60, i, H + 10, col), 'cutsoft');
  });
  clouds.forEach(([cx, cy, sc]) => (s += cloud(cx, cy, sc)));
  return s;
}
/** Skyline of cut-paper towers. */
function skyline(W, groundY, {minH, maxH, colors, windows = true, spires = true, wMin = 50, wMax = 110}) {
  let s = '';
  let x = -20;
  let i = 0;
  while (x < W + 20) {
    const w = rr(wMin, wMax);
    const h = rr(minH, maxH);
    const col = colors[i % colors.length];
    let b = '';
    const top = groundY - h;
    const kind = rnd();
    if (kind < 0.25 && spires) {
      b += poly([[x, groundY], [x + w, groundY], [x + w, top + 30], [x + w * 0.8, top + 30], [x + w * 0.8, top + 10], [x + w * 0.2, top + 10], [x + w * 0.2, top + 30], [x, top + 30]], col);
      b += poly([[x + w * 0.45, top + 12], [x + w * 0.55, top + 12], [x + w * 0.5, top - 60]], col, '', 0.4);
    } else if (kind < 0.45) {
      b += poly([[x, groundY], [x + w, groundY], [x + w, top + 40], [x + w * 0.85, top + 40], [x + w * 0.85, top + 15], [x + w * 0.15, top + 15], [x + w * 0.15, top + 40], [x, top + 40]], col);
    } else {
      b += rect(x, top, w, h + 2, col);
    }
    if (windows) {
      for (let wy = top + 50; wy < groundY - 20; wy += 34) {
        for (let wx = x + 12; wx < x + w - 16; wx += 22) {
          if (rnd() < 0.45) b += rect(wx, wy, 8, 13, rnd() < 0.7 ? C.gold3 : C.sun, 'opacity="0.9"', 0.3);
        }
      }
    }
    s += g(b);
    x += w + rr(-10, 4);
    i++;
  }
  return s;
}
function tree(x, groundY, s, col = C.teal2) {
  return g(rect(x - 4 * s, groundY - 50 * s, 8 * s, 52 * s, C.navy2, '', 0.4) + circ(x, groundY - 70 * s, 30 * s, col, '', 1) + circ(x - 4 * s, groundY - 78 * s, 14 * s, C.teal4, 'opacity="0.55"', 0.6), 'cutsm');
}
function rockEdge(side, W, y0, y1, width, fill) {
  const pts = [];
  const xEdge = side === 'left' ? 0 : W;
  const dir = side === 'left' ? 1 : -1;
  pts.push([xEdge - dir * 80, y0]);
  for (let y = y0; y <= y1; y += 70) pts.push([xEdge + dir * (width + rr(-width * 0.35, width * 0.35)), y]);
  pts.push([xEdge - dir * 80, y1]);
  return poly(pts, fill, '', 3);
}

// ---------- SVG wrapper ----------
const defs = (W, H) => `
<defs>
  <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.skyTop}"/><stop offset="0.35" stop-color="${C.sky1}"/>
    <stop offset="0.62" stop-color="${C.sky3}"/><stop offset="1" stop-color="${C.sky5}"/>
  </linearGradient>
  <radialGradient id="sunGlow"><stop offset="0" stop-color="#FFE7A6" stop-opacity="0.75"/><stop offset="1" stop-color="#FFE7A6" stop-opacity="0"/></radialGradient>
  <radialGradient id="vaultGlow"><stop offset="0" stop-color="#FFE29A" stop-opacity="0.95"/><stop offset="0.45" stop-color="#F2B24A" stop-opacity="0.55"/><stop offset="1" stop-color="#E07A2A" stop-opacity="0"/></radialGradient>
  <radialGradient id="cageGlow" cx="0.5" cy="0.8" r="0.8"><stop offset="0" stop-color="#F2B24A" stop-opacity="0.55"/><stop offset="1" stop-color="#3A2121" stop-opacity="0"/></radialGradient>
  <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B1C19"/><stop offset="1" stop-color="#1C1422"/></linearGradient>
  <linearGradient id="spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1C2" stop-opacity="0"/><stop offset="1" stop-color="#FFF1C2" stop-opacity="0.45"/></linearGradient>
  ${['cut:7:7:0.42', 'cutsm:3:4:0.38', 'cutsoft:12:10:0.3'].map((s) => {
    const [id, dy, blur, op] = s.split(':');
    return `<filter id="${id}" x="-10%" y="-10%" width="120%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${id.length}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1" result="gr"/>
      <feComponentTransfer in="gr" result="grain"><feFuncR type="linear" slope="0.22" intercept="0.86"/><feFuncG type="linear" slope="0.22" intercept="0.86"/><feFuncB type="linear" slope="0.22" intercept="0.86"/></feComponentTransfer>
      <feBlend in="SourceGraphic" in2="grain" mode="multiply" result="tex"/>
      <feComposite in="tex" in2="SourceGraphic" operator="in" result="paper"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/><feOffset dy="${dy}" result="b"/>
      <feFlood flood-color="#2A0E08" flood-opacity="${op}"/><feComposite in2="b" operator="in" result="sh"/>
      <feMerge><feMergeNode in="sh"/><feMergeNode in="paper"/></feMerge>
    </filter>`;
  }).join('')}
</defs>`;
const svg = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(W, H)}${body}</svg>`;

// ---------- scenes ----------
const W = 1080, H = 1920;
const HOOK_H = 2880;

const SCENES = {
  hook: {
    size: [W, HOOK_H],
    layers: {
      sky: () =>
        sky(W, 1260, {sunX: 700, sunY: 560, sunR: 150, horizon: 900, clouds: [[260, 330, 0.9], [860, 250, 0.7]]}) +
        `<rect y="1180" width="${W}" height="${HOOK_H - 1180}" fill="url(#earth)"/>`,
      far: () => {
        seed = 11;
        let s = skyline(W, 1190, {minH: 220, maxH: 520, colors: [C.rust, C.rustDark, C.clay]});
        // cake-cut strata (back face)
        s += g(rect(-40, 1230, W + 80, 300, C.clay, '', 3));
        s += g(wave(W, 1450, 14, 380, 0, 1740, C.ochre), 'cut');
        s += g(wave(W, 1700, 20, 460, 1, HOOK_H + 20, '#34504D'), 'cut');
        let cracks = '';
        for (let i = 0; i < 14; i++) {
          const x = rr(40, W - 40), y = rr(1800, 2800);
          cracks += poly([[x, y], [x + rr(30, 90), y + rr(-10, 10)], [x + rr(20, 60), y + rr(12, 26)]], '#2A403E', '', 1);
        }
        return s + g(cracks, 'cutsm');
      },
      mid: () => {
        seed = 23;
        let s = skyline(W, 1210, {minH: 330, maxH: 640, colors: [C.maroon, C.rust], wMin: 90, wMax: 150});
        // street lid
        s += g(rect(-40, 1196, W + 80, 54, C.navy) + Array.from({length: 9}, (_, i) => rect(40 + i * 120, 1219, 60, 8, C.cream, '', 0.5)).join(''));
        // pipes + subway tunnel in the soil
        s += g(rect(-40, 1282, W + 80, 24, C.teal2) + rect(-40, 1322, W + 80, 16, C.cream2) + rect(-40, 1356, 560, 20, C.gold1));
        s += g(circ(780, 1500, 110, C.navy2, '', 2) + circ(780, 1500, 92, '#2C2430', '', 1.5));
        s += g(rect(715, 1500, 130, 56, C.teal3, '', 1) + rect(725, 1511, 28, 20, C.sun, '', 0.5) + rect(767, 1511, 28, 20, C.sun, '', 0.5) + rect(809, 1511, 28, 20, C.sun, '', 0.5));
        // bedrock boulders framing the vault chamber
        s += g(poly([[-40, 1800], [250, 1740], [340, 1870], [290, 2880], [-40, 2880]], C.teal1, '', 4));
        s += g(poly([[W + 40, 1770], [810, 1740], [720, 1880], [790, 2880], [W + 40, 2880]], C.teal1, '', 4));
        s += g(poly([[-40, 1660], [180, 1680], [140, 1760], [-40, 1780]], '#3F615D', '', 3) + poly([[W + 40, 1640], [880, 1670], [930, 1730], [W + 40, 1760]], '#3F615D', '', 3));
        return s;
      },
      hero: () => {
        seed = 37;
        let s = `<ellipse cx="540" cy="2130" rx="430" ry="380" fill="url(#vaultGlow)"/>`;
        // chamber cut into bedrock
        s += g(poly([[270, 2450], [250, 1970], [330, 1840], [540, 1790], [750, 1840], [830, 1970], [810, 2450]], '#2B1F24', '', 3));
        s += `<ellipse cx="540" cy="2180" rx="300" ry="260" fill="url(#vaultGlow)" opacity="0.8"/>`;
        s += goldStack(400, 2430, 4, 70) + goldStack(690, 2430, 3, 70);
        s += vaultDoor(540, 2100, 165);
        s += g(rect(230, 2430, 620, 40, C.gold1, '', 1.5));
        return s;
      },
      fg: () => {
        seed = 41;
        let s = '';
        // yellow-cab paper cars on the street edge
        [[140, 1196], [560, 1196], [880, 1196]].forEach(([x, y], i) => {
          const col = [C.gold3, C.teal3, C.gold3][i];
          s += g(rect(x, y - 34, 120, 26, col) + rect(x + 22, y - 54, 70, 22, col) + rect(x + 30, y - 50, 24, 14, C.cream, '', 0.4) + rect(x + 60, y - 50, 24, 14, C.cream, '', 0.4) + circ(x + 26, y - 6, 11, C.navy2, '', 0.5) + circ(x + 94, y - 6, 11, C.navy2, '', 0.5), 'cutsm');
        });
        // the jagged "cake cut" crust under the street
        s += g(poly([[-40, 1244], [W + 40, 1244], ...Array.from({length: 24}, (_, i) => [W + 40 - i * 50, 1262 + (i % 2) * 16]), [-40, 1262]], C.cream, '', 1));
        s += g(rockEdge('left', W, 1250, HOOK_H + 40, 70, C.navy2) + rockEdge('right', W, 1250, HOOK_H + 40, 70, C.navy2), 'cut');
        s += g(wave(W, 2800, 22, 300, 0, HOOK_H + 40, C.teal0), 'cut');
        return s;
      },
    },
  },
  newyork: {
    size: [W, H],
    layers: {
      sky: () => sky(W, 720, {sunX: 300, sunY: 370, sunR: 95, horizon: 560, clouds: [[820, 230, 0.6]]}) + `<rect y="640" width="${W}" height="${H - 640}" fill="url(#earth)"/>` + `<ellipse cx="540" cy="1150" rx="560" ry="360" fill="url(#vaultGlow)" opacity="0.5"/>`,
      far: () => {
        seed = 51;
        let s = skyline(W, 650, {minH: 110, maxH: 260, colors: [C.rust, C.rustDark, C.clay], wMin: 36, wMax: 70});
        s += g(rect(-40, 640, W + 80, 34, C.navy));
        s += g(rect(-40, 674, W + 80, 90, C.clay, '', 2)) + g(wave(W, 760, 10, 300, 1, 880, C.ochre));
        s += g(wave(W, 1385, 14, 420, 0, H + 20, '#34504D'));
        return s;
      },
      mid: () => {
        seed = 61;
        let s = g(poly([[40, 1420], [30, 930], [120, 860], [960, 860], [1050, 930], [1040, 1420]], '#2E2025', '', 3));
        s += g(rect(30, 1335, 1020, 40, C.cream2) + Array.from({length: 12}, (_, i) => rect(36 + i * 86, 1340, 4, 30, C.cream3, '', 0.3)).join(''));
        s += cage(80, 930, 270, 330, 3) + cage(405, 930, 270, 330, 3) + cage(730, 930, 270, 330, 3);
        s += g(rockEdge('left', W, 870, 1480, 40, C.teal0) + rockEdge('right', W, 870, 1480, 40, C.teal0), 'cutsm');
        return s;
      },
      hero: () => {
        seed = 71;
        let s = '';
        // carts move right -> left; pushers stand behind (to the right of) each cart
        [[290, ['#C7372B', C.cream, '#1F5FA8']], [680, [C.teal2, C.cream, C.red]]].forEach(([x, fl]) => {
          s += cart(x, 1318, 180, 1.15);
          s += person(x + 240, 1338, 1.15, {dir: -1, push: true});
          s += g(flag(x + 280, 1150, fl, 1.05), 'cutsm');
        });
        s += person(150, 1338, 1.1, {dir: 1});
        s += g(flag(108, 1160, [C.gold3, C.navy3, C.gold3], 1), 'cutsm');
        return s;
      },
      fg: () => {
        seed = 81;
        let s = g(rockEdge('left', W, 600, H + 40, 34, C.navy2) + rockEdge('right', W, 600, H + 40, 34, C.navy2), 'cut');
        s += waveWithCrest(W, 1700, 22, 340, 0, H + 40, C.teal1);
        s += waveWithCrest(W, 1800, 26, 420, 1, H + 40, C.teal0);
        return s;
      },
    },
  },
  london: {
    size: [W, H],
    layers: {
      sky: () => sky(W, H, {sunX: 330, sunY: 700, sunR: 130, horizon: 960, clouds: [[800, 360, 0.8], [200, 260, 0.55]]}),
      far: () => {
        seed = 91;
        let s = skyline(W, 1010, {minH: 140, maxH: 330, colors: [C.rust, C.rustDark, C.clay], wMin: 50, wMax: 100, spires: true});
        // generic domed church + clock tower silhouettes
        s += g(rect(110, 760, 150, 250, C.rustDark) + circ(185, 760, 72, C.rustDark, '', 1) + rect(178, 660, 14, 40, C.rustDark, '', 0.4));
        s += g(rect(860, 640, 70, 370, C.maroon) + poly([[852, 640], [938, 640], [895, 560]], C.maroon) + circ(895, 690, 22, C.gold3, '', 0.4));
        return s;
      },
      mid: () => {
        seed = 101;
        let s = '';
        // windowless curtain wall + portico
        s += g(rect(60, 690, 960, 420, C.stone2, '', 2));
        s += g(poly([[150, 640], [930, 640], [540, 480]], C.stone, '', 1.5) + poly([[220, 620], [860, 620], [540, 515]], C.stone2, '', 1));
        s += g(rect(130, 640, 820, 46, C.stone, '', 1.5) + rect(150, 686, 780, 16, C.stone3, '', 1));
        let cols = '';
        for (let i = 0; i < 8; i++) {
          const x = 175 + i * 100;
          cols += rect(x, 702, 50, 330, C.cream) + rect(x + 14, 712, 5, 312, C.stone2, '', 0.3) + rect(x + 31, 712, 5, 312, C.stone2, '', 0.3) + rect(x - 8, 1026, 66, 18, C.stone, '', 0.6);
        }
        s += g(cols, 'cutsm');
        s += g(rect(110, 1040, 860, 26, C.stone) + rect(80, 1066, 920, 26, C.stone2) + rect(50, 1092, 980, 30, C.stone));
        // the huge stack behind the pedestal
        s += goldStack(540, 1100, 6, 104);
        s += waveWithCrest(W, 1150, 18, 420, 0, H + 40, C.teal2);
        s += waveWithCrest(W, 1300, 22, 360, 1, H + 40, C.teal1);
        return s;
      },
      hero: () => {
        seed = 111;
        const top = 1262;
        let s = `<path d="M 480 0 L 600 0 L 780 ${top} L 300 ${top} Z" fill="url(#spot)" opacity="0.8"/>`;
        s += `<ellipse cx="540" cy="${top - 40}" rx="240" ry="130" fill="url(#vaultGlow)" opacity="0.85"/>`;
        s += g(rect(380, top, 320, 36, C.cream) + rect(410, top + 34, 260, 520, C.stone) + rect(432, top + 44, 18, 500, C.stone2, '', 0.5) + rect(630, top + 44, 18, 500, C.stone2, '', 0.5) + rect(370, top + 550, 340, 44, C.cream) + rect(390, top + 16, 300, 7, C.gold2, '', 0.4));
        s += g(goldBar(404, top, 132, 2) + goldBar(544, top, 132, 0), 'cutsm');
        return s;
      },
      fg: () => {
        seed = 121;
        let s = '';
        const post = (x) => g(rect(x - 9, 1300, 18, 300, C.gold1) + circ(x, 1296, 18, C.gold3, '', 0.5) + rect(x - 34, 1590, 68, 18, C.gold1, '', 0.5), 'cutsm');
        s += post(110) + post(970);
        s += g(`<path d="M 110 1320 Q 220 1430 340 1360" stroke="${C.red}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M 970 1320 Q 860 1430 740 1360" stroke="${C.red}" stroke-width="16" fill="none" stroke-linecap="round"/>`, 'cutsm');
        s += waveWithCrest(W, 1740, 24, 380, 0, H + 40, C.teal1);
        s += waveWithCrest(W, 1840, 26, 460, 1, H + 40, C.teal0);
        return s;
      },
    },
  },
  fortknox: {
    size: [W, H],
    layers: {
      sky: () => sky(W, H, {sunX: 540, sunY: 600, sunR: 200, horizon: 900, clouds: [[180, 320, 0.6], [900, 420, 0.7]]}),
      far: () => {
        seed = 131;
        let s = waveWithCrest(W, 930, 40, 700, 0, H + 40, C.teal2) + waveWithCrest(W, 1040, 34, 560, 1, H + 40, C.teal1);
        [70, 170, 270, 820, 930, 1020].forEach((x, i) => (s += tree(x, 1000 + (i % 2) * 30, 1.1 + (i % 3) * 0.15, i % 2 ? C.teal3 : C.teal2)));
        return s;
      },
      mid: () => {
        seed = 141;
        let s = '';
        s += g(rect(110, 760, 860, 370, C.stone2, '', 2) + rect(110, 740, 860, 30, C.stone3, '', 1.5));
        s += g(rect(300, 560, 480, 570, C.stone, '', 2) + rect(285, 540, 510, 34, C.stone2, '', 1.5) + rect(330, 520, 420, 26, C.stone3, '', 1));
        let fins = '';
        for (let x = 150; x < 300; x += 46) fins += rect(x, 790, 18, 340, C.stone, '', 0.6);
        for (let x = 800; x < 960; x += 46) fins += rect(x, 790, 18, 340, C.stone, '', 0.6);
        s += g(fins, 'cutsm');
        s += g(rect(480, 1060, 120, 70, C.navy2, '', 1));
        s += waveWithCrest(W, 1140, 16, 380, 0, H + 40, C.teal2);
        s += waveWithCrest(W, 1300, 20, 420, 1, H + 40, C.teal1);
        return s;
      },
      hero: () => {
        seed = 151;
        return `<circle cx="540" cy="820" r="320" fill="url(#vaultGlow)" opacity="0.65"/>` + vaultDoor(540, 820, 205);
      },
      fg: () => {
        seed = 161;
        let s = '';
        let fence = '';
        for (let x = -10; x < W + 20; x += 44) fence += poly([[x, 1260], [x + 18, 1260], [x + 18, 1160], [x + 9, 1140], [x, 1160]], C.teal0, '', 0.6);
        fence += rect(-20, 1180, W + 40, 12, C.teal0, '', 1) + rect(-20, 1230, W + 40, 12, C.teal0, '', 1);
        s += g(fence, 'cutsm');
        // no-entry sign (no text)
        s += g(rect(880, 1010, 16, 380, C.navy2, '', 0.6), 'cutsm');
        s += g(circ(888, 1000, 82, C.cream, '', 1) + circ(888, 1000, 72, C.red, '', 1) + rect(840, 988, 96, 24, C.white, '', 0.6));
        // the crowd, backs to camera, looking up at the door
        const crowd = [[140, 1.22, C.navy], [250, 1.32, C.navy3], [360, 1.18, C.navy], [470, 1.36, C.navy2], [590, 1.24, C.navy3], [700, 1.3, C.navy], [790, 1.16, C.navy2]];
        crowd.forEach(([x, sc, suit]) => (s += person(x, 1390 + (sc - 1.2) * 40, sc, {back: true, lookUp: true, suit})));
        s += waveWithCrest(W, 1700, 24, 380, 0, H + 40, C.teal1);
        s += waveWithCrest(W, 1820, 28, 460, 1, H + 40, C.teal0);
        return s;
      },
    },
  },
  cta: {
    size: [W, H],
    layers: {
      sky: () => sky(W, H, {sunX: 540, sunY: 700, sunR: 250, horizon: 1050, clouds: [[180, 300, 0.6], [900, 360, 0.55]]}),
      far: () => {
        seed = 171;
        return skyline(W, 1160, {minH: 80, maxH: 220, colors: [C.rust, C.rustDark, C.clay], wMin: 40, wMax: 80}) + waveWithCrest(W, 1150, 20, 520, 0, H + 40, C.teal3);
      },
      mid: () => {
        seed = 181;
        return waveWithCrest(W, 1230, 24, 460, 1, H + 40, C.teal2) + waveWithCrest(W, 1340, 26, 400, 0, H + 40, C.teal1);
      },
      hero: () => {
        seed = 191;
        return `<ellipse cx="540" cy="1200" rx="420" ry="220" fill="url(#vaultGlow)" opacity="0.7"/>` + goldStack(540, 1390, 5, 128);
      },
      fg: () => {
        seed = 201;
        return waveWithCrest(W, 1560, 26, 400, 0, H + 40, C.teal1) + waveWithCrest(W, 1720, 30, 480, 1, H + 40, C.teal0);
      },
    },
  },
};

// ---------- render ----------
const manifestPath = path.join(OUT, 'placeholders.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const browser = await chromium.launch();
const page = await browser.newPage({deviceScaleFactor: 1});
for (const [scene, def] of Object.entries(SCENES)) {
  if (only.length && !only.includes(scene)) continue;
  const [w, h] = def.size;
  fs.mkdirSync(path.join(OUT, scene), {recursive: true});
  for (const [layer, draw] of Object.entries(def.layers)) {
    const rel = `${scene}/${layer}.png`;
    const file = path.join(OUT, rel);
    if (fs.existsSync(file) && !manifest[rel] && !FORCE) {
      console.log(`skip ${rel} (real layer present)`);
      continue;
    }
    seed = 7;
    const body = draw();
    await page.setViewportSize({width: w, height: h});
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg(w, h, body)}</body></html>`);
    await page.screenshot({path: file, omitBackground: true, clip: {x: 0, y: 0, width: w, height: h}});
    manifest[rel] = {placeholder: true, size: [w, h]};
    console.log(`wrote ${rel}`);
  }
}
await browser.close();
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
