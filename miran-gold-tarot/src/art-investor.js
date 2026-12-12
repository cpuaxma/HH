// Card 0 — THE INVESTOR: calm traveller at a cliff edge (nod to The Fool)
const INV_STARS = genStars(11, 9, 220, 150, 2, 4.5);
const CHART_PTS = [[226, 478], [254, 446], [276, 458], [296, 398], [316, 410], [330, 330], [348, 344], [356, 246], [370, 258], [378, 132]];
const CHART_CRASH = [null, null, null, null, null, [332, 372], [346, 430], [356, 482], [368, 520], [380, 552]];

function artInvestor(g, t, S) {
  INK.g = g;
  const drift = Math.sin(t * 0.33) * 5;
  // ---- sky
  const sky = pb(); sky.p.rect(-30, -30, AW + 60, AH + 60);
  wash(sky, 0, lin(g, 0, 0, 0, AH, [[0, '#E2A955'], [0.3, '#F0D392'], [0.58, '#F3E6C2'], [1, '#C4C89C']]));
  hatch(pb().M(0, 0).L(AW, 0).L(AW, 150).L(0, 150).Z(), 0.02, 0, 6, 0.5, '#9a6a24', 0.22);
  twinkleStars(g, INV_STARS, t, 0.1);
  // ---- sun with calm face
  g.save(); g.translate(-drift * 0.2, 0);
  const sx = 300, sy = 96, sr = 36;
  wash(pb().circle(sx, sy, 110), 0.05, rad(g, sx, sy, 10, 110, [[0, 'rgba(255,235,170,0.9)'], [1, 'rgba(255,220,140,0)']]));
  sunRays(g, sx, sy, sr, t, 0.06, { n: 20, len: 34 });
  ink(pb().circle(sx, sy, sr), 0.05, foilGradient(g, sx - sr, sy - sr, sx + sr, sy + sr), 1.6);
  line(pb().arc(sx - 12, sy - 2, 6, 0.2, Math.PI - 0.2), 0.12, 1.4); line(pb().arc(sx + 12, sy - 2, 6, 0.2, Math.PI - 0.2), 0.12, 1.4);
  line(pb().arc(sx, sy + 8, 9, 0.35, Math.PI - 0.35), 0.13, 1.4);
  g.restore();
  // ---- drifting clouds
  for (const [cx, cy, w, h, sd, sp] of [[70, 70, 110, 34, 3, 2.2], [220, 150, 90, 26, 5, 1.4]]) {
    const c = cloud(cx + t * sp - drift * 0.4, cy, w, h, sd, t);
    ink(c, 0.08, lin(g, 0, cy - h, 0, cy + h, [[0, '#FFF8EA'], [1, '#E5D3B0']]), 1.2, '#7b5a32');
    hatch(c, 0.1, 0, 4, 0.5, '#8a6a42', 0.25);
  }
  // ---- far mountains
  g.save(); g.translate(-drift * 0.5, 0);
  const far = polyPath([[-30, 420], [-30, 360], [30, 318], [62, 340], [110, 290], [150, 330], [190, 300], [240, 342], [290, 280], [340, 330], [420, 300], [420, 420]]);
  ink(far, 0.12, lin(g, 0, 280, 0, 420, [[0, '#A6A9C8'], [1, '#7D82A8']]), 1.2, '#3a3a5a');
  for (const [x, y] of [[110, 290], [290, 280], [30, 318]]) {
    const snow = polyPath([[x - 14, y + 16], [x, y], [x + 14, y + 16], [x + 6, y + 12], [x, y + 18], [x - 6, y + 12]]);
    ink(snow, 0.14, '#F7F5FF', 0.7, '#3a3a5a');
  }
  hatch(far, 0.15, 1.1, 4.5, 0.5, '#2b2d55', 0.25);
  g.restore();
  g.save(); g.translate(-drift * 0.9, 0);
  const mid = polyPath([[-30, 470], [-30, 400], [40, 372], [90, 398], [140, 360], [200, 404], [260, 370], [330, 398], [420, 366], [420, 470]]);
  ink(mid, 0.16, lin(g, 0, 360, 0, 470, [[0, '#8E9A5C'], [1, '#5E6A38']]), 1.3, '#2a2f14');
  hatch(mid, 0.18, -0.9, 4, 0.55, '#2a2f14', 0.3);
  g.restore();
  // valley mist
  const mist = pb(); mist.p.rect(-20, 410, AW + 40, 90);
  wash(mist, 0.2, lin(g, 0, 410, 0, 500, [[0, 'rgba(255,250,235,0)'], [0.5, 'rgba(255,250,235,0.75)'], [1, 'rgba(255,250,235,0.2)']]));
  // ---- cliff pinnacle
  const cliff = pb().smooth([[60, 590], [86, 520], [104, 478], [150, 466], [200, 462], [250, 466], [286, 474], [304, 512], [326, 590]], false).L(60, 590).Z();
  ink(cliff, 0.22, lin(g, 0, 460, 0, 566, [[0, '#BCA77F'], [0.5, '#97805A'], [1, '#6E5A3C']]), 1.8);
  hatch(cliff, 0.25, 1.25, 3.6, 0.6, '#3c2c18', 0.35);
  for (const c of [[[150, 470], [140, 500], [150, 530]], [[250, 470], [262, 505], [254, 540]], [[200, 480], [205, 520]]])
    line(pb().smooth(c), 0.26, 1, '#3c2c18');
  // grass tufts & white roses
  for (let i = 0; i < 9; i++) {
    const x = 104 + i * 22, y = 470 - Math.sin(i) * 2, sw = Math.sin(t * 2 + i) * 2.5;
    line(pb().M(x, y).Q(x - 2 + sw, y - 8, x - 4 + sw * 1.6, y - 13), 0.3, 1, '#4c6a22');
    line(pb().M(x + 3, y).Q(x + 4 + sw, y - 7, x + 7 + sw * 1.6, y - 11), 0.3, 1, '#4c6a22');
  }
  for (const [x, y] of [[118, 466], [276, 470]]) {
    const sw = Math.sin(t * 1.7 + x) * 1.5;
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + t * 0.2; ink(pb().circle(x + sw + Math.cos(a) * 3.2, y - 10 + Math.sin(a) * 3.2, 3), 0.32, '#FFFDF6', 0.6); }
    ink(pb().circle(x + sw, y - 10, 1.6), 0.33, '#E5B53A', 0);
  }
  // ---- the figure
  investorFigure(g, t, S);
  // ---- vine-chart (grows during GREED, withers during FEAR)
  vineChart(g, t, S);
  // ---- SELL button
  if (S.sell > 0) sellButton(g, t, S);
  if (S.reach > 0) investorReachArm(g, t, S);
}

