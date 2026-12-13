/* chars.js — doodle characters (rigged), the drawing hand, props */

const RIGS = [];

/* kid(parent, {x, y, s, kind:'lina'|'sami'|'sneaky'|'teacher'|'kid', shirt, pants, hair, hairColor})
   Local coords: feet at (0,0), head centre (0,-350), neck (0,-262). */
function kid(parent, o) {
  const L = [];
  const R = { parts: L, flops: [], mouths: {}, kind: o.kind, phase: rr(0, 6) };
  const P = (par, d, opt = {}) => part(par, d, Object.assign({ list: L, shown: o.shown }, opt));
  R.root = G(parent, { x: o.x || 0, y: o.y || 0, s: o.s || 1 });
  R.lift = G(R.root.el);
  R.sq = G(R.lift.el);                         // squash & stretch, pivot = feet
  const sq = R.sq.el;
  const dress = o.kind === 'lina' || o.kind === 'teacher' || o.dress;
  const tall = o.kind === 'teacher';
  const legTop = dress ? -96 : -60;

  // legs + shoes
  P(sq, `M-26 ${legTop} L-27 -14`);
  P(sq, `M26 ${legTop} L27 -14`);
  P(sq, 'M-54 -2 C-56 -22 -36 -25 -25 -20 C-13 -16 -10 -8 -10 -2 Z', { fill: o.shoe || C.ink, fo: 0.8 });
  P(sq, 'M54 -2 C56 -22 36 -25 25 -20 C13 -16 10 -8 10 -2 Z', { fill: o.shoe || C.ink, fo: 0.8 });

  // arms (behind the body so they emerge from the sleeves)
  const armD = side => `M${side * 50} -236 C${side * 70} -196 ${side * 76} -164 ${side * 70} -134`;
  R.armR = G(sq, { px: -50, py: -236 });
  P(R.armR.el, armD(-1), { sw: 7 });
  R.handR = P(R.armR.el, wob(-70, -122, 17, 17), { fill: C.skin, sw: 5 });
  R.armL = G(sq, { px: 50, py: -236 });
  P(R.armL.el, armD(1), { sw: 7 });
  R.handL = P(R.armL.el, wob(70, -122, 17, 17), { fill: C.skin, sw: 5 });

  // body
  if (dress) {
    const hem = tall ? -40 : -96;
    if (tall) { /* long skirt: hide legs top */ }
    P(sq, `M-38 -264 C-46 -200 -70 -150 -92 ${hem} C-30 ${hem + 16} 30 ${hem + 16} 92 ${hem} C70 -150 46 -200 38 -264 C14 -274 -14 -274 -38 -264 Z`, { fill: o.shirt });
    P(sq, `M-82 ${hem - 18} C-30 ${hem - 4} 30 ${hem - 4} 82 ${hem - 18}`, { sw: 4 });
    P(sq, wob(-46, -246, 20, 18), { fill: o.shirt, sw: 5 });
    P(sq, wob(46, -246, 20, 18), { fill: o.shirt, sw: 5 });
    P(sq, 'M-20 -268 C-10 -246 10 -246 20 -268', { sw: 5 });
  } else {
    P(sq, 'M-52 -104 L-56 -58 L-6 -58 L0 -80 L6 -58 L56 -58 L52 -104 Z', { fill: o.pants || C.purple });
    P(sq, 'M-40 -266 L-80 -216 L-60 -196 L-50 -212 L-52 -100 L52 -100 L50 -212 L60 -196 L80 -216 L40 -266 C14 -276 -14 -276 -40 -266 Z', { fill: o.shirt });
    P(sq, 'M-18 -270 C-8 -250 8 -250 18 -270', { sw: 5 });
    if (o.stripe) P(sq, 'M-51 -170 C-20 -162 20 -162 51 -170', { sw: 5, stroke: o.stripe });
  }

  // head (pivot at neck)
  R.head = G(sq, { px: 0, py: -262 });
  const h = R.head.el;
  const hc = o.hairColor || C.ink;
  if (o.hair === 'pig') {
    const pg = (side) => {
      const n = G(h, { px: side * 82, py: -398 });
      P(n.el, `M${side * 82} -398 C${side * 150} -392 ${side * 168} -306 ${side * 134} -262 C${side * 126} -300 ${side * 112} -350 ${side * 84} -370 Z`, { fill: hc, fo: 0.92 });
      R.flops.push(n);
    };
    pg(-1); pg(1);
  }
  if (o.hair === 'bun') {
    const n = G(h, { px: 0, py: -440 });
    P(n.el, wob(0, -468, 42, 34), { fill: hc, fo: 0.92 });
    R.flops.push(n);
  }
  // ears
  P(h, 'M-84 -366 C-108 -364 -106 -330 -82 -330', { fill: C.skin, sw: 5 });
  P(h, 'M84 -366 C108 -364 106 -330 82 -330', { fill: C.skin, sw: 5 });
  // face
  P(h, wob(0, -350, 88, 86, { over: 0.06, w: 0.02 }), { fill: C.skin });
  // hair cap
  if (o.hair === 'pig' || o.hair === 'bun') {
    P(h, 'M-92 -338 C-102 -428 -44 -462 0 -460 C50 -460 106 -428 92 -338 C84 -382 62 -400 38 -394 C22 -412 -8 -404 -18 -392 C-38 -406 -76 -394 -92 -338 Z', { fill: hc, fo: 0.92 });
  } else if (o.hair === 'spiky') {
    P(h, 'M-92 -346 C-98 -420 -50 -456 0 -454 C56 -452 98 -416 90 -346 C78 -380 56 -394 26 -388 C4 -404 -36 -400 -54 -386 C-70 -380 -86 -368 -92 -346 Z', { fill: hc, fo: 0.92 });
    const tuft = G(h, { px: 4, py: -452 });
    P(tuft.el, 'M-2 -452 C-6 -492 -26 -504 -38 -498 C-18 -488 -12 -472 -12 -452', { fill: hc, fo: 0.92, sw: 6 });
    P(tuft.el, 'M8 -452 C18 -494 46 -498 56 -488 C36 -482 26 -468 20 -450', { fill: hc, fo: 0.92, sw: 6 });
    R.flops.push(tuft);
  } else {
    P(h, 'M-90 -344 C-96 -424 -48 -458 2 -456 C54 -454 96 -420 90 -344 C70 -392 20 -404 -10 -398 C-40 -394 -76 -380 -90 -344 Z', { fill: hc, fo: 0.92 });
  }
  if (o.hair === 'pig') {
    // ribbons follow the pigtails
    [-1, 1].forEach((side, i) => {
      const n = G(h, { px: side * 84, py: -396 });
      P(n.el, `M${side * 84} -396 L${side * 112} -420 L${side * 114} -380 Z M${side * 84} -396 L${side * 58} -422 L${side * 60} -382 Z`, { fill: o.ribbon || C.red, sw: 5 });
      R.flops.push(n);
    });
  }
  if (o.kind === 'teacher') {
    P(h, wob(-34, -356, 30, 28), { sw: 5 });
    P(h, wob(34, -356, 30, 28), { sw: 5 });
    P(h, 'M-4 -360 C0 -366 4 -366 8 -360', { sw: 5 });
  }

  // eyes (blink pivot = eye centre) with pupils that can look around
  R.eyes = []; R.pupils = [];
  [-1, 1].forEach(side => {
    const ex = side * 32, ey = -358;
    const eye = G(h, { px: ex, py: ey });
    P(eye.el, wob(ex, ey, 23, 29, { over: 0.05, w: 0.02 }), { fill: C.white, base: false, sw: 5, off: [2, 2], fo: 1 });
    const pup = G(eye.el);
    P(pup.el, `M${ex + 13} ${ey + 4} A13 13 0 1 1 ${ex + 12.9} ${ey + 3.7} Z`, { fill: C.ink, sw: 0, base: false, off: [0, 0], fo: 1 });
    P(pup.el, `M${ex + 8} ${ey - 3} A4.5 4.5 0 1 1 ${ex + 7.9} ${ey - 3.1} Z`, { fill: C.white, sw: 0, base: false, off: [0, 0], fo: 1 });
    R.eyes.push(eye); R.pupils.push(pup);
  });
  if (o.kind === 'sneaky') {
    // heavy lids = shifty look
    [-1, 1].forEach(side => P(R.eyes[side < 0 ? 0 : 1].el, `M${side * 32 - 26} -362 C${side * 32 - 18} -392 ${side * 32 + 18} -392 ${side * 32 + 26} -362 Z`, { fill: C.skin, sw: 5, fo: 1 }));
  }
  // brows
  R.browR = G(h, { px: -34, py: -408 });
  P(R.browR.el, 'M-54 -404 C-40 -416 -24 -416 -12 -408', { sw: 6 });
  R.browL = G(h, { px: 34, py: -408 });
  P(R.browL.el, 'M12 -408 C24 -416 40 -416 54 -404', { sw: 6 });
  // nose & cheeks
  P(h, 'M2 -334 C10 -326 6 -318 -2 -318', { sw: 5 });
  P(h, wob(-58, -316, 14, 8), { fill: C.blush, sw: 0, base: false, off: [0, 0], fo: 0.55 });
  P(h, wob(58, -316, 14, 8), { fill: C.blush, sw: 0, base: false, off: [0, 0], fo: 0.55 });

  // mouths: one is drawn in, the rest are swapped with setMouth()
  const M = {
    smile: ['M-24 -300 C-12 -282 12 -282 24 -300', null],
    open: ['M-26 -304 C-20 -268 20 -268 26 -304 C10 -298 -10 -298 -26 -304 Z', C.red],
    wavy: ['M-24 -294 C-16 -304 -8 -304 0 -294 C8 -284 16 -284 24 -294', null],
    o: [wob(0, -292, 13, 17), C.ink],
    grin: ['M-30 -302 C-10 -290 16 -290 34 -314', null],
    frown: ['M-22 -286 C-10 -300 10 -300 22 -286', null]
  };
  const def = o.mouth || 'smile';
  for (const k in M) {
    if (k === def) R.mouths[k] = P(h, M[k][0], M[k][1] ? { fill: M[k][1], base: false, off: [2, 2], fo: 0.9, sw: 5 } : { sw: 6 });
    else R.mouths[k] = part(h, M[k][0], M[k][1] ? { fill: M[k][1], base: false, off: [2, 2], fo: 0.9, sw: 5, shown: true } : { sw: 6, shown: true });
  }
  for (const k in R.mouths) if (k !== def) setVis(R.mouths[k], 0);
  R.mouth = def;
  RIGS.push(R);
  return R;
}
function setVis(p, v) { for (const k of ['ink', 'fill', 'base']) if (p[k]) p[k].style.opacity = v; }
/* swap expression at time t */
function setMouth(tl, R, name, t) {
  for (const k in R.mouths) {
    const p = R.mouths[k], v = k === name ? 1 : 0;
    const els = [p.ink, p.fill].filter(Boolean);
    if (k === name && p.ink) tl.set(p.ink, { strokeDashoffset: 0 }, t);
    tl.set(els, { opacity: v }, t);
  }
}
/* anticipation -> stretch up -> land squash -> elastic settle, with hair follow-through */
function hop(tl, R, t, o = {}) {
  const hgt = o.h ?? 70, sc = o.k ?? 1;
  tl.to(R.sq, { sy: 1 - 0.16 * sc, sx: 1 + 0.12 * sc, duration: 0.12, ease: 'power2.out' }, t)
    .to(R.sq, { sy: 1 + 0.14 * sc, sx: 1 - 0.1 * sc, duration: 0.14, ease: 'power2.out' }, t + 0.12)
    .to(R.lift, { y: -hgt, duration: 0.22, ease: 'power2.out' }, t + 0.12)
    .to(R.lift, { y: 0, duration: 0.2, ease: 'power2.in' }, t + 0.34)
    .to(R.sq, { sy: 1, sx: 1, duration: 0.16, ease: 'power1.inOut' }, t + 0.26)
    .to(R.sq, { sy: 1 - 0.18 * sc, sx: 1 + 0.14 * sc, duration: 0.08, ease: 'power2.out' }, t + 0.54)
    .to(R.sq, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1,0.35)' }, t + 0.62);
  R.flops.forEach((f, i) => {
    const sgn = f.px < 0 ? -1 : 1;
    tl.to(f, { r: -sgn * 14 * sc, duration: 0.18, ease: 'power2.out' }, t + 0.14 + i * 0.02)
      .to(f, { r: sgn * 16 * sc, duration: 0.2, ease: 'power2.inOut' }, t + 0.36)
      .to(f, { r: 0, duration: 0.8, ease: 'elastic.out(1,0.3)' }, t + 0.58);
  });
  return t + 0.9;
}
function blinkAt(tl, R, t) {
  R.eyes.forEach(e => tl.to(e, { sy: 0.08, duration: 0.06, ease: 'power2.in' }, t).to(e, { sy: 1, duration: 0.12, ease: 'power2.out' }, t + 0.07));
}
function look(tl, R, dx, dy, t, d = 0.25) {
  R.pupils.forEach(p => tl.to(p, { x: dx, y: dy, duration: d, ease: 'power3.out' }, t));
}

