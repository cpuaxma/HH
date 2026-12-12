// ---------------------------------------------------------------------------
// Scene composition: camera, card choreography, overlays, text, transitions.
// window.renderFrame(t) draws one frame deterministically.
// ---------------------------------------------------------------------------
const W = 1080, H = 1920, CY = 730;
let LOGO = null, CTX, BUF, BUFC, FACES = {}, BACK, ENDBACK;
const ACCENT = { gold: ['#FFE6A0', '#D4AF37'], greed: ['#FFB000', '#FF4A3A'], fear: ['#BFF0FF', '#5BC0EB'], plan: ['#F7E7A1', '#9BCB6A'] };

function initScene() {
  buildTextures();
  const cv = document.getElementById('stage'); CTX = cv.getContext('2d');
  BUF = mkCanvas(W, H); BUFC = BUF.getContext('2d');
  for (const k of ['inv', 'greed', 'fear', 'plan']) FACES[k] = makeCardCanvas();
  FACES.ghostLayer = { c: mkCanvas(Math.round(AW * K), Math.round(AH * K)) }; FACES.ghostLayer.g = FACES.ghostLayer.c.getContext('2d');
  FACES.artLayer = { c: mkCanvas(Math.round(AW * K), Math.round(AH * K)) }; FACES.artLayer.g = FACES.artLayer.c.getContext('2d');
  BACK = makeCardCanvas(); ENDBACK = makeCardCanvas();
  SCRIPT.forEach((s) => (s.words = wordTimes(s)));
  buildGoldParticles();
}

// ----------------------------------------------------------------- camera
function camScene3(t) { return { x: -250, y: 0, z: 1.07 + 0.04 * P(t, 14.2, 22.8) }; }
function camScene4(t) {
  const pull = tw(t, 32.2, 33.75, 'power2.inOut');
  return { x: 0, y: lerp(10, -75, pull), z: lerp(0.9 + 0.035 * P(t, 23, 32.2), 0.68, pull) };
}
function camera(t) {
  let c;
  if (t < 4.95) c = { x: 0, y: 40, z: lerp(1.30, 1.36, tw(t, 0, 5, 'sine.inOut')) };
  else if (t < 13.9) {
    const u = tw(t, 4.95, 5.95, 'expo.inOut');
    c = { x: lerp(0, 250, u), y: lerp(40, 0, u), z: lerp(1.36, 1.07 + 0.04 * P(t, 5.9, 13.9), u) };
  } else if (t < 23.45) c = camScene3(t);
  else c = camScene4(t);
  // heartbeat pulse and crack shake
  if (t > 15.3 && t < 22.7) c.z *= 1 + 0.006 * heartbeat(t);
  if (t > 17.9) { const a = 14 * Math.exp(-(t - 17.9) * 5); c.x += Math.sin(t * 90) * a; c.y += Math.cos(t * 77) * a * 0.7; }
  if (t > 27.31) { const a = 6 * Math.exp(-(t - 27.31) * 7); c.y += Math.sin(t * 80) * a; }
  return c;
}
function heartbeat(t) {
  // beat times accelerate 66 -> 112 bpm across 15.3..22.7
  let tt = 15.3, k = 0;
  while (tt < t && k < 200) { const u = (tt - 15.3) / 7.4, bpm = lerp(66, 112, u); const nxt = tt + 60 / bpm; if (nxt > t) break; tt = nxt; k++; }
  const d = t - tt;
  return Math.exp(-d * 14) + 0.6 * Math.exp(-Math.max(0, d - 0.22) * 14) * (d > 0.22 ? 1 : 0);
}
const toScreen = (cam, x, y) => [540 + (x - cam.x) * cam.z, CY + (y - cam.y) * cam.z];

// ----------------------------------------------------------------- card choreography
const FAN = (a) => [Math.sin(a) * 810, 1000 - Math.cos(a) * 810];
function flipRy(t, a, b) { return t < a ? Math.PI : t > b ? 0 : Math.PI * (1 - ease('power3.inOut')(P(t, a, b))); }
function cardStates(t) {
  const st = {};
  // investor
  {
    let x = 0, y = track(t, [[0.6, 1500], [1.35, 0, 'back.out(1.25)']]), s = 1, rz = track(t, [[0.6, 0.22], [1.35, 0, 'back.out(1.8)']]);
    const fu = P(t, 1.7, 2.35);
    s *= 1 + 0.07 * Math.sin(fu * Math.PI);
    const sc4 = tw(t, 23.2, 24.0, 'power3.inOut');
    y = lerp(y, 40, sc4); s *= lerp(1, 0.95, sc4);
    const f5 = tw(t, 31.9, 32.75, 'back.out(1.3)'), [fx, fy] = FAN(0);
    x = lerp(x, fx, f5); y = lerp(y, fy, f5);
    st.inv = { x, y, s, rz, ry: flipRy(t, 1.7, 2.35), lift: Math.sin(fu * Math.PI) * 0.7, sweep: P(t, 1.75, 2.5), glow: win(t, 1.25, 1.5, 1.7, 2.1) * 0.6, vis: t > 0.55 };
  }
  for (const [k, sgn, t0, fl] of [['greed', 1, 4.1, 5.45], ['fear', -1, 4.22, 14.25]]) {
    const d = P(t, t0, t0 + 0.5);
    let x = lerp(sgn * 1150, sgn * 490, ease('power3.out')(d)), y = lerp(-1250, 0, ease('power3.out')(d));
    let rz = lerp(sgn * 0.7, 0, ease('back.out(2)')(d)), s = 1;
    const fu = P(t, fl, fl + 0.6);
    s *= 1 + 0.07 * Math.sin(fu * Math.PI);
    const sc4 = tw(t, 23.2, 24.0, 'back.out(1.4)');
    x = lerp(x, sgn * 575, sc4); y = lerp(y, 30, sc4); rz = lerp(rz, sgn * 0.07, sc4); s *= lerp(1, 0.94, sc4);
    const f5 = tw(t, 31.9 + (sgn > 0 ? 0.12 : 0), 32.75 + (sgn > 0 ? 0.12 : 0), 'back.out(1.3)'), a = sgn * 0.3, [fx, fy] = FAN(a);
    x = lerp(x, fx, f5); y = lerp(y, fy, f5); rz = lerp(rz, a, f5);
    st[k] = { x, y, s, rz, ry: flipRy(t, fl, fl + 0.6), lift: Math.sin(fu * Math.PI) * 0.7, sweep: P(t, fl + 0.05, fl + 0.75), glow: 0, vis: t > t0 };
  }
  {
    const d = P(t, 23.55, 24.1);
    let x = 0, y = lerp(-1500, -15, ease('back.out(1.2)')(d)), rz = lerp(-0.35, 0, ease('back.out(1.6)')(d)), s = 1.08;
    const fu = P(t, 24.1, 24.7);
    s *= 1 + 0.07 * Math.sin(fu * Math.PI);
    const r5 = tw(t, 32.4, 33.4, 'power3.inOut');
    y = lerp(y, -335, r5); s = lerp(s, 1.0, r5);
    const glow = win(t, 24.0, 24.4, 24.5, 25.2) * 0.5 + tw(t, 26.4, 27.6) * 0.35 + tw(t, 32.4, 33.2) * 0.7 + Math.sin(t * 3) * 0.05 * P(t, 26.4, 27);
    st.plan = { x, y, s, rz, ry: flipRy(t, 24.1, 24.7), lift: Math.sin(fu * Math.PI) * 0.7 + r5 * 0.6, sweep: P(t, 24.15, 24.85), glow, vis: t > 23.55 };
  }
  return st;
}
// art-local point -> world point for a flat card
function artToWorld(cs, ax, ay) {
  const lx = (AX + ax - CW / 2) * cs.s, ly = (AY + ay - CH / 2) * cs.s;
  const c = Math.cos(cs.rz), s = Math.sin(cs.rz);
  return [cs.x + lx * c - ly * s, cs.y + lx * s + ly * c];
}
function cardToWorld(cs, cx, cy) { return artToWorld(cs, cx - AX, cy - AY); }

