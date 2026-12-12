// Card 3 — THE PLAN: a hand from the clouds holds a balanced scale over an open scroll
const PLAN_STARS = genStars(55, 12, AW, 220, 1.5, 4);
const PLAN_ITEMS = ['متى تشتري؟', 'متى تبيع؟', 'كم تخاطر؟'];

function artPlan(g, t, S) {
  INK.g = g;
  const drift = Math.sin(t * 0.3 + 3) * 4;
  const sky = pb(); sky.p.rect(-30, -30, AW + 60, AH + 60);
  wash(sky, 0, lin(g, 0, 0, 0, AH, [[0, '#E9C873'], [0.35, '#F6E7BE'], [0.75, '#F2E6C9'], [1, '#C9D9A0']]));
  // sunburst rays
  if (fillU(0) > 0) {
    g.save(); g.globalAlpha = 0.35 * fillU(0); g.translate(194, 40); g.rotate(t * 0.05);
    for (let i = 0; i < 36; i++) { g.rotate(TAU / 36); g.fillStyle = i % 2 ? 'rgba(212,175,55,0.35)' : 'rgba(255,245,210,0.5)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-18, 700); g.lineTo(18, 700); g.fill(); }
    g.restore();
  }
  twinkleStars(g, PLAN_STARS, t, 0.05, 'rgba(255,250,220,0.95)');
  // green hills
  g.save(); g.translate(-drift * 0.6, 0);
  const h1 = pb().M(-30, 600).L(-30, 500).Q(80, 470, 190, 492).Q(300, 512, 420, 478).L(420, 600).Z();
  ink(h1, 0.1, lin(g, 0, 470, 0, 566, [[0, '#8DB06E'], [1, '#4E7A4A']]), 1.3, '#1a2a14');
  hatch(h1, 0.12, -0.5, 4, 0.5, '#1a2a14', 0.3);
  g.restore();
  g.save(); g.translate(-drift, 0);
  const h2 = pb().M(-30, 600).L(-30, 540).Q(120, 520, 220, 540).Q(330, 560, 420, 530).L(420, 600).Z();
  ink(h2, 0.12, lin(g, 0, 520, 0, 566, [[0, '#6E9A58'], [1, '#3A5E38']]), 1.3, '#1a2a14');
  g.restore();
  // side vines with leaves (sway)
  for (const sgn of [-1, 1]) {
    const x0 = sgn < 0 ? 14 : AW - 14, pts = [];
    for (let i = 0; i <= 8; i++) pts.push([x0 + sgn * -Math.sin(i * 0.9 + t * 0.8) * 8, 560 - i * 62]);
    line(pb().smooth(pts), 0.15, 2.2, '#4E7A3A');
    pts.forEach(([x, y], i) => { if (i % 1 === 0 && i > 0) { const lf = leafShape(x, y, 16, (sgn < 0 ? 0 : Math.PI) + (i % 2 ? -0.6 : 0.6) + Math.sin(t * 1.5 + i) * 0.15); ink(lf, 0.17 + i * 0.01, '#6E9A48', 0.8, '#1a2a14'); } });
  }
  // cloud with a hand holding the scale
  const sw = Math.sin(t * 0.7) * 1.5;
  const cl = cloud(194 + sw, 34, 150, 34, 9, t);
  ink(cl, 0.2, lin(g, 0, 0, 0, 60, [[0, '#FFFDF6'], [1, '#E6DCC4']]), 1.4, '#6a5a3a');
  hatch(cl, 0.22, 0, 4, 0.5, '#8a7a5a', 0.25);
  const arm = pb().M(184 + sw, 48).Q(186 + sw, 62, 188 + sw, 70).L(202 + sw, 70).Q(204 + sw, 60, 206 + sw, 48).Z();
  ink(arm, 0.24, '#F0E4C8', 1.2);
  const hand = pb().M(186 + sw, 68).Q(180 + sw, 84, 194 + sw, 90).Q(208 + sw, 84, 204 + sw, 68).Z();
  ink(hand, 0.25, '#EFCBA5', 1.2);
  // scale
  const ang = S.balance || 0;
  const px = 194 + sw, py = 96;
  ink(pb().circle(px, py, 6), 0.26, foilGradient(g, px - 6, py - 6, px + 6, py + 6), 1.2, '#4a2a06');
  ink(pb().M(px - 3, py + 5).L(px + 3, py + 5).L(px + 3, py + 34).L(px - 3, py + 34).Z(), 0.27, foilGradient(g, px - 3, 0, px + 3, 0), 1, '#4a2a06');
  const fx = px, fy = py + 36;
  g.save(); g.translate(fx, fy); g.rotate(ang);
  const beam = pb().M(-112, -3).Q(0, -9, 112, -3).L(112, 3).Q(0, -2, -112, 3).Z();
  ink(beam, 0.28, foilGradient(g, -112, -6, 112, 6), 1.2, '#4a2a06');
  ink(starPath(0, 0, 11, 4.5, 8), 0.29, foilGradient(g, -11, -11, 11, 11), 1, '#4a2a06');
  g.restore();
  const ends = [-1, 1].map((d) => [fx + Math.cos(ang) * 110 * d, fy + Math.sin(ang) * 110 * d]);
  ends.forEach(([ex, ey], i) => {
    const panY = ey + 78;
    for (const dx of [-26, 0, 26]) line(pb().M(ex, ey).L(ex + dx, panY), 0.3, 0.8, '#6a4a12');
    const pan = pb().M(ex - 32, panY).Q(ex, panY + 26, ex + 32, panY).Z();
    ink(pan, 0.31, foilGradient(g, ex - 32, panY, ex + 32, panY + 18), 1.3, '#4a2a06');
    // left pan: a sun-coin (greed tamed); right pan: a crescent (fear tamed)
    if (i === 0) coin(g, ex, panY - 7, 9, t * 0.8, 0.33);
    else {
      if (fillU(0.33) > 0) { g.save(); g.globalAlpha = fillU(0.33); g.beginPath(); g.arc(ex, panY - 9, 10, 0, TAU); g.arc(ex + 5, panY - 12, 8.5, 0, TAU, true); g.fillStyle = '#7FB8D8'; g.fill('evenodd'); g.strokeStyle = '#1a3a5a'; g.lineWidth = 1; g.stroke(); g.restore(); }
    }
  });
  // open scroll (unrolls)
  const su = ease('power2.out')(S.scroll ?? 1);
  const top = 262, bot = lerp(top + 14, 512, su), x0 = 58, x1 = 330;
  const paper = pb().M(x0, top).L(x1, top).Q(x1 - 6, (top + bot) / 2, x1, bot).L(x0, bot).Q(x0 + 6, (top + bot) / 2, x0, top).Z();
  ink(paper, 0.34, lin(g, x0, 0, x1, 0, [[0, '#E9D6A8'], [0.5, '#FBF1D8'], [1, '#E2CC98']]), 1.4);
  hatch(paper, 0.36, 0.3, 7, 0.4, '#8a6a3a', 0.15);
  for (const [y, r] of [[top, 1], [bot, 1]]) {
    const roll = pb().M(x0 - 12, y - 9).L(x1 + 12, y - 9).Q(x1 + 20, y, x1 + 12, y + 9).L(x0 - 12, y + 9).Q(x0 - 20, y, x0 - 12, y - 9).Z();
    ink(roll, 0.35, lin(g, 0, y - 9, 0, y + 9, [[0, '#D9C08A'], [0.5, '#FFF6DE'], [1, '#B89A5E']]), 1.4);
    ink(pb().ellipse(x0 - 14, y, 4, 8), 0.36, foilGradient(g, x0 - 18, y - 8, x0 - 10, y + 8), 1, '#4a2a06');
    ink(pb().ellipse(x1 + 14, y, 4, 8), 0.36, foilGradient(g, x1 + 10, y - 8, x1 + 18, y + 8), 1, '#4a2a06');
  }
  // checklist items with blooming flower bullets (RTL)
  const items = S.items || [1, 1, 1];
  g.save(); g.beginPath(); g.rect(x0, top + 9, x1 - x0, bot - top - 18); g.clip();
  PLAN_ITEMS.forEach((txt, i) => {
    const u = items[i]; const y = top + 58 + i * 68;
    // guide rule
    if (su > 0.2) { g.strokeStyle = 'rgba(138,106,58,0.4)'; g.lineWidth = 0.8; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x0 + 26, y + 20); g.lineTo(x1 - 26, y + 20); g.stroke(); g.setLineDash([]); }
    if (u <= 0) return;
    // flower bullet on the right
    const fxp = x1 - 30, bl = ease('back.out(2.4)')(clamp(u * 1.6));
    g.save(); g.translate(fxp, y); g.rotate((1 - bl) * -1.5);
    for (let k = 0; k < 6; k++) { g.rotate(TAU / 6); g.fillStyle = k % 2 ? '#E8A0A8' : '#F4C4C8'; g.strokeStyle = '#6a2a2a'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, -8 * bl, 4.5 * bl, 8 * bl, 0, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#E2B23A'; g.beginPath(); g.arc(0, 0, 3.6 * bl, 0, TAU); g.fill(); g.stroke();
    g.restore();
    // leaves under bullet
    const lv = clamp(u * 2 - 0.4);
    if (lv > 0) for (const d of [-1, 1]) { const lf = leafShape(fxp, y + 6, 12 * lv, Math.PI / 2 + d * 0.9, 0.45); g.fillStyle = '#6E9A48'; g.fill(lf.p); g.strokeStyle = '#1a2a14'; g.lineWidth = 0.7; g.stroke(lf.p); }
    // Arabic text grows on right-to-left
    const tu = clamp((u - 0.25) / 0.6);
    if (tu > 0) {
      g.save(); g.font = '700 30px Cairo'; g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle';
      const w = g.measureText(txt).width, xr = fxp - 22;
      g.beginPath(); g.rect(xr - w * tu - 4, y - 30, w * tu + 8, 60); g.clip();
      g.fillStyle = '#3a2410'; g.fillText(txt, xr, y + (1 - tu) * 6);
      g.restore();
      // check tick
      const ck = clamp((u - 0.8) / 0.2);
      if (ck > 0) { const p = pb().M(x0 + 30, y - 2).L(x0 + 38, y + 7).L(x0 + 54, y - 12); g.save(); g.strokeStyle = '#3E7A3A'; g.lineWidth = 3.2; g.lineCap = 'round'; g.setLineDash([p.len * ck, 200]); g.stroke(p.p); g.restore(); }
    }
  });
  g.restore();
}

// wax stamp "THE PLAN" drawn over the scroll (in card coords so it can overlap the frame)
function waxSeal(g, t, u) {
  if (u <= 0) return;
  const x = AX + 300, y = AY + 488;
  const drop = ease('power4.in')(clamp(u / 0.45)), set = clamp((u - 0.45) / 0.55);
  const s = drop < 1 ? lerp(2.4, 1, drop) : 1 + Math.sin(set * Math.PI * 3) * 0.08 * (1 - set);
  const a = drop < 1 ? drop : 1;
  g.save(); g.translate(x, y); g.scale(s, s * (drop >= 1 ? 1 - 0.06 * Math.sin(set * Math.PI) * (1 - set) : 1)); g.globalAlpha = a;
  // shadow
  g.fillStyle = 'rgba(40,10,5,0.35)'; g.beginPath(); g.ellipse(4, 6, 44, 42, 0, 0, TAU); g.fill();
  // irregular wax blob
  const R = rng(3), p = new Path2D();
  for (let i = 0; i <= 24; i++) { const an = (i / 24) * TAU, r = 42 + (R() - 0.5) * 7; i ? p.lineTo(Math.cos(an) * r, Math.sin(an) * r) : p.moveTo(Math.cos(an) * r, Math.sin(an) * r); }
  p.closePath();
  g.fillStyle = rad(g, -10, -12, 4, 52, [[0, '#E0404A'], [0.6, '#A8121F'], [1, '#6A0812']]); g.fill(p);
  g.strokeStyle = '#4a0610'; g.lineWidth = 1.2; g.stroke(p);
  g.strokeStyle = 'rgba(80,5,15,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,150,150,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(-1, -1, 32, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
  for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU; g.fillStyle = 'rgba(70,5,12,0.7)'; g.beginPath(); g.arc(Math.cos(an) * 36, Math.sin(an) * 36, 1.4, 0, TAU); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 13.5px Cinzel'; g.letterSpacing = '1px';
  g.fillStyle = 'rgba(60,0,8,0.85)'; g.fillText('THE', 0.8, -9.2); g.fillText('PLAN', 0.8, 8.8);
  g.fillStyle = 'rgba(255,190,180,0.85)'; g.fillText('THE', 0, -10); g.fillText('PLAN', 0, 8);
  g.letterSpacing = '0px';
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-14, -20, 10, 4, -0.6, 0, TAU); g.fill();
  g.restore();
}
