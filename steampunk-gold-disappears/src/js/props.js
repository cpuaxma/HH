// Shared steampunk props: the clock-tower face (with a real gear train), automatons,
// airships and small details.
'use strict';

// ---- Clock face ---------------------------------------------------------------------
/** A skeleton clock train scaled to a face of radius R centred at (cx, cy). */
function makeClockTrain(name, cx, cy, R) {
  const m = R * 0.021;
  return makeTrain(name, [
    { id: 'core', N: 26, m, x: cx, y: cy, style: 'spokes', spokes: 6, hub: R * 0.11, filigree: true },
    { id: 'a', N: 14, mesh: 'core', dir: -0.55, style: 'spokes', spokes: 5 },
    { id: 'a2', N: 9, m, axle: 'a', style: 'solid' },
    { id: 'b', N: 18, mesh: 'core', dir: 2.45, style: 'holes', spokes: 5 },
    { id: 'c', N: 12, mesh: 'core', dir: 1.15, style: 'spokes', spokes: 4 },
    { id: 'd', N: 16, mesh: 'a2', dir: -1.7, style: 'holes', spokes: 4 },
    { id: 'e', N: 10, mesh: 'b', dir: -2.2, style: 'solid' },
    { id: 'f', N: 15, mesh: 'core', dir: 3.75, style: 'spokes', spokes: 5 },
  ]);
}

/**
 * st: {train, drive (rad), core (0..1 golden core glow), dull (0..1 gold->grey), hour, minute (rad),
 *      t, cold (0..1)}
 */
