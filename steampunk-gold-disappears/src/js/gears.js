// Gears and gear trains.
//
// Physics rules enforced here (and checked by tools/qa.js through window.__gearQA):
//  * every gear in a train has a module m; pitch radius r = N * m / 2
//  * meshing gears share a module and sit exactly r1 + r2 apart
//  * a meshing child turns the opposite way at omega_child = -omega_parent * N_parent / N_child
//  * gears on the same axle share their angle
//  * the child's phase is set so that a tooth of one always sits in a gap of the other
'use strict';

const GEAR_TRAINS = [];

/**
 * spec: [{id, N, m, x, y}  (root)
 *        {id, N, m?, mesh: parentId, dir: radians}  (meshes with parent, placed along dir)
 *        {id, N, m, axle: parentId, phase?}]  (same axle as parent)
 * Extra drawing props (style, spokes, metal, scale...) are kept on each gear.
 */
function makeTrain(name, spec) {
  const byId = {};
  const gears = [];
  for (const s of spec) {
    const g = Object.assign({}, s);
    if (s.mesh) {
      const p = byId[s.mesh];
      g.m = s.m || p.m;
      if (Math.abs(g.m - p.m) > 1e-9) throw new Error('module mismatch ' + s.id);
      const d = (p.N * p.m + g.N * g.m) / 2;
      g.x = p.x + Math.cos(s.dir) * d;
      g.y = p.y + Math.sin(s.dir) * d;
      g.parent = p;
      g.kind = 'mesh';
    } else if (s.axle) {
      const p = byId[s.axle];
      g.x = p.x; g.y = p.y;
      g.parent = p;
      g.kind = 'axle';
    } else g.kind = 'root';
    g.r = g.N * g.m / 2;
    g.angle = 0;
    byId[g.id] = g;
    gears.push(g);
  }
  const train = {
    name, gears, byId,
    /** Set the driver (first gear) angle; every other angle follows from the meshes. */
    update(a) {
      for (const g of gears) {
        if (g.kind === 'root') g.angle = a + (g.phase || 0);
        else if (g.kind === 'axle') g.angle = g.parent.angle + (g.phase || 0);
        else {
          const p = g.parent, th = g.dir;
          g.angle = th + Math.PI + Math.PI / g.N - (p.N / g.N) * (p.angle - th);
        }
      }
      return train;
    },
  };
  GEAR_TRAINS.push(train);
  return train;
}

/** Numerical QA of every train: spacing, direction and speed ratio. */
window.__gearQA = function () {
  const out = [];
  for (const tr of GEAR_TRAINS) {
    tr.update(0.3);
    const a0 = tr.gears.map((g) => g.angle);
    tr.update(0.3 + 1e-3);
    const a1 = tr.gears.map((g) => g.angle);
    const w = a1.map((v, i) => (v - a0[i]) / 1e-3);
    tr.gears.forEach((g, i) => {
      if (g.kind !== 'mesh') return;
      const pi = tr.gears.indexOf(g.parent);
      const dist = Math.hypot(g.x - g.parent.x, g.y - g.parent.y);
      const want = g.r + g.parent.r;
      const ratio = w[i] / w[pi];
      const wantRatio = -g.parent.N / g.N;
      // tooth/gap phase: the parent's tooth on the line of centres must face the child's gap
      const th = Math.atan2(g.y - g.parent.y, g.x - g.parent.x);
      const pPitch = TAU / g.parent.N, cPitch = TAU / g.N;
      const pOff = (((g.parent.angle - th) % pPitch) + pPitch) % pPitch;
      const cOff = (((g.angle - (th + Math.PI)) % cPitch) + cPitch) % cPitch;
      const phaseOk = Math.abs(pOff / pPitch + cOff / cPitch - 0.5) < 1e-6 || Math.abs(pOff / pPitch + cOff / cPitch - 1.5) < 1e-6 ||
        Math.abs(((pOff / pPitch + cOff / cPitch) % 1) - 0.5) < 1e-6;
      out.push({
        train: tr.name, pair: g.parent.id + '->' + g.id, Np: g.parent.N, Nc: g.N,
        spacingErr: +(dist - want).toFixed(4), ratio: +ratio.toFixed(5), wantRatio: +wantRatio.toFixed(5),
        opposite: ratio < 0, ok: Math.abs(dist - want) < 0.01 && Math.abs(ratio - wantRatio) < 1e-4 && ratio < 0 && phaseOk, phaseOk,
      });
    });
  }
  return out;
};

