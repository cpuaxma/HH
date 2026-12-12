// Card 1 — GREED: theatrical crowned figure in crimson & gold (Emperor / Devil nod)
const GREED_COINS = (() => { const R = rng(21), o = []; for (let i = 0; i < 16; i++) o.push([R() * AW, R(), 5 + R() * 5, R() * TAU, 0.6 + R() * 0.8]); return o; })();
const GREED_POPPIES = (() => { const R = rng(33), o = []; for (let i = 0; i < 22; i++) o.push([R() * AW, 470 + R() * 100, 0.55 + R() * 0.5, R() * 10]); return o.sort((a, b) => a[1] - b[1]); })();
const GREED_STARS = genStars(41, 10, AW, 160, 1.5, 4);
const GREED_HEAD = [236, 176];

function artGreed(g, t, S) {
  INK.g = g;
  const drift = Math.sin(t * 0.31 + 1) * 5;
  const tf = S.freezeT !== undefined ? Math.min(t, S.freezeT) : t;
  // sky: crimson to burnt orange to amber
  const sky = pb(); sky.p.rect(-30, -30, AW + 60, AH + 60);
  wash(sky, 0, lin(g, 0, 0, 0, 420, [[0, '#5E0718'], [0.35, '#A3122A'], [0.65, '#D9541E'], [1, '#FFB000']]));
  hatch(pb().M(0, 0).L(AW, 0).L(AW, 200).L(0, 200).Z(), 0.02, 0, 5, 0.5, '#2a0208', 0.25);
  twinkleStars(g, GREED_STARS, tf, 0.05, 'rgba(255,220,170,0.95)');
  // rising sun (the coin becomes this sun)
  if (S.sun > 0) {
    const sp = INK.p, sc = INK.c; INK.p = 1; INK.c = 1;
    const su = S.sun, sx = 92 - drift * 0.3, sy = 362 - su * 18, sr = lerp(11, 58, ease('back.out(1.6)')(su));
    g.save();
    wash(pb().circle(sx, sy, sr * 3), 0, rad(g, sx, sy, sr * 0.5, sr * 3, [[0, `rgba(255,214,110,${0.85 * su})`], [1, 'rgba(255,140,40,0)']]), 1, 'lighter');
    if (su > 0.25) { g.globalAlpha = clamp((su - 0.25) * 2); sunRays(g, sx, sy, sr, tf, 0, { n: 24, len: sr * 0.9, ray: '#FFC22E', wavy: '#FFE08A', spin: 0.12 }); g.globalAlpha = 1; }
    ink(pb().circle(sx, sy, sr), 0, foilGradient(g, sx - sr, sy - sr, sx + sr, sy + sr), 1.6, '#6b3a08');
    line(pb().circle(sx, sy, sr * 0.78), 0.02, 0.8, '#8a5a12');
    if (fillU(0) > 0) { g.globalAlpha = fillU(0) * su; g.fillStyle = 'rgba(120,70,10,0.7)'; g.fill(starPath(sx, sy, sr * 0.5, sr * 0.2, 8).p); g.globalAlpha = 1; }
    g.restore(); INK.p = sp; INK.c = sc;
  }
  // hills
  g.save(); g.translate(-drift * 0.6, 0);
  const hills = pb().M(-30, 600).L(-30, 400).Q(60, 372, 140, 396).Q(230, 420, 300, 388).Q(360, 366, 430, 392).L(430, 600).Z();
  ink(hills, 0.12, lin(g, 0, 370, 0, 520, [[0, '#9C3A1E'], [1, '#5A1410']]), 1.4, '#2a0606');
  hatch(hills, 0.14, -0.6, 4, 0.5, '#2a0606', 0.35);
  g.restore();
  // poppy garden, back rows
  g.save(); g.translate(-drift, 0);
  GREED_POPPIES.slice(0, 10).forEach((p, i) => poppy(g, p[0], p[1] - 40, p[2] * 0.8, tf, 0.15 + i * 0.01, p[3]));
  g.restore();
  // figure
  greedFigure(g, t, tf, S);
  // poppy garden, front rows
  g.save(); g.translate(-drift * 1.4, 0);
  GREED_POPPIES.slice(10).forEach((p, i) => poppy(g, p[0], p[1], p[2], tf, 0.6 + i * 0.01, p[3]));
  g.restore();
  // coins falling like petals
  if (S.coins > 0) for (const [x, ph, r, sp, v] of GREED_COINS) {
    const y = ((ph * 700 + tf * 55 * v) % 700) - 60;
    const xx = x + Math.sin(tf * 1.6 + sp) * 18;
    coin(g, xx, y, r, tf * 3 * v + sp, 0.5, S.coins);
  }
}