function drawClockFace(ctx, cx, cy, R, st) {
  const dull = st.dull || 0;
  const Mb = metal('brass', 'dull', dull * 0.85);
  const Mg = metal('gold', 'dull', dull);
  // outer bezel
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.arc(cx + R * 0.03, cy + R * 0.05, R * 1.14, 0, TAU); ctx.fill();
  const bz = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  bz.addColorStop(0, rgba(Mb.hi)); bz.addColorStop(0.3, rgba(Mb.lt)); bz.addColorStop(0.6, rgba(Mb.dk)); bz.addColorStop(1, rgba(Mb.edge));
  ctx.fillStyle = bz;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, TAU); ctx.fill();
  const bz2 = ctx.createLinearGradient(cx + R, cy + R, cx - R, cy - R);
  bz2.addColorStop(0, rgba(Mb.lt)); bz2.addColorStop(0.5, rgba(Mb.base)); bz2.addColorStop(1, rgba(Mb.dk));
  ctx.fillStyle = bz2;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.04, 0, TAU); ctx.fill();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    rivet(ctx, cx + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08, Math.max(1.5, R * 0.018), Mb);
  }
  // chapter ring (aged parchment enamel)
  const face = mixc(PAL.parchment, [150, 155, 150], dull * 0.6);
  const fg = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.2, cx, cy, R);
  fg.addColorStop(0, rgba(shade(face, 1.0)));
  fg.addColorStop(1, rgba(shade(face, 0.66)));
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, R * 0.76, 0, TAU, true); ctx.fill();
  ctx.strokeStyle = 'rgba(40,25,12,0.8)';
  ctx.lineWidth = Math.max(1, R * 0.008);
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.97, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.79, 0, TAU); ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU - Math.PI / 2;
    const major = i % 5 === 0;
    ctx.lineWidth = major ? Math.max(1.4, R * 0.014) : Math.max(0.7, R * 0.005);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95);
    ctx.lineTo(cx + Math.cos(a) * R * (major ? 0.9 : 0.93), cy + Math.sin(a) * R * (major ? 0.9 : 0.93));
    ctx.stroke();
    if (major) {
      // diamond hour markers
      const rm = R * 0.845, s = R * (i % 15 === 0 ? 0.05 : 0.034);
      const px = cx + Math.cos(a) * rm, py = cy + Math.sin(a) * rm;
      ctx.save();
      ctx.translate(px, py); ctx.rotate(a);
      ctx.fillStyle = 'rgba(35,22,10,0.9)';
      ctx.beginPath(); ctx.moveTo(-s * 1.3, 0); ctx.lineTo(0, -s * 0.55); ctx.lineTo(s * 1.3, 0); ctx.lineTo(0, s * 0.55); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // skeleton window
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.76, 0, TAU); ctx.clip();
  const wg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.76);
  wg.addColorStop(0, '#1d140b'); wg.addColorStop(1, '#070504');
  ctx.fillStyle = wg;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  // backplate engraving
  ctx.strokeStyle = rgba(Mb.dk, 0.6);
  ctx.lineWidth = Math.max(0.6, R * 0.004);
  for (let k = 1; k < 9; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * 0.085 * k, 0, TAU); ctx.stroke(); }
  // the golden core: a glowing orb behind the centre wheel
  const core = st.core;
  const tr = st.train;
  tr.update(st.drive);
  if (core > 0.01) {
    drawGlow(ctx, cx, cy, R * 0.75, [255, 170, 60], 0.75 * core, 1.4);
    drawGlow(ctx, cx, cy, R * 0.32, [255, 230, 160], 0.9 * core, 1.5);
  }
  const orb = ctx.createRadialGradient(cx - R * 0.04, cy - R * 0.05, R * 0.01, cx, cy, R * 0.12);
  const oc = mixc([60, 66, 68], [255, 236, 170], core), oe = mixc([20, 24, 26], [200, 120, 30], core);
  orb.addColorStop(0, rgba(oc)); orb.addColorStop(1, rgba(oe));
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.12, 0, TAU); ctx.fill();
  const G = tr.byId;
  const detail = R > 250 ? 1 : 0.5;
  for (const id of ['d', 'e', 'f', 'b', 'c', 'a', 'a2']) drawGear(ctx, G[id], { M: id === 'b' || id === 'e' ? metal('copper', 'dull', dull * 0.85) : Mb, detail, shadow: R * 0.012 });
  drawGear(ctx, G.core, { M: Mg, detail, shadow: R * 0.015 });
  if (core > 0.01) drawGlow(ctx, cx, cy, R * 0.2, [255, 240, 190], 0.8 * core, 2);
  ctx.restore();
  // inner bezel lip
  ctx.strokeStyle = rgba(Mb.lt, 0.8);
  ctx.lineWidth = Math.max(1.5, R * 0.018);
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.765, 0, TAU); ctx.stroke();

  // hands
  const hand = (ang, len, w, col) => {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.translate(R * 0.01, R * 0.02);
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, R * 0.12);
      ctx.lineTo(-w * 0.35, -len * 0.62);
      ctx.quadraticCurveTo(-w * 1.6, -len * 0.74, 0, -len * 0.86);
      ctx.lineTo(0, -len);
      ctx.lineTo(0, -len * 0.86);
      ctx.quadraticCurveTo(w * 1.6, -len * 0.74, w * 0.35, -len * 0.62);
      ctx.lineTo(w * 0.5, R * 0.12);
      ctx.closePath();
    };
    path(); ctx.fill();
    ctx.translate(-R * 0.01, -R * 0.02);
    path();
    const hg = ctx.createLinearGradient(-w, 0, w, 0);
    hg.addColorStop(0, rgba(col.lt)); hg.addColorStop(0.5, rgba(col.base)); hg.addColorStop(1, rgba(col.dk));
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = rgba(col.edge, 0.8);
    ctx.lineWidth = Math.max(0.8, R * 0.004);
    ctx.stroke();
    ctx.restore();
  };
  hand(st.hour, R * 0.5, R * 0.035, Mb);
  hand(st.minute, R * 0.72, R * 0.025, Mb);
  rivet(ctx, cx, cy, R * 0.035, Mb);
  // glass
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.0, 0, TAU); ctx.clip();
  const gl = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.3, cy + R * 0.3);
  gl.addColorStop(0, 'rgba(255,248,230,0.22)');
  gl.addColorStop(0.42, 'rgba(255,248,230,0.04)');
  gl.addColorStop(0.46, 'rgba(255,248,230,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.restore();
}

// ---- Automaton ------------------------------------------------------------------------
/**
 * A brass automaton, front three-quarter view. (x, y) is the bottom centre of the torso.
 * st: {s (scale), M, eye (0..1), eyeCol, head (tilt rad), armL:[a1,a2], armR:[a1,a2],
 *      hat: 'top'|'goggles'|null, flip, t}
 */