/** Build the outline (teeth + lightening windows) of a gear as a path. */
function gearPath(ctx, g, x, y, ang) {
  const N = g.N, m = g.m, r = g.r;
  const ra = r + m * 0.95, rr = r - m * 1.15;
  const p = TAU / N;
  const aR = p * 0.29, aT = p * 0.165;
  ctx.moveTo(x + Math.cos(ang - p / 2) * rr, y + Math.sin(ang - p / 2) * rr);
  for (let i = 0; i < N; i++) {
    const a0 = ang + i * p;
    ctx.arc(x, y, rr, a0 - p / 2, a0 - aR);
    ctx.lineTo(x + Math.cos(a0 - aT) * ra, y + Math.sin(a0 - aT) * ra);
    ctx.arc(x, y, ra, a0 - aT, a0 + aT);
    ctx.lineTo(x + Math.cos(a0 + aR) * rr, y + Math.sin(a0 + aR) * rr);
    ctx.arc(x, y, rr, a0 + aR, a0 + p / 2);
  }
  ctx.closePath();
  const style = g.style || 'spokes';
  const rim = g.rimIn != null ? g.rimIn : rr - Math.max(m * 1.4, r * 0.13);
  const hub = g.hub != null ? g.hub : r * 0.27;
  if (style === 'spokes') {
    const S = g.spokes || 5;
    const sw = g.spokeW || Math.max(m * 0.9, r * 0.075);
    for (let s = 0; s < S; s++) {
      const b0 = ang + (s / S) * TAU + (g.spokePhase || 0), b1 = b0 + TAU / S;
      const dOut = Math.asin(Math.min(0.9, sw / rim)), dIn = Math.asin(Math.min(0.9, sw / (hub + 1)));
      ctx.moveTo(x + Math.cos(b0 + dOut) * rim, y + Math.sin(b0 + dOut) * rim);
      ctx.arc(x, y, rim, b0 + dOut, b1 - dOut);
      ctx.lineTo(x + Math.cos(b1 - dIn) * hub, y + Math.sin(b1 - dIn) * hub);
      ctx.arc(x, y, hub, b1 - dIn, b0 + dIn, true);
      ctx.closePath();
    }
  } else if (style === 'ring') {
    ctx.moveTo(x + rim, y);
    ctx.arc(x, y, rim, 0, TAU, true);
  } else if (style === 'holes') {
    const S = g.spokes || 6;
    const hr = (rim - hub) * 0.36, hd = (rim + hub) / 2;
    for (let s = 0; s < S; s++) {
      const b = ang + (s / S) * TAU + (g.spokePhase || 0);
      const cx = x + Math.cos(b) * hd, cy = y + Math.sin(b) * hd;
      ctx.moveTo(cx + hr, cy);
      ctx.arc(cx, cy, hr, 0, TAU, true);
    }
  }
}

/**
 * Draw one gear. Lighting stays fixed in the world while the geometry turns, so the
 * brushed-metal highlight shimmers across the teeth like the real thing.
 * opts: {M, glow (0..1), detail (0..1), shadow (px), alpha, ang (override)}
 */