/* mini kid peeking over a desk (head + shoulders), local origin = desk top centre */
function miniKid(parent, o, L) {
  const P = (par, d, opt = {}) => part(par, d, Object.assign({ list: L }, opt));
  const n = G(parent, { px: 0, py: 0, y: -26 });
  const g = n.el;
  P(g, 'M-46 0 C-46 -40 -30 -62 0 -62 C30 -62 46 -40 46 0 Z', { fill: o.shirt, sw: 5 });
  const head = G(g, { px: 0, py: -60 });
  const hg = head.el;
  if (o.hair === 'pig') {
    P(hg, 'M-34 -128 C-62 -126 -66 -92 -54 -78 C-50 -96 -44 -110 -34 -116 Z', { fill: o.hairColor, sw: 4 });
    P(hg, 'M34 -128 C62 -126 66 -92 54 -78 C50 -96 44 -110 34 -116 Z', { fill: o.hairColor, sw: 4 });
  }
  if (o.hair === 'bun') P(hg, wob(0, -150, 17, 14), { fill: o.hairColor, sw: 4 });
  P(hg, wob(0, -104, 38, 37, { over: 0.06 }), { fill: C.skin, sw: 5 });
  P(hg, o.hair === 'spiky'
    ? 'M-40 -104 C-44 -134 -20 -146 0 -146 L4 -158 L12 -144 C30 -142 42 -128 40 -104 C30 -120 10 -124 -4 -120 C-18 -124 -32 -118 -40 -104 Z'
    : 'M-40 -100 C-44 -134 -20 -146 2 -145 C26 -144 44 -128 40 -100 C32 -118 8 -126 -8 -120 C-22 -118 -36 -112 -40 -100 Z',
    { fill: o.hairColor, sw: 4, fo: 0.92 });
  const eyes = G(hg, { px: 0, py: -104 });
  P(eyes.el, 'M-14 -106 A5 6 0 1 1 -13.9 -106.3 Z M18 -106 A5 6 0 1 1 18.1 -106.3 Z', { fill: C.ink, sw: 0, base: false, off: [0, 0], fo: 1 });
  P(hg, 'M-10 -86 C-4 -79 6 -79 12 -86', { sw: 4 });
  return { node: n, head, eyes };
}