function greedFigure(g, t, tf, S) {
  const lean = S.lean || 0, b = Math.sin(tf * 1.5) * 1.4;
  const wv = (i) => Math.sin(tf * 2.3 + i * 0.8) * 6 + Math.sin(tf * 3.7 + i * 1.9) * 2.5;
  g.save();
  g.translate(250, 560); g.rotate(-lean * 0.16); g.translate(-250, -560);
  // coin-embroidered cloak billowing right
  const cloak = pb().smooth([[196, 222 + b], [150, 300], [128, 420], [118, 580], [250, 600], [380 + wv(1), 590], [392 + wv(2), 470], [372 + wv(3), 360], [344 + wv(4), 280], [300, 224 + b], [250, 206]], true);
  ink(cloak, 0.2, lin(g, 120, 0, 400, 0, [[0, '#5A0A18'], [0.4, '#8B0F24'], [0.8, '#6E0A1C'], [1, '#4A0612']]), 2);
  hatch(cloak, 0.22, 1.1, 3.6, 0.55, '#24020a', 0.35);
  // embroidered coins on the cloak (glinting)
  const R = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = 140 + R() * 240, y = 250 + R() * 320, ph = R() * 10;
    const cx = x + (x > 300 ? wv(i) * 0.4 : 0);
    ink(pb().circle(cx, y, 5), 0.25 + i * 0.004, foilGradient(g, cx - 5, y - 5, cx + 5, y + 5), 0.8, '#3a0a08');
    const gl = Math.max(0, Math.sin(tf * 2.5 + ph)) ** 12;
    sparkle(g, cx + 2, y - 2, 9 * gl * fillU(0.3), 'rgba(255,250,220,1)');
  }
  // gold trim on cloak edge
  line(pb().smooth([[300, 224 + b], [344 + wv(4), 280], [372 + wv(3), 360], [392 + wv(2), 470], [380 + wv(1), 590]]), 0.26, 3.2, GOLD);
  // robe
  const robe = pb().M(204, 226 + b).Q(236, 214 + b, 278, 224 + b).Q(296, 300, 300, 380).Q(312, 480, 326, 580).L(176, 580).Q(186, 480, 192, 380).Q(190, 300, 204, 226 + b).Z();
  ink(robe, 0.3, lin(g, 180, 0, 320, 0, [[0, '#8A0A1E'], [0.35, '#C8102E'], [0.6, '#E33A4E'], [1, '#9A0C22']]), 2);
  hatch(pb().M(278, 224).Q(296, 300, 300, 380).Q(312, 480, 326, 580).L(290, 580).Q(282, 450, 274, 300).Z(), 0.32, 1.25, 3, 0.55, '#3a0410', 0.45);
  for (const [x0, x1] of [[214, 198], [238, 236], [260, 270]]) line(pb().M(x0, 330).Q((x0 + x1) / 2 + wv(x0) * 0.3, 450, x1, 580), 0.33, 1, '#5a0614');
  // gold front panel with coin embroidery
  const panel = pb().M(232, 226 + b).L(246, 226 + b).Q(252, 400, 262, 580).L(222, 580).Q(228, 400, 232, 226 + b).Z();
  ink(panel, 0.34, foilGradient(g, 220, 220, 264, 580), 1.2, '#4a2a06');
  for (let y = 260; y < 570; y += 24) ink(pb().circle(lerp(239, 242, (y - 250) / 330), y, 4), 0.36, '#C8102E', 0.8, '#4a2a06');
  // belt with gem
  const belt = pb().M(196, 318).Q(240, 328, 292, 316).L(293, 330).Q(240, 342, 195, 332).Z();
  ink(belt, 0.37, foilGradient(g, 196, 316, 292, 332), 1.2, '#4a2a06');
  ink(pb().ellipse(240, 329, 6, 7), 0.38, '#2E7D5A', 1, '#1a2a1a');
  // right arm holding a golden chalice overflowing with coins
  const armR = limb([[280, 236 + b], [304, 280], [318, 318]], 26, 18);
  ink(armR, 0.4, lin(g, 280, 0, 330, 0, [[0, '#C8102E'], [1, '#7D0A1C']]), 1.8);
  line(pb().M(306, 300).Q(316, 310, 330, 312), 0.42, 3, GOLD);
  const cup = pb().M(306, 286).Q(310, 314, 330, 318).Q(350, 314, 354, 286).Z();
  ink(cup, 0.44, foilGradient(g, 306, 286, 354, 318), 1.4, '#4a2a06');
  ink(pb().M(326, 318).L(334, 318).L(336, 340).L(324, 340).Z(), 0.45, foilGradient(g, 322, 318, 338, 340), 1.2, '#4a2a06');
  ink(pb().ellipse(330, 342, 14, 4), 0.46, '#B8892A', 1.2, '#4a2a06');
  for (let i = 0; i < 5; i++) { const a = i * 1.3; coin(g, 316 + i * 7, 282 - Math.abs(Math.sin(a)) * 6, 5, tf * 1.2 + a, 0.47); }
  ink(pb().ellipse(318, 322, 9, 8), 0.43, '#EBC3A0', 1.2);
  // left arm raised to the mouth in a whisper, rings on fingers
  const wh = S.whisper || 0;
  const hand = [lerp(212, 200, wh), lerp(246, 192, wh)];
  const armL = limb([[206, 236 + b], [lerp(178, 182, wh), lerp(290, 250, wh)], [hand[0] + 6, hand[1] + 12]], 26, 16);
  ink(armL, 0.48, lin(g, 170, 0, 220, 0, [[0, '#7D0A1C'], [1, '#C8102E']]), 1.8);
  line(pb().M(hand[0] - 6, hand[1] + 14).Q(hand[0] + 6, hand[1] + 20, hand[0] + 18, hand[1] + 12), 0.49, 3, GOLD);
  greedHead(g, tf, S);
  // hand drawn in front of face
  const hp = pb().M(hand[0] - 8, hand[1] + 10).Q(hand[0] - 14, hand[1] - 6, hand[0] - 6, hand[1] - 16).Q(hand[0] + 2, hand[1] - 22, hand[0] + 10, hand[1] - 14).Q(hand[0] + 16, hand[1] - 2, hand[0] + 12, hand[1] + 10).Z();
  ink(hp, 0.62, '#EBC3A0', 1.3);
  for (let k = 0; k < 3; k++) {
    const fy = hand[1] - 12 + k * 7;
    line(pb().M(hand[0] - 8, fy).L(hand[0] + 4, fy - 1), 0.63, 0.8);
    ink(pb().M(hand[0] - 7 + k, fy + 1.5).L(hand[0] - 2 + k, fy + 1).L(hand[0] - 2 + k, fy + 3.5).L(hand[0] - 7 + k, fy + 4).Z(), 0.64, GOLD, 0.6, '#4a2a06');
  }
  ink(pb().circle(hand[0] - 5, hand[1] - 3, 2.2), 0.65, '#C8102E', 0.6);
  g.restore();
}

