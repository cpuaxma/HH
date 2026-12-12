// Card 2 — FEAR: gaunt hooded figure in cobalt & teal beneath the moon (Moon / Tower nod)
const FEAR_STARS = genStars(77, 22, AW, 300, 1.5, 4.5);
const FEAR_PLANTS = (() => { const R = rng(91), o = []; for (let i = 0; i < 16; i++) o.push([R() * AW, 480 + R() * 90, 0.6 + R() * 0.5, R() * 10, R() < 0.55 ? 'iris' : 'thistle']); return o.sort((a, b) => a[1] - b[1]); })();
const FEAR_HEAD = [168, 206];
const FEAR_MOON = [196, 96, 50];

function artFear(g, t, S) {
  INK.g = g;
  const drift = Math.sin(t * 0.29 + 2) * 5;
  const tf = S.freezeT !== undefined ? Math.min(t, S.freezeT) : t;
  const sky = pb(); sky.p.rect(-30, -30, AW + 60, AH + 60);
  wash(sky, 0, lin(g, 0, 0, 0, AH, [[0, '#040C2E'], [0.4, '#0B3D91'], [0.75, '#156B7A'], [1, '#0A2D4A']]));
  hatch(pb().M(0, 0).L(AW, 0).L(AW, 260).L(0, 260).Z(), 0.02, 0.05, 5, 0.5, '#000814', 0.4);
  twinkleStars(g, FEAR_STARS, tf, 0.04, 'rgba(210,240,255,0.95)');
  // the moon with shifting phase and Rider-Waite style rays & falling dew
  const [mx, my, mr] = FEAR_MOON;
  if (!S.moonGone) {
    g.save(); g.translate(-drift * 0.25, 0);
    wash(pb().circle(mx, my, mr * 2.6), 0.04, rad(g, mx, my, mr * 0.6, mr * 2.6, [[0, 'rgba(150,220,255,0.55)'], [1, 'rgba(90,192,235,0)']]), 1, 'lighter');
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU + tf * 0.05, L = i % 2 ? 14 : 26, r0 = mr * 1.12;
      line(pb().M(mx + Math.cos(a) * r0, my + Math.sin(a) * r0).L(mx + Math.cos(a) * (r0 + L), my + Math.sin(a) * (r0 + L)), 0.05 + i * 0.002, i % 2 ? 1 : 1.8, '#9FD8F0', 0.85);
    }
    ink(pb().circle(mx, my, mr), 0.05, rad(g, mx - 12, my - 12, 4, mr, [[0, '#F4FBFF'], [1, '#B7D7EA']]), 1.6, '#1a3a5a');
    // phase shadow
    const ph = S.phase ?? (0.5 + 0.5 * Math.sin(tf * 0.5));
    if (fillU(0.06) > 0) {
      g.save(); g.beginPath(); g.arc(mx, my, mr - 0.5, 0, TAU); g.clip();
      g.globalAlpha = 0.82 * fillU(0.06); g.fillStyle = '#0E2B66';
      g.beginPath(); g.arc(mx + lerp(-mr * 2.05, -mr * 0.45, ph), my, mr * 1.02, 0, TAU); g.fill(); g.restore();
    }
    // sleeping profile face on the moon
    line(pb().M(mx + 8, my - 22).Q(mx + 22, my - 6, mx + 14, my + 4).Q(mx + 22, my + 12, mx + 10, my + 26), 0.08, 1.2, '#4a6a8a');
    line(pb().arc(mx + 4, my - 6, 5, 0.3, Math.PI - 0.3), 0.08, 1.2, '#4a6a8a');
    // dew drops (yods)
    for (let i = 0; i < 6; i++) {
      const u = ((tf * 0.35 + i / 6) % 1), x = mx - 50 + i * 20, y = my + mr + 20 + u * 140;
      const d = pb().M(x, y - 6).Q(x + 4, y, x, y + 3).Q(x - 4, y, x, y - 6).Z();
      ink(d, 0.1, '#5BC0EB', 0.6, '#1a4a6a', 1 - u);
    }
    g.restore();
  }
  // the tower on its rock (struck)
  g.save(); g.translate(-drift * 0.5, 0);
  const rock = pb().M(270, 430).Q(290, 360, 330, 352).Q(372, 360, 396, 420).L(396, 440).Z();
  ink(rock, 0.12, '#1C2F52', 1.3, '#020818');
  const tower = pb().M(304, 362).L(312, 200).L(350, 200).L(358, 362).Z();
  ink(tower, 0.13, lin(g, 300, 0, 360, 0, [[0, '#24406E'], [0.6, '#3A5E8E'], [1, '#1A2E54']]), 1.4, '#020818');
  hatch(tower, 0.15, 0.2, 3, 0.5, '#020818', 0.45);
  for (let y = 214; y < 360; y += 16) line(pb().M(308, y).L(354, y), 0.15, 0.6, '#0a1630', 0.6);
  const crown = pb().M(306, 202).L(304, 186).L(314, 192).L(322, 180).L(331, 192).L(340, 180).L(348, 192).L(358, 186).L(356, 202).Z();
  ink(crown, 0.16, foilGradient(g, 304, 180, 358, 202), 1.1, '#3a2a08');
  for (const [wx, wy] of [[322, 232], [338, 270], [324, 310]]) {
    const lit = 0.6 + 0.4 * Math.sin(tf * 5 + wx);
    ink(pb().M(wx - 4, wy + 8).L(wx - 4, wy).Q(wx, wy - 6, wx + 4, wy).L(wx + 4, wy + 8).Z(), 0.17, `rgba(140,230,255,${lit})`, 0.8, '#020818');
  }
  // lightning flicker
  const fl = Math.max(0, Math.sin(tf * 1.3 + 0.5)) ** 30 + (S.bolt || 0);
  if (fl > 0.05) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(fl);
    g.strokeStyle = '#DFF6FF'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(380, 0); g.lineTo(362, 60); g.lineTo(372, 70); g.lineTo(350, 130); g.lineTo(360, 136); g.lineTo(336, 196); g.stroke();
    g.fillStyle = 'rgba(120,200,255,0.18)'; g.fillRect(0, 0, AW, AH); g.restore();
  }
  g.restore();
  // misty ground
  g.save(); g.translate(-drift * 0.8, 0);
  const ground = pb().M(-30, 600).L(-30, 470).Q(80, 446, 200, 462).Q(320, 478, 430, 452).L(430, 600).Z();
  ink(ground, 0.18, lin(g, 0, 450, 0, 566, [[0, '#123A5C'], [1, '#061A30']]), 1.3, '#020818');
  hatch(ground, 0.2, -0.3, 4, 0.5, '#000814', 0.4);
  g.restore();
  const mist = pb(); mist.p.rect(-20, 420, AW + 40, 90);
  wash(mist, 0.2, lin(g, 0, 420, 0, 510, [[0, 'rgba(180,230,255,0)'], [0.5, `rgba(180,230,255,${0.25 + 0.08 * Math.sin(tf)})`], [1, 'rgba(180,230,255,0)']]));
  FEAR_PLANTS.slice(0, 7).forEach((p, i) => fearPlant(g, p, tf, 0.22 + i * 0.01, 0.8));
  fearFigure(g, t, tf, S);
  FEAR_PLANTS.slice(7).forEach((p, i) => fearPlant(g, p, tf, 0.6 + i * 0.01, 1));
}

