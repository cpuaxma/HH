/* scenes.js — the storyboard. Every visual beat and its sound cue live side by side,
   so audio sync is exact by construction. Times are in seconds. */

const COVER_OPEN = -178;      // cover angle when swung open (above the binding)
const FLIP_TO = -178;         // a page turned over the top

function bez(a, b, c, d, u) {
  const v = 1 - u;
  return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0],
          v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]];
}
/* handwriting-like scribble line from x0 to x1 (RTL when x0 > x1) */
function scrib(x0, x1, y, a = 5, step = 9) {
  const pts = [], n = Math.max(3, Math.round(Math.abs(x1 - x0) / step));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    pts.push([x + rr(-2, 2), y + (i % 2 ? -a : a) * rr(0.5, 1.1) + (i % 5 === 0 ? -a * 0.8 : 0)]);
  }
  return smooth(pts, false);
}
/* world position of a rig's hand (for props that travel between hands) */
function handWorld(R, side) {
  const arm = side < 0 ? R.armR : R.armL;
  const hx = side * 70, hy = -122, px = side * 50, py = -236;
  const a = (arm.r + arm.br) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  let x = px + (hx - px) * ca - (hy - py) * sa;
  let y = py + (hx - px) * sa + (hy - py) * ca;
  x *= R.sq.sx; y *= R.sq.sy * R.sq.bsy;
  y += R.lift.y;
  return [R.root.x + x * R.root.s, R.root.y + y * R.root.s];
}

function buildBinding() {
  const b = document.getElementById('binding');
  for (let i = 0; i < 16; i++) {
    const x = 46 + i * 65.9;
    E('ellipse', { cx: x + 2, cy: 76, rx: 13, ry: 10, fill: '#3a332a', 'fill-opacity': 0.85 }, b);
    E('path', { d: `M${x - 4} 78 C${x - 18} 44 ${x - 8} 6 ${x + 16} -8`, fill: 'none', stroke: '#3d3d3d', 'stroke-width': 10, 'stroke-linecap': 'round' }, b);
    E('path', { d: `M${x - 7} 66 C${x - 15} 40 ${x - 7} 12 ${x + 9} 0`, fill: 'none', stroke: '#cfcfcf', 'stroke-width': 3, 'stroke-linecap': 'round' }, b);
  }
}

/* small propped-open notebook (desk copy). local centre (0,-40) */
function deskBook(parent, L) {
  const P = (d, o = {}) => part(parent, d, Object.assign({ list: L }, o));
  P('M-68 0 L68 0 L64 -82 L-64 -82 Z', { fill: C.purple });
  P('M0 -6 L-60 -3 L-57 -75 L0 -77 Z', { fill: C.page, base: false, fo: 1, off: [0, 0] });
  P('M0 -6 L60 -3 L57 -75 L0 -77 Z', { fill: C.page, base: false, fo: 1, off: [0, 0] });
  P('M10 -58 L50 -57 M10 -40 L51 -39 M10 -22 L52 -21', { sw: 2.5, stroke: C.blue });
  P('M-10 -58 L-50 -57 M-10 -40 L-51 -39 M-10 -22 L-52 -21', { sw: 2.5, stroke: C.blue });
}
/* open notebook, centred on (cx,cy) with size w x h; returns line parts per row */
function openBook(parent, cx, cy, w, h, o = {}) {
  const L = [], lines = [];
  const P = (d, opt = {}) => part(parent, d, Object.assign({ list: L, shown: o.shown }, opt));
  const x0 = cx - w / 2, y0 = cy - h / 2;
  P(rrect(x0 - 12, y0 - 10, w + 24, h + 22, 14), { fill: o.cover || C.purple });
  P(wrect(x0, y0, w / 2 - 4, h, { j: 2 }), { fill: C.page, fo: 1, off: [0, 0] });
  P(wrect(cx + 4, y0, w / 2 - 4, h, { j: 2 }), { fill: C.page, fo: 1, off: [0, 0] });
  P(`M${cx} ${y0 + 4} L${cx} ${y0 + h - 4}`, { sw: 5 });
  const rows = o.rows || 4, gap = h / (rows + 1);
  let ruled = '';
  for (let i = 1; i <= rows; i++) {
    const y = y0 + gap * i + 6;
    ruled += `M${cx + 16} ${y} L${cx + w / 2 - 14} ${y} M${cx - 16} ${y} L${cx - w / 2 + 14} ${y} `;
  }
  P(ruled, { sw: 2.5, stroke: C.blue });
  // writing: right page first (Arabic notebooks run right to left), then the left page
  for (let i = 1; i <= rows; i++) {
    const y = y0 + gap * i - 4;
    const p = part(parent, scrib(cx + w / 2 - 20, cx + 18 + (i === rows ? w * 0.12 : 0), y, Math.max(3, h * 0.022), Math.max(6, w * 0.03)),
      { sw: o.sw || 5, shown: o.shown, stroke: o.ink || C.ink });
    lines.push(p);
  }
  for (let i = 1; i < rows; i++) {
    const y = y0 + gap * i - 4;
    lines.push(part(parent, scrib(cx - 18, cx - w / 2 + 24 + rr(0, w * 0.1), y, Math.max(3, h * 0.022), Math.max(6, w * 0.03)),
      { sw: o.sw || 5, shown: o.shown, stroke: o.ink || C.ink }));
  }
  return { parts: L, lines };
}
/* a chain "block" = one notebook page */
function blockPage(parent, n, x, y, o = {}) {
  const node = G(parent, { x, y, s: o.s ?? 1 });
  const g = node.el, L = [], lines = [];
  const P = (d, opt = {}) => part(g, d, Object.assign({ list: L, shown: o.shown }, opt));
  P(wrect(-150, -190, 300, 380, { j: 3 }), { fill: C.page, fo: 1, off: [0, 0] });
  let holes = '';
  for (let i = 0; i < 6; i++) holes += wob(-110 + i * 44, -166, 7, 7, { over: 0.02 }) + ' ';
  P(holes, { sw: 4 });
  let ruled = '';
  for (let j = 0; j < 6; j++) ruled += `M-130 ${-110 + j * 56} L130 ${-110 + j * 56} `;
  P(ruled, { sw: 2.5, stroke: C.blue });
  P('M112 -150 L113 176', { sw: 3, stroke: C.red });
  const num = E('text', { x: -128, y: -130, 'font-family': 'Permanent Marker', 'font-size': 38, fill: C.ink, direction: 'ltr' }, g);
  num.textContent = '#' + n;
  if (!o.shown) num.style.opacity = 0;
  for (let j = 0; j < 4; j++) {
    const yy = -122 + j * 56;
    lines.push(part(g, scrib(98, -112 + rr(0, 40) + (j === 3 ? 70 : 0), yy, 6, 13), { sw: 6, shown: o.shown, stroke: j === 1 ? C.blue : C.ink }));
  }
  const check = part(g, 'M-110 140 L-88 162 L-52 112', { sw: 10, stroke: C.mint, shown: o.shown });
  return { node, parts: L, lines, num, check };
}

function decorate(S, o) {
  if (o.ring) coffeeRing(S.decor, ...o.ring);
  (o.tapes || []).forEach(tp => tape(S.decor, ...tp));
}