function greedHead(g, tf, S) {
  const [hx, hy] = GREED_HEAD;
  const tilt = (S.lean || 0) * -0.1;
  g.save(); g.translate(hx, hy + 30); g.rotate(tilt); g.translate(-hx, -hy - 30);
  // collar of gold
  const col = pb().M(204, 222).Q(240, 246, 280, 222).L(284, 234).Q(240, 262, 200, 234).Z();
  ink(col, 0.5, foilGradient(g, 200, 222, 284, 258), 1.3, '#4a2a06');
  // neck
  ink(pb().M(229, 200).L(245, 200).L(247, 226).Q(237, 232, 227, 226).Z(), 0.51, '#E4B48E', 1.2);
  // ears
  ink(pb().ellipse(hx - 22, hy + 2, 4.5, 9), 0.52, '#E4B48E', 1.2); ink(pb().ellipse(hx + 22, hy + 2, 4.5, 9), 0.52, '#E4B48E', 1.2);
  // long face
  const face = pb().M(hx - 21, hy - 12).Q(hx - 21, hy - 32, hx, hy - 32).Q(hx + 21, hy - 32, hx + 21, hy - 12).Q(hx + 20, hy + 18, hx + 8, hy + 30).Q(hx, hy + 36, hx - 8, hy + 30).Q(hx - 20, hy + 18, hx - 21, hy - 12).Z();
  ink(face, 0.53, rad(g, hx - 4, hy - 8, 4, 36, [[0, '#F5D2B0'], [1, '#D9A27C']]), 1.8);
  hatch(pb().M(hx + 10, hy - 20).Q(hx + 22, hy, hx + 8, hy + 30).Q(hx + 16, hy, hx + 10, hy - 20).Z(), 0.54, 1.2, 2.2, 0.5, '#6a3018', 0.5);
  wash(pb().ellipse(hx - 11, hy + 8, 5, 3), 0.55, 'rgba(220,90,80,0.35)');
  // sly half-lidded eyes looking toward the investor (left)
  const bl = blinkAmt(tf, 1.1, 3.7);
  eye(g, hx - 9, hy - 4, 12, 5.5, 0.56, { lid: Math.max(0.42, bl), look: -0.8, iris: '#7a3a0a', lidW: 2.6 });
  eye(g, hx + 9, hy - 4, 12, 5.5, 0.56, { lid: Math.max(0.42, bl), look: -0.8, iris: '#7a3a0a', lidW: 2.6 });
  // arched brows
  line(pb().M(hx - 16, hy - 9).Q(hx - 10, hy - 18, hx - 3, hy - 12), 0.57, 2, '#4a1a08');
  line(pb().M(hx + 3, hy - 12).Q(hx + 11, hy - 20, hx + 17, hy - 13), 0.57, 2, '#4a1a08');
  line(pb().M(hx, hy - 3).Q(hx - 4, hy + 8, hx - 2, hy + 11).Q(hx + 2, hy + 12, hx + 4, hy + 10), 0.58, 1.1);
  // moustache & pointed beard
  const mw = Math.sin(tf * 2) * 0.8;
  const mus = pb().M(hx, hy + 14).Q(hx - 10, hy + 12, hx - 18, hy + 18 + mw).Q(hx - 10, hy + 16, hx, hy + 17).Q(hx + 10, hy + 16, hx + 18, hy + 16 - mw).Q(hx + 10, hy + 11, hx, hy + 14).Z();
  ink(mus, 0.59, '#6A2A12', 1);
  const beard = pb().M(hx - 8, hy + 26).Q(hx, hy + 32, hx + 8, hy + 26).Q(hx + 4, hy + 40, hx + 1, hy + 50 + mw).Q(hx - 4, hy + 40, hx - 8, hy + 26).Z();
  ink(beard, 0.59, '#6A2A12', 1);
  // sly smirk (one corner up)
  const sm = 2 + (S.smirk || 0) * 3;
  line(pb().M(hx - 7, hy + 21).Q(hx + 1, hy + 23, hx + 8, hy + 19 - sm), 0.6, 1.5, '#5a1a10');
  line(pb().M(hx + 7, hy + 18 - sm).Q(hx + 10, hy + 17 - sm, hx + 10, hy + 15 - sm), 0.6, 1.1, '#5a1a10');
  // hair at the sides
  ink(pb().M(hx - 21, hy - 12).Q(hx - 30, hy + 4, hx - 22, hy + 18).Q(hx - 20, hy, hx - 17, hy - 14).Z(), 0.6, '#6A2A12', 1);
  ink(pb().M(hx + 21, hy - 12).Q(hx + 30, hy + 4, hx + 22, hy + 18).Q(hx + 20, hy, hx + 17, hy - 14).Z(), 0.6, '#6A2A12', 1);
  // crown of gold leaves
  const band = pb().M(hx - 24, hy - 22).Q(hx, hy - 30, hx + 24, hy - 22).L(hx + 24, hy - 15).Q(hx, hy - 23, hx - 24, hy - 15).Z();
  ink(band, 0.61, foilGradient(g, hx - 24, hy - 30, hx + 24, hy - 15), 1.2, '#4a2a06');
  for (let i = -3; i <= 3; i++) {
    const bx = hx + i * 7.5, by = hy - 26 + Math.abs(i) * 1.2, len = 22 - Math.abs(i) * 2;
    const lf = leafShape(bx, by, len, -Math.PI / 2 + i * 0.16 + Math.sin(tf * 2 + i) * 0.03, 0.38);
    ink(lf, 0.62 + Math.abs(i) * 0.01, foilGradient(g, bx - 6, by - len, bx + 6, by), 1, '#4a2a06');
    line(pb().M(bx, by).L(bx + Math.cos(-Math.PI / 2 + i * 0.16) * len * 0.8, by + Math.sin(-Math.PI / 2 + i * 0.16) * len * 0.8), 0.64, 0.5, '#6a4a10');
  }
  ink(pb().ellipse(hx, hy - 24, 3.5, 3), 0.65, '#C8102E', 0.6);
  const glint = Math.max(0, Math.sin(tf * 1.9)) ** 10;
  sparkle(g, hx + 10, hy - 40, 12 * glint * fillU(0.6), '#fffbe0');
  g.restore();
}