function fearPlant(g, [x, y, s, sd, kind], t, o, k) {
  const sw = Math.sin(t * 1.4 + sd) * 0.1;
  s *= k;
  // sword leaves with frost
  for (const d of [-1, 1]) {
    const lf = pb().M(x, y + 30 * s).Q(x + d * 10 * s, y - 10 * s, x + d * 6 * s + sw * 40, y - 46 * s).Q(x + d * 2 * s, y - 10 * s, x, y + 30 * s).Z();
    ink(lf, o, '#2F6F6A', 0.8, '#06202a');
    line(pb().M(x + d * 3 * s, y + 10 * s).L(x + d * 5 * s + sw * 30, y - 34 * s), o + 0.02, 0.6, 'rgba(220,245,255,0.8)');
  }
  const top = [x + sw * 50, y - 52 * s];
  line(pb().M(x, y + 30 * s).Q(x + sw * 20, y - 10 * s, top[0], top[1]), o, 1.4, '#1d4a40');
  g.save(); g.translate(top[0], top[1]); g.rotate(sw);
  if (kind === 'iris') {
    for (const [a, c] of [[-0.9, '#5B4AB0'], [0.9, '#5B4AB0'], [0, '#7B6AD8']]) {
      const p = pb().M(0, 0).Q(Math.sin(a) * 22 * s - 6 * s, -Math.cos(a) * 18 * s, Math.sin(a) * 16 * s, -Math.cos(a) * 26 * s).Q(Math.sin(a) * 22 * s + 6 * s, -Math.cos(a) * 12 * s, 0, 0).Z();
      ink(p, o, c, 0.8, '#1a1040');
    }
    for (const a of [-2, 2]) {
      const p = pb().M(0, 0).Q(Math.sin(a) * 18 * s, 8 * s, Math.sin(a) * 20 * s, 16 * s).Q(Math.sin(a) * 6 * s, 10 * s, 0, 0).Z();
      ink(p, o, '#3D2F8A', 0.8, '#1a1040');
    }
    // frost rim
    line(pb().M(-8 * s, -14 * s).Q(0, -26 * s, 8 * s, -14 * s), o + 0.03, 0.7, 'rgba(225,250,255,0.9)');
    ink(pb().circle(0, -4 * s, 2.5 * s), o, '#FFD86A', 0);
  } else {
    const hd = pb().ellipse(0, 0, 9 * s, 8 * s);
    ink(hd, o, '#2E5E6A', 0.8, '#06202a');
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI;
      line(pb().M(Math.cos(a) * 6 * s, Math.sin(a) * 5 * s - 4 * s).L(Math.cos(a) * 14 * s, Math.sin(a) * 18 * s - 4 * s), o + 0.02, 1.4, '#8A5AC8');
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.3; line(pb().M(Math.cos(a) * 5 * s, Math.sin(a) * 5 * s).L(Math.cos(a) * 11 * s, Math.sin(a) * 9 * s), o + 0.03, 0.6, 'rgba(220,245,255,0.9)'); }
  }
  g.restore();
}