function drawAutomaton(ctx, x, y, st) {
  const s = st.s || 1, M = st.M || METALS.brass;
  const Md = dimMetal(M, 0.75);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(st.flip ? -s : s, s);
  // arm helper: shoulder at (sx, sy), angles from straight down
  const arm = (sx, sy, a1, a2, back) => {
    const L1 = 120, L2 = 110;
    const ex = sx + Math.sin(a1) * L1, ey = sy + Math.cos(a1) * L1;
    const hx = ex + Math.sin(a1 + a2) * L2, hy = ey + Math.cos(a1 + a2) * L2;
    const seg2 = (x0, y0, x1, y1, w, MM) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0 + 6, y0 + 8); ctx.lineTo(x1 + 6, y1 + 8); ctx.stroke();
      ctx.strokeStyle = cylGrad(ctx, MM, x0 - nx * w / 2, y0 - ny * w / 2, x0 + nx * w / 2, y0 + ny * w / 2);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      // bands
      for (const f of [0.25, 0.75]) {
        const bx = lerp(x0, x1, f), by = lerp(y0, y1, f);
        ctx.strokeStyle = rgba(MM.edge, 0.7); ctx.lineWidth = 3; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(bx - nx * w / 2, by - ny * w / 2); ctx.lineTo(bx + nx * w / 2, by + ny * w / 2); ctx.stroke();
      }
    };
    const MM = back ? Md : M;
    seg2(sx, sy, ex, ey, 34, MM);
    seg2(ex, ey, hx, hy, 28, MM);
    joint(ex, ey, 21, MM);
    // pincer hand
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-(a1 + a2));
    ctx.fillStyle = cylGrad(ctx, MM, -18, 0, 18, 0);
    ctx.beginPath(); roundRect(ctx, -17, -6, 34, 26, 6); ctx.fill();
    ctx.strokeStyle = rgba(MM.edge); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = rgba(MM.dk);
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sgn * 12, 18); ctx.quadraticCurveTo(sgn * 20, 40, sgn * 6, 54); ctx.lineTo(sgn * 3, 50); ctx.quadraticCurveTo(sgn * 12, 38, sgn * 6, 20); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    joint(sx, sy, 27, MM);
    return [hx, hy];
  };
  const joint = (jx, jy, r, MM) => {
    const g = ctx.createRadialGradient(jx - r * 0.35, jy - r * 0.4, r * 0.1, jx, jy, r);
    g.addColorStop(0, rgba(MM.hi)); g.addColorStop(0.5, rgba(MM.base)); g.addColorStop(1, rgba(MM.edge));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(jx, jy, r, 0, TAU); ctx.fill();
  };
  const aL = st.armL || [0.3, 0.4], aR = st.armR || [-0.3, -0.4];
  // back arm first
  const hands = {};
  hands.R = arm(-92, -250, aR[0], aR[1], true);
  // legs/pedestal
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(10, 190, 130, 26, 0, 0, TAU); ctx.fill();
  const pg = ctx.createLinearGradient(-90, 0, 90, 0);
  pg.addColorStop(0, rgba(M.dk)); pg.addColorStop(0.3, rgba(M.lt)); pg.addColorStop(0.45, rgba(M.hi)); pg.addColorStop(1, rgba(M.edge));
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.lineTo(100, 180); ctx.lineTo(-100, 180); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = rgba(M.edge, 0.6); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-60 - k * 10, 40 + k * 40); ctx.lineTo(60 + k * 10, 40 + k * 40); ctx.stroke();
  }
  // torso: barrel
  const tg = ctx.createLinearGradient(-110, 0, 110, 0);
  tg.addColorStop(0, rgba(M.edge)); tg.addColorStop(0.18, rgba(M.dk)); tg.addColorStop(0.38, rgba(M.lt));
  tg.addColorStop(0.48, rgba(M.hi)); tg.addColorStop(0.62, rgba(M.base)); tg.addColorStop(1, rgba(M.edge));
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-80, 0);
  ctx.bezierCurveTo(-125, -80, -125, -230, -95, -290);
  ctx.lineTo(95, -290);
  ctx.bezierCurveTo(125, -230, 125, -80, 80, 0);
  ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.3;
  ctx.drawImage(TEX.brushed, -130, -300, 260, 300);
  ctx.restore();
  // rivet bands
  for (const by of [-270, -150, -30]) {
    ctx.strokeStyle = rgba(M.edge, 0.8); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-112, by); ctx.quadraticCurveTo(0, by + 18, 112, by); ctx.stroke();
    for (let i = -4; i <= 4; i++) rivet(ctx, i * 24, by + 8 - Math.abs(i) * 1.2, 4, M);
  }
  // chest gauge
  drawGauge(ctx, 0, -205, 36, st.gauge == null ? 0.6 : st.gauge, M);
  // chest grille
  ctx.fillStyle = rgba(M.edge, 0.9);
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); roundRect(ctx, i * 18 - 5, -120, 10, 70, 5); ctx.fill(); }
  // neck
  ctx.fillStyle = cylGrad(ctx, Md, -30, 0, 30, 0);
  ctx.fillRect(-28, -330, 56, 44);
  for (let k = 0; k < 4; k++) { ctx.strokeStyle = rgba(M.edge, 0.8); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, -322 + k * 11); ctx.lineTo(30, -322 + k * 11); ctx.stroke(); }
  // head
  ctx.save();
  ctx.translate(0, -330);
  ctx.rotate(st.head || 0);
  const hg = ctx.createLinearGradient(-80, -150, 80, 0);
  hg.addColorStop(0, rgba(M.hi)); hg.addColorStop(0.35, rgba(M.base)); hg.addColorStop(1, rgba(M.edge));
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(8, -62, 78, 72, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-72, -10); ctx.bezierCurveTo(-82, -90, -60, -140, 0, -142); ctx.bezierCurveTo(60, -140, 82, -90, 72, -10); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(M.edge); ctx.lineWidth = 3; ctx.stroke();
  // jaw grille
  ctx.fillStyle = rgba(M.edge, 0.85);
  for (let i = -2; i <= 2; i++) { ctx.fillRect(i * 14 - 3, -34, 6, 22); }
  // eye: a big lens in a brass cup (the soul of the machine)
  const ex = st.eyeX == null ? 14 : st.eyeX, ey = -86;
  const eye = st.eye == null ? 1 : st.eye;
  const ec = st.eyeCol || [255, 190, 80];
  ctx.fillStyle = cylGrad(ctx, M, ex - 40, ey, ex + 40, ey);
  ctx.beginPath(); ctx.arc(ex, ey, 40, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(M.edge); ctx.lineWidth = 3; ctx.stroke();
  const lg = ctx.createRadialGradient(ex - 6, ey - 6, 2, ex, ey, 28);
  lg.addColorStop(0, rgba(mixc([40, 44, 46], [255, 245, 200], eye)));
  lg.addColorStop(0.5, rgba(mixc([20, 24, 26], ec, eye)));
  lg.addColorStop(1, rgba(mixc([8, 10, 12], shade(ec, 0.35), eye)));
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(ex, ey, 28, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(ex - 9, ey - 10, 7, 4, -0.6, 0, TAU); ctx.fill();
  if (eye > 0.01) drawGlow(ctx, ex, ey, 110, ec, 0.55 * eye);
  // small second lens (monocle stack)
  ctx.fillStyle = cylGrad(ctx, Md, -52, -86, -18, -86);
  ctx.beginPath(); ctx.arc(-38, -88, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(mixc([20, 22, 24], shade(ec, 0.6), eye * 0.6));
  ctx.beginPath(); ctx.arc(-38, -88, 10, 0, TAU); ctx.fill();
  // hat
  if (st.hat === 'top') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-60, -152, 130, 16);
    const hh = ctx.createLinearGradient(-50, 0, 50, 0);
    hh.addColorStop(0, '#120d09'); hh.addColorStop(0.4, '#3b2c20'); hh.addColorStop(1, '#0b0806');
    ctx.fillStyle = hh;
    ctx.fillRect(-48, -270, 96, 124);
    ctx.fillRect(-82, -150, 164, 14);
    ctx.fillStyle = rgba(M.base); ctx.fillRect(-48, -172, 96, 16);
    for (let i = -2; i <= 2; i++) rivet(ctx, i * 18, -164, 3.5, M);
  } else if (st.hat === 'goggles') {
    ctx.fillStyle = '#2a1c12';
    ctx.fillRect(-80, -122, 160, 18);
    for (const gx of [-30, 30]) {
      ctx.fillStyle = cylGrad(ctx, METALS.copper, gx - 26, -112, gx + 26, -112);
      ctx.beginPath(); ctx.arc(gx, -122, 24, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(120,170,160,0.6)';
      ctx.beginPath(); ctx.arc(gx, -122, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(gx - 5, -127, 4, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
  // front arm
  hands.L = arm(92, -250, aL[0], aL[1], false);
  ctx.restore();
  // hand positions in parent space
  const tf = (p) => [x + (st.flip ? -1 : 1) * p[0] * s, y + p[1] * s];
  return { handL: tf(hands.L), handR: tf(hands.R), neck: tf([0, -320]), head: tf([0, -420]), shoulderL: tf([92, -250]), shoulderR: tf([-92, -250]), back: tf([-70, -260]) };
}

// ---- Airship ----------------------------------------------------------------------------
function drawAirship(ctx, x, y, s, t, st = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (st.flip ? -1 : 1), s);
  const bob = Math.sin(t * 0.9 + (st.seed || 0)) * 4;
  ctx.translate(0, bob);
  ctx.rotate(Math.sin(t * 0.7 + (st.seed || 0)) * 0.012);
  const env = st.env || [168, 120, 78];
  const L = 300, Hh = 92;
  // rigging
  ctx.strokeStyle = 'rgba(30,20,12,0.7)';
  ctx.lineWidth = 1.5;
  for (const fx of [-120, -60, 0, 60, 120]) { ctx.beginPath(); ctx.moveTo(fx, Hh * 0.75); ctx.lineTo(fx * 0.4, Hh + 50); ctx.stroke(); }
  // gondola
  const gg = ctx.createLinearGradient(0, Hh + 40, 0, Hh + 90);
  gg.addColorStop(0, '#6b4a2a'); gg.addColorStop(1, '#2a1a0e');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.moveTo(-70, Hh + 45); ctx.lineTo(70, Hh + 45); ctx.lineTo(56, Hh + 88); ctx.lineTo(-60, Hh + 88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(METALS.brass.base); ctx.fillRect(-72, Hh + 42, 144, 6);
  for (let i = 0; i < 6; i++) {
    const lit = st.lights == null ? 1 : st.lights;
    ctx.fillStyle = rgba(mixc([40, 46, 48], [255, 200, 110], lit));
    ctx.fillRect(-54 + i * 20, Hh + 56, 11, 12);
  }
  // envelope
  const eg = ctx.createLinearGradient(0, -Hh, 0, Hh);
  eg.addColorStop(0, rgba(shade(env, 1.35)));
  eg.addColorStop(0.35, rgba(env));
  eg.addColorStop(1, rgba(shade(env, 0.38)));
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.ellipse(0, 0, L, Hh, 0, 0, TAU); ctx.fill();
  // panel seams
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, L, Hh, 0, 0, TAU); ctx.clip();
  ctx.strokeStyle = rgba(shade(env, 0.5), 0.6);
  ctx.lineWidth = 2;
  for (let k = -5; k <= 5; k++) {
    const fx = k * L / 6;
    ctx.beginPath(); ctx.ellipse(fx, 0, 14, Hh * Math.sqrt(1 - (fx / L) ** 2) + 2, 0, 0, TAU); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(0, 0, L, Hh * 0.45, 0, 0, TAU); ctx.stroke();
  // brass bands
  ctx.fillStyle = rgba(METALS.brass.dk, 0.9);
  ctx.fillRect(-L, Hh * 0.55, L * 2, 6);
  ctx.restore();
  // dawn rim light on top
  ctx.strokeStyle = rgba([255, 214, 150], 0.5 * (st.rim == null ? 1 : st.rim));
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, L - 2, Hh - 2, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // tail fins
  ctx.fillStyle = rgba(shade(env, 0.6));
  ctx.beginPath(); ctx.moveTo(L - 60, -30); ctx.lineTo(L + 50, -Hh - 20); ctx.lineTo(L + 60, -10); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(L - 60, 30); ctx.lineTo(L + 50, Hh + 20); ctx.lineTo(L + 60, 10); ctx.closePath(); ctx.fill();
  // propeller (rotating blades seen side-on)
  const pa = st.prop == null ? t * 14 : st.prop;
  const px = L + 66;
  ctx.fillStyle = rgba(METALS.brass.dk);
  ctx.fillRect(L - 10, -5, 76, 10);
  for (let b = 0; b < 3; b++) {
    const a = pa + b * TAU / 3;
    const len = Math.sin(a) * 52;
    ctx.fillStyle = rgba(shade(METALS.brass.base, 0.6 + 0.4 * Math.abs(Math.cos(a))));
    ctx.beginPath(); ctx.ellipse(px, len / 2, 6, Math.abs(len / 2) + 2, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** A small bird silhouette with flapping wings. */
function drawBird(ctx, x, y, s, phase, col) {
  const f = Math.sin(phase);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-14, -f * 7);
  ctx.quadraticCurveTo(-6, -2 - f * 3, 0, 1);
  ctx.quadraticCurveTo(6, -2 - f * 3, 14, -f * 7);
  ctx.quadraticCurveTo(6, 1, 0, 4);
  ctx.quadraticCurveTo(-6, 1, -14, -f * 7);
  ctx.fill();
  ctx.restore();
}

/** An out-of-focus foreground gear (baked once, then rotated as a sprite). */
function blurredGearSprite(N, m, M, blur = 10, style = 'spokes') {
  const g = { N, m, r: (N * m) / 2, style, spokes: 5 };
  const S = Math.ceil((g.r + m * 2) * 2 + blur * 4);
  const s = makeCanvas(S, S);
  drawGear(s.getContext('2d'), g, { x: S / 2, y: S / 2, ang: 0, M, shadow: 0 });
  const out = makeCanvas(S, S);
  const o = out.getContext('2d');
  o.filter = `blur(${blur}px)`;
  o.drawImage(s, 0, 0);
  return out;
}