function drawGear(ctx, g, opts = {}) {
  const M = opts.M || METALS[g.metal || 'brass'];
  const x = opts.x != null ? opts.x : g.x, y = opts.y != null ? opts.y : g.y;
  const ang = opts.ang != null ? opts.ang : g.angle;
  const r = g.r, m = g.m;
  const ra = r + m * 0.95, rr = r - m * 1.15;
  const rim = g.rimIn != null ? g.rimIn : rr - Math.max(m * 1.4, r * 0.13);
  const hub = g.hub != null ? g.hub : r * 0.27;
  const detail = opts.detail == null ? 1 : opts.detail;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;

  // drop shadow onto whatever is behind
  const sh = opts.shadow == null ? Math.max(4, r * 0.05) : opts.shadow;
  if (sh > 0) {
    ctx.fillStyle = 'rgba(8,5,2,0.28)';
    ctx.beginPath(); gearPath(ctx, g, x + sh * 1.4, y + sh * 2, ang); ctx.fill('evenodd');
    ctx.fillStyle = 'rgba(8,5,2,0.3)';
    ctx.beginPath(); gearPath(ctx, g, x + sh * 0.6, y + sh * 0.9, ang); ctx.fill('evenodd');
  }

  // body thickness: the tooth flanks and rim side, seen below-right of the face
  const th = opts.thick == null ? Math.max(2, m * 0.34) : opts.thick;
  if (th > 0) {
    ctx.fillStyle = rgba(M.edge);
    ctx.beginPath(); gearPath(ctx, g, x + th * 0.75, y + th, ang); ctx.fill('evenodd');
    ctx.fillStyle = rgba(M.dk);
    ctx.beginPath(); gearPath(ctx, g, x + th * 0.4, y + th * 0.55, ang); ctx.fill('evenodd');
  }

  ctx.beginPath();
  gearPath(ctx, g, x, y, ang);
  // brushed, anisotropic face: a conic gradient fixed to the light
  const cg = ctx.createConicGradient(-Math.PI * 0.75, x, y);
  cg.addColorStop(0, rgba(M.hi));
  cg.addColorStop(0.05, rgba(M.lt));
  cg.addColorStop(0.14, rgba(M.base));
  cg.addColorStop(0.26, rgba(mixc(M.dk, M.edge, 0.35)));
  cg.addColorStop(0.38, rgba(M.base));
  cg.addColorStop(0.47, rgba(M.lt));
  cg.addColorStop(0.5, rgba(M.hi));
  cg.addColorStop(0.53, rgba(M.lt));
  cg.addColorStop(0.62, rgba(M.base));
  cg.addColorStop(0.76, rgba(mixc(M.dk, M.edge, 0.35)));
  cg.addColorStop(0.88, rgba(M.base));
  cg.addColorStop(0.95, rgba(M.lt));
  cg.addColorStop(1, rgba(M.hi));
  ctx.fillStyle = cg;
  ctx.fill('evenodd');
  // broad light falloff from the upper left
  const lg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  lg.addColorStop(0, rgba(M.hi, 0.22));
  lg.addColorStop(0.45, rgba(M.base, 0));
  lg.addColorStop(1, rgba(M.edge, 0.6));
  ctx.fillStyle = lg;
  ctx.fill('evenodd');
  // bevel edge
  const eg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  eg.addColorStop(0, rgba(M.hi, 0.95));
  eg.addColorStop(0.45, rgba(M.lt, 0.5));
  eg.addColorStop(0.55, rgba(M.dk, 0.6));
  eg.addColorStop(1, rgba(M.edge, 0.95));
  ctx.strokeStyle = eg;
  ctx.lineWidth = Math.max(1, m * 0.16);
  ctx.stroke();

  if (detail > 0.2) {
    // engraved grooves: dark line with a lit lip below it
    const groove = (rad, w = 1) => {
      ctx.lineWidth = Math.max(0.8, m * 0.1 * w);
      ctx.strokeStyle = rgba(M.edge, 0.75);
      ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(M.hi, 0.35);
      ctx.beginPath(); ctx.arc(x + 0.8, y + 1.2, rad, 0, TAU); ctx.stroke();
    };
    groove(rr - m * 0.45);
    if (g.style !== 'solid') groove(rim + m * 0.35);
    if (g.style === 'solid' || g.style === 'holes') groove((rim + hub) * 0.5 + (rim - hub) * 0.42, 0.8);
    // filigree dots between the grooves
    if (g.filigree && detail > 0.6) {
      const rad = (rr - m * 0.45 + rim + m * 0.35) / 2;
      const n = Math.round(g.N * 1.5);
      for (let i = 0; i < n; i++) {
        const a = ang + (i + 0.5) / n * TAU;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        ctx.fillStyle = rgba(M.edge, 0.55);
        ctx.beginPath(); ctx.arc(px, py, m * 0.16, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(M.hi, 0.4);
        ctx.beginPath(); ctx.arc(px - m * 0.05, py - m * 0.06, m * 0.07, 0, TAU); ctx.fill();
      }
    }
  }

  if (g.style === 'ring') { ctx.restore(); return; }
  // hub boss
  const hb = hub * 0.78;
  const hg = ctx.createRadialGradient(x - hb * 0.35, y - hb * 0.4, hb * 0.1, x, y, hb);
  hg.addColorStop(0, rgba(M.hi));
  hg.addColorStop(0.5, rgba(M.base));
  hg.addColorStop(1, rgba(M.dk));
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.arc(x + hb * 0.06, y + hb * 0.1, hb, 0, TAU); ctx.fill();
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(x, y, hb, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(M.edge, 0.8);
  ctx.lineWidth = Math.max(1, hb * 0.04);
  ctx.stroke();
  if (detail > 0.3) {
    const nb = g.bolts || 6;
    for (let i = 0; i < nb; i++) {
      const a = ang + i / nb * TAU;
      rivet(ctx, x + Math.cos(a) * hb * 0.66, y + Math.sin(a) * hb * 0.66, Math.max(1.5, hb * 0.09), M);
    }
  }
  // axle
  const ax = hb * 0.32;
  const agr = ctx.createRadialGradient(x + ax * 0.3, y + ax * 0.3, ax * 0.1, x, y, ax);
  agr.addColorStop(0, rgba(METALS.iron.lt));
  agr.addColorStop(1, rgba(METALS.iron.edge));
  ctx.fillStyle = agr;
  ctx.beginPath(); ctx.arc(x, y, ax, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(M.hi, 0.5);
  ctx.lineWidth = Math.max(1, ax * 0.12);
  ctx.beginPath(); ctx.arc(x, y, ax * 1.08, Math.PI * 1.0, Math.PI * 1.6); ctx.stroke();
  // key slot (shows rotation clearly)
  ctx.fillStyle = rgba(METALS.iron.edge);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillRect(ax * 0.55, -ax * 0.2, ax * 0.55, ax * 0.4);
  ctx.restore();
  ctx.restore();
}