function frostFern(g, x, y, len, ang, o, depth = 2) {
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  line(pb().M(x, y).L(ex, ey), o, 0.6 + depth * 0.25, 'rgba(225,248,255,0.9)');
  if (depth <= 0) return;
  for (let k = 1; k <= 3; k++) {
    const u = k / 4, px = lerp(x, ex, u), py = lerp(y, ey, u);
    frostFern(g, px, py, len * 0.38, ang - 0.8, o, depth - 1);
    frostFern(g, px, py, len * 0.38, ang + 0.8, o, depth - 1);
  }
}

function fearFigure(g, t, tf, S) {
  const tr = S.tremble ?? 1;
  const jx = (Math.sin(tf * 41) * 0.8 + Math.sin(tf * 23) * 0.6) * tr, jy = Math.sin(tf * 37) * 0.5 * tr;
  const b = Math.sin(tf * 2.6) * 1.6; // quick shallow breath
  const wv = (i) => Math.sin(tf * 2.0 + i * 0.9) * 5 + Math.sin(tf * 3.3 + i * 1.7) * 2;
  g.save(); g.translate(jx, jy);
  // long robe with violet shadow and silver-blue rim light
  const robe = pb().smooth([[134, 232 + b], [112, 330], [96 + wv(1), 440], [80 + wv(2), 580], [260 + wv(3), 590], [246 + wv(4), 460], [226, 340], [204, 236 + b], [168, 224]], true);
  ink(robe, 0.3, lin(g, 80, 0, 260, 0, [[0, '#2A1E6A'], [0.3, '#0B3D91'], [0.7, '#14608A'], [1, '#0A2E6A']]), 2, '#020818');
  hatch(pb().M(112, 330).Q(100, 440, 80, 580).L(130, 580).Q(130, 440, 140, 330).Z(), 0.32, 1.2, 3, 0.55, '#120a3a', 0.5);
  for (const [x0, x1] of [[150, 128], [172, 170], [196, 214]]) line(pb().M(x0, 300).Q((x0 + x1) / 2 + wv(x0) * 0.5, 440, x1 + wv(x0), 585), 0.33, 1, '#041a40');
  line(pb().smooth([[204, 236 + b], [226, 340], [246 + wv(4), 460], [260 + wv(3), 590]]), 0.34, 2.4, '#9FD8F0', 0.85);
  // hood mantle (teal lining)
  const hood = pb().smooth([[168, 140], [204, 160], [214, 210], [216, 246 + b], [190, 262], [150, 262], [118, 246 + b], [122, 200], [138, 158]], true);
  ink(hood, 0.36, lin(g, 120, 140, 216, 260, [[0, '#0E2E78'], [0.5, '#0B3D91'], [1, '#1C5E9A']]), 2, '#020818');
  hatch(hood, 0.38, 0.9, 3, 0.5, '#020818', 0.4);
  // clutching arm (frost-patterned sleeve) across chest
  const armA = limb([[136, 250], [150, 300], [192, 296]], 24, 18);
  ink(armA, 0.4, lin(g, 130, 0, 200, 0, [[0, '#0B3D91'], [1, '#1E7A8A']]), 1.6, '#020818');
  frostFern(g, 146, 270, 24, 1.1, 0.42); frostFern(g, 160, 298, 22, 0.1, 0.43);
  ink(pb().ellipse(196, 294, 8, 7), 0.44, '#DDE6EE', 1.2, '#1a2a3a');
  for (let k = 0; k < 3; k++) line(pb().M(194 + k * 3, 288).Q(200 + k * 3, 294, 196 + k * 3, 302), 0.45, 0.7, '#4a5a6a');
  // hood inner shadow + gaunt face
  const [hx, hy] = FEAR_HEAD;
  const inner = pb().M(hx - 26, hy + 30).Q(hx - 32, hy - 16, hx, hy - 40).Q(hx + 32, hy - 16, hx + 26, hy + 30).Q(hx, hy + 46, hx - 26, hy + 30).Z();
  ink(inner, 0.46, rad(g, hx, hy, 10, 46, [[0, '#0A1A3A'], [1, '#050B20']]), 1.4, '#020818');
  const face = pb().M(hx - 17, hy - 8).Q(hx - 17, hy - 28, hx, hy - 28).Q(hx + 17, hy - 28, hx + 17, hy - 8).Q(hx + 15, hy + 16, hx + 6, hy + 28).Q(hx, hy + 32, hx - 6, hy + 28).Q(hx - 15, hy + 16, hx - 17, hy - 8).Z();
  ink(face, 0.48, rad(g, hx + 4, hy - 8, 4, 34, [[0, '#EEF4F8'], [1, '#B5C4D2']]), 1.7, '#1a2a3a');
  // hollow cheeks & cyan rim light on the face
  wash(pb().ellipse(hx - 10, hy + 10, 5, 8), 0.5, 'rgba(70,90,140,0.35)'); wash(pb().ellipse(hx + 10, hy + 10, 5, 8), 0.5, 'rgba(70,90,140,0.35)');
  line(pb().M(hx + 16, hy - 12).Q(hx + 15, hy + 14, hx + 6, hy + 27), 0.5, 1.4, '#9FE4FF', 0.8);
  // wide worried eyes
  const bl = blinkAmt(tf, 0.7, 2.6);
  eye(g, hx - 7.5, hy - 4, 11, 8, 0.52, { lid: bl * 0.9, look: 0.6, lookY: -0.2, iris: '#3A7FA8', irisScale: 0.42, pupil: 0.4 });
  eye(g, hx + 7.5, hy - 4, 11, 8, 0.52, { lid: bl * 0.9, look: 0.6, lookY: -0.2, iris: '#3A7FA8', irisScale: 0.42, pupil: 0.4 });
  // raised worried brows
  line(pb().M(hx - 15, hy - 12).Q(hx - 9, hy - 14, hx - 3, hy - 20), 0.54, 1.6, '#3a4a5a');
  line(pb().M(hx + 15, hy - 12).Q(hx + 9, hy - 14, hx + 3, hy - 20), 0.54, 1.6, '#3a4a5a');
  line(pb().M(hx - 4, hy - 17).Q(hx, hy - 16, hx + 4, hy - 17), 0.55, 0.6, '#5a6a7a');
  line(pb().M(hx + 1, hy - 1).Q(hx - 2, hy + 9, hx + 1, hy + 11).Q(hx + 3, hy + 12, hx + 5, hy + 10), 0.55, 1);
  // small open trembling mouth
  const mo = 2.5 + Math.sin(tf * 9) * 0.6 * tr;
  ink(pb().ellipse(hx + 2, hy + 19, 4, mo), 0.56, '#2a1a2a', 1, '#1a1020');
  // whispering hand raised to the right (toward the investor)
  const wh = S.whisper || 0;
  const hand = [lerp(196, 198, wh), lerp(300, 212, wh)];
  if (wh > 0.02) {
    const armB = limb([[206, 256], [218, lerp(300, 250, wh)], [hand[0] + 6, hand[1] + 10]], 20, 14);
    ink(armB, 0.57, lin(g, 196, 0, 226, 0, [[0, '#14608A'], [1, '#0B3D91']]), 1.6, '#020818');
    frostFern(g, 214, lerp(296, 262, wh), 18, -1.6, 0.58, 1);
    const hp = pb().M(hand[0] - 2, hand[1] + 10).Q(hand[0] - 6, hand[1] - 4, hand[0] + 2, hand[1] - 12).Q(hand[0] + 8, hand[1] - 16, hand[0] + 12, hand[1] - 8).Q(hand[0] + 14, hand[1] + 2, hand[0] + 8, hand[1] + 12).Z();
    ink(hp, 0.59, '#DDE6EE', 1.2, '#1a2a3a');
    for (let k = 0; k < 3; k++) line(pb().M(hand[0] + 1, hand[1] - 8 + k * 6).L(hand[0] + 10, hand[1] - 9 + k * 6), 0.6, 0.6, '#4a5a6a');
  }
  g.restore();
}