// ----------------------------------------------------------------- per-card state for the art
const glintAt = (t, ph) => { const u = ((t + ph) % 5.2) / 1.4; return u > 1.4 ? -1 : u * 1.8 - 0.4; };
function earGlow(t, list, lag) { let g = 0; for (const w of list) g = Math.max(g, win(t, w + lag, w + lag + 0.15, w + lag + 0.3, w + lag + 0.9)); return g; }
function investorState(t) {
  return {
    num: '0', title: 'THE INVESTOR', glint: t < 2.6 ? lerp(-0.4, 1.3, P(t, 1.9, 2.6)) : glintAt(t, 0.5),
    fp: tw(t, 2.0, 2.7, 'power1.out'), fc: tw(t, 2.3, 2.9), p: tw(t, 2.15, 3.35, 'power1.inOut'), c: tw(t, 2.75, 3.85, 'power2.out'),
    titleU: tw(t, 2.5, 3.2, 'power2.out'), push: 0.035 * P(t, 2.2, 36),
    look: track(t, [[6.9, 0], [7.3, 0.85], [13.4, 0.85], [15.5, 0.85], [15.9, -0.85], [23.2, -0.85], [23.8, 0]]),
    worry: track(t, [[15.8, 0], [16.8, 1], [24.4, 1], [25.4, 0]]),
    chart: tw(t, 7.6, 10.9, 'power1.inOut'), wither: tw(t, 16.4, 17.6, 'power2.inOut'), collapse: P(t, 16.9, 17.95),
    sell: tw(t, 18.2, 18.7) * (1 - tw(t, 23.0, 23.4)), reach: track(t, [[18.6, 0], [19.6, 1], [22.6, 1], [23.4, 0]]),
    earR: earGlow(t, WHISPER_GREED, 0.55), earL: earGlow(t, WHISPER_FEAR, 0.55),
    crack: tw(t, 17.9, 18.12, 'expo.out'), kintsugi: tw(t, 25.6, 26.6), post: null, over: drawCrack, t,
  };
}
function greedState(t) {
  return {
    num: '1', title: 'GREED', accent: '#A50D27', glint: t < 6.2 ? lerp(-0.4, 1.3, P(t, 5.6, 6.3)) : glintAt(t, 2.1),
    fp: tw(t, 5.75, 6.4, 'power1.out'), fc: tw(t, 5.9, 6.6), p: tw(t, 6.0, 7.1, 'power1.inOut'), c: tw(t, 6.45, 7.5, 'power2.out'),
    titleU: tw(t, 6.3, 6.9, 'power2.out'), push: 0.035 * P(t, 6.0, 36),
    sun: tw(t, 6.08, 6.9, 'power2.out'), coins: tw(t, 7.4, 8.2),
    lean: tw(t, 6.9, 7.6, 'back.out(1.6)') + 0.12 * Math.sin(t * 1.3) * P(t, 7.6, 8),
    whisper: tw(t, 7.0, 7.5, 'back.out(1.5)'), smirk: 0.5 + 0.5 * Math.sin(t * 0.9),
    freezeT: 25.4, gold: tw(t, 25.4, 26.0), dissolve: tw(t, 26.0, 27.5, 'power1.in'),
  };
}
function fearState(t) {
  return {
    num: '2', title: 'FEAR', accent: '#0B3D91', glint: t < 15.0 ? lerp(-0.4, 1.3, P(t, 14.4, 15.1)) : glintAt(t, 3.3),
    fp: tw(t, 14.55, 15.2, 'power1.out'), fc: tw(t, 14.7, 15.4), p: tw(t, 14.85, 15.95, 'power1.inOut'), c: tw(t, 15.3, 16.3, 'power2.out'),
    titleU: tw(t, 15.1, 15.7, 'power2.out'), push: 0.035 * P(t, 14.8, 36),
    whisper: tw(t, 15.6, 16.1, 'back.out(1.5)'), tremble: 1,
    phase: t < 22.1 ? 0.5 + 0.5 * Math.sin(t * 0.55 - 7.5) : lerp(0.5 + 0.5 * Math.sin(22.1 * 0.55 - 7.5), 1.02, tw(t, 22.1, 22.6)),
    moonGone: t > 22.72, bolt: win(t, 17.85, 17.9, 18.0, 18.4),
    freezeT: 25.4, gold: tw(t, 25.4, 26.0), dissolve: tw(t, 26.0, 27.5, 'power1.in'),
  };
}
function planState(t) {
  const bt = t - 24.7;
  return {
    num: '3', title: 'THE PLAN', accent: '#3E7A3A', glint: t < 24.8 ? lerp(-0.4, 1.3, P(t, 24.3, 24.9)) : glintAt(t, 1.2),
    fp: tw(t, 24.4, 25.0, 'power1.out'), fc: tw(t, 24.5, 25.1), p: tw(t, 24.6, 25.6, 'power1.inOut'), c: tw(t, 25.0, 26.0, 'power2.out'),
    titleU: tw(t, 25.2, 25.8, 'power2.out'), push: 0.03 * P(t, 24.6, 36),
    scroll: P(t, 25.0, 25.75), items: [P(t, 28.0, 28.9), P(t, 28.7, 29.6), P(t, 29.4, 30.3)],
    balance: bt > 0 ? 0.2 * Math.exp(-bt * 0.8) * Math.sin(bt * 4.2) + 0.012 * Math.sin(t * 1.1) : 0.2,
    boost: goldArrival(t) * 0.8 + tw(t, 32.4, 33.2) * 0.4,
    over: (g, tt) => waxSeal(g, tt, P(tt, 27.0, 27.75)),
  };
}