/* the artist's hand holding a pencil; the node's (x,y) is the pencil tip */
function pencilHand(parent, o = {}) {
  const n = G(parent, { x: 1400, y: 2200 });
  const rot = G(n.el, { r: o.rot ?? 34 });
  const g = rot.el;
  const S = (d, f, sw = 5) => part(g, d, { fill: f, sw, shown: true, base: f ? undefined : false, off: [3, 3], fo: 1 });
  // sleeve first (behind the hand)
  S('M232 -58 L470 -86 L500 96 L246 70 Z', C.purple);
  S('M232 -58 C226 -20 230 30 246 70', null);
  // pencil
  S('M48 -15 L330 -15 L330 15 L48 15 Z', C.yellow);
  S('M48 -5 L330 -5', null, 3);
  S('M330 -16 L356 -16 L356 16 L330 16 Z', C.gray);
  S('M356 -15 L380 -15 C392 -8 392 8 380 15 L356 15 Z', C.red);
  S('M0 0 L48 -15 L48 15 Z', C.wood);
  S('M0 0 L16 -5 L16 5 Z', C.ink);
  // hand gripping the pencil
  S('M120 -46 C150 -78 226 -70 250 -26 C272 20 236 72 180 66 C142 62 112 36 116 6 C118 -14 112 -28 120 -46 Z', C.skin);
  S('M128 22 C150 28 170 22 180 8', null, 4);
  S('M150 48 C170 52 196 46 210 30', null, 4);
  S('M124 -40 C104 -46 92 -22 110 -8 C122 2 140 -6 146 -18', C.skin);
  n.rot = rot;
  return n;
}
