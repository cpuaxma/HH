// Mechanical scene transitions: iris diaphragm, sliding brass shutters, rolling gear wipe.
// Each takes p in [0, 1]: 0 = open (scene visible), 1 = fully closed.
'use strict';

const Transitions = (() => {
  function blade(ctx, pts, M, edgeA, edgeB, u) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    const g = ctx.createLinearGradient(edgeA[0], edgeA[1], edgeA[0] + u[0] * 900, edgeA[1] + u[1] * 900);
    g.addColorStop(0, rgba(M.lt));
    g.addColorStop(0.04, rgba(M.hi));
    g.addColorStop(0.12, rgba(M.base));
    g.addColorStop(0.6, rgba(M.dk));
    g.addColorStop(1, rgba(M.edge));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.25;
    ctx.drawImage(TEX.brushed, -200, -200, W + 400, H + 400);
    ctx.restore();
    // leading edge: lit lip and a dark shadow cast onward
    ctx.lineWidth = 3;
    ctx.strokeStyle = rgba(M.hi, 0.9);
    ctx.beginPath(); ctx.moveTo(edgeA[0], edgeA[1]); ctx.lineTo(edgeB[0], edgeB[1]); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = rgba(M.edge, 0.9);
    ctx.beginPath(); ctx.moveTo(edgeA[0] + u[0] * 5, edgeA[1] + u[1] * 5); ctx.lineTo(edgeB[0] + u[0] * 5, edgeB[1] + u[1] * 5); ctx.stroke();
  }

  function iris(ctx, p, t) {
    if (p <= 0) return;
    const n = 9;
    const a = (1 - p) * 1130;
    const rot = p * 0.95;
    const cx = W / 2, cy = H / 2;
    const M = METALS.brass;
    // housing shadow vignette deepens as it closes
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.35 * p})`;
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, a + 40, 0, TAU, true); ctx.fill();
    ctx.restore();
    for (let i = 0; i < n; i++) {
      const th = rot + (i / n) * TAU;
      const u = [Math.cos(th), Math.sin(th)], tv = [-u[1], u[0]];
      const T = [cx + u[0] * a, cy + u[1] * a];
      const L = 2600, F = 2600;
      const A = [T[0] - tv[0] * 120, T[1] - tv[1] * 120];
      const Bp = [T[0] + tv[0] * L, T[1] + tv[1] * L];
      const pts = [A, Bp, [Bp[0] + u[0] * F, Bp[1] + u[1] * F], [A[0] + u[0] * F, A[1] + u[1] * F]];
      // soft shadow of this blade onto the previous one
      ctx.save();
      ctx.translate(-u[0] * 10 + 4, -u[1] * 10 + 6);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
      ctx.restore();
      blade(ctx, pts, dimMetal(M, 0.82 + 0.18 * hash1(i)), A, Bp, u);
      // pivot rivet
      const pv = [T[0] + u[0] * 300 + tv[0] * 260, T[1] + u[1] * 300 + tv[1] * 260];
      rivet(ctx, pv[0], pv[1], 13, M);
    }
  }

  function slat(ctx, x, y, w, h, M, vertical, seed) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 6, y + 10, w, h);
    const g = vertical ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, rgba(M.hi));
    g.addColorStop(0.1, rgba(M.lt));
    g.addColorStop(0.45, rgba(M.base));
    g.addColorStop(0.9, rgba(M.dk));
    g.addColorStop(1, rgba(M.edge));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(TEX.brushed, x, y, Math.max(w, 512), Math.max(h, 512));
    ctx.restore();
    // grooves and rivets
    ctx.strokeStyle = rgba(M.edge, 0.7);
    ctx.lineWidth = 2;
    if (vertical) {
      ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + 20); ctx.lineTo(x + w * 0.5, y + h - 20); ctx.stroke();
      for (let yy = y + 30; yy < y + h - 20; yy += 70) { rivet(ctx, x + 18, yy, 5, M); rivet(ctx, x + w - 18, yy, 5, M); }
    } else {
      ctx.beginPath(); ctx.moveTo(x + 20, y + h * 0.5); ctx.lineTo(x + w - 20, y + h * 0.5); ctx.stroke();
      ctx.strokeStyle = rgba(M.hi, 0.35);
      ctx.beginPath(); ctx.moveTo(x + 20, y + h * 0.5 + 2); ctx.lineTo(x + w - 20, y + h * 0.5 + 2); ctx.stroke();
      for (let xx = x + 30; xx < x + w - 20; xx += 70) { rivet(ctx, xx, y + 18, 5, M); rivet(ctx, xx, y + h - 18, 5, M); }
    }
  }

  function shutter(ctx, p, vertical) {
    if (p <= 0) return;
    const n = vertical ? 6 : 8;
    const size = (vertical ? W : H) / n;
    for (let i = 0; i < n; i++) {
      const pi = EZ('power3.out')(clamp((p - i * 0.045) / (1 - 0.32)));
      if (pi <= 0) continue;
      const M = dimMetal(METALS.brass, 0.78 + 0.22 * hash1(i * 3));
      const fromStart = i % 2 === 0;
      if (vertical) {
        const x = i * size, h = H + 40;
        const y = fromStart ? -h + pi * h : H - pi * h;
        slat(ctx, x - 1, y - (fromStart ? 0 : 0), size + 2, h, M, true, i);
      } else {
        const y = i * size, w = W + 40;
        const x = fromStart ? -w + pi * w : W - pi * w;
        slat(ctx, x, y - 1, w, size + 2, M, false, i);
      }
    }
  }

  const bigGear = { N: 60, m: (2 * 1250) / 60, r: 1250, style: 'solid', filigree: true, bolts: 12, hub: 330 };
  function gearWipe(ctx, u) {
    // u in [0,1] across the whole transition: rolls in from the right, out to the left
    const s = EZ('power2.inOut')(u);
    const cx = W / 2 + 2700 * (1 - 2 * s);
    if (Math.abs(cx - W / 2) > 2700) return;
    const ang = (cx - W / 2) / bigGear.r;
    drawGear(ctx, bigGear, { x: cx, y: H / 2, ang, M: METALS.brass, shadow: 18, detail: 1 });
    drawGlow(ctx, cx - 500, H / 2 - 700, 600, [255, 200, 120], 0.2);
  }

  /** Draw the transition overlay for time t, if any. Returns the phase info. */
  function draw(ctx, t) {
    for (const tr of TL.TRANSITIONS) {
      const a = tr.at - tr.dur / 2, b = tr.at + tr.dur / 2;
      if (t < a || t > b) continue;
      const u = (t - a) / tr.dur;
      if (tr.kind === 'gearWipe') { gearWipe(ctx, u); continue; }
      const p = u < 0.5 ? EZ('power2.in')(u / 0.5) : 1 - EZ('power2.out')((u - 0.5) / 0.5);
      if (tr.kind === 'iris') iris(ctx, p, t);
      else if (tr.kind === 'shutterH') shutter(ctx, p, false);
      else if (tr.kind === 'shutterV') shutter(ctx, p, true);
    }
  }
  return { draw, iris, shutter, gearWipe };
})();