function vineChart(g, t, S) {
  if (S.chart <= 0) return;
  const col = mixc('#E2B23A', '#6d5f45', S.wither);
  const dark = mixc('#6b4a0e', '#3b3428', S.wither);
  const pts = CHART_PTS.map((p, i) => {
    const c = CHART_CRASH[i];
    const sag = S.wither * 6 * Math.sin(i);
    if (!c) return [p[0], p[1] + sag];
    const u = tw(S.collapse, (i - 5) * 0.12, (i - 5) * 0.12 + 0.5, 'power3.in');
    return [lerp(p[0], c[0], u), lerp(p[1], c[1], u) + sag];
  });
  // faint chart grid
  g.save(); g.globalAlpha = 0.5 * clamp(S.chart * 3) * (1 - S.collapse * 0.5);
  g.strokeStyle = 'rgba(120,80,20,0.5)'; g.lineWidth = 0.8; g.setLineDash([2, 5]);
  for (let y = 140; y <= 460; y += 64) { g.beginPath(); g.moveTo(262, y); g.lineTo(384, y); g.stroke(); }
  for (let x = 270; x <= 384; x += 38) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 480); g.stroke(); }
  g.setLineDash([]); g.restore();
  const s = crSample(pts, 10);
  const n = Math.max(2, Math.floor(s.length * S.chart));
  const path = new Path2D(); path.moveTo(s[0][0], s[0][1]);
  for (let i = 1; i < n; i++) path.lineTo(s[i][0], s[i][1]);
  // curly tendrils along the vine
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = dark; g.lineWidth = 7; g.stroke(path);
  g.strokeStyle = col; g.lineWidth = 4.2; g.stroke(path);
  g.strokeStyle = `rgba(255,248,200,${0.7 * (1 - S.wither)})`; g.lineWidth = 1.2; g.stroke(path);
  g.restore();
  // leaves & chart nodes
  CHART_PTS.forEach((_, i) => {
    const idx = i * 10; if (idx >= n) return;
    const [x, y] = pts[i];
    const grow = clamp((n - idx) / 14);
    const fall = clamp(S.wither * 2.2 - i * 0.12);
    const sway = Math.sin(t * 2.2 + i) * 0.15;
    for (const sgn of [-1, 1]) {
      const fy = fall * (60 + i * 8), fx = fall * sgn * 14;
      const lf = leafShape(x + fx, y + fy, 16 * ease('back.out(2)')(grow), -Math.PI / 2 + sgn * 0.9 + sway + fall * sgn * 2, 0.45);
      g.save(); g.globalAlpha = 1 - fall * 0.6;
      g.fillStyle = mixc('#6e9a33', '#7a6340', S.wither); g.fill(lf.p);
      g.strokeStyle = '#2c3a12'; g.lineWidth = 0.9; g.stroke(lf.p); g.restore();
    }
    // curl tendril
    if (i % 2 === 1) {
      const cp = pb(); const r0 = 9 * grow;
      cp.M(x, y); for (let k = 1; k <= 12; k++) { const a = k * 0.55, r = r0 * (1 - k / 14); cp.L(x + 6 + Math.cos(a + t) * r, y - 6 + Math.sin(a + t) * r); }
      g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(cp.p);
    }
    // node bud
    g.fillStyle = col; g.strokeStyle = dark; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y, 4.6 * grow, 0, TAU); g.fill(); g.stroke();
  });
  // glowing growth tip
  const tip = s[n - 1];
  if (S.chart < 1 && S.chart > 0) {
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = rad(g, tip[0], tip[1], 0, 26, [[0, 'rgba(255,240,180,0.95)'], [1, 'rgba(255,200,80,0)']]);
    g.beginPath(); g.arc(tip[0], tip[1], 26, 0, TAU); g.fill(); g.restore();
    sparkle(g, tip[0], tip[1], 12 + 4 * Math.sin(t * 20), '#fffbe8');
  }
  // arrow head at the peak once fully grown (chart)
  if (S.chart >= 1 && S.collapse < 0.05) {
    const [x, y] = pts[pts.length - 1];
    g.save(); g.fillStyle = col; g.strokeStyle = dark; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x + 4, y - 14); g.lineTo(x + 12, y + 6); g.lineTo(x - 6, y + 2); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
}