// crack through the investor card's border (Tower moment), healed with gold later
const CRACK = [[322, 9], [330, 40], [318, 66], [342, 104], [336, 140], [366, 178], [358, 222], [392, 262], [384, 300]];
const CRACK_B = [[342, 104], [372, 112], [398, 96], [430, 110]];
const CRACK_C = [[358, 222], [330, 250], [318, 290]];
function drawCrack(g, t, S) {
  if (!S.crack) return;
  const draw = (pts, u, wMain) => {
    const n = Math.max(2, Math.ceil(pts.length * u));
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) { const k = i === n - 1 ? (pts.length * u) % 1 || 1 : 1; p.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); }
    g.lineCap = 'round'; g.lineJoin = 'miter';
    if (S.kintsugi > 0) {
      g.strokeStyle = '#3a2408'; g.lineWidth = wMain + 2.5; g.stroke(p);
      g.strokeStyle = foilGradient(g, 300, 0, 430, 300); g.lineWidth = wMain + 1.5 * S.kintsugi; g.stroke(p);
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,230,150,${0.6 * S.kintsugi * (0.6 + 0.4 * Math.sin(t * 4))})`; g.lineWidth = 1; g.stroke(p); g.restore();
    } else {
      g.strokeStyle = 'rgba(255,250,240,0.8)'; g.lineWidth = wMain + 2; g.stroke(p);
      g.strokeStyle = '#120a06'; g.lineWidth = wMain; g.stroke(p);
      const fl = Math.exp(-(t - 17.9) * 3);
      if (fl > 0.01) { g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#7fe0ff'; g.shadowBlur = 18; g.strokeStyle = `rgba(160,235,255,${fl})`; g.lineWidth = 2; g.stroke(p); g.restore(); }
    }
  };
  draw(CRACK, S.crack, 2.4); draw(CRACK_B, clamp(S.crack * 1.6 - 0.5), 1.6); draw(CRACK_C, clamp(S.crack * 1.6 - 0.6), 1.4);
  // chipped foil flakes
  if (S.crack > 0.3) for (let i = 0; i < 5; i++) { const [x, y] = CRACK[i * 2] || CRACK[0]; g.fillStyle = 'rgba(250,240,215,0.85)'; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 2, y - 3); g.lineTo(x + 4, y + 2); g.fill(); }
}

// ----------------------------------------------------------------- render card faces
function renderFaceGold(cv, art, t, S) {
  // art freezes, turns gold, then dissolves leaving a gold engraving
  const gold = S.gold || 0, dis = S.dissolve || 0;
  if (gold <= 0) return renderFace(cv, art, t, S);
  const userOver = S.over;
  const al = FACES.artLayer, gl = FACES.ghostLayer;
  // full colour art to layer
  const drawArtTo = (L, p, c) => {
    const g = L.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L.c.width, L.c.height); g.setTransform(K, 0, 0, K, 0, 0);
    const push = 1 + (S.push || 0); g.translate(AW / 2, AH / 2); g.scale(push, push); g.translate(-AW / 2, -AH / 2);
    INK.p = p; INK.c = c; art(g, t, S); INK.p = 1; INK.c = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  drawArtTo(al, 1, 1);
  let g = al.g;
  g.globalCompositeOperation = 'color'; g.globalAlpha = gold; g.fillStyle = '#D9A93A'; g.fillRect(0, 0, al.c.width, al.c.height);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.25 * gold; g.fillStyle = '#F2D27A'; g.fillRect(0, 0, al.c.width, al.c.height);
  // gold-foil sweep
  const sx = lerp(-200, al.c.width + 200, P(t, 25.4, 26.4));
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = gold;
  g.fillStyle = lin(g, sx - 120, 0, sx + 120, al.c.height * 0.3, [[0, 'rgba(255,240,180,0)'], [0.5, 'rgba(255,245,200,0.7)'], [1, 'rgba(255,240,180,0)']]);
  g.fillRect(0, 0, al.c.width, al.c.height);
  // dissolve holes (deterministic noise thresholds)
  if (dis > 0) {
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = '#000';
    const R = rng(99);
    for (let i = 0; i < 420; i++) {
      const x = R() * al.c.width, y = R() * al.c.height, th = R() * 0.8;
      const r = Math.max(0, (dis - th) / 0.2) * 26 * K;
      if (r > 0) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    }
    if (dis >= 0.999) g.clearRect(0, 0, al.c.width, al.c.height);
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // ghost gold engraving (contours only)
  if (dis > 0) {
    drawArtTo(gl, 1, 0);
    const h = gl.g; h.globalCompositeOperation = 'source-in';
    h.fillStyle = foilGradient(h, 0, 0, gl.c.width, gl.c.height); h.fillRect(0, 0, gl.c.width, gl.c.height); h.globalCompositeOperation = 'source-over';
  }
  // compose the card
  const c = cv.g; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.c.width, cv.c.height); c.setTransform(K, 0, 0, K, 0, 0);
  cardStock(c);
  c.save(); c.beginPath(); c.roundRect(AX, AY, AW, AH, 4); c.clip();
  c.fillStyle = rad(c, AX + AW / 2, AY + AH / 2, 20, 380, [[0, '#F8EDCF'], [1, '#E6CF98']]); c.globalAlpha = dis; c.fillRect(AX, AY, AW, AH); c.globalAlpha = 1;
  if (dis > 0) { c.globalAlpha = 0.85 * dis; c.drawImage(gl.c, AX, AY, AW, AH); c.globalAlpha = 1; }
  c.drawImage(al.c, AX, AY, AW, AH);
  c.restore();
  grainPass(c, 0.3);
  INK.p = 1; INK.c = 1;
  foilFrame(c, t, S.glint ?? -1, S.boost || 0);
  frameOrnaments(c, t, S.num, S.title, 1, S.accent);
  if (userOver) userOver(c, t, S);
}

// ----------------------------------------------------------------- gold particles
let GOLDP = [];
function buildGoldParticles() {
  const R = rng(1234);
  for (let i = 0; i < 170; i++) {
    const src = i % 2 ? 'greed' : 'fear';
    const box = src === 'greed' ? [150, 130, 330, 560] : [90, 150, 250, 560];
    GOLDP.push({ src, ax: lerp(box[0], box[2], R()), ay: lerp(box[1], box[3], R()), per: R(), t0: 26.0 + R() * 1.3, d: 0.8 + R() * 0.6, curl: (R() - 0.5) * 300, r: 1.5 + R() * 3 });
  }
}
function perimeterPt(u) {
  const L = 2 * (CW + CH) - 80, d = u * L;
  const x0 = 16, y0 = 16, w = CW - 32, h = CH - 32;
  if (d < w) return [x0 + d, y0]; if (d < w + h) return [x0 + w, y0 + d - w];
  if (d < 2 * w + h) return [x0 + w - (d - w - h), y0 + h]; return [x0, y0 + h - (d - 2 * w - h)];
}
function goldArrival(t) { return clamp(GOLDP.length ? GOLDP.reduce((s, p) => s + (t > p.t0 + p.d ? 1 : 0), 0) / GOLDP.length : 0) * (1 - tw(t, 28, 29.5) * 0.6); }
function drawGoldParticles(c, t, cam, st) {
  if (t < 26 || t > 28.6) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const p of GOLDP) {
    const u = (t - p.t0) / p.d; if (u < 0 || u > 1.15) continue;
    const [sx, sy] = artToWorld(st[p.src], p.ax, p.ay);
    const [tx, ty] = cardToWorld(st.plan, ...perimeterPt(p.per));
    for (let k = 0; k < 4; k++) {
      const uu = clamp(u - k * 0.04); if (uu <= 0) continue;
      const e = ease('power2.inOut')(uu);
      const mx = (sx + tx) / 2 + p.curl, my = Math.min(sy, ty) - 180;
      const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * tx, y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my + e * e * ty;
      const [X, Y] = toScreen(cam, x, y);
      const a = (k === 0 ? 1 : 0.4 / k) * (u > 1 ? 1 - (u - 1) / 0.15 : 1);
      if (k === 0) sparkle(c, X, Y, p.r * 3 * cam.z, 'rgba(255,240,190,1)', a);
      c.fillStyle = `rgba(255,200,90,${a * 0.8})`; c.beginPath(); c.arc(X, Y, p.r * cam.z * (1 - k * 0.2), 0, TAU); c.fill();
    }
  }
  c.restore();
}

// ----------------------------------------------------------------- whispers
function whisperFx(c, t, t0, from, to, warm) {
  const u = (t - t0) / 1.35; if (u < 0 || u > 1) return;
  const [fx, fy] = from, [tx, ty] = to, dx = tx - fx, dy = ty - fy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  const nx = -dy / dist, ny = dx / dist;
  const cA = warm ? [255, 90, 50] : [70, 170, 255], cB = warm ? [255, 190, 40] : [190, 240, 255];
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  // ornamental concentric rings
  for (let k = 0; k < 4; k++) {
    const uk = clamp((u - k * 0.1) / 0.75); if (uk <= 0 || uk >= 1) continue;
    const r = lerp(10, dist * 1.08, ease('expo.out')(uk)), a = (1 - uk) ** 1.3;
    const span = 0.62 - uk * 0.2;
    c.strokeStyle = `rgba(${cA},${a * 0.9})`; c.lineWidth = 2.6 * (1 - uk) + 1;
    c.beginPath(); c.arc(fx, fy, r, ang - span, ang + span); c.stroke();
    c.strokeStyle = `rgba(${cB},${a * 0.7})`; c.lineWidth = 1;
    c.beginPath(); c.arc(fx, fy, r - 7, ang - span * 0.8, ang + span * 0.8); c.stroke();
    for (let j = -3; j <= 3; j++) {
      const aa = ang + (j / 3) * span * 0.9;
      c.fillStyle = `rgba(${cB},${a})`; c.beginPath(); c.arc(fx + Math.cos(aa) * (r + 6), fy + Math.sin(aa) * (r + 6), 2.2 * (1 - uk) + 0.8, 0, TAU); c.fill();
      if (j % 3 === 0) { c.strokeStyle = `rgba(${cA},${a})`; c.beginPath(); c.moveTo(fx + Math.cos(aa) * (r - 4), fy + Math.sin(aa) * (r - 4)); c.lineTo(fx + Math.cos(aa) * (r + 14), fy + Math.sin(aa) * (r + 14)); c.stroke(); }
    }
  }
  // curling smoke-like tendrils
  for (let k = 0; k < 3; k++) {
    const head = ease('power2.out')(clamp(u / 0.6)), tail = ease('power2.in')(clamp((u - 0.3) / 0.7));
    if (head <= tail) continue;
    const N = 40;
    let px = null, py = null;
    for (let i = 0; i <= N; i++) {
      const s = lerp(tail, head, i / N);
      const amp = Math.sin(s * Math.PI) * (22 + k * 9);
      const wv = Math.sin(s * Math.PI * 2.6 + t * 7 + k * 2.1) * amp;
      let x = fx + dx * s + nx * wv, y = fy + dy * s + ny * wv;
      // curl near the head
      const ch = clamp((s - head + 0.12) / 0.12);
      if (ch > 0) { const ca = t * 9 + k * 2 + ch * 6; x += Math.cos(ca) * ch * 10; y += Math.sin(ca) * ch * 10; }
      if (px !== null) {
        const a = Math.sin(((s - tail) / (head - tail + 1e-6)) * Math.PI) * 0.8;
        c.strokeStyle = `rgba(${k === 1 ? cB : cA},${a})`; c.lineWidth = 1 + 3.5 * Math.sin(s * Math.PI) * (1 - u * 0.5);
        c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
      }
      px = x; py = y;
    }
  }
  c.restore();
}

// ----------------------------------------------------------------- falling coins & petals (scene 2)
const FALLERS = (() => { const R = rng(808), o = []; for (let i = 0; i < 34; i++) o.push({ x: -120 + R() * 900, t0: 7.6 + R() * 5.6, v: 300 + R() * 220, sw: R() * TAU, r: 9 + R() * 9, petal: R() < 0.35, spin: 2 + R() * 4 }); return o; })();
function drawFallers(c, t, cam) {
  if (t < 7.6 || t > 15) return;
  INK.g = c; INK.p = 1; INK.c = 1;
  for (const f of FALLERS) {
    const d = t - f.t0; if (d < 0) continue;
    const wy = -720 + d * f.v; if (wy > 760) continue;
    const wx = f.x + Math.sin(d * 2.2 + f.sw) * 38;
    const [X, Y] = toScreen(cam, wx, wy), r = f.r * cam.z;
    if (f.petal) {
      c.save(); c.translate(X, Y); c.rotate(d * f.spin + f.sw); c.scale(1, Math.abs(Math.cos(d * 3 + f.sw)) * 0.7 + 0.3);
      c.fillStyle = lin(c, -r, 0, r, 0, [[0, '#8A0A1E'], [1, '#E8405A']]); c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,0,10,0.6)'; c.lineWidth = 1; c.stroke(); c.restore();
    } else coin(c, X, Y, r, d * f.spin + f.sw, 0);
  }
}

// ----------------------------------------------------------------- velvet, candles, slots
function drawVelvet(c, t, cam, warm = 0) {
  const tx = TEX.velvet, sc = 0.92 + 0.12 * cam.z;
  const ox = -cam.x * 0.35 * cam.z, oy = -cam.y * 0.35 * cam.z;
  c.save(); c.translate(540 + ox, 960 + oy); c.scale(sc, sc); c.drawImage(tx, -tx.width / 2, -tx.height / 2); c.restore();
  if (warm > 0) { c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = `rgba(150,170,90,${0.35 * warm})`; c.fillRect(0, 0, W, H); c.restore(); }
}
function flicker(t, seed) { return 0.86 + 0.08 * noise1(t * 7 + seed, seed) + 0.05 * noise1(t * 19 + seed * 3, seed + 1); }
function candleSpots(t, cam) {
  const sc = 0.55 + 0.45 * cam.z;
  return [
    { x: 905 - cam.x * 0.28, y: 330 - cam.y * 0.2 - (1 - sc) * 90, s: sc, on: tw(t, 0.22, 0.75, 'elastic.out(1,0.5)'), seed: 1 },
    { x: 168 - cam.x * 0.28, y: 372 - cam.y * 0.2 - (1 - sc) * 90, s: sc * 0.82, on: tw(t, 0.52, 1.0, 'elastic.out(1,0.5)'), seed: 2 },
  ];
}
function drawCandle(c, t, k) {
  const { x, y, s, on, seed } = k, w = 50 * s, h = 150 * s;
  c.save(); c.translate(x, y);
  // brass dish
  c.fillStyle = lin(c, -w, 0, w, 0, [[0, '#5a3d12'], [0.4, '#d9b25a'], [0.6, '#f3dd8e'], [1, '#6b4a14']]);
  c.beginPath(); c.ellipse(0, 0, w * 1.25, w * 0.32, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,25,5,0.8)'; c.lineWidth = 1.5; c.stroke();
  // wax pillar
  c.fillStyle = lin(c, -w / 2, 0, w / 2, 0, [[0, '#a8957a'], [0.35, '#efe3c8'], [0.7, '#f7eedb'], [1, '#9a8668']]);
  c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h); c.ellipse(0, -h, w / 2, w * 0.16, 0, Math.PI, 0); c.lineTo(w / 2, 0); c.ellipse(0, 0, w / 2, w * 0.16, 0, 0, Math.PI); c.fill();
  // drips
  c.fillStyle = '#f4ead4';
  for (const [dx, dl] of [[-0.3, 0.25], [0.1, 0.4], [0.35, 0.18]]) { c.beginPath(); c.moveTo(dx * w - 4 * s, -h); c.lineTo(dx * w - 4 * s, -h + dl * h); c.arc(dx * w, -h + dl * h, 4 * s, Math.PI, 0, true); c.lineTo(dx * w + 4 * s, -h); c.fill(); }
  c.fillStyle = '#d8c8a8'; c.beginPath(); c.ellipse(0, -h, w / 2, w * 0.16, 0, 0, TAU); c.fill();
  // wick
  c.strokeStyle = '#1a120a'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(0, -h); c.quadraticCurveTo(2 * s, -h - 6 * s, 1 * s, -h - 11 * s); c.stroke();
  c.restore();
}
function drawFlame(c, t, k) {
  if (k.on <= 0.001) return;
  const { x, y, s, seed } = k, h = 150 * s, f = flicker(t, seed), on = k.on;
  const fx = x + noise1(t * 5, seed + 9) * 2 * s, fy = y - h - 12 * s;
  const fh = 46 * s * f * on, fw = 12 * s * on, sway = noise1(t * 4, seed + 4) * 5 * s;
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = rad(c, fx, fy - fh * 0.3, 0, 260 * s * on, [[0, `rgba(255,190,90,${0.42 * f})`], [0.3, `rgba(255,140,40,${0.16 * f})`], [1, 'rgba(255,120,30,0)']]);
  c.beginPath(); c.arc(fx, fy - fh * 0.3, 260 * s * on, 0, TAU); c.fill();
  c.restore();
  const flame = (sc, col) => {
    c.beginPath(); c.moveTo(fx, fy + fw * 0.6 * sc);
    c.bezierCurveTo(fx - fw * sc, fy, fx - fw * 0.6 * sc + sway * 0.4, fy - fh * 0.55 * sc, fx + sway, fy - fh * sc);
    c.bezierCurveTo(fx + fw * 0.6 * sc + sway * 0.4, fy - fh * 0.55 * sc, fx + fw * sc, fy, fx, fy + fw * 0.6 * sc);
    c.fillStyle = col; c.fill();
  };
  flame(1, rad(c, fx, fy, 0, fh, [[0, 'rgba(255,200,90,0.95)'], [1, 'rgba(255,110,20,0.85)']]));
  flame(0.62, 'rgba(255,240,190,0.95)');
  flame(0.3, 'rgba(255,255,245,1)');
  c.fillStyle = 'rgba(80,120,255,0.55)'; c.beginPath(); c.ellipse(fx, fy + fw * 0.2, fw * 0.45, fw * 0.3, 0, 0, TAU); c.fill();
  // tiny sparks rising
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.6 + i * 0.25 + seed * 0.13) % 1;
    c.fillStyle = `rgba(255,200,120,${(1 - u) * 0.8 * on})`;
    c.beginPath(); c.arc(fx + Math.sin(u * 9 + i) * 8 * s, fy - fh - u * 80 * s, 1.4 * s, 0, TAU); c.fill();
  }
  c.restore();
}
function drawSlots(c, t, cam) {
  const u = tw(t, 1.95, 2.65, 'power2.inOut'); if (u <= 0 || t > 24) return;
  for (const sgn of [-1, 1]) {
    const [X, Y] = toScreen(cam, sgn * 490, 0), w = CW * cam.z, h = CH * cam.z;
    c.save(); c.translate(X, Y);
    const L = 2 * (w + h);
    c.strokeStyle = `rgba(212,175,55,${0.55 + 0.15 * Math.sin(t * 2)})`; c.lineWidth = 2.2;
    c.setLineDash([L * u, L]); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 18 * cam.z); c.stroke();
    c.setLineDash([8, 9]); c.globalAlpha = u * 0.6; c.lineWidth = 1.2; c.beginPath(); c.roundRect(-w / 2 + 14 * cam.z, -h / 2 + 14 * cam.z, w - 28 * cam.z, h - 28 * cam.z, 12 * cam.z); c.stroke();
    c.setLineDash([]); c.globalAlpha = 1;
    sparkle(c, 0, -h / 2 + 50 * cam.z, 16 * cam.z * u, 'rgba(255,230,150,0.9)', 0.8);
    sparkle(c, 0, h / 2 - 50 * cam.z, 16 * cam.z * u, 'rgba(255,230,150,0.9)', 0.8);
    c.fillStyle = `rgba(212,175,55,${0.06 * u})`; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 18 * cam.z); c.fill();
    c.restore();
  }
}

// ----------------------------------------------------------------- coin toss -> sun (match cut 1->2)
function drawCoinToss(c, t, cam, st) {
  const u = P(t, 5.05, 6.1); if (u <= 0 || u >= 1) return;
  const [sx, sy] = artToWorld(st.inv, 300, 96);
  const [tx, ty] = artToWorld(st.greed, 92, 362);
  const e = ease('power2.inOut')(u);
  const x = lerp(sx, tx, e), y = lerp(sy, ty, e) - Math.sin(u * Math.PI) * 420;
  const [X, Y] = toScreen(cam, x, y);
  const r = lerp(24, 15, u) * cam.z * (1 + Math.sin(u * Math.PI) * 0.5);
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = rad(c, X, Y, 0, r * 3, [[0, 'rgba(255,220,120,0.6)'], [1, 'rgba(255,180,60,0)']]); c.beginPath(); c.arc(X, Y, r * 3, 0, TAU); c.fill(); c.restore();
  INK.g = c; INK.p = 1; INK.c = 1;
  coin(c, X, Y, r, u * 26, 0);
}

// ----------------------------------------------------------------- crescent -> radar ring -> iris
function moonScreen(cam, st) { const [x, y] = artToWorld(st.fear, FEAR_MOON[0], FEAR_MOON[1]); return [...toScreen(cam, x, y), FEAR_MOON[2] * st.fear.s * cam.z]; }
function ringState(t, cam, st) {
  if (t < 22.7 || t > 23.45) return null;
  const [mx, my, mr] = moonScreen(cam, st);
  const m = tw(t, 22.7, 22.95, 'power2.inOut'), ex = tw(t, 22.92, 23.42, 'power3.in');
  return { x: lerp(mx, 540, ex), y: lerp(my, 820, ex), R: lerp(mr, 1500, ex), m, ex };
}
function drawRing(c, t, rs) {
  const { x, y, R, m, ex } = rs;
  const col = mixc('#9FE4FF', '#F3D27A', ex);
  c.save();
  // crescent morphing into a thin ring
  const ri = lerp(R * 1.02, R - 5, m), d = lerp(-R * 0.55, 0, m);
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.arc(x + d, y - d * 0.3, ri, 0, TAU, true);
  c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 24; c.fill('evenodd'); c.shadowBlur = 0;
  if (m > 0.5) {
    // radar ticks + sweep
    c.strokeStyle = col; c.globalAlpha = clamp((m - 0.5) * 2);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = i % 6 ? 6 : 16; c.lineWidth = i % 6 ? 1.2 : 2.4; c.beginPath(); c.moveTo(x + Math.cos(a) * (R + 4), y + Math.sin(a) * (R + 4)); c.lineTo(x + Math.cos(a) * (R + 4 + l), y + Math.sin(a) * (R + 4 + l)); c.stroke(); }
    c.lineWidth = 1; c.beginPath(); c.arc(x, y, R * 0.66, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, R * 0.33, 0, TAU); c.stroke();
    const sa = t * 9;
    c.globalCompositeOperation = 'lighter';
    const cg = c.createConicGradient(sa, x, y); cg.addColorStop(0, `rgba(160,230,255,${0.5 * (1 - ex)})`); cg.addColorStop(0.12, 'rgba(160,230,255,0)'); cg.addColorStop(1, 'rgba(160,230,255,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  }
  c.restore();
}

// ----------------------------------------------------------------- drapery curtain (2->3)
function curtainU(t) { return P(t, 13.45, 14.4); }
function drawCurtain(c, t) {
  const u = curtainU(t); if (u <= 0 || u >= 1) return;
  const e = ease('power2.inOut')(u), lead = lerp(1180, -1700, e), wid = 1600, trail = lead + wid;
  const wave = (yy, k) => Math.sin(yy * 0.006 + t * 5 + k) * 40 + Math.sin(yy * 0.017 + t * 3 + k * 2) * 14;
  c.save();
  const path = new Path2D(); path.moveTo(lead + wave(0, 0), 0);
  for (let yy = 0; yy <= H; yy += 40) path.lineTo(lead + wave(yy, 0), yy);
  for (let yy = H; yy >= 0; yy -= 40) path.lineTo(trail + wave(yy, 3), yy);
  path.closePath();
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 50; c.fillStyle = '#6E0A1C'; c.fill(path); c.shadowBlur = 0;
  c.clip(path);
  const gr = c.createLinearGradient(lead, 0, trail, 0);
  for (let i = 0; i <= 16; i++) gr.addColorStop(i / 16, i % 2 ? '#B01530' : '#4A0612');
  c.fillStyle = gr; c.fillRect(lead - 100, 0, wid + 200, H);
  c.globalCompositeOperation = 'soft-light';
  c.fillStyle = lin(c, 0, 0, 0, H, [[0, 'rgba(255,200,150,0.5)'], [1, 'rgba(0,0,0,0.6)']]); c.fillRect(lead - 100, 0, wid + 200, H);
  c.globalCompositeOperation = 'source-over';
  // embroidered coins + gold trim along both edges
  INK.g = c; INK.p = 1; INK.c = 1;
  for (const [edge, k, sg] of [[lead, 0, 1], [trail, 3, -1]]) {
    c.strokeStyle = GOLD; c.lineWidth = 10; c.beginPath();
    for (let yy = 0; yy <= H; yy += 30) { const xx = edge + wave(yy, k) + sg * 12; yy ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
    for (let yy = 40; yy < H; yy += 110) coin(c, edge + wave(yy, k) + sg * 46, yy, 13, t * 3 + yy, 0);
  }
  c.restore();
}

// ----------------------------------------------------------------- iris (close & end card)
function irisR(t) {
  if (t < 33.7) return null;
  if (t < 34.18) return { r: lerp(1250, 0, ease('power2.in')(P(t, 33.7, 34.18))), phase: 0 };
  if (t < 34.26) return { r: 0, phase: 1 };
  return { r: lerp(0, 1400, ease('expo.out')(P(t, 34.26, 35.0))), phase: 2 };
}
function drawIrisRim(c, x, y, r) {
  if (r <= 0 || r > 1300) return;
  c.save();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.shadowColor = 'rgba(255,200,100,0.9)'; c.shadowBlur = 20;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.shadowBlur = 0;
  c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 12, 0, TAU); c.stroke();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + r * 0.002; c.fillStyle = GOLD; c.beginPath(); c.arc(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12), 3.5, 0, TAU); c.fill(); }
  c.restore();
}

// ----------------------------------------------------------------- foreground motes
const MOTES = (() => { const R = rng(4242), o = []; for (let i = 0; i < 70; i++) o.push([R() * 1300 - 110, R() * 2100, 0.6 + R() * 2.2, R() * 10, 0.4 + R() * 1.4]); return o; })();
function drawMotes(c, t, cam, warmth = 0) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x0, y0, r, ph, dep] of MOTES) {
    let x = x0 - cam.x * 0.5 * dep + Math.sin(t * 0.4 + ph) * 30, y = y0 - t * 18 * dep;
    x = ((x % 1300) + 1300) % 1300 - 110; y = ((y % 2100) + 2100) % 2100 - 90;
    const a = (0.25 + 0.35 * Math.sin(t * 1.3 + ph * 3) ** 2) * (dep > 1.2 ? 0.6 : 1);
    const big = dep > 1.5;
    c.fillStyle = big ? `rgba(255,210,140,${a * 0.12})` : `rgba(255,225,170,${a})`;
    c.beginPath(); c.arc(x, y, big ? r * 9 : r, 0, TAU); c.fill();
  }
  c.restore();
}

// ----------------------------------------------------------------- one world view
function drawWorld(c, t, cam, st, opt = {}) {
  const warm = tw(t, 24.6, 27);
  drawVelvet(c, t, cam, warm);
  const cs = candleSpots(t, cam);
  cs.forEach((k) => drawCandle(c, t, k));
  // candle light pooling on the velvet
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const k of cs) {
    const f = flicker(t, k.seed) * k.on;
    c.fillStyle = rad(c, k.x, k.y + 200, 0, 900 * k.s, [[0, `rgba(255,170,80,${0.22 * f})`], [0.5, `rgba(255,140,60,${0.07 * f})`], [1, 'rgba(0,0,0,0)']]);
    c.fillRect(0, 0, W, H);
  }
  c.restore();
  drawSlots(c, t, cam);
  const order = ['fear', 'greed', 'inv', 'plan'];
  for (const k of order) {
    const s = st[k]; if (!s.vis) continue;
    const [X, Y] = toScreen(cam, s.x, s.y);
    if (X < -500 || X > W + 500) continue;
    const backCv = BACK;
    drawCard3D(c, FACES[k].c, backCv.c, { x: X, y: Y, s: s.s * cam.z / K * K, rz: s.rz, ry: s.ry, lift: s.lift, sweep: s.sweep > 0 && s.sweep < 1 ? s.sweep : undefined, glow: s.glow });
  }
  drawCoinToss(c, t, cam, st);
  // whispers
  const invEarR = toScreen(cam, ...artToWorld(st.inv, 217, 182)), invEarL = toScreen(cam, ...artToWorld(st.inv, 171, 182));
  if (t > 7 && t < 14) {
    const lean = 1;
    const [mx, my] = rot(228, 197, 250, 560, -0.16 * lean);
    const gm = toScreen(cam, ...artToWorld(st.greed, mx - 12, my));
    for (const w of WHISPER_GREED) whisperFx(c, t, w, gm, invEarR, true);
  }
  if (t > 15.5 && t < 23) {
    const fm = toScreen(cam, ...artToWorld(st.fear, 214, 214));
    for (const w of WHISPER_FEAR) whisperFx(c, t, w, fm, invEarL, false);
  }
  drawFallers(c, t, cam);
  drawGoldParticles(c, t, cam, st);
  // flames last so they glow above the table
  cs.forEach((k) => drawFlame(c, t, k));
  drawMotes(c, t, cam);
  // vignette + candle pool tint
  c.save();
  c.fillStyle = rad(c, 540, 820, 300, 1250, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(2,2,12,0.25)'], [1, 'rgba(2,2,12,0.85)']]);
  c.fillRect(0, 0, W, H);
  if (t > 15.3 && t < 22.8) { const hb = heartbeat(t); c.fillStyle = `rgba(10,30,90,${0.12 * hb})`; c.fillRect(0, 0, W, H); }
  c.restore();
  // pre-ignition darkness
  const lit = tw(t, 0.15, 1.3, 'power2.out');
  if (lit < 1) { c.fillStyle = `rgba(0,0,0,${0.92 * (1 - lit)})`; c.fillRect(0, 0, W, H); cs.forEach((k) => drawFlame(c, t, k)); }
}

// ----------------------------------------------------------------- end card
function drawEndCard(c, t) {
  const cam = { x: 0, y: 0, z: 0.72 };
  drawVelvet(c, t, cam, 0.4);
  const cs = candleSpots(t, cam); cs.forEach((k) => drawCandle(c, t, k));
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const k of cs) { const f = flicker(t, k.seed); c.fillStyle = rad(c, k.x, k.y + 200, 0, 800 * k.s, [[0, `rgba(255,170,80,${0.2 * f})`], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, W, H); }
  c.restore();
  const u = P(t, 34.26, 36), push = 1.18 + 0.05 * ease('sine.out')(u);
  const glint = lerp(-0.4, 1.4, P(t, 34.9, 35.9));
  drawBack(ENDBACK.g, t, 0.25 + 0.2 * Math.sin(t * 2), glint, true);
  const ry = Math.sin(t * 0.9) * 0.08 * (1 - u * 0.5), cx = 540, cy = 700 + Math.sin(t * 1.2) * 4;
  drawCard3D(c, ENDBACK.c, ENDBACK.c, { x: cx, y: cy, s: push, rz: Math.sin(t * 0.7) * 0.01, ry, lift: 0.3, glow: 0.35 + 0.15 * Math.sin(t * 2) });
  // logo plate content
  const sc = push;
  c.save(); c.translate(cx, cy);
  // celestial flourish draws on
  const fl = tw(t, 34.5, 35.3, 'power2.out');
  c.strokeStyle = GOLD; c.lineWidth = 2;
  for (const sg of [-1, 1]) {
    const L = 150 * sc;
    c.beginPath(); c.moveTo(sg * 18 * sc, -62 * sc); c.lineTo(sg * (18 * sc + L * fl), -62 * sc); c.stroke();
    c.beginPath(); c.moveTo(sg * 30 * sc, 58 * sc); c.lineTo(sg * (30 * sc + 110 * sc * fl), 58 * sc); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(sg * (18 * sc + L * fl), -62 * sc, 3.5 * fl, 0, TAU); c.fill();
    sparkle(c, sg * 120 * sc, -86 * sc, 10 * fl * (0.6 + 0.4 * Math.sin(t * 4 + sg)), '#FFF3C4');
  }
  // crescent with star
  const cr = ease('back.out(2)')(P(t, 34.45, 35.0));
  c.save(); c.translate(0, -64 * sc); c.scale(cr, cr);
  c.fillStyle = foilGradient(c, -16, -16, 16, 16); c.beginPath(); c.arc(0, 0, 15 * sc, 0, TAU); c.arc(6 * sc, -4 * sc, 12.5 * sc, 0, TAU, true); c.fill('evenodd');
  c.fill(starPath(4 * sc, -2 * sc, 6 * sc, 2.4 * sc, 5).p);
  c.restore();
  // gold-foil lettering "Miran Gold"
  const lu = tw(t, 34.55, 35.25, 'power3.out');
  const tx = 'Miran Gold';
  const L = LOGO || (LOGO = { c: mkCanvas(900, 300) }); L.g = L.c.getContext('2d');
  const g = L.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 900, 300);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 100px 'Playfair Display'`; const fs = Math.min(76 * sc, 100 * (318 * sc) / g.measureText(tx).width);
  g.font = `800 ${fs.toFixed(1)}px 'Playfair Display'`; const tw2 = g.measureText(tx).width;
  g.translate(450, 150);
  g.fillStyle = lin(g, 0, -fs * 0.5, 0, fs * 0.5, [[0, '#FFF3C4'], [0.3, '#E8C25A'], [0.52, '#B8892A'], [0.7, '#F3DD8E'], [1, '#8C6A1C']]);
  g.fillText(tx, 0, 0);
  // foil speckle + shimmer sweep, confined to the letters
  g.globalCompositeOperation = 'source-atop';
  const R = rng(17);
  for (let i = 0; i < 160; i++) { const x = (R() - 0.5) * tw2, y = (R() - 0.5) * fs; g.fillStyle = `rgba(255,250,220,${0.25 + 0.5 * Math.max(0, Math.sin(t * 3 + i)) ** 6})`; g.fillRect(x, y, 1.5, 1.5); }
  const sh = P(t, 34.95, 35.75);
  if (sh > 0 && sh < 1) {
    const sx = lerp(-tw2 * 0.7, tw2 * 0.7, ease('power2.inOut')(sh));
    g.fillStyle = lin(g, sx - 70, -50, sx + 70, 50, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,245,0.95)'], [1, 'rgba(255,255,255,0)']]);
    g.fillRect(-450, -150, 900, 300);
  }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(70,45,8,0.75)'; g.lineWidth = 1.2; g.strokeText(tx, 0, 0);
  c.save();
  c.beginPath(); c.rect(-tw2 / 2 - 20, -60 * sc, (tw2 + 40) * lu, 120 * sc); c.clip();
  c.translate(0, (1 - lu) * 12 + 2 * sc);
  c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
  c.drawImage(L.c, -450, -150);
  c.shadowColor = 'rgba(255,200,90,0.55)'; c.shadowBlur = 20; c.shadowOffsetY = 0;
  c.drawImage(L.c, -450, -150);
  c.restore();
  // sparkles after the shimmer
  for (let i = 0; i < 7; i++) { const a = win(t, 35.0 + i * 0.12, 35.15 + i * 0.12, 35.3 + i * 0.12, 35.7 + i * 0.12); sparkle(c, (-tw2 / 2) + (i / 6) * tw2, (i % 2 ? -28 : 26) * sc, 14 * a, '#FFF8DC', a); }
  c.restore();
  cs.forEach((k) => drawFlame(c, t, k));
  drawMotes(c, t, cam);
  c.save(); c.fillStyle = rad(c, 540, 800, 300, 1250, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(2,2,12,0.25)'], [1, 'rgba(2,2,12,0.85)']]); c.fillRect(0, 0, W, H); c.restore();
}