/* =============================================================== */
function build() {
  PAPER_URL = makePaperURL(true);
  PAPER_BACK_URL = makePaperURL(false);
  document.getElementById('grain').style.backgroundImage = `url(${makeGrainURL()})`;
  buildBinding();
  const tl = TL;
  const FX = document.getElementById('fxBoil');

  const S1 = makeSheet('s1', 80), S2 = makeSheet('s2', 70), S4 = makeSheet('s4', 60),
        S5 = makeSheet('s5', 50), S6 = makeSheet('s6', 40), S8 = makeSheet('s8', 20);

  // the artist's hand (overlay, screen coordinates)
  const HAND = pencilHand(FX);
  const SCRIBBLE = [];               // windows where the hand jitters like it is drawing
  onFrame(t => {
    const on = SCRIBBLE.some(([a, b]) => t >= a && t <= b);
    HAND.bx = on ? Math.sin(t * 47) * 6 + Math.sin(t * 23) * 3 : 0;
    HAND.by = on ? Math.cos(t * 61) * 5 : 0;
  });
  const handTo = (pts, t, seg, o = {}) => {
    let tt = t;
    pts.forEach((p, i) => {
      const d = i === 0 ? (o.enter ?? 0.3) : (Array.isArray(seg) ? seg[i - 1] : seg);
      tl.to(HAND, { x: p[0], y: p[1], duration: d, ease: i === 0 ? 'power3.out' : 'sine.inOut' }, tt);
      if (p[2] !== undefined) tl.to(HAND.rot, { r: p[2], duration: d, ease: 'power2.inOut' }, tt);
      tt += d;
    });
    return tt;
  };
  const handOut = (t, d = 0.35) => tl.to(HAND, { x: 1450, y: 2300, duration: d, ease: 'power3.in' }, t);

  // caption card
  const CAP = document.getElementById('cap');
  tl.fromTo(CAP, { autoAlpha: 0, y: 60, scale: 0.9, rotation: -3 }, { autoAlpha: 1, y: 0, scale: 1, rotation: -0.6, duration: 0.5, ease: 'back.out(1.7)' }, 0.0);
  const cardNudge = (t, rot) => tl.to(CAP, { rotation: rot, scale: 1.015, duration: 0.18, ease: 'power2.out' }, t)
    .to(CAP, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' }, t + 0.18);

  /* ============ SCENE 1 — HOOK (0–4s) ============ */
  showSheet(tl, S1, 0);
  decorate(S1, { ring: [930, 1150, 84], tapes: [[960, 600, 120, 38]] });
  const W1 = S1.world;

  // sticky note with a little school (the zoom target)
  const note = G(W1, { px: 178, py: 300, s: 0 });
  const noteL = [];
  part(note.el, wrect(76, 198, 204, 204, { j: 4 }), { fill: C.yellow, fo: 0.7, list: noteL });
  part(note.el, 'M96 298 L178 236 L262 298 Z', { fill: C.blue, list: noteL });
  part(note.el, wrect(110, 296, 138, 76), { fill: C.red, fo: 0.75, list: noteL });
  part(note.el, wrect(122, 310, 28, 24) + ' ' + wrect(208, 310, 28, 24), { fill: C.white, fo: 1, list: noteL, sw: 4 });
  part(note.el, 'M166 372 L166 334 L192 334 L192 372', { list: noteL, sw: 5 });
  part(note.el, 'M178 236 L178 206', { list: noteL, sw: 5 });
  part(note.el, 'M178 206 L206 214 L178 224 Z', { fill: C.mint, list: noteL, sw: 4 });
  tape(note.el, 178, 204, 120, -7);

  // phone (behind Lina's hand)
  const phone = G(W1, { x: 652, y: 752, r: 8, s: 1 });
  const phL = [];
  part(phone.el, rrect(-115, -190, 230, 380, 34), { fill: C.purple, list: phL });
  part(phone.el, rrect(-96, -158, 192, 316, 16), { fill: C.white, fo: 1, base: false, off: [0, 0], list: phL, sw: 4 });
  part(phone.el, 'M-20 -174 L20 -174', { list: phL, sw: 5 });
  part(phone.el, 'M-34 172 L34 172', { list: phL, sw: 5 });
  const blk = letterWord(phone.el, 'BLOCK', 0, -48, 48, { sw: 8, color: C.ink, shadowColor: C.blue, shadow: 4 });
  const chn = letterWord(phone.el, 'CHAIN', 0, 42, 48, { sw: 8, color: C.ink, shadowColor: C.blue, shadow: 4 });

  // Lina, confused
  const lina1 = kid(W1, { x: 392, y: 1132, s: 1.1, kind: 'lina', shirt: C.yellow, hair: 'pig', mouth: 'wavy' });
  lina1.armL.r = -110;
  lina1.browR.r = -12; lina1.browL.r = -16; lina1.browL.y = -8;

  // big question mark
  const qm = G(W1, { x: 540, y: 400, s: 1.25, px: 0, py: 60 });
  const qL = [];
  part(qm.el, 'M-62 -96 C-66 -176 66 -180 64 -100 C62 -44 0 -40 0 16 L0 44', { sw: 24, stroke: C.blue, list: null }).g.setAttribute('transform', 'translate(9 9)');
  const qShadow = qm.el.lastChild;
  part(qm.el, 'M-62 -96 C-66 -176 66 -180 64 -100 C62 -44 0 -40 0 16 L0 44', { sw: 22, list: qL });
  part(qm.el, wob(0, 106, 15, 15), { fill: C.ink, fo: 1, base: false, off: [3, 3], sw: 6, list: qL });

  // --- timeline ---
  tl.set(HAND.rot, { r: 34 }, 0);
  tl.set(HAND, { x: 1150, y: 1700 }, 0);
  SCRIBBLE.push([0.12, 1.25]);
  handTo([[300, 1120], [470, 1118], [300, 980], [480, 960], [392, 860], [300, 760], [390, 640], [480, 740], [360, 760], [430, 760], [392, 800]],
    0.0, 0.095, { enter: 0.16 });
  drawIn(tl, lina1.parts, 0.08, { dur: 0.22, st: 0.022 });
  sfx('scratch', 0.06, { d: 1.25, g: 0.75 });
  drawIn(tl, qL, 0.3, { dur: 0.45, st: 0.3 });
  tl.set(qShadow.querySelector('path'), { opacity: 1 }, 0.42);
  tl.to(qShadow.querySelector('path'), { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, 0.42);
  tl.fromTo(qm, { s: 0.7 }, { s: 1.25, duration: 0.7, ease: 'elastic.out(1,0.45)' }, 0.32);
  sfx('scratch', 0.3, { d: 0.5, g: 0.5, p: 1.2 });
  sfx('pop', 0.74, { g: 0.55, p: 0.9 });
  onFrame(t => { qm.br = t > 0.9 ? Math.sin(Math.min(t, 3.4) * 5.2) * 7 * Math.min(1, (t - 0.9) * 2) : 0; });
  drawIn(tl, phL, 0.55, { dur: 0.25, st: 0.06 });
  tl.fromTo(phone, { s: 0.6, r: 30 }, { s: 1, r: 8, duration: 0.6, ease: 'back.out(1.7)' }, 0.55);
  sfx('pop', 0.6, { g: 0.5, p: 1.1 });
  drawIn(tl, [...blk.parts, ...chn.parts], 0.92, { dur: 0.13, st: 0.035 });
  drawIn(tl, [...blk.shadow, ...chn.shadow], 1.0, { dur: 0.13, st: 0.035 });
  sfx('scratch', 0.92, { d: 0.6, g: 0.45, p: 1.4 });
  handOut(1.25);

  look(tl, lina1, 5, -10, 1.15);
  hop(tl, lina1, 1.45, { h: 34, k: 0.7 });
  sfx('pop', 1.6, { g: 0.3, p: 1.5 });
  // tiny question marks pop around her head
  [[230, 600, 0.38, -14, 1.55], [198, 720, 0.28, 10, 1.72], [600, 520, 0.3, 16, 1.88]].forEach(([x, y, s, r, t]) => {
    const n = G(W1, { x, y, s: 0, r });
    const pq = [part(n.el, 'M-62 -96 C-66 -176 66 -180 64 -100 C62 -44 0 -40 0 16 L0 44', { sw: 20, stroke: C.purple }),
                part(n.el, wob(0, 106, 15, 15), { fill: C.purple, base: false, sw: 0, fo: 1 })];
    tl.to(n, { s, duration: 0.45, ease: 'back.out(2.5)' }, t);
    drawIn(tl, pq, t, { dur: 0.2, st: 0.1 });
    sfx('pop', t + 0.05, { g: 0.28, p: 1.3 + s });
  });
  // scratches her head (secondary action)
  tl.to(lina1.armR, { r: 152, duration: 0.3, ease: 'back.out(1.7)' }, 1.7)
    .to(lina1.armR, { r: 140, duration: 0.08, ease: 'sine.inOut', repeat: 3, yoyo: true }, 2.0)
    .to(lina1.armR, { r: 0, duration: 0.3, ease: 'power3.out' }, 2.36);
  // sweat drop
  const drop = G(W1, { x: 498, y: 612, s: 0 });
  drawIn(tl, [part(drop.el, 'M0 -22 C10 -6 12 4 0 10 C-12 4 -10 -6 0 -22 Z', { fill: C.blue, sw: 4 })], 1.85, { dur: 0.15 });
  tl.to(drop, { s: 1.4, duration: 0.4, ease: 'back.out(2)' }, 1.85).to(drop, { y: 680, s: 0, duration: 0.45, ease: 'power2.in' }, 2.35);

  // THE STAMP
  const stamp = G(W1, { x: 540, y: 1088, r: -7, o: 0 });
  const sg = stamp.el;
  part(sg, wrect(-408, -112, 816, 224, { j: 5, ov: 14 }), { fill: C.red, fo: 0.12, sw: 11, stroke: C.red, shown: true, baseColor: '#FFF8EC', off: [0, 0] });
  part(sg, wrect(-384, -90, 768, 180, { j: 4, ov: 10 }), { sw: 4, stroke: C.red, shown: true });
  let hatch = '';
  for (let i = 0; i < 9; i++) { const x = -396 + i * 11; hatch += `M${x} 104 L${x + 26} 70 `; hatch += `M${-x} -104 L${-x - 26} -70 `; }
  part(sg, hatch, { sw: 4, stroke: C.red, shown: true });
  // lay the words out right-to-left by hand (keeps the Latin digits from colliding with the Arabic)
  const stWords = ['كأن', 'عمرك', '10', 'سنوات'].map(w => {
    const te = E('text', { y: 32, 'text-anchor': 'middle', direction: 'rtl', 'font-family': 'Reem Kufi', 'font-weight': 700, 'font-size': 92, fill: C.red }, sg);
    te.textContent = w; return te;
  });
  const stW = stWords.map(te => te.getComputedTextLength()), stGap = 30;
  let stX = (stW.reduce((a, b) => a + b, 0) + stGap * 3) / 2;
  stWords.forEach((te, i) => { te.setAttribute('x', r1(stX - stW[i] / 2)); stX -= stW[i] + stGap; });
  part(sg, 'M-300 72 C-120 60 120 62 300 70', { sw: 6, stroke: C.red, shown: true });
  tl.set(stamp, { o: 1 }, 1.98);
  tl.fromTo(stamp, { s: 1.9, r: -24, y: 1020 }, { s: 1.75, r: -18, y: 1000, duration: 0.14, ease: 'power2.out' }, 1.98);
  tl.to(stamp, { s: 1, r: -7, y: 1088, duration: 0.13, ease: 'power4.in' }, 2.12);
  tl.to(stamp, { sx: 1.07, sy: 0.9, duration: 0.06, ease: 'power2.out' }, 2.25)
    .to(stamp, { sx: 1, sy: 1, duration: 0.6, ease: 'elastic.out(1,0.35)' }, 2.31);
  sfx('thump', 2.25, { g: 1 });
  shakeAt(2.25, 16);
  burst(tl, W1, 540, 1088, 440, 520, 14, 2.25, { sw: 7, color: C.ink, hold: 0.22 });
  [[-430, -70], [436, 86], [-300, 140], [380, -130], [120, 150]].forEach(([dx, dy], i) => {
    const sp = G(W1, { x: 540 + dx, y: 1088 + dy, s: 0 });
    part(sp.el, wob(0, 0, 9 + i * 2, 8 + i * 2), { fill: C.red, base: false, sw: 0, fo: 0.9, shown: true });
    tl.to(sp, { s: 1, duration: 0.3, ease: 'back.out(3)' }, 2.26 + i * 0.03);
  });
  // Lina flinches
  setMouth(tl, lina1, 'o', 2.27);
  look(tl, lina1, 0, 4, 2.27, 0.12);
  tl.to([lina1.browR, lina1.browL], { y: -14, duration: 0.2, ease: 'back.out(2)' }, 2.27);
  hop(tl, lina1, 2.22, { h: 26, k: 0.9 });
  setMouth(tl, lina1, 'smile', 2.95);

  // sticky note + arrow: where we are going next
  tl.to(note, { s: 1, duration: 0.5, ease: 'back.out(1.7)' }, 2.72);
  drawIn(tl, noteL, 2.76, { dur: 0.2, st: 0.06 });
  sfx('pop', 2.74, { g: 0.5 });
  sfx('scratch', 2.8, { d: 0.45, g: 0.4, p: 1.3 });
  const ar1 = arrowParts(W1, [[440, 240], [380, 200], [310, 232]], { sw: 7, head: 24 });
  drawIn(tl, ar1, 3.05, { dur: 0.2, st: 0.18 });
  look(tl, lina1, -9, -8, 3.0);
  sparkle(tl, W1, 300, 186, 20, 3.15, { color: C.yellow, life: 0.6 });

  // zoom into the school doodle
  tl.set(S1.zc, { fx: 178, fy: 300, X: 178, Y: 300 }, 3.39);
  tl.to(S1.zc, { X: 540, Y: 900, s: 7, duration: 0.62, ease: 'power3.in' }, 3.4);
  tl.to(S1.el, { opacity: 0, duration: 0.22, ease: 'power2.in' }, 3.8);
  hideSheet(tl, S1, 4.05);
  sfx('whoosh', 3.4, { g: 0.85, d: 0.6 });

  const cap1 = makeCaption('سمعت عن *البلوكتشين* ولم تفهمه؟ سأشرحه لك كأن *عمرك 10 سنوات!*');
  captionIn(tl, cap1, 0.15, { step: 0.15 });
  captionOut(tl, cap1, 3.72);

  /* ============ SCENE 2 — CLASSROOM & NOTEBOOKS (4–10s) ============ */
  showSheet(tl, S2, 3.7);
  decorate(S2, { ring: [130, 1210, 70, { op: 0.25 }], tapes: [[1010, 180, 110, 50]] });
  tl.fromTo(S2.zc, { fx: 540, fy: 820, X: 540, Y: 820, s: 0.4 }, { s: 1, duration: 0.75, ease: 'power3.out' }, 3.72);
  const W2 = S2.world;
  // board (already there when we arrive)
  part(W2, wrect(160, 176, 760, 252, { j: 4 }), { fill: C.mint, fo: 0.5, shown: true });
  part(W2, 'M150 440 L930 438', { sw: 9, shown: true });
  part(W2, wob(990, 250, 44, 44), { fill: C.white, fo: 1, shown: true });
  part(W2, 'M990 250 L990 222 M990 250 L1010 262', { sw: 5, shown: true });
  const chalk = [];
  const CH = (d) => part(W2, d, { sw: 7, stroke: '#FFFFFF', list: chalk });
  CH('M236 262 L250 250 L250 330'); CH('M282 292 L322 292 M302 272 L302 312'); CH('M352 262 L366 250 L366 330');
  CH('M400 282 L440 282 M400 302 L440 302'); CH('M474 266 C478 246 512 246 510 270 C508 290 474 312 474 330 L514 330');
  CH(star5D(780, 300, 44));
  CH(wob(640, 300, 30, 18) + ' ' + wob(690, 300, 30, 18));
  drawIn(tl, chalk, 4.3, { dur: 0.22, st: 0.08 });
  sfx('scratch', 4.3, { d: 0.6, g: 0.35, p: 1.8 });

  // desks with kids
  const ROWS = [[565, 0.55, 5, 165], [730, 0.68, 5, 190], [915, 0.84, 4, 236], [1110, 1.0, 4, 262]];
  const SHIRTS = [C.blue, C.red, C.mint, C.purple, C.yellow];
  const HAIRS = ['short', 'pig', 'spiky', 'bun'];
  const HCOL = [C.ink, C.ink, C.red, C.ink, C.yellow, C.ink];
  const DESKS = [];
  let di = 0;
  ROWS.forEach(([dy, s, n, sp], ri) => {
    for (let i = 0; i < n; i++) {
      const dx = 540 + (i - (n - 1) / 2) * sp;
      const node = G(W2, { x: dx, y: dy, s });
      const L = [];
      const mk = miniKid(node.el, { shirt: SHIRTS[(di * 3 + ri) % 5], hair: HAIRS[(di + ri) % 4], hairColor: HCOL[di % 6] }, L);
      const bookN = G(node.el, { px: 0, py: -40, o: 0 });
      const bookL = [];
      deskBook(bookN.el, bookL);
      bookL.forEach(p => { for (const k of ['ink', 'fill', 'base']) if (p[k]) { p[k].style.opacity = 1; if (k === 'ink') p[k].style.strokeDashoffset = 0; } });
      const writeL = part(node.el, scrib(50, -48, -50, 4, 7), { sw: 4 });
      const check = part(node.el, 'M-46 -28 L-34 -16 L-14 -44', { sw: 7, stroke: C.mint });
      part(node.el, 'M-104 -4 L104 -4 L116 24 L-116 24 Z', { fill: C.wood, list: L });
      part(node.el, 'M-100 24 L-102 104 M100 24 L102 104 M-101 70 L101 70', { sw: 6, list: L });
      const pencil = G(node.el, { x: 52, y: -50, s: 0, r: -38 });
      part(pencil.el, 'M0 0 L10 -4 L10 4 Z', { fill: C.ink, shown: true, sw: 3, base: false, off: [0, 0], fo: 1 });
      part(pencil.el, 'M10 -5 L76 -5 L76 5 L10 5 Z', { fill: C.yellow, shown: true, sw: 3, base: false, off: [1, 1], fo: 1 });
      part(pencil.el, 'M76 -5 L86 -5 L86 5 L76 5 Z', { fill: C.red, shown: true, sw: 3, base: false, off: [1, 1], fo: 1 });
      DESKS.push({ node, L, mk, bookN, writeL, check, pencil, dx, dy, s, ri });
      di++;
    }
  });
  DESKS.forEach((D, i) => drawIn(tl, D.L, 4.12 + i * 0.05, { dur: 0.2, st: 0.014 }));
  sfx('scratch', 4.12, { d: 1.0, g: 0.55 });
  onFrame(t => {
    const tt = Math.min(t, 16.3);
    DESKS.forEach((D, i) => { D.mk.head.br = Math.sin(tt * 2.2 + i * 1.3) * 4; D.mk.head.by = Math.sin(tt * 4 + i) * 1.2; });
  });

  // the big notebook draws itself
  const BN = G(W2, { x: 0, y: 0, px: 540, py: 760 });
  const bnL = [];
  const bp = (d, o = {}) => part(BN.el, d, Object.assign({ list: bnL }, o));
  bp(rrect(250, 572, 580, 380, 18), { fill: C.purple });
  bp(wrect(268, 588, 266, 348, { j: 3 }), { fill: C.page, fo: 1, off: [0, 0] });
  bp(wrect(546, 588, 266, 348, { j: 3 }), { fill: C.page, fo: 1, off: [0, 0] });
  bp('M540 592 L540 932', { sw: 6 });
  let coils = '';
  for (let i = 0; i < 7; i++) coils += wob(540, 622 + i * 48, 15, 9, { over: 0.05 }) + ' ';
  bp(coils, { sw: 5 });
  for (let j = 0; j < 5; j++) bp(`M566 ${650 + j * 58} L790 ${650 + j * 58} M514 ${650 + j * 58} L290 ${650 + j * 58}`, { sw: 3, stroke: C.blue });
  bp('M776 600 L776 924', { sw: 3, stroke: C.red });
  drawIn(tl, bnL, 5.0, { dur: 0.3, st: 0.08 });
  SCRIBBLE.push([5.05, 6.4]);
  tl.set(HAND.rot, { r: 34 }, 4.7);
  handTo([[830, 572], [250, 574], [252, 950], [830, 948], [540, 600], [540, 930], [780, 650], [300, 760], [520, 880]],
    4.75, [0.32, 0.18, 0.22, 0.14, 0.16, 0.12, 0.14, 0.14], { enter: 0.28 });
  handOut(6.42);
  sfx('scratch', 5.0, { d: 1.45, g: 0.8 });
  tl.fromTo(BN, { s: 0.92 }, { s: 1, duration: 0.6, ease: 'back.out(1.7)' }, 5.0);

  // ...and duplicates onto every desk
  tl.to(BN, { sx: 1.08, sy: 0.9, duration: 0.14, ease: 'power2.out' }, 6.45)
    .to(BN, { sx: 1, sy: 1, duration: 0.5, ease: 'elastic.out(1,0.35)' }, 6.6);
  burst(tl, W2, 540, 760, 330, 400, 12, 6.6, { sw: 6, color: C.purple, hold: 0.2 });
  sfx('pop', 6.6, { g: 0.7, p: 0.8 });
  const order = DESKS.map((D, i) => i).sort((a, b) => Math.hypot(DESKS[a].dx - 540, DESKS[a].dy - 760) - Math.hypot(DESKS[b].dx - 540, DESKS[b].dy - 760));
  order.forEach((idx, k) => {
    const D = DESKS[idx], t = 6.66 + k * 0.058, s = D.s;
    const sx = (540 - D.dx) / s, sy = (760 - D.dy) / s + 40;
    tl.set(D.bookN, { o: 1 }, t);
    tl.fromTo(D.bookN, { x: sx }, { x: 0, duration: 0.46, ease: 'power2.out' }, t);
    tl.fromTo(D.bookN, { y: sy }, { y: Math.min(sy, 0) - 140 / s, duration: 0.2, ease: 'power2.out' }, t);
    tl.to(D.bookN, { y: 0, duration: 0.26, ease: 'power2.in' }, t + 0.2);
    tl.fromTo(D.bookN, { s: 2.6, r: rr(-200, 200) }, { s: 1, r: 0, duration: 0.46, ease: 'power2.out' }, t);
    tl.to(D.bookN, { sx: 1.2, sy: 0.8, duration: 0.06, ease: 'power2.out' }, t + 0.46)
      .to(D.bookN, { sx: 1, sy: 1, duration: 0.45, ease: 'elastic.out(1,0.35)' }, t + 0.52);
    sfx('pop', t + 0.46, { g: 0.32, p: 0.9 + (k % 5) * 0.12 });
  });
  tl.to(BN, { s: 0, r: 14, duration: 0.35, ease: 'back.in(1.7)' }, 7.75);
  sfx('pop', 8.05, { g: 0.45, p: 0.7 });
  [[2, 8.25], [7, 8.45], [12, 8.65], [16, 8.85]].forEach(([i, t]) => {
    const D = DESKS[i];
    sparkle(tl, W2, D.dx + 70 * D.s, D.dy - 110 * D.s, 22 * D.s + 6, t, { color: C.yellow, life: 0.7 });
  });
  sfx('sparkle', 8.25, { g: 0.4 });
  // kids look at their new notebooks
  DESKS.forEach((D, i) => tl.to(D.mk.eyes, { y: 4, duration: 0.3, ease: 'power3.out' }, 8.1 + (i % 6) * 0.04));
  tl.to(S2.cam, { fx: 540, fy: 820, Y: 820, s: 1.06, duration: 1.8, ease: 'sine.inOut' }, 8.0);

  const cap2 = makeCaption('تخيّل *دفتراً واحداً،* ونسخة *متطابقة* منه عند كل طلاب المدرسة.');
  captionIn(tl, cap2, 4.3, { step: 0.17 });
  captionOut(tl, cap2, 9.8);
  cardNudge(4.25, 0.8);

  /* ============ SCENE 3 — SAMI GIVES LINA A CARD (10–17s) ============ */
  tl.to(S2.cam, { fx: 540, fy: 848, X: 540, Y: 962, s: 0.7, duration: 0.8, ease: 'power3.inOut' }, 9.95);
  sfx('whoosh', 9.95, { g: 0.6, d: 0.6 });
  const sami = kid(S2.fg, { x: 1260, y: 700, s: 0.78, kind: 'sami', shirt: C.blue, pants: C.purple, hair: 'spiky', shown: true });
  const lina = kid(S2.fg, { x: -180, y: 700, s: 0.78, kind: 'lina', shirt: C.yellow, hair: 'pig', shown: true });
  tl.to(sami.root, { x: 770, duration: 0.5, ease: 'back.out(1.3)' }, 10.2);
  tl.to(lina.root, { x: 310, duration: 0.5, ease: 'back.out(1.3)' }, 10.3);
  [[sami, 10.2], [lina, 10.3]].forEach(([R, t]) => {
    tl.to(R.root, { r: R === sami ? -10 : 10, duration: 0.2, ease: 'power2.out' }, t)
      .to(R.root, { r: 0, duration: 0.5, ease: 'elastic.out(1,0.4)' }, t + 0.32);
    tl.to(R.lift, { y: -60, duration: 0.2, ease: 'power2.out' }, t).to(R.lift, { y: 0, duration: 0.2, ease: 'power2.in' }, t + 0.2);
    tl.to(R.sq, { sy: 0.8, sx: 1.16, duration: 0.07, ease: 'power2.out' }, t + 0.4)
      .to(R.sq, { sy: 1, sx: 1, duration: 0.55, ease: 'elastic.out(1,0.35)' }, t + 0.47);
    R.flops.forEach(f => tl.to(f, { r: (f.px < 0 ? 1 : -1) * 16, duration: 0.2 }, t + 0.38).to(f, { r: 0, duration: 0.8, ease: 'elastic.out(1,0.3)' }, t + 0.58));
    sfx('whoosh', t, { g: 0.45, d: 0.35, p: 1.3 });
    sfx('pop', t + 0.42, { g: 0.35, p: 0.7 });
  });
  // the shiny card
  const card = G(S2.fg, { s: 0 });
  const cardG = card.el;
  part(cardG, rrect(-36, -48, 72, 96, 10), { fill: C.yellow, fo: 1, shown: true });
  part(cardG, star5D(0, -2, 24), { fill: C.red, shown: true, sw: 4 });
  const glintClip = E('clipPath', { id: 'cardClip' }, cardG);
  E('path', { d: rrect(-36, -48, 72, 96, 10) }, glintClip);
  const glintG = E('g', { 'clip-path': 'url(#cardClip)' }, cardG);
  const glint = G(glintG, { x: -90 });
  E('path', { d: 'M-14 -70 L8 -70 L-12 70 L-34 70 Z', fill: '#fff', 'fill-opacity': 0.85 }, glint.el);
  const cardT = { u: -1 };
  onFrame(() => {
    const a = handWorld(sami, -1), b = handWorld(lina, 1);
    if (cardT.u < 0) { card.x = a[0]; card.y = a[1] - 30; }
    else if (cardT.u >= 1) { card.x = b[0]; card.y = b[1] - 30; }
    else {
      const u = cardT.u, c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 300];
      card.x = (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0];
      card.y = (1 - u) * (1 - u) * (a[1] - 30) + 2 * (1 - u) * u * c[1] + u * u * (b[1] - 30);
    }
  });
  tl.to(sami.armR, { r: 72, duration: 0.35, ease: 'back.out(1.7)' }, 10.95);
  tl.to(card, { s: 1.1, duration: 0.45, ease: 'back.out(2.5)' }, 11.1);
  sfx('pop', 11.12, { g: 0.55, p: 1.2 });
  tl.fromTo(glint, { x: -90 }, { x: 90, duration: 0.45, ease: 'power2.inOut' }, 11.3);
  sfx('sparkle', 11.3, { g: 0.35 });
  look(tl, lina, 10, 2, 11.05);
  look(tl, sami, -8, 2, 11.0);
  tl.to(lina.browL, { y: -10, duration: 0.2, ease: 'back.out(2)' }, 11.1);
  tl.to(lina.armL, { r: -72, duration: 0.35, ease: 'back.out(1.7)' }, 11.6);
  tl.set(cardT, { u: 0 }, 11.5);
  tl.to(cardT, { u: 1, duration: 0.78, ease: 'power2.inOut' }, 11.5);
  tl.to(card, { r: -360, duration: 0.78, ease: 'power2.inOut' }, 11.5);
  tl.to(card, { s: 1.45, duration: 0.39, ease: 'power2.out' }, 11.5).to(card, { s: 1.1, duration: 0.39, ease: 'power2.in' }, 11.89);
  sfx('whoosh', 11.5, { g: 0.55, d: 0.75, p: 1.1 });
  look(tl, lina, -2, -8, 11.7, 0.3);
  look(tl, sami, -4, -8, 11.6, 0.3);
  // catch!
  tl.to(lina.sq, { sy: 0.86, sx: 1.1, duration: 0.07, ease: 'power2.out' }, 12.28)
    .to(lina.sq, { sy: 1, sx: 1, duration: 0.55, ease: 'elastic.out(1,0.35)' }, 12.35);
  tl.to(card, { sx: 1.25, sy: 0.8, duration: 0.06 }, 12.28).to(card, { sx: 1, sy: 1, duration: 0.5, ease: 'elastic.out(1,0.3)' }, 12.34);
  sfx('pop', 12.28, { g: 0.6, p: 1.0 });
  sfx('chime', 12.3, { g: 0.28, p: 2 });
  burst(tl, S2.fg, 438, 500, 60, 100, 9, 12.3, { sw: 5, color: C.yellow, hold: 0.22 });
  setMouth(tl, lina, 'open', 12.3);
  setMouth(tl, sami, 'open', 12.38);
  look(tl, lina, 8, 0, 12.4);
  tl.to(sami.armR, { r: 0, duration: 0.4, ease: 'power3.out' }, 12.55);
  tl.to(lina.armL, { r: -30, duration: 0.45, ease: 'power3.out' }, 12.8);
  tl.fromTo(glint, { x: -90 }, { x: 90, duration: 0.45, ease: 'power2.inOut' }, 13.1);

  // every kid writes the same line, at the same time
  DESKS.forEach((D, i) => tl.to(D.pencil, { s: 1, duration: 0.35, ease: 'back.out(2.5)' }, 12.55 + i * 0.015));
  sfx('pop', 12.58, { g: 0.3, p: 1.6 });
  const tgtX = 540, tgtY = 880;
  DESKS.forEach((D) => {
    const t = 12.82 + Math.hypot(D.dx - tgtX, D.dy - tgtY) * 0.0006;
    drawIn(tl, [D.writeL], t, { dur: 0.7, ease: 'power1.inOut' });
    tl.to(D.pencil, { x: -46, duration: 0.7, ease: 'power1.inOut' }, t);
    tl.to(D.mk.head, { r: 8, duration: 0.3, ease: 'power2.out' }, t).to(D.mk.head, { r: 0, duration: 0.5, ease: 'back.out(2)' }, t + 0.75);
    tl.to(D.pencil, { s: 0, duration: 0.3, ease: 'back.in(2)' }, t + 1.05);
  });
  onFrame(t => DESKS.forEach((D, i) => { D.pencil.by = t > 12.8 && t < 14.0 ? Math.sin(t * 52 + i) * 3 : 0; }));
  [12.82, 12.95, 13.08, 13.2].forEach((t, i) => sfx('scratch', t, { d: 0.75, g: 0.5 - i * 0.05, p: 1 + i * 0.08 }));
  setMouth(tl, lina, 'smile', 13.3);
  setMouth(tl, sami, 'smile', 13.35);
  look(tl, lina, 0, 8, 13.0);
  look(tl, sami, 0, 8, 13.0);

  // the line everyone wrote
  const slip = G(S2.fg, { x: 540, y: 612, s: 0, r: -3 });
  const slL = [];
  const sP = (d, o = {}) => part(slip.el, d, Object.assign({ list: slL }, o));
  sP(wrect(-132, -66, 264, 132, { j: 3 }), { fill: C.page, fo: 1, off: [0, 0] });
  sP(wob(80, 4, 30, 30), { fill: C.skin });
  sP('M50 -10 L58 -40 L70 -24 L80 -44 L92 -24 L104 -40 L110 -10', { fill: C.ink, sw: 4 });
  sP('M70 4 L72 6 M90 4 L92 6', { sw: 6 });
  sP('M70 18 C76 24 84 24 90 18', { sw: 4 });
  sP('M44 34 L-36 34', { sw: 6 });
  sP('M-20 22 L-38 34 L-20 46', { sw: 6 });
  sP(rrect(-14, -40, 24, 32, 4), { fill: C.yellow, sw: 4 });
  sP('M-104 -12 C-128 -10 -130 24 -118 34 M-56 -12 C-32 -10 -30 24 -42 34', { sw: 5, fill: C.ink });
  sP(wob(-80, 4, 30, 30), { fill: C.skin });
  sP('M-110 -4 C-106 -36 -54 -36 -50 -4 C-60 -18 -100 -18 -110 -4 Z', { fill: C.ink, sw: 4 });
  sP('M-90 6 L-88 8 M-70 6 L-68 8', { sw: 6 });
  sP('M-90 20 C-84 26 -76 26 -70 20', { sw: 4 });
  tl.to(slip, { s: 1, duration: 0.5, ease: 'back.out(1.7)' }, 13.6);
  drawIn(tl, slL, 13.62, { dur: 0.16, st: 0.035 });
  sfx('pop', 13.6, { g: 0.55, p: 1.05 });
  tape(slip.el, 0, -66, 90, 4, { h: 30 });

  // everybody's notebook agrees
  DESKS.forEach((D, i) => drawIn(tl, [D.check], 14.45 + order.indexOf(i) * 0.032, { dur: 0.18 }));
  [14.45, 14.6, 14.75].forEach((t, i) => sfx('pop', t, { g: 0.3, p: 1.4 + i * 0.15 }));
  hop(tl, sami, 14.85, { h: 40, k: 0.8 });
  hop(tl, lina, 14.95, { h: 40, k: 0.8 });
  setMouth(tl, lina, 'open', 15.0);
  setMouth(tl, sami, 'open', 14.9);
  sparkle(tl, S2.fg, 690, 560, 22, 15.2, { color: C.yellow, life: 0.8 });
  sparkle(tl, S2.fg, 400, 545, 18, 15.35, { color: C.mint, life: 0.8 });
  sparkle(tl, S2.fg, 545, 500, 26, 15.5, { color: C.yellow, life: 0.7, five: true });
  sfx('sparkle', 15.2, { g: 0.35 });
  blinkAt(tl, lina, 15.8);
  tl.to(S2.cam, { s: 0.72, duration: 0.6, ease: 'sine.inOut' }, 15.6);

  // zoom into one notebook page
  const ZD = DESKS[10];
  const zx = 540 + (ZD.dx - 540) * 0.72, zy = 962 + (ZD.dy - 40 * ZD.s - 848) * 0.72;
  tl.set(S2.zc, { fx: zx, fy: zy, X: zx, Y: zy }, 16.2);
  tl.to(S2.zc, { X: 540, Y: 880, s: 9, duration: 0.72, ease: 'power3.in' }, 16.22);
  tl.to(S2.el, { opacity: 0, duration: 0.22, ease: 'power2.in' }, 16.72);
  hideSheet(tl, S2, 16.98);
  sfx('whoosh', 16.22, { g: 0.8, d: 0.7 });

  const cap3 = makeCaption('عندما يعطي سامي بطاقة للينا، يكتب *الجميع* في دفاترهم: *سامي أعطى لينا بطاقة.*', { color: C.blue });
  captionIn(tl, cap3, 10.35, { step: 0.17 });
  captionOut(tl, cap3, 16.6);
  cardNudge(10.3, -1.2);

  /* ============ SCENE 4 — PAGES BECOME A CHAIN (17–24s) ============ */
  showSheet(tl, S4, 16.6);
  decorate(S4, { tapes: [[90, 1180, 130, 70]], ring: [980, 1150, 64, { op: 0.22 }] });
  tl.fromTo(S4.zc, { fx: 540, fy: 660, X: 540, Y: 660, s: 0.45 }, { s: 1, duration: 0.7, ease: 'power3.out' }, 16.72);
  const W4 = S4.world;
  const glowL = E('g', {}, W4);
  const linkL = E('g', {}, W4);
  const POS = [[760, 640], [524, 640], [288, 640], [52, 640], [52, 960], [288, 960], [524, 960], [760, 960], [996, 960], [996, 1280]];
  const PAGES = [];
  const glows = [];
  POS.forEach(([x, y], i) => {
    const gl = E('rect', { x: x - 120, y: y - 145, width: 240, height: 290, rx: 30, fill: C.yellow, filter: 'url(#glow)', opacity: 0 }, glowL);
    glows.push(gl);
  });
  // page 1 (already full) and page 2 (being written)
  const p1 = blockPage(W4, 1, 905, 640, { shown: true });
  const p2 = blockPage(W4, 2, 540, 640);
  PAGES.push(p1, p2);
  tl.set(p2.num, { opacity: 1 }, 17.0);
  p2.parts.forEach(p => { for (const k of ['ink', 'fill', 'base']) if (p[k]) { p[k].style.opacity = 1; if (k === 'ink') p[k].style.strokeDashoffset = 0; } });
  p2.num.style.opacity = 1;
  tl.set(HAND.rot, { r: 34 }, 17.0);
  const linePts = [];
  [0, 1, 2, 3].forEach(j => {
    const t = 17.35 + j * 0.28, y = 640 - 122 + j * 56;
    drawIn(tl, [p2.lines[j]], t, { dur: 0.24, ease: 'power1.inOut' });
    sfx('scratch', t, { d: 0.26, g: 0.5, p: 1.1 });
  });
  handTo([[640, 518], [440, 518], [640, 574], [440, 574], [640, 630], [430, 630], [640, 686], [500, 686]],
    17.1, [0.22, 0.06, 0.22, 0.06, 0.22, 0.06, 0.18], { enter: 0.25 });
  SCRIBBLE.push([17.35, 18.5]);
  handOut(18.45);
  drawIn(tl, [p2.check], 18.52, { dur: 0.18 });
  tl.fromTo(p2.node, { s: 1 }, { s: 1.05, duration: 0.12, ease: 'power2.out' }, 18.52).to(p2.node, { s: 1, duration: 0.3, ease: 'back.out(2)' }, 18.64);
  sfx('pop', 18.52, { g: 0.5, p: 1.3 });
  // flip + shrink + snap onto page 1
  tl.to(p1.node, { x: 760, s: 0.62, duration: 0.45, ease: 'power3.inOut' }, 18.7);
  tl.to(p2.node, { s: 0.62, x: 470, duration: 0.42, ease: 'power3.inOut' }, 18.7);
  tl.to(p2.node, { sx: 0.05, duration: 0.14, ease: 'power2.in' }, 18.7).to(p2.node, { sx: 1, duration: 0.18, ease: 'power2.out' }, 18.84);
  sfx('flip', 18.7, { g: 0.45, d: 0.3 });
  tl.to(p2.node, { x: 524, duration: 0.1, ease: 'power4.in' }, 19.12);
  tl.to(p2.node, { sx: 0.9, sy: 1.06, duration: 0.05 }, 19.22).to(p2.node, { sx: 1, sy: 1, duration: 0.45, ease: 'elastic.out(1,0.3)' }, 19.27);
  tl.to(p1.node, { x: 768, duration: 0.05, ease: 'power2.out' }, 19.22).to(p1.node, { x: 760, duration: 0.4, ease: 'elastic.out(1,0.3)' }, 19.27);
  const links = [];
  const mkLink = (a, b, t) => {
    const [x1, y1] = POS[a], [x2, y2] = POS[b];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, horiz = y1 === y2;
    const d = horiz ? wob(mx - 13, my, 22, 12, { over: 0.04 }) + ' ' + wob(mx + 13, my, 22, 12, { over: 0.04 })
                    : wob(mx, my - 13, 12, 22, { over: 0.04 }) + ' ' + wob(mx, my + 13, 12, 22, { over: 0.04 });
    const gd = E('g', {}, linkL);
    const lp = [part(gd, d, { sw: 13, stroke: C.gold }), part(gd, d, { sw: 5 })];
    drawIn(tl, lp, t, { dur: 0.16, st: 0.02 });
    links.push(lp);
  };
  sfx('squish', 19.17, { g: 0.6 });
  sfx('click', 19.22, { g: 0.9 });
  shakeAt(19.22, 4);
  mkLink(0, 1, 19.22);
  burst(tl, W4, 642, 640, 30, 70, 8, 19.22, { sw: 5, color: C.yellow, hold: 0.18 });
  // more pages arrive and lock in
  [[2, 19.45], [3, 19.9], [4, 20.35]].forEach(([i, t]) => {
    const [x, y] = POS[i];
    const pg = blockPage(W4, i + 1, x, y, { s: 0 });
    PAGES.push(pg);
    tl.set(pg.num, { opacity: 1 }, t);
    pg.parts.forEach(p => { for (const k of ['ink', 'fill', 'base']) if (p[k]) { p[k].style.opacity = 1; if (k === 'ink') p[k].style.strokeDashoffset = 0; } });
    const fromX = i === 4 ? x : x - 160, fromY = i === 4 ? y + 160 : y - 120;
    tl.fromTo(pg.node, { x: fromX, y: fromY, r: rr(-25, 25) }, { x, y, r: 0, duration: 0.3, ease: 'power4.in', immediateRender: false }, t);
    tl.fromTo(pg.node, { s: 0.25 }, { s: 0.62, duration: 0.3, ease: 'back.out(1.4)', immediateRender: false }, t);
    drawIn(tl, [...pg.lines, pg.check], t + 0.02, { dur: 0.12, st: 0.03 });
    tl.to(pg.node, { sx: 0.88, sy: 1.08, duration: 0.05 }, t + 0.3).to(pg.node, { sx: 1, sy: 1, duration: 0.45, ease: 'elastic.out(1,0.3)' }, t + 0.35);
    sfx('whoosh', t, { g: 0.25, d: 0.3, p: 1.5 });
    sfx('squish', t + 0.26, { g: 0.4, p: 1.1 });
    sfx('click', t + 0.3, { g: 0.8, p: 1 + i * 0.04 });
    mkLink(i - 1, i, t + 0.3);
  });
  // camera pulls back: a long chain winding across the page
  tl.to(S4.cam, { fx: 524, fy: 960, X: 540, Y: 850, s: 0.7, duration: 1.6, ease: 'power3.inOut' }, 19.95);
  sfx('whoosh', 19.95, { g: 0.35, d: 1.0, p: 0.7 });
  [5, 6, 7, 8, 9].forEach((i, k) => {
    const t = 20.75 + k * 0.17, [x, y] = POS[i];
    const pg = blockPage(W4, i + 1, x, y, { s: 0, shown: true });
    PAGES.push(pg);
    tl.fromTo(pg.node, { s: 0.2, r: rr(-30, 30) }, { s: 0.62, r: 0, duration: 0.4, ease: 'back.out(2)', immediateRender: false }, t);
    sfx('click', t + 0.12, { g: 0.55, p: 1.1 + k * 0.05 });
    mkLink(i - 1, i, t + 0.1);
  });
  glows.forEach((g, i) => tl.to(g, { opacity: 0.85, duration: 0.35, ease: 'power2.out' }, 21.55 + i * 0.05));
  sfx('sparkle', 21.55, { g: 0.5 });
  onFrame(t => { if (t > 22.2) { const tt = Math.min(t, FREEZE_AT); glowL.style.opacity = 0.75 + 0.25 * Math.sin(tt * 4); } else glowL.style.opacity = 1; });
  // the title writes itself
  const ul = part(S4.fg, 'M150 404 C400 388 700 396 940 384', { sw: 26, stroke: C.yellow });
  ul.ink.setAttribute('stroke-opacity', 0.85);
  const title = letterWord(S4.fg, 'BLOCKCHAIN', 540, 312, 118, { sw: 15, color: C.ink, shadowColor: C.blue, shadow: 7 });
  drawIn(tl, title.shadow, 21.75, { dur: 0.15, st: 0.06 });
  drawIn(tl, title.parts, 21.7, { dur: 0.15, st: 0.06 });
  sfx('scratch', 21.7, { d: 1.15, g: 0.6, p: 1.15 });
  drawIn(tl, [ul], 22.85, { dur: 0.3, ease: 'power2.out' });
  sfx('scratch', 22.85, { d: 0.3, g: 0.35, p: 0.8 });
  sparkle(tl, S4.fg, 112, 300, 26, 23.05, { color: C.yellow, life: Infinity, five: true });
  sparkle(tl, S4.fg, 972, 330, 22, 23.15, { color: C.mint, life: Infinity });
  sparkle(tl, S4.fg, 940, 236, 14, 23.25, { color: C.yellow, life: Infinity });
  sfx('sparkle', 23.05, { g: 0.45 });
  tl.to(S4.cam, { s: 0.73, duration: 1.0, ease: 'sine.inOut' }, 22.9);
  // page flip to the next scene
  tl.to(S4.el, { rotationX: FLIP_TO, duration: 0.55, ease: 'power2.inOut' }, 23.95);
  hideSheet(tl, S4, 24.5);
  sfx('flip', 23.95, { g: 0.9, d: 0.5 });

  const cap4 = makeCaption('كل صفحة مكتملة تُلصق بالتي قبلها، فتتكوّن *سلسلة* من الصفحات: هذا هو *البلوكتشين!*', { color: C.yellow });
  captionIn(tl, cap4, 17.35, { step: 0.16 });
  captionOut(tl, cap4, 23.75);
  cardNudge(17.3, 0.9);

  /* ============ SCENE 5 — THE SNEAKY ERASER (24–31s) ============ */
  showSheet(tl, S5, 23.9);
  decorate(S5, { ring: [120, 560, 60, { op: 0.2 }], tapes: [[1000, 1180, 120, -60]] });
  const W5 = S5.world;
  const glowR = E('g', {}, W5);
  const OTHERS = [[175, 300], [420, 290], [665, 290], [905, 300], [160, 1110], [400, 1100], [640, 1100], [880, 1110]];
  const others = OTHERS.map(([x, y]) => {
    E('rect', { x: x - 125, y: y - 85, width: 250, height: 170, rx: 26, fill: C.red, filter: 'url(#glow)', opacity: 0, class: 'rg' }, glowR);
    const b = openBook(W5, x, y, 210, 134, { shown: true, rows: 3, sw: 3.5 });
    return { x, y, b };
  });
  const redGlows = [...glowR.querySelectorAll('.rg')];
  const center = openBook(W5, 660, 640, 400, 260, { shown: true, rows: 4, sw: 5 });
  const target = center.lines[1];
  // the other notebooks' copy of the same line (highlight it during the alert)
  const otherMarks = others.map(o => part(W5, `M${o.x + 88} ${o.y - 2} L${o.x + 14} ${o.y - 2}`, { sw: 10, stroke: C.red }));
  otherMarks.forEach(p => p.ink.setAttribute('stroke-opacity', 0.55));
  const sneak = kid(W5, { x: -260, y: 1010, s: 0.82, kind: 'sneaky', shirt: '#55524D', pants: C.ink, stripe: C.red, hair: 'spiky', mouth: 'grin', shown: true });
  // giant red pencil, eraser end out
  part(sneak.armL.el, 'M58 -168 L112 150 L134 146 L80 -172 Z', { fill: C.red, shown: true, sw: 5 });
  part(sneak.armL.el, 'M58 -168 L66 -196 L80 -172 Z', { fill: C.wood, shown: true, sw: 4 });
  part(sneak.armL.el, 'M112 150 L116 172 L138 168 L134 146 Z', { fill: C.gray, shown: true, sw: 4 });
  part(sneak.armL.el, 'M116 172 L120 196 C126 206 140 202 142 192 L138 168 Z', { fill: C.blush, shown: true, sw: 4 });
  sneak.armL.r = -20;
  // tiptoe in
  tl.to(sneak.root, { x: 404, duration: 0.85, ease: 'power2.out' }, 24.45);
  tl.to(sneak.root, { r: 7, duration: 0.3, ease: 'power2.out' }, 24.45).to(sneak.root, { r: 0, duration: 0.5, ease: 'elastic.out(1,0.4)' }, 25.25);
  onFrame(t => { sneak.lift.by = t > 24.45 && t < 25.3 ? -Math.abs(Math.sin((t - 24.45) * 11)) * 22 : 0; });
  [24.5, 24.78, 25.06].forEach(t => sfx('pop', t, { g: 0.16, p: 2.2 }));
  look(tl, sneak, -10, 0, 25.3, 0.15);
  look(tl, sneak, 10, 0, 25.55, 0.15);
  look(tl, sneak, 8, -6, 25.8, 0.2);
  tl.to(sneak.browR, { r: 14, duration: 0.2 }, 25.3);
  // rub out the line
  tl.to(sneak.armL, { r: -116, duration: 0.3, ease: 'back.out(1.5)' }, 25.8);
  sfx('whoosh', 25.8, { g: 0.25, d: 0.25, p: 1.6 });
  for (let k = 0; k < 8; k++) tl.to(sneak.armL, { r: k % 2 ? -110 : -123, duration: 0.07, ease: 'sine.inOut' }, 26.1 + k * 0.07);
  sfx('erase', 26.1, { d: 0.58, g: 0.7 });
  tl.to(target.ink, { opacity: 0.12, duration: 0.5, ease: 'power1.inOut' }, 26.12);
  for (let k = 0; k < 6; k++) {
    const cr = G(W5, { x: 700 + rr(-50, 60), y: 640 + rr(10, 60), s: 0 });
    part(cr.el, wob(0, 0, 5, 4), { fill: C.blush, sw: 3, shown: true, base: false });
    tl.to(cr, { s: 1, duration: 0.25, ease: 'back.out(3)' }, 26.15 + k * 0.07).to(cr, { y: '+=60', duration: 0.5, ease: 'power2.in' }, 26.5 + k * 0.03);
    tl.to(cr, { o: 0, duration: 0.2 }, 26.9 + k * 0.03);
  }
  const fake = part(W5, scrib(836, 690, 606, 7, 12), { sw: 6, stroke: C.red });
  drawIn(tl, [fake], 26.62, { dur: 0.25 });
  sfx('scratch', 26.62, { d: 0.25, g: 0.5, p: 1.3 });
  tl.to(sneak.armL, { r: -40, duration: 0.25, ease: 'power3.out' }, 26.75);
  // ALERT — every other notebook notices
  redGlows.forEach((g, i) => tl.to(g, { opacity: 0.9, duration: 0.18, ease: 'power2.out' }, 26.88 + i * 0.035));
  drawIn(tl, otherMarks, 26.9, { dur: 0.18, st: 0.035 });
  tl.to('#redwash', { opacity: 1, duration: 0.15, ease: 'power2.out' }, 26.88).to('#redwash', { opacity: 0.45, duration: 0.4, ease: 'power2.inOut' }, 27.1);
  sfx('buzz', 26.88, { g: 0.85, d: 0.6 });
  shakeAt(26.88, 8);
  const bangs = others.map((o, i) => {
    const n = G(W5, { x: o.x, y: o.y + (o.y < 640 ? -112 : -108), s: 0, r: rr(-10, 10) });
    part(n.el, 'M0 -44 L0 4', { sw: 13, stroke: C.red, shown: true });
    part(n.el, wob(0, 26, 8, 8), { fill: C.red, sw: 0, shown: true, base: false, fo: 1 });
    tl.to(n, { s: 1, duration: 0.4, ease: 'back.out(3)' }, 26.9 + i * 0.04);
    return n;
  });
  onFrame(t => bangs.forEach((n, i) => { n.by = t > 27.2 && t < 29.8 ? Math.sin(t * 14 + i) * 4 : 0; }));
  setMouth(tl, sneak, 'o', 26.95);
  look(tl, sneak, 0, -2, 26.95, 0.1);
  tl.to([sneak.browR, sneak.browL], { y: -16, r: 0, duration: 0.2, ease: 'back.out(2)' }, 26.95);
  hop(tl, sneak, 26.9, { h: 30, k: 0.8 });
  // big red X
  const X1 = part(W5, 'M478 500 C560 560 700 690 850 790', { sw: 26, stroke: C.red });
  const X2 = part(W5, 'M852 500 C760 580 620 700 476 792', { sw: 26, stroke: C.red });
  drawIn(tl, [X1], 27.4, { dur: 0.17, ease: 'power2.out' });
  drawIn(tl, [X2], 27.6, { dur: 0.17, ease: 'power2.out' });
  sfx('scratch', 27.4, { d: 0.18, g: 0.85, p: 0.8 });
  sfx('scratch', 27.6, { d: 0.18, g: 0.85, p: 0.75 });
  shakeAt(27.6, 9);
  setMouth(tl, sneak, 'frown', 27.95);
  [[300, 590], [520, 600]].forEach(([x, y], i) => {
    const n = G(W5, { x, y, s: 0 });
    part(n.el, 'M0 -18 C8 -4 10 4 0 9 C-10 4 -8 -4 0 -18 Z', { fill: C.blue, sw: 4, shown: true });
    tl.to(n, { s: 1.3, duration: 0.35, ease: 'back.out(2.5)' }, 28.0 + i * 0.1).to(n, { y: y + 50, o: 0, duration: 0.5, ease: 'power2.in' }, 28.5 + i * 0.1);
  });
  // the hand shoos him away
  tl.set(HAND, { x: 1350, y: 900 }, 28.0);
  tl.set(HAND.rot, { r: 8 }, 28.0);
  tl.to(HAND, { x: 640, y: 860, duration: 0.35, ease: 'power3.out' }, 28.15);
  tl.to(HAND.rot, { r: -8, duration: 0.09, ease: 'sine.inOut' }, 28.5).to(HAND.rot, { r: 14, duration: 0.1, ease: 'sine.inOut' }, 28.59)
    .to(HAND.rot, { r: -6, duration: 0.1, ease: 'sine.inOut' }, 28.69).to(HAND.rot, { r: 10, duration: 0.1, ease: 'sine.inOut' }, 28.79);
  sfx('whoosh', 28.5, { g: 0.3, d: 0.25, p: 1.8 });
  sfx('whoosh', 28.7, { g: 0.3, d: 0.25, p: 1.9 });
  tl.to(sneak.root, { r: 10, duration: 0.15, ease: 'power2.out' }, 28.85);
  tl.to(sneak.sq, { sx: 1.1, sy: 0.9, duration: 0.15, ease: 'power2.out' }, 28.85);
  tl.to(sneak.root, { x: -380, r: -12, duration: 0.45, ease: 'power3.in' }, 29.0);
  tl.to(sneak.sq, { sx: 1.18, sy: 0.88, duration: 0.2, ease: 'power2.out' }, 29.0);
  speedLines(tl, W5, ['M520 700 L700 700', 'M500 780 L720 780', 'M540 860 L680 860'], 29.12, { sw: 6 });
  burst(tl, W5, 404, 1000, 20, 70, 7, 29.05, { sw: 6, color: C.gray, a0: -Math.PI, hold: 0.25 });
  sfx('whoosh', 29.0, { g: 0.7, d: 0.45 });
  tl.to(HAND, { x: 1450, y: 1100, duration: 0.4, ease: 'power3.in' }, 29.35);
  // the honest line comes back
  drawOut(tl, [X1, X2, fake], 29.6, { dur: 0.3, st: 0.06 });
  tl.to(target.ink, { opacity: 1, duration: 0.01 }, 29.95);
  tl.fromTo(target.ink, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.inOut', immediateRender: false }, 29.95);
  sfx('scratch', 29.95, { d: 0.35, g: 0.45, p: 1.1 });
  const consensus = [[175, 300], [665, 290], [400, 1100], [880, 1110]].map(([x, y]) => {
    const dx = 660 - x, dy = 640 - y, L = Math.hypot(dx, dy);
    const a = [x + dx * 140 / L, y + dy * 100 / L], b = [660 - dx * 210 / L, 640 - dy * 150 / L];
    return arrowParts(W5, [a, [(a[0] + b[0]) / 2 + dy * 0.08, (a[1] + b[1]) / 2 - dx * 0.08], b], { sw: 6, color: C.blue, head: 20 });
  });
  consensus.forEach((ap, i) => { drawIn(tl, ap, 29.7 + i * 0.06, { dur: 0.2, st: 0.12 }); drawOut(tl, ap, 30.45 + i * 0.04, { dur: 0.25 }); });
  redGlows.forEach((g, i) => tl.to(g, { opacity: 0, duration: 0.35, ease: 'power2.inOut' }, 29.8 + i * 0.02));
  drawOut(tl, otherMarks, 29.8, { dur: 0.25, st: 0.02 });
  bangs.forEach((n, i) => tl.to(n, { s: 0, duration: 0.25, ease: 'back.in(2)' }, 29.75 + i * 0.03));
  tl.to('#redwash', { opacity: 0, duration: 0.4, ease: 'power2.out' }, 29.75);
  sparkle(tl, W5, 870, 520, 24, 30.3, { color: C.mint, life: 0.45 });
  sparkle(tl, W5, 470, 780, 18, 30.4, { color: C.yellow, life: 0.35 });
  sfx('pop', 30.3, { g: 0.4, p: 1.4 });

  const cap5 = makeCaption('وإذا حاول أحدهم *تغيير سطر واحد،* تكشفه *كل الدفاتر* الأخرى فوراً!', { color: C.red });
  captionIn(tl, cap5, 24.45, { step: 0.17 });
  captionOut(tl, cap5, 30.68);
  cardNudge(24.4, -1);

  /* ============ SCENE 6 — TEAMWORK (31–34s) ============ */
  showSheet(tl, S6, 30.75);
  decorate(S6, { ring: [940, 260, 70, { op: 0.25 }], tapes: [[80, 330, 110, 70]] });
  const W6 = S6.world;
  // pencil-swipe wipe (right to left, like Arabic writing)
  const wipe = { e: 1300, on: 0 };
  onFrame(() => {
    if (wipe.on) S5.el.style.clipPath = `polygon(0 0, ${wipe.e + 130}px 0, ${wipe.e - 130}px 1920px, 0 1920px)`;
    else S5.el.style.clipPath = '';
  });
  tl.set(wipe, { on: 1 }, 30.8);
  tl.to(wipe, { e: -300, duration: 0.55, ease: 'power2.inOut' }, 30.8);
  hideSheet(tl, S5, 31.36);
  tl.set(wipe, { on: 0 }, 31.36);
  // the pencil sweeps along the wipe edge, scribbling a graphite band
  const zpts = [];
  for (let i = 0; i <= 22; i++) { const u = i / 22; const e = 1300 + (-300 - 1300) * u; const y = i % 2 ? 260 : 1700; zpts.push([e + 130 - 260 * y / 1920 + (i % 2 ? 20 : -20), y]); }
  const band = part(FX, 'M' + zpts.map(p => `${r1(p[0])} ${r1(p[1])}`).join(' L'), { sw: 12, stroke: C.ink });
  band.ink.setAttribute('stroke-opacity', 0.4);
  tl.set(band.ink, { opacity: 1 }, 30.8);
  tl.to(band.ink, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 30.8);
  tl.to(band.ink, { strokeDashoffset: -1, duration: 0.25, ease: 'power2.in' }, 31.1);
  tl.set(HAND, { x: 1300, y: 960 }, 30.75);
  tl.set(HAND.rot, { r: 20 }, 30.75);
  tl.set(HAND, { s: 1.5 }, 30.75);
  tl.fromTo(HAND, { x: 1300 }, { x: -300, duration: 0.55, ease: 'power2.inOut', immediateRender: false }, 30.8);
  onFrame(t => { if (t >= 30.8 && t <= 31.36) HAND.by = Math.sin((t - 30.8) * 70) * 420; });
  tl.set(HAND, { x: -900 }, 31.37);
  tl.set(HAND, { s: 1 }, 31.4);
  sfx('whoosh', 30.8, { g: 0.7, d: 0.55 });
  sfx('scratch', 30.8, { d: 0.55, g: 0.75, p: 0.7 });

  const teacher = kid(W6, { x: 540, y: 790, s: 1.08, kind: 'teacher', shirt: C.purple, hair: 'bun', hairColor: C.ink, shown: true });
  part(teacher.armR.el, 'M-72 -126 L-160 -300', { sw: 8, shown: true });
  teacher.armR.r = 24;
  const XT1 = part(teacher.root.el, 'M-170 -540 C-70 -380 60 -190 170 -10', { sw: 18 });
  const XT2 = part(teacher.root.el, 'M170 -540 C70 -380 -60 -190 -170 -20', { sw: 18 });
  drawIn(tl, [XT1], 31.45, { dur: 0.17, ease: 'power2.out' });
  drawIn(tl, [XT2], 31.65, { dur: 0.17, ease: 'power2.out' });
  sfx('scratch', 31.45, { d: 0.18, g: 0.7, p: 0.9 });
  sfx('scratch', 31.65, { d: 0.18, g: 0.7, p: 0.85 });
  setMouth(tl, teacher, 'frown', 31.8);
  look(tl, teacher, 10, 0, 31.8);
  tl.to(teacher.root, { r: -6, duration: 0.15, ease: 'power2.out' }, 31.85);
  tl.to(teacher.root, { x: 1400, r: 6, duration: 0.75, ease: 'power2.in' }, 31.95);
  onFrame(t => { teacher.lift.by = t > 31.95 && t < 32.7 ? -Math.abs(Math.sin((t - 31.95) * 13)) * 26 : 0; });
  sfx('whoosh', 32.3, { g: 0.4, d: 0.4, p: 0.9 });
  // the kids hold up their notebooks together
  const TEAM = [
    { x: 150, kind: 'kid', shirt: C.red, hair: 'short', hairColor: C.ink },
    { x: 345, kind: 'lina', shirt: C.yellow, hair: 'pig' },
    { x: 540, kind: 'kid', shirt: C.mint, hair: 'bun', hairColor: C.red, dress: true },
    { x: 735, kind: 'sami', shirt: C.blue, hair: 'spiky' },
    { x: 930, kind: 'kid', shirt: C.purple, hair: 'spiky', hairColor: C.yellow, pants: C.ink }
  ].map((o, i) => {
    const R = kid(W6, Object.assign({ y: 1215, s: 0.56, shown: true, mouth: 'smile' }, o));
    R.root.y = 2300;
    const bk = G(R.sq.el, { x: 0, y: 0 });
    openBook(bk.el, 0, -190, 170, 108, { shown: true, rows: 3, sw: 4 });
    part(bk.el, wob(-92, -170, 18, 18), { fill: C.skin, shown: true, sw: 5 });
    part(bk.el, wob(92, -170, 18, 18), { fill: C.skin, shown: true, sw: 5 });
    R.book = bk;
    return R;
  });
  TEAM.forEach((R, i) => {
    const t = 32.15 + i * 0.08;
    tl.to(R.root, { y: 1215, duration: 0.5, ease: 'back.out(1.5)' }, t);
    tl.fromTo(R.sq, { sy: 1.2, sx: 0.88 }, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' }, t + 0.2);
    sfx('pop', t + 0.15, { g: 0.32, p: 0.9 + i * 0.1 });
  });
  const chk = [part(W6, 'M392 560 L500 676 L716 380', { sw: 48 }), part(W6, 'M392 560 L500 676 L716 380', { sw: 32, stroke: C.mint })];
  drawIn(tl, chk, 32.85, { dur: 0.32, st: 0.0, ease: 'power2.inOut' });
  sfx('chime', 32.86, { g: 0.9 });
  burst(tl, W6, 550, 540, 210, 290, 12, 33.1, { sw: 8, color: C.mint, hold: 0.25 });
  sparkle(tl, W6, 300, 420, 30, 33.12, { color: C.yellow, life: 0.75, five: true });
  sparkle(tl, W6, 790, 330, 26, 33.2, { color: C.mint, life: 0.7 });
  sparkle(tl, W6, 820, 640, 20, 33.3, { color: C.yellow, life: 0.6 });
  sparkle(tl, W6, 250, 700, 18, 33.35, { color: C.mint, life: 0.55 });
  TEAM.forEach((R, i) => {
    hop(tl, R, 33.05 + i * 0.07, { h: 60, k: 0.8 });
    tl.to(R.book, { y: -40, duration: 0.2, ease: 'power2.out' }, 33.17 + i * 0.07).to(R.book, { y: 0, duration: 0.5, ease: 'elastic.out(1,0.4)' }, 33.45 + i * 0.07);
    setMouth(tl, R, 'open', 33.05 + i * 0.07);
  });

  const cap6 = makeCaption('لا أحد يتحكم بالدفتر، والجميع *يحرس الحقيقة معاً.*', { color: C.mint });
  captionIn(tl, cap6, 31.3, { step: 0.17 });
  captionOut(tl, cap6, 33.75);
  cardNudge(31.25, 0.7);
  tl.to(CAP, { autoAlpha: 0, scale: 0.9, y: 40, duration: 0.25, ease: 'power2.in' }, 33.85);

  /* ============ SCENE 7 — THE NOTEBOOK CLOSES (34–36s) ============ */
  const COVER = makeSheet('cover', 90);
  COVER.front.style.backgroundImage = 'none';
  COVER.back.style.backgroundImage = 'none';
  gsap.set(COVER.el, { rotationX: COVER_OPEN });
  const CW = COVER.world;
  E('rect', { x: 0, y: 0, width: 1080, height: 1920, fill: C.purple }, COVER.decor);
  coffeeRing(COVER.decor, 900, 1540, 90, { op: 0.25 });
  const cvTitle = letterWord(CW, 'BLOCKCHAIN', 540, 330, 104, { sw: 14, color: C.cream, shadowColor: C.gold, shadow: 7 });
  [...cvTitle.parts, ...cvTitle.shadow].forEach(p => { p.ink.style.opacity = 1; p.ink.style.strokeDashoffset = 0; });
  [[130, 200, 30], [950, 470, 26], [170, 1250, 22], [930, 1330, 34]].forEach(([x, y, r]) => part(CW, star5D(x, y, r), { fill: C.gold, fo: 1, shown: true, sw: 4, base: false }));
  [[640, 1300], [720, 1300], [800, 1300]].forEach(([x, y], i) => part(CW, wob(x, y, 40, 22), { sw: 9, stroke: C.gold, shown: true }));
  part(CW, wrect(110, 620, 860, 420, { j: 4 }), { fill: C.page, fo: 1, shown: true, off: [0, 0] });
  tape(CW, 150, 630, 150, -30);
  tape(CW, 930, 630, 150, 28);
  const cdefs = E('defs', {}, COVER.svg);
  const mkClip = (id) => { const cp = E('clipPath', { id }, cdefs); return E('rect', { x: 960, y: 0, width: 0, height: 1920 }, cp); };
  const clipA = mkClip('clipA'), clipB = mkClip('clipB');
  const hlB = part(CW, 'M800 930 C640 922 440 926 280 932', { sw: 70, stroke: C.yellow });
  hlB.ink.setAttribute('stroke-opacity', 0.75);
  const lineA = E('text', { x: 540, y: 800, 'text-anchor': 'middle', direction: 'rtl', 'font-family': 'Reem Kufi', 'font-weight': 700, 'font-size': 104, fill: C.ink, 'clip-path': 'url(#clipA)' }, CW);
  lineA.textContent = 'هذا هو البلوكتشين...';
  const lineB = E('text', { x: 540, y: 960, 'text-anchor': 'middle', direction: 'rtl', 'font-family': 'Reem Kufi', 'font-weight': 700, 'font-size': 118, fill: C.red, 'clip-path': 'url(#clipB)' }, CW);
  lineB.textContent = 'بكل بساطة!';
  showSheet(tl, COVER, 33.9);
  tl.fromTo(COVER.el, { rotationX: -125 }, { rotationX: 0, duration: 0.45, ease: 'power2.in', immediateRender: false }, 33.93);
  tl.to(COVER.el, { rotationX: -7, duration: 0.1, ease: 'power2.out' }, 34.38).to(COVER.el, { rotationX: 0, duration: 0.3, ease: 'bounce.out' }, 34.48);
  sfx('flip', 33.93, { g: 0.45, d: 0.45, p: 0.8 });
  sfx('thump', 34.38, { g: 1 });
  shakeAt(34.38, 18);
  hideSheet(tl, S6, 34.4);
  showSheet(tl, S8, 34.4);
  const dust = E('g', {}, FX);
  burst(tl, dust, 540, 1900, 120, 260, 16, 34.4, { sw: 7, color: C.ink, hold: 0.2, a0: -Math.PI });
  tl.to(clipA, { attr: { x: 120, width: 840 }, duration: 0.6, ease: 'power1.inOut' }, 34.6);
  tl.to(clipB, { attr: { x: 200, width: 760 }, duration: 0.38, ease: 'power1.inOut' }, 35.24);
  drawIn(tl, [hlB], 35.5, { dur: 0.25, ease: 'power2.out' });
  tl.set(HAND, { x: 1300, y: 1500 }, 34.4);
  tl.set(HAND.rot, { r: 34 }, 34.4);
  SCRIBBLE.push([34.6, 35.6]);
  tl.to(HAND, { x: 960, y: 790, duration: 0.18, ease: 'power3.out' }, 34.42);
  tl.to(HAND, { x: 130, duration: 0.56, ease: 'power1.inOut' }, 34.6);
  tl.to(HAND, { x: 950, y: 950, duration: 0.1, ease: 'power2.inOut' }, 35.16);
  tl.to(HAND, { x: 210, duration: 0.36, ease: 'power1.inOut' }, 35.26);
  tl.to(HAND, { x: 1450, y: 2200, duration: 0.35, ease: 'power3.in' }, 35.57);
  sfx('scratch', 34.6, { d: 0.6, g: 0.65 });
  sfx('scratch', 35.24, { d: 0.38, g: 0.6, p: 1.1 });
  sparkle(tl, CW, 140, 900, 26, 35.62, { color: C.gold, life: 0.5, five: true });
  sparkle(tl, CW, 940, 760, 22, 35.7, { color: C.yellow, life: 0.4 });
  sfx('sparkle', 35.62, { g: 0.35 });
  // the cover swings open again onto a fresh page
  tl.to(COVER.el, { rotationX: COVER_OPEN, duration: 0.5, ease: 'power2.inOut' }, 35.95);
  hideSheet(tl, COVER, 36.24);
  sfx('flip', 35.95, { g: 0.9, d: 0.5 });

  /* ============ SCENE 8 — MIRAN GOLD OUTRO (36–40s) ============ */
  decorate(S8, { ring: [930, 230, 66, { op: 0.22 }], tapes: [[120, 1740, 140, 30]] });
  const W8 = S8.world;
  const logoWrap = H('div', '', S8.front);
  logoWrap.id = 'logoWrap';
  const img = H('img', '', logoWrap);
  img.src = 'miran_gold_logo.png';
  img.alt = 'Miran Gold';
  const brand = H('div', '', S8.front);
  brand.id = 'brand';
  const brandSpans = [...'Miran Gold'].map(ch => { const s = H('span', '', brand); s.textContent = ch === ' ' ? ' ' : ch; return s; });
  tl.fromTo(logoWrap, { opacity: 0, scale: 1.45, y: -50 }, { opacity: 1, duration: 0.08, ease: 'power1.out' }, 36.3);
  tl.to(logoWrap, { scale: 1, y: 0, duration: 0.24, ease: 'power4.in' }, 36.31);
  tl.to(logoWrap, { scale: 0.965, duration: 0.06, ease: 'power2.out' }, 36.55).to(logoWrap, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, 36.61);
  sfx('thump', 36.55, { g: 0.95, p: 1.1 });
  shakeAt(36.55, 11);
  burst(tl, W8, 540, 630, 292, 352, 16, 36.56, { sw: 7, color: C.gold, hold: 0.22 });
  const ring1 = part(W8, wob(540, 630, 300, 298, { over: 0.14, w: 0.012, n: 20, a0: -2.2 }), { sw: 14, stroke: C.gold });
  const ring2 = part(W8, wob(546, 636, 316, 312, { over: 0.05, w: 0.015, n: 20, a0: -1.2 }), { sw: 4 });
  drawIn(tl, [ring1], 36.65, { dur: 0.55, ease: 'power2.inOut' });
  drawIn(tl, [ring2], 36.8, { dur: 0.5, ease: 'power2.inOut' });
  sfx('scratch', 36.65, { d: 0.6, g: 0.6, p: 0.95 });
  const SP = [[-150, 30, C.gold, 1], [-112, 20, C.yellow, 0], [-35, 26, C.gold, 0], [12, 18, C.yellow, 1], [58, 30, C.gold, 0], [128, 20, C.yellow, 0], [168, 24, C.gold, 1]];
  const sps = SP.map(([deg, r, col, five], i) => {
    const a = deg * Math.PI / 180, R = 372 + (i % 2) * 22;
    return sparkle(tl, W8, 540 + Math.cos(a) * R, 630 + Math.sin(a) * R, r, 36.95 + i * 0.055, { color: col, life: Infinity, five: !!five, sw: 4 });
  });
  onFrame(t => { const tt = Math.min(t, FREEZE_AT); sps.forEach((n, i) => { n.bs = 1 + 0.1 * Math.sin(tt * 7 + i * 1.7); }); });
  const ticks = [];
  [[-60, 0], [-48, 1], [100, 0], [112, 1]].forEach(([deg, k]) => {
    const a = deg * Math.PI / 180;
    ticks.push(part(W8, `M${r1(540 + Math.cos(a) * 330)} ${r1(630 + Math.sin(a) * 330)} L${r1(540 + Math.cos(a) * (360 + k * 18))} ${r1(630 + Math.sin(a) * (360 + k * 18))}`, { sw: 6, stroke: C.ink }));
  });
  drawIn(tl, ticks, 37.12, { dur: 0.14, st: 0.04 });
  sfx('sparkle', 36.95, { g: 0.6 });
  brandSpans.forEach((s, i) => {
    const r = rr(-4, 4);
    tl.fromTo(s, { opacity: 0, y: 50, scale: 0.4, rotation: r * 4 }, { opacity: 1, y: 0, scale: 1, rotation: r, duration: 0.36, ease: 'back.out(1.7)' }, 37.28 + i * 0.033);
  });
  sfx('pop', 37.3, { g: 0.45, p: 1.2 });
  sfx('pop', 37.48, { g: 0.35, p: 1.5 });
  const bu = part(W8, 'M300 1080 C420 1064 560 1092 690 1070 C740 1062 770 1074 790 1068', { sw: 12, stroke: C.gold });
  drawIn(tl, [bu], 37.62, { dur: 0.28, ease: 'power2.out' });
  // CTA card + paper plane + arrow to the bio
  const cta = makeCaption('انضم إلى مجتمعنا على *تيليجرام* — الرابط في *البايو*', { color: C.gold, size: 58 });
  tl.to(CAP, { autoAlpha: 1, scale: 1, y: 0, rotation: 0.8, duration: 0.4, ease: 'back.out(1.7)' }, 37.42);
  captionIn(tl, cta, 37.5, { step: 0.06 });
  const plane = G(W8, { x: 1250, y: 1180, s: 1.15 });
  part(plane.el, 'M64 0 L-52 -42 L-28 0 Z', { fill: C.blue, shown: true, sw: 5 });
  part(plane.el, 'M64 0 L-28 0 L-44 36 Z', { fill: C.white, fo: 1, shown: true, sw: 5 });
  part(plane.el, 'M64 0 L-28 0 L-22 16 Z', { fill: '#1f7fd1', fo: 0.9, shown: true, sw: 4, base: false });
  const PP = [[1250, 1150], [820, 1020], [420, 1280], [162, 1182]];
  const fly = { u: 0 };
  const dots = [];
  for (let k = 1; k < 14; k++) {
    const u = k / 14, [x, y] = bez(...PP, u);
    const dn = G(W8, { x, y, s: 0 });
    part(dn.el, 'M-7 0 L7 0', { sw: 6, shown: true, stroke: C.ink });
    dots.push([dn, u]);
  }
  onFrame(() => {
    const u = fly.u, [x, y] = bez(...PP, u), [x2, y2] = bez(...PP, Math.min(1, u + 0.01));
    plane.x = x; plane.y = y;
    const ang = u >= 0.99 ? -152 : Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    plane.r = ang;
  });
  tl.to(fly, { u: 1, duration: 0.6, ease: 'power2.out' }, 37.45);
  dots.forEach(([dn, du]) => tl.to(dn, { s: 1, duration: 0.2, ease: 'back.out(2)' }, 37.45 + 0.6 * (1 - Math.sqrt(1 - du)) ));
  tl.fromTo(plane, { s: 0.7 }, { s: 1.15, duration: 0.6, ease: 'back.out(1.5)' }, 37.45);
  sfx('whoosh', 37.45, { g: 0.6, d: 0.55, p: 1.2 });
  const upArrow = arrowParts(W8, [[110, 1110], [92, 870], [120, 600], [104, 330]], { sw: 9, color: C.gold, head: 36 });
  const upArrowInk = arrowParts(W8, [[114, 1114], [96, 874], [124, 604], [108, 334]], { sw: 3, color: C.ink, head: 36 });
  drawIn(tl, upArrow, 37.9, { dur: 0.3, st: 0.22 });
  drawIn(tl, upArrowInk, 37.95, { dur: 0.28, st: 0.18 });
  sfx('scratch', 37.9, { d: 0.35, g: 0.5, p: 1.2 });

  tl.set({}, {}, DURATION);
}