function investorFigure(g, t, S) {
  const b = Math.sin(t * 1.7) * 1.3;           // breathing
  const wind = (i) => Math.sin(t * 2.6 + i * 0.9) * 5 + Math.sin(t * 4.1 + i * 1.7) * 2;
  const tremble = S.worry * 0.6 * Math.sin(t * 37);
  g.save(); g.translate(tremble, 0);
  // cloak behind, billowing left
  const cloak = pb().smooth([[238, 230 + b], [258, 300], [262, 392], [214, 420 + wind(1)], [158, 418 + wind(2)], [104, 404 + wind(3)], [58 + wind(4), 372 + wind(4)], [52 + wind(5), 330], [80 + wind(6), 292], [118, 254], [152, 230 + b]], true);
  ink(cloak, 0.3, lin(g, 60, 0, 260, 0, [[0, '#4F5A26'], [0.5, '#6E7A3A'], [1, '#56612A']]), 1.8);
  hatch(cloak, 0.33, 1.0, 3.4, 0.55, '#1e240a', 0.32);
  for (let k = 0; k < 3; k++) line(pb().M(120 + k * 28, 270 + k * 4).Q(100 + k * 30 + wind(k), 340, 90 + k * 40 + wind(k + 3), 404 + wind(k + 2)), 0.34, 1, '#2a3010');
  // legs & boots
  const legL = limb([[178, 392], [176, 430], [175, 458]], 15, 12), legR = limb([[208, 392], [211, 430], [213, 458]], 15, 12);
  ink(legL, 0.36, '#55612E', 1.4); ink(legR, 0.36, '#4A5528', 1.4);
  const bootL = pb().M(167, 448).L(183, 448).Q(185, 462, 182, 470).L(160, 470).Q(158, 462, 167, 458).Z();
  const bootR = pb().M(205, 448).L(221, 448).Q(226, 458, 230, 462).Q(232, 470, 222, 470).L(204, 470).Z();
  ink(bootL, 0.38, '#6A4126', 1.4); ink(bootR, 0.38, '#6A4126', 1.4);
  // tunic
  const hem = (i) => wind(i + 10) * 0.6;
  const tunic = pb().M(152, 232 + b).Q(194, 222 + b, 238, 232 + b).Q(234, 270, 224, 300).Q(244, 350, 252 + hem(1), 398 + hem(2))
    .Q(224, 404 + hem(3), 196, 400 + hem(4)).Q(166, 404 + hem(5), 138 + hem(6), 396 + hem(7)).Q(146, 350, 164, 300).Q(154, 270, 152, 232 + b).Z();
  ink(tunic, 0.4, lin(g, 140, 0, 250, 0, [[0, '#D9CBA4'], [0.45, '#F1E6C8'], [1, '#C9B88E']]), 1.8);
  hatch(pb().M(214, 300).Q(240, 350, 250, 398).L(222, 402).Q(216, 350, 206, 300).Z(), 0.42, 1.3, 3, 0.5, '#5a4a2a', 0.4);
  for (const [x0, x1] of [[178, 166], [196, 196], [212, 226]]) line(pb().M(x0, 306).Q((x0 + x1) / 2 + hem(x0), 350, x1 + hem(x0) * 0.6, 398), 0.43, 0.9, '#6a5a3a');
  const band = pb().M(140 + hem(6), 388 + hem(7)).Q(196, 394 + hem(4), 251 + hem(1), 388 + hem(2));
  line(band, 0.44, 3.2, '#6E7A3A');
  for (let i = 0; i < 7; i++) ink(pb().circle(150 + i * 15, 391 + Math.sin(i) * 1.5 + hem(i), 1.4), 0.45, GOLD, 0);
  // belt
  const belt = pb().M(163, 296).Q(194, 302, 225, 296).L(225, 306).Q(194, 312, 163, 306).Z();
  ink(belt, 0.46, '#5C4022', 1.1);
  ink(pb().ellipse(194, 305, 6, 5), 0.47, foilGradient(g, 188, 300, 200, 310), 1);
  // satchel strap & bag
  line(pb().M(160, 236 + b).Q(200, 262, 236, 318), 0.48, 4.5, '#4a2e16');
  line(pb().M(160, 236 + b).Q(200, 262, 236, 318), 0.49, 2.2, '#8A5A2E');
  const bs = Math.sin(t * 1.9) * 2;
  const bag = pb().M(222 + bs, 318).L(256 + bs, 318).Q(260 + bs, 340, 254 + bs, 350).L(224 + bs, 350).Q(218 + bs, 340, 222 + bs, 318).Z();
  ink(bag, 0.5, lin(g, 220, 318, 258, 350, [[0, '#9C6A38'], [1, '#6C4222']]), 1.4);
  const flap = pb().M(221 + bs, 318).L(257 + bs, 318).Q(250 + bs, 334, 239 + bs, 336).Q(228 + bs, 334, 221 + bs, 318).Z();
  ink(flap, 0.51, '#7E5028', 1.2);
  ink(pb().circle(239 + bs, 333, 2.6), 0.52, GOLD, 0.8);
  // staff
  const staff = limb([[131, 146], [129, 300], [126, 470]], 5, 6);
  ink(staff, 0.52, lin(g, 120, 0, 136, 0, [[0, '#7a4e28'], [1, '#4a2c14']]), 1.2);
  ink(pb().circle(131, 146, 6), 0.53, foilGradient(g, 125, 140, 137, 152), 1);
  // left arm (holds staff)
  const armL = limb([[154, 238 + b], [142, 276], [134, 314]], 20, 14);
  ink(armL, 0.54, lin(g, 130, 0, 160, 0, [[0, '#CDBE95'], [1, '#EFE3C4']]), 1.6);
  line(pb().M(146, 256).Q(142, 280, 138, 300), 0.55, 0.8, '#6a5a3a');
  ink(pb().M(126, 308).L(141, 308).L(141, 318).L(126, 318).Z(), 0.55, '#6E7A3A', 1);
  ink(pb().ellipse(133, 326, 8, 9), 0.56, '#EFCBA5', 1.2);
  line(pb().M(127, 322).L(139, 322).M(127, 327).L(139, 327), 0.57, 0.7);
  // right arm (rest on bag) — hidden when reaching (drawn by reach arm)
  if (S.reach <= 0) {
    const armR = limb([[234, 238 + b], [248, 280], [244, 318]], 20, 14);
    ink(armR, 0.54, lin(g, 230, 0, 256, 0, [[0, '#EFE3C4'], [1, '#C6B58B']]), 1.6);
    ink(pb().M(236, 308).L(252, 308).L(252, 318).L(236, 318).Z(), 0.55, '#6E7A3A', 1);
    ink(pb().ellipse(244 + bs * 0.5, 326, 8, 9), 0.56, '#EFCBA5', 1.2);
  }
  // neck
  ink(pb().M(185, 204).L(203, 204).L(205, 228).Q(194, 234, 183, 228).Z(), 0.58, '#E9C39C', 1.3);
  ink(pb().M(176, 228 + b).Q(194, 240 + b, 212, 228 + b).Q(194, 234 + b, 176, 228 + b).Z(), 0.59, '#6E7A3A', 1.2);
  // head
  investorHead(g, t, S);
  g.restore();
}