// ----------------------------------------------------------------- cartouche + Arabic typography
function cartoucheU(sc, t) {
  const o = tw(t, sc.open, sc.open + 0.38, 'back.out(1.4)'), cl = tw(t, sc.close, sc.close + 0.3, 'power3.in');
  return t < sc.close ? o : 1 - cl;
}
function layoutText(c, sc) {
  if (sc.layout) return sc.layout;
  const maxW = 880, maxLines = sc.id === 'hook' || sc.id === 'close' ? 3 : sc.id === 'cta' ? 2 : 5;
  for (let size = 58; size > 40; size -= 2) {
    const lines = [];
    let lw = 0, seg = 0;
    const font = (k) => `700 ${Math.round(size * (sc.sizes ? sc.sizes[k] : 1))}px Cairo`;
    const newLine = () => { const sz = Math.round(size * (sc.sizes ? sc.sizes[seg] : 1)); c.font = font(seg); lines.push({ ws: [], size: sz, lh: sz * 1.62, sp: c.measureText(' ').width }); lw = 0; };
    newLine();
    for (const w of sc.words) {
      if (w.br) { seg++; newLine(); }
      const ln = lines[lines.length - 1]; c.font = font(seg);
      const ww = c.measureText(w.word).width;
      if (lw + ww > maxW && ln.ws.length) newLine();
      lines[lines.length - 1].ws.push({ ...w, w: ww }); lw += ww + lines[lines.length - 1].sp;
    }
    if (lines.length <= maxLines) { sc.layout = { lines, textH: lines.reduce((h, l) => h + l.lh, 0) }; break; }
  }
  return sc.layout;
}
function drawIcon(c, icon, t, col) {
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.2; c.lineCap = 'round';
  if (icon === 'eye') { c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(0, -14, 16, 0); c.quadraticCurveTo(0, 14, -16, 0); c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
  else if (icon === 'sun') { c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.5; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(Math.cos(a) * (i % 2 ? 15 : 18), Math.sin(a) * (i % 2 ? 15 : 18)); c.stroke(); } }
  else if (icon === 'moon') { c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.arc(6, -4, 12.5, 0, TAU, true); c.fill('evenodd'); }
  else if (icon === 'scale') { c.beginPath(); c.moveTo(0, -15); c.lineTo(0, 13); c.moveTo(-16, -8); c.lineTo(16, -8); c.moveTo(-8, 13); c.lineTo(8, 13); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 14, 0, 6, 0, Math.PI); c.fill(); } }
  else if (icon === 'plane') { const k = ease('back.out(3)')(P(t, 37.15, 37.5)); if (k > 0) { c.scale(k, k); c.rotate(-0.25); c.fill(planePath(0, 0, 0.95)); } }
  else { c.fill(starPath(0, 0, 16, 6, 8, t * 0.3).p); }
  c.restore();
}
function drawCartouche(c, t) {
  for (const sc of SCRIPT) {
    const u = cartoucheU(sc, t); if (u <= 0.001) continue;
    const L = layoutText(c, sc); if (!L) continue;
    const [hi, acc] = ACCENT[sc.cls];
    const btnH = sc.button ? 112 : 0, ph = L.textH + 80 + btnH, pw = 980, cx = 540, cy = sc.id === 'cta' ? 1488 : Math.max(1290 + ph / 2, 1530), top = cy - ph / 2;
    if (sc.id === 'cta') { CTA.top = top; CTA.bottom = top + ph; }
    c.save(); c.translate(cx, cy); c.scale(1, Math.max(0.001, u)); c.translate(-cx, -cy);
    // panel with notched corners
    const x0 = cx - pw / 2, x1 = cx + pw / 2, y0 = top, y1 = top + ph, n = 22;
    const panel = new Path2D();
    panel.moveTo(x0 + n, y0); panel.lineTo(x1 - n, y0); panel.arc(x1, y0, n, Math.PI, Math.PI / 2, true); panel.lineTo(x1, y1 - n);
    panel.arc(x1, y1, n, -Math.PI / 2, Math.PI, true); panel.lineTo(x0 + n, y1); panel.arc(x0, y1, n, 0, -Math.PI / 2, true); panel.lineTo(x0, y0 + n); panel.arc(x0, y0, n, Math.PI / 2, 0, true); panel.closePath();
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
    c.fillStyle = lin(c, 0, y0, 0, y1, [[0, 'rgba(16,18,48,0.92)'], [1, 'rgba(6,7,24,0.94)']]); c.fill(panel);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.fillStyle = rad(c, cx, y0, 10, 600, [[0, rgba(acc, 0.16)], [1, rgba(acc, 0)]]); c.fill(panel);
    c.strokeStyle = foilGradient(c, x0, y0, x1, y1); c.lineWidth = 3; c.stroke(panel);
    c.save(); c.translate(cx, cy); c.scale((pw - 22) / pw, (ph - 22) / ph); c.translate(-cx, -cy); c.lineWidth = 1.2; c.strokeStyle = rgba('#D4AF37', 0.7); c.stroke(panel); c.restore();
    // foil glint across the border
    const gx = lerp(x0 - 200, x1 + 200, ((t - sc.open) % 4) / 1.5);
    c.save(); c.clip(panel); c.globalCompositeOperation = 'lighter'; c.strokeStyle = lin(c, gx - 80, 0, gx + 80, 0, [[0, 'rgba(255,240,190,0)'], [0.5, 'rgba(255,245,210,0.9)'], [1, 'rgba(255,240,190,0)']]); c.lineWidth = 4; c.stroke(panel); c.restore();
    // side diamonds and corner stars
    for (const s of [-1, 1]) {
      c.fillStyle = GOLD; c.beginPath(); c.moveTo(cx + s * pw / 2, cy - 14); c.lineTo(cx + s * (pw / 2 + 12), cy); c.lineTo(cx + s * pw / 2, cy + 14); c.lineTo(cx + s * (pw / 2 - 12), cy); c.fill();
      sparkle(c, cx + s * (pw / 2 - 34), y0 + 30, 7 + 2 * Math.sin(t * 3 + s), rgba(hi, 0.9));
      sparkle(c, cx + s * (pw / 2 - 34), y1 - 30, 7 + 2 * Math.sin(t * 3 - s), rgba(hi, 0.9));
    }
    // top medallion with icon
    c.fillStyle = '#0c0f2c'; c.beginPath(); c.arc(cx, y0, 34, 0, TAU); c.fill();
    c.strokeStyle = foilGradient(c, cx - 34, y0 - 34, cx + 34, y0 + 34); c.lineWidth = 3.5; c.stroke();
    c.lineWidth = 1; c.beginPath(); c.arc(cx, y0, 27, 0, TAU); c.stroke();
    c.save(); c.translate(cx, y0); drawIcon(c, sc.icon, t, hi); c.restore();
    // words, right-to-left, grown on one by one
    c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
    let ly = y0 + 40;
    L.lines.forEach((ln, li) => {
      c.font = `700 ${ln.size}px Cairo`;
      const lineW = ln.ws.reduce((s, w) => s + w.w, 0) + ln.sp * (ln.ws.length - 1);
      let xr = cx + lineW / 2; const y = ly + ln.lh * 0.5; ly += ln.lh;
      for (const w of ln.ws) {
        const p = P(t, w.t, w.t + 0.42);
        if (p > 0) {
          const rise = (1 - ease('back.out(2.2)')(p)) * 22, wipe = ease('power2.out')(clamp(p * 1.5));
          c.save();
          c.beginPath(); c.rect(xr - w.w * wipe - 6, y - ln.lh, w.w * wipe + 12, ln.lh * 2); c.clip();
          const glow = (1 - ease('power2.out')(p)) * 26 + (w.hi ? 10 + 4 * Math.sin(t * 3 + li) : 4);
          c.shadowColor = w.hi ? rgba(acc, 0.85) : 'rgba(255,214,140,0.55)'; c.shadowBlur = glow;
          if (w.hi) c.fillStyle = lin(c, 0, y - ln.size / 2, 0, y + ln.size / 2, [[0, hi], [1, acc]]);
          else c.fillStyle = '#F6EAD0';
          c.fillText(w.word, xr, y + rise + 4);
          c.restore();
          // quill spark at the wipe edge
          if (wipe < 1) sparkle(c, xr - w.w * wipe, y + rise, 12, rgba(hi, 0.95));
        }
        xr -= w.w + ln.sp;
      }
    });
    if (sc.button) drawCtaButton(c, t, cx, ly + btnH / 2 - 6, sc.button);
    c.restore();
    // scroll rods while rolling
    if (u < 0.999) {
      for (const yy of [cy - (ph / 2) * u, cy + (ph / 2) * u]) {
        c.fillStyle = foilGradient(c, x0, yy - 8, x0, yy + 8); c.beginPath(); c.roundRect(x0 - 12, yy - 7, pw + 24, 14, 7); c.fill();
      }
    }
  }
}