function investorHead(g, t, S) {
  const hx = 194, hy = 178, nod = Math.sin(t * 0.9) * 0.8;
  g.save(); g.translate(0, nod);
  // hair back, blowing left
  const hw = (i) => Math.sin(t * 3.1 + i) * 3;
  const hairBack = pb().smooth([[214, 158], [222, 180], [216, 204], [204, 210], [180, 212], [162 + hw(1), 204], [150 + hw(2), 186], [146 + hw(3), 170], [160, 152], [190, 146]], true);
  ink(hairBack, 0.6, '#5B3A22', 1.4);
  // ears (glow when whispered to)
  for (const [ex, k] of [[hx - 23, 'L'], [hx + 23, 'R']]) {
    const glow = S['ear' + k] || 0;
    if (glow > 0) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const col = k === 'R' ? '255,140,60' : '90,190,255';
      g.fillStyle = rad(g, ex, hy + 4, 0, 30, [[0, `rgba(${col},${0.9 * glow})`], [1, `rgba(${col},0)`]]);
      g.beginPath(); g.arc(ex, hy + 4, 30, 0, TAU); g.fill(); g.restore();
    }
    ink(pb().ellipse(ex, hy + 4, 5, 9), 0.61, '#E7BE96', 1.2);
    line(pb().arc(ex, hy + 4, 3, k === 'L' ? -1.4 : 1.7, k === 'L' ? 1.4 : 4.5), 0.62, 0.7);
  }
  // face
  const face = pb().M(hx - 22, hy - 8).Q(hx - 22, hy - 30, hx, hy - 30).Q(hx + 22, hy - 30, hx + 22, hy - 8).Q(hx + 21, hy + 14, hx + 10, hy + 24).Q(hx, hy + 31, hx - 10, hy + 24).Q(hx - 21, hy + 14, hx - 22, hy - 8).Z();
  ink(face, 0.62, rad(g, hx - 4, hy - 6, 4, 34, [[0, '#F7DDBE'], [1, '#E4B88E']]), 1.8);
  wash(pb().ellipse(hx - 12, hy + 9, 5, 3), 0.64, 'rgba(220,120,100,0.35)'); wash(pb().ellipse(hx + 12, hy + 9, 5, 3), 0.64, 'rgba(220,120,100,0.35)');
  // eyes
  const bl = blinkAmt(t, 0.3, 3.3);
  const lid = Math.max(bl, 0.12 - S.worry * 0.12);
  eye(g, hx - 9.5, hy - 2, 12, 6, 0.65, { lid, look: S.look, iris: '#4f5a26' });
  eye(g, hx + 9.5, hy - 2, 12, 6, 0.65, { lid, look: S.look, iris: '#4f5a26' });
  // brows (worry raises inner ends)
  const w = S.worry * 4;
  line(pb().M(hx - 16, hy - 10 + w * 0.2).Q(hx - 10, hy - 14, hx - 3, hy - 11 - w), 0.66, 1.8, '#3e2614');
  line(pb().M(hx + 16, hy - 10 + w * 0.2).Q(hx + 10, hy - 14, hx + 3, hy - 11 - w), 0.66, 1.8, '#3e2614');
  // nose & mouth
  line(pb().M(hx - 1, hy + 1).Q(hx - 4, hy + 9, hx - 1, hy + 11).Q(hx + 2, hy + 12, hx + 4, hy + 10), 0.67, 1.1);
  const mc = lerp(3, -2.5, S.worry);
  line(pb().M(hx - 7, hy + 17).Q(hx, hy + 17 + mc, hx + 7, hy + 17), 0.68, 1.4, '#7a3a2a');
  // hair front fringe
  const fr = pb().M(hx - 22, hy - 10).Q(hx - 16, hy - 32, hx + 4, hy - 30).Q(hx + 18, hy - 30, hx + 23, hy - 12).Q(hx + 14, hy - 22, hx + 4, hy - 20).Q(hx - 8, hy - 22, hx - 22, hy - 10).Z();
  ink(fr, 0.69, '#6A442A', 1.3);
  // soft olive cap with feather
  const cap = pb().M(hx - 26, hy - 18).Q(hx - 22, hy - 48, hx + 6, hy - 46).Q(hx + 30, hy - 44, hx + 26, hy - 18).Q(hx, hy - 26, hx - 26, hy - 18).Z();
  ink(cap, 0.7, lin(g, hx - 26, 0, hx + 26, 0, [[0, '#5C6830'], [1, '#7C8A44']]), 1.6);
  const brim = pb().M(hx - 28, hy - 17).Q(hx, hy - 25, hx + 28, hy - 17).Q(hx, hy - 20, hx - 28, hy - 17).Z();
  ink(brim, 0.71, '#4A5524', 1.2);
  const fw = Math.sin(t * 3.3) * 4;
  const feather = pb().M(hx + 18, hy - 38).Q(hx + 34, hy - 66 + fw * 0.4, hx + 30 + fw, hy - 84 + fw * 0.3).Q(hx + 24, hy - 62, hx + 14, hy - 40).Z();
  ink(feather, 0.72, '#F6EEDB', 1.1, '#6a5a3a');
  line(pb().M(hx + 16, hy - 40).Q(hx + 28, hy - 62, hx + 30 + fw, hy - 82), 0.73, 0.7, '#6a5a3a');
  g.restore();
}