// ----------------------------------------------------------------- outro: Telegram call to action
const CTA = { top: 1352, bottom: 1708 };
// paper plane (Telegram motif) pointing right, ~36px long at k=1
function planePath(x, y, k) {
  const p = new Path2D();
  p.moveTo(x + 19 * k, y); p.lineTo(x - 17 * k, y - 14 * k); p.lineTo(x - 9 * k, y + 1 * k); p.lineTo(x - 17 * k, y + 14 * k); p.closePath();
  return p;
}
function drawPlane(c, x, y, ang, k, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = alpha;
  c.shadowColor = 'rgba(255,200,90,0.8)'; c.shadowBlur = 16;
  c.fillStyle = foilGradient(c, -18 * k, -14 * k, 18 * k, 14 * k); c.fill(planePath(0, 0, k)); c.shadowBlur = 0;
  c.strokeStyle = '#3a2408'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke(planePath(0, 0, k));
  // fold & under-wing
  c.beginPath(); c.moveTo(-9 * k, 1 * k); c.lineTo(19 * k, 0); c.stroke();
  c.fillStyle = '#8c6a1c'; c.beginPath(); c.moveTo(-9 * k, 1 * k); c.lineTo(-4 * k, 10 * k); c.lineTo(3 * k, 4 * k); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function planeAt(u) {
  const P0 = [540, 622], P1 = [1010, 540], P2 = [1060, CTA.top - 40], P3 = [540, CTA.top];
  const e = 1 - u, b = (a, i) => e * e * e * P0[i] + 3 * e * e * u * P1[i] + 3 * e * u * u * P2[i] + u * u * u * P3[i];
  return [b(0, 0), b(0, 1)];
}
function drawPlaneFlight(c, t) {
  const u0 = P(t, 36.35, 37.2); if (u0 <= 0 || u0 >= 1) return;
  const u = ease('power2.inOut')(u0);
  // star-dust trail
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let k = 1; k <= 18; k++) {
    const uu = ease('power2.inOut')(clamp(u0 - k * 0.018)); if (uu <= 0) break;
    const [x, y] = planeAt(uu), a = (1 - k / 18) * 0.9;
    c.fillStyle = `rgba(255,214,120,${a})`; c.beginPath(); c.arc(x, y, 3.2 * (1 - k / 22), 0, TAU); c.fill();
    if (k % 4 === 0) sparkle(c, x + Math.sin(k * 3 + t * 9) * 8, y + Math.cos(k * 2) * 8, 9 * a, '#FFF3C4', a);
  }
  c.restore();
  const [x, y] = planeAt(u), [x2, y2] = planeAt(Math.min(1, u + 0.01));
  const k = 1.5 + Math.sin(u0 * Math.PI) * 1.0 - u0 * 0.6;
  drawPlane(c, x, y, Math.atan2(y2 - y, x2 - x), k);
}
function drawLandingBurst(c, t) {
  const u = P(t, 37.15, 37.85); if (u <= 0 || u >= 1) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const uk = clamp(u * 1.3 - i * 0.15); if (uk <= 0 || uk >= 1) continue;
    c.strokeStyle = `rgba(255,214,120,${(1 - uk) * 0.9})`; c.lineWidth = 3 * (1 - uk) + 0.8;
    c.beginPath(); c.arc(540, CTA.top, 34 + uk * 110, 0, TAU); c.stroke();
  }
  c.restore();
}
// gold ribbon "button" (same family as the card title banners)
function drawCtaButton(c, t, x, y, label) {
  const pop = ease('back.out(1.8)')(P(t, 37.45, 37.85)); if (pop <= 0) return;
  const pulse = t > 38 ? 1 + 0.028 * Math.max(0, Math.sin((t - 38) * 3.6)) ** 2 : 1;
  const w = 470, h = 70;
  c.save(); c.translate(x, y); c.scale(pop * pulse, pop * pulse);
  // tails
  for (const s of [-1, 1]) {
    const tail = new Path2D();
    tail.moveTo(s * (w / 2 - 14), -h * 0.28); tail.lineTo(s * (w / 2 + 46), -h * 0.28); tail.lineTo(s * (w / 2 + 26), h * 0.1); tail.lineTo(s * (w / 2 + 46), h * 0.48); tail.lineTo(s * (w / 2 - 14), h * 0.48); tail.closePath();
    c.fillStyle = lin(c, 0, -h / 2, 0, h / 2, [[0, '#C99A32'], [1, '#7a5a1a']]); c.fill(tail);
    c.strokeStyle = '#3a2408'; c.lineWidth = 1.5; c.stroke(tail);
  }
  const body = new Path2D();
  body.moveTo(-w / 2, -h / 2); body.quadraticCurveTo(0, -h / 2 - 10, w / 2, -h / 2); body.lineTo(w / 2, h / 2); body.quadraticCurveTo(0, h / 2 - 10, -w / 2, h / 2); body.closePath();
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
  c.fillStyle = lin(c, 0, -h / 2, 0, h / 2, [[0, '#FFF6DC'], [0.45, '#F1DDA8'], [1, '#CFAE68']]); c.fill(body);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = foilGradient(c, -w / 2, -h / 2, w / 2, h / 2); c.lineWidth = 3.5; c.stroke(body);
  c.strokeStyle = '#3a2408'; c.lineWidth = 1.2; c.stroke(body);
  c.strokeStyle = 'rgba(120,85,25,0.7)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-w / 2 + 12, -h / 2 + 7); c.quadraticCurveTo(0, -h / 2 - 2, w / 2 - 12, -h / 2 + 7); c.stroke();
  c.beginPath(); c.moveTo(-w / 2 + 12, h / 2 - 7); c.quadraticCurveTo(0, h / 2 - 16, w / 2 - 12, h / 2 - 7); c.stroke();
  // label + plane icon (icon on the right: it leads in RTL)
  c.font = '700 36px Cairo'; c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
  const tw = c.measureText(label).width, total = tw + 54;
  c.fillStyle = '#2b1a0c'; c.fillText(label, total / 2 - 54, -1);
  drawPlane(c, total / 2 - 20, -3, -0.25, 0.85);
  // foil glint sweep across the ribbon
  const g = ((t - 37.6) % 2.2) / 0.9;
  if (g > 0 && g < 1) {
    c.save(); c.clip(body); c.globalCompositeOperation = 'lighter';
    const gx = lerp(-w * 0.7, w * 0.7, g);
    c.fillStyle = lin(c, gx - 60, -h, gx + 60, h, [[0, 'rgba(255,240,190,0)'], [0.5, 'rgba(255,250,225,0.65)'], [1, 'rgba(255,240,190,0)']]);
    c.fillRect(-w, -h, w * 2, h * 2); c.restore();
  }
  for (const s of [-1, 1]) sparkle(c, s * (w / 2 + 10), -h / 2 - 4, 9 + 3 * Math.sin(t * 4 + s), '#FFF3C4', 0.9);
  c.restore();
}
// a hand emerging from a cloud, pointing down to the bio
function drawBioHand(c, t) {
  if (t < 37.9) return;
  const bob = t > 38.5 ? Math.sin((t - 38.5) * 3.4) * 7 : 0;
  const x = 540, y = CTA.bottom + 36;
  INK.g = c; INK.p = tw(t, 37.9, 38.5, 'power1.inOut'); INK.c = tw(t, 38.15, 38.75, 'power2.out'); INK.lw = 1.3;
  c.save(); c.translate(x, y); c.scale(1.35, 1.35);
  c.save(); c.translate(0, bob);
  const cuff = pb().M(-15, 2).L(15, 2).L(14, 26).L(-14, 26).Z();
  ink(cuff, 0.1, lin(c, -15, 0, 15, 0, [[0, '#D9CBA4'], [0.5, '#F6ECD3'], [1, '#C6B58B']]), 1.6);
  line(pb().M(-14, 20).L(14, 20), 0.15, 1.4, '#8a6a22');
  const palm = pb().M(-14, 26).Q(-17, 46, -6, 52).L(7, 52).Q(16, 46, 14, 26).Z();
  ink(palm, 0.2, '#EFCBA5', 1.6);
  for (let i = 0; i < 3; i++) line(pb().M(-11 + i * 7, 44).Q(-9 + i * 7, 50, -6 + i * 7, 48), 0.3, 1, OUT);
  const finger = pb().M(-3, 50).L(-3, 80).Q(1, 86, 5, 80).L(5, 50);
  ink(finger, 0.35, '#EFCBA5', 1.6);
  line(pb().M(-2, 66).L(4, 66), 0.4, 0.8, OUT);
  c.restore();
  const cl = cloud(0, 0, 170, 34, 13, t);
  ink(cl, 0, lin(c, 0, -34, 0, 20, [[0, '#FFFDF6'], [1, '#DCCFB2']]), 1.6, '#6a5a3a');
  hatch(cl, 0.1, 0, 4.5, 0.6, '#8a7a5a', 0.3);
  // gold chevrons flowing down toward the bio
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 1.4 + i / 3) % 1), a = Math.sin(ph * Math.PI) * fillU(0.5);
    const yy = 92 + bob + ph * 26;
    c.strokeStyle = `rgba(232,194,90,${a})`; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-11, yy); c.lineTo(1, yy + 9); c.lineTo(13, yy); c.stroke();
  }
  sparkle(c, 1, 84 + bob, 10 * fillU(0.5) * (0.6 + 0.4 * Math.sin(t * 6)), '#FFF3C4');
  c.restore();
  INK.p = 1; INK.c = 1; INK.lw = 1;
}

// ----------------------------------------------------------------- frame entry point
function renderFrame(t) {
  const st = cardStates(t);
  // faces
  if (st.inv.vis) renderFace(FACES.inv, artInvestor, t, investorState(t));
  if (st.greed.vis && t > 5.4) renderFaceGold(FACES.greed, artGreed, t, greedState(t));
  if (st.fear.vis && t > 14.2) renderFaceGold(FACES.fear, artFear, t, fearState(t));
  if (st.plan.vis && t > 24.05) renderFace(FACES.plan, artPlan, t, planState(t));
  drawBack(BACK.g, t, win(t, 1.25, 1.5, 1.7, 2.1) + (t > 23.55 && t < 24.2 ? 0.5 : 0), glintAt(t, 0.8));
  const c = CTX;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const ir = irisR(t);
  if (ir && ir.phase >= 1) {
    c.fillStyle = '#020208'; c.fillRect(0, 0, W, H);
    if (ir.phase === 2) {
      c.save(); c.beginPath(); c.arc(540, 700, ir.r, 0, TAU); c.clip(); drawEndCard(c, t); c.restore();
      drawIrisRim(c, 540, 700, ir.r);
    }
  } else {
    const cam = camera(t);
    // curtain switch: scene 2 camera until the drape covers the frame
    let camUse = cam;
    if (t >= 13.45 && t < 13.9) camUse = { x: 250, y: 0, z: 1.11 };
    if (t >= 13.9 && t < 14.4) camUse = camScene3(t);
    const rs = ringState(t, camScene3(t), st);
    if (rs && rs.ex > 0) {
      // inside the expanding radar ring: scene 4 view; outside: scene 3
      drawWorld(c, t, camScene3(t), st);
      BUFC.setTransform(1, 0, 0, 1, 0, 0); drawWorld(BUFC, t, camScene4(t), st);
      c.save(); c.beginPath(); c.arc(rs.x, rs.y, rs.R, 0, TAU); c.clip(); c.drawImage(BUF, 0, 0); c.restore();
      drawRing(c, t, rs);
    } else {
      drawWorld(c, t, t >= 22.7 && t < 23.45 ? camScene3(t) : camUse, st);
      if (rs) drawRing(c, t, rs);
    }
    drawCurtain(c, t);
    if (ir) {
      const pc = toScreen(cam, st.plan.x, st.plan.y);
      c.save(); c.fillStyle = '#020208'; c.beginPath(); c.rect(0, 0, W, H); c.arc(pc[0], pc[1], ir.r, 0, TAU, true); c.fill('evenodd'); c.restore();
      drawIrisRim(c, pc[0], pc[1], ir.r);
    }
  }
  drawCartouche(c, t);
  if (t > 36) { drawPlaneFlight(c, t); drawLandingBurst(c, t); drawBioHand(c, t); }
  // film grain
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.07;
  const R = rng(Math.floor(t * 30) + 1); c.drawImage(TEX.film, -R() * 60, -R() * 60, W + 120, H + 120); c.restore();
}
window.renderFrame = renderFrame;