function investorReachArm(g, t, S) {
  const r = ease('power2.inOut')(S.reach), j = S.reach * 1.6;
  const jx = Math.sin(t * 31) * j + Math.sin(t * 13) * j, jy = Math.cos(t * 27) * j;
  const elbow = [lerp(248, 278, r), lerp(280, 330, r)], hand = [lerp(244, 314, r) + jx, lerp(318, 398, r) + jy];
  const arm = limb([[234, 238], elbow, hand], 20, 13);
  ink(arm, 0.54, lin(g, 230, 0, 300, 0, [[0, '#EFE3C4'], [1, '#C6B58B']]), 1.6);
  ink(pb().ellipse(hand[0], hand[1] + 7, 8, 9.5, -0.3), 0.56, '#EFCBA5', 1.2);
  // finger pointing down
  line(pb().M(hand[0] + 2, hand[1] + 12).Q(hand[0] + 5, hand[1] + 20, hand[0] + 4, hand[1] + 24), 0.57, 3, '#EFCBA5');
  line(pb().M(hand[0] + 2, hand[1] + 12).Q(hand[0] + 5, hand[1] + 20, hand[0] + 4, hand[1] + 24), 0.57, 0.9);
}

function sellButton(g, t, S) {
  const s = ease('back.out(2.2)')(S.sell), x = 314, y = 452, pulse = 0.5 + 0.5 * Math.sin(t * 7);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = rad(g, 0, 0, 10, 70, [[0, `rgba(255,60,50,${0.35 + 0.35 * pulse * S.reach})`], [1, 'rgba(255,40,40,0)']]);
  g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
  g.fillStyle = foilGradient(g, -40, -24, 40, 24); g.beginPath(); g.roundRect(-44, -22, 88, 44, 22); g.fill();
  g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = lin(g, 0, -16, 0, 16, [[0, '#E0303A'], [1, '#8A0A16']]); g.beginPath(); g.roundRect(-36, -15, 72, 30, 15); g.fill();
  g.strokeStyle = '#4a0610'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(0, -8, 26, 5, 0, 0, TAU); g.fill();
  g.fillStyle = '#FFF4DC'; g.font = '700 17px Cinzel'; g.letterSpacing = '2px'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SELL', 1, 1.5); g.letterSpacing = '0px';
  g.restore();
}
