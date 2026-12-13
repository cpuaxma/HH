// Scene transitions (0.4-0.6 s): spray-paint splash wipe, paint-roller wipe,
// and a wall "flip" to a freshly painted section. No plain fades.
import { W, H, C, TAU, clamp, lerp, ease, rng, hexA, makeCanvas, ctx2d, clearCtx } from './core.js';

export function transitionAt(list, t) {
  for (const tr of list) if (t >= tr.t0 && t < tr.t0 + tr.dur) return tr;
  return null;
}

const mask = makeCanvas(), mctx = ctx2d(mask);

function splatPath(cx, cy, r, seed) {
  const R = rng(seed), p = new Path2D();
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const rr = r * (0.78 + R() * 0.3) * (R() < 0.18 ? 1.3 : 1);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
  }
  p.closePath();
  for (let i = 0; i < 14; i++) {
    const a = R() * TAU, d = r * (1.05 + R() * 0.55), s = r * (0.04 + R() * 0.1);
    p.moveTo(cx + Math.cos(a) * d + s, cy + Math.sin(a) * d);
    p.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, TAU);
  }
  // streaks
  for (let i = 0; i < 6; i++) {
    const a = R() * TAU, w = r * 0.07;
    p.moveTo(cx + Math.cos(a - 0.1) * r * 0.8, cy + Math.sin(a - 0.1) * r * 0.8);
    p.lineTo(cx + Math.cos(a) * r * (1.4 + R() * 0.4), cy + Math.sin(a) * r * (1.4 + R() * 0.4));
    p.lineTo(cx + Math.cos(a + 0.1) * r * 0.8 + w, cy + Math.sin(a + 0.1) * r * 0.8);
  }
  return p;
}

const SPL = [[0.3, 0.3, 0], [0.75, 0.22, 0.05], [0.55, 0.58, 0.02], [0.2, 0.75, 0.08], [0.82, 0.8, 0.1], [0.5, 0.95, 0.12], [0.08, 0.05, 0.06]];

export function drawTransition(ctx, tr, t, A, B) {
  const u = clamp((t - tr.t0) / tr.dur);
  if (tr.type === 'splash') {
    ctx.drawImage(A, 0, 0);
    const col = tr.col || C.mag;
    const cover = (k) => SPL.forEach(([x, y, d], i) => {
      const e = ease('power3.out')(clamp((k - d) / 0.6));
      if (e > 0) mctx.fill(splatPath(x * W, y * H, e * 720, 40 + i));
    });
    // 1) paint splats hit the old scene
    clearCtx(mctx); mctx.fillStyle = '#000'; cover(u * 1.6);
    const layer = makeTmp();
    clearCtx(layer.x); layer.x.fillStyle = col; layer.x.fillRect(0, 0, W, H);
    // splat shading (overspray rim)
    layer.x.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 40; i++) { const r = rng(i + 3); layer.x.beginPath(); layer.x.arc(r() * W, r() * H, 3 + r() * 10, 0, TAU); layer.x.fill(); }
    // wet paint: a diagonal sheen and runs that keep dripping while it covers
    const sh = layer.x.createLinearGradient(0, 0, W, H);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.42, 'rgba(255,255,255,0.16)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.03)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)');
    layer.x.fillStyle = sh; layer.x.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) {
      const r = rng(i + 77), x = r() * W, y0 = r() * H * 0.8, w = 8 + r() * 14, len = (80 + r() * 380) * clamp(u * 1.8 - r() * 0.3);
      layer.x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.12)';
      layer.x.fillRect(x - w / 2, y0, w, len); layer.x.beginPath(); layer.x.arc(x, y0 + len, w * 0.75, 0, TAU); layer.x.fill();
    }
    layer.x.globalCompositeOperation = 'destination-in'; layer.x.drawImage(mask, 0, 0); layer.x.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer.c, 0, 0);
    // 2) the new scene is painted in through a second wave of splats
    clearCtx(mctx); mctx.fillStyle = '#000'; cover((u - 0.38) * 1.9);
    clearCtx(layer.x); layer.x.drawImage(B, 0, 0);
    layer.x.globalCompositeOperation = 'destination-in'; layer.x.drawImage(mask, 0, 0); layer.x.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer.c, 0, 0);
  } else if (tr.type === 'roller') {
    // a paint roller sweeps down; above it the fresh coat shows the new scene
    const e = ease('power2.inOut')(u);
    const y = lerp(-140, H + 160, e);
    ctx.drawImage(A, 0, 0);
    ctx.save();
    const p = new Path2D(); p.moveTo(0, 0); p.lineTo(W, 0);
    const R = rng(9);
    for (let i = 0; i <= 30; i++) p.lineTo(W - (i / 30) * W, y + (R() - 0.5) * 22 + Math.sin(i * 1.7) * 6);
    p.closePath();
    ctx.clip(p); ctx.drawImage(B, 0, 0);
    // roller streak texture on the fresh coat near the edge
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 12; i++) ctx.fillRect(40 + i * 88, y - 260, 8, 250);
    ctx.restore();
    // paint drips under the edge + the roller itself
    ctx.save();
    const col = tr.col || C.cyan;
    ctx.fillStyle = col;
    for (let i = 0; i < 9; i++) { const x = 60 + i * 120 + R() * 40, l = 20 + R() * 60 * e; ctx.beginPath(); ctx.roundRect(x, y - 6, 12, l, 6); ctx.fill(); }
    ctx.fillStyle = col; ctx.fillRect(-10, y - 30, W + 20, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-10, y - 6, W + 20, 16);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.strokeRect(-10, y - 30, W + 20, 40);
    // handle
    ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.strokeStyle = '#d8d8d8';
    ctx.beginPath(); ctx.moveTo(W * 0.5, y - 30); ctx.lineTo(W * 0.5, y - 90); ctx.lineTo(W * 0.58, y - 130); ctx.lineTo(W * 0.58, y - 260); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.restore();
  } else if (tr.type === 'flip') {
    // wall panel flips around a vertical axis to a new painted section
    const e = ease('power2.inOut')(u);
    const ang = e * Math.PI;
    const src = ang < Math.PI / 2 ? A : B;
    const th = ang < Math.PI / 2 ? ang : Math.PI - ang;
    // the dim wall behind the panel (never an empty black frame, even edge-on)
    ctx.fillStyle = '#060607'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.22; ctx.drawImage(src, -W * 0.1, -H * 0.1, W * 1.2, H * 1.2); ctx.restore();
    const strips = 36, sw = W / strips, f = 2600;
    // the panel is a thick slab: its near side face (concrete, bolted) shows while it turns
    {
      const dir = ang < Math.PI / 2 ? 1 : -1, D = 150;
      const xe = -dir * W / 2, ze = xe * Math.sin(th) * dir, s = f / (f + ze);
      const X = W / 2 + xe * Math.cos(th) * s, w = D * Math.sin(th) * s, hh = H * s;
      const x0 = dir > 0 ? X - w : X;
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, '#3a3a3f'); g.addColorStop(0.5, '#56565c'); g.addColorStop(1, '#2e2e33');
      ctx.fillStyle = g; ctx.fillRect(x0, H / 2 - hh / 2, w + 1, hh);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let k = 1; k < 8; k++) ctx.fillRect(x0, H / 2 - hh / 2 + (hh * k) / 8, w + 1, 6 * s);
      ctx.fillStyle = C.ink; ctx.fillRect(x0 - 3, H / 2 - hh / 2, 6, hh); ctx.fillRect(x0 + w - 3, H / 2 - hh / 2, 6, hh);
    }
    for (let i = 0; i < strips; i++) {
      const x0 = i * sw - W / 2, x1 = x0 + sw;
      const dir = ang < Math.PI / 2 ? 1 : -1;
      const px0 = x0 * Math.cos(th), z0 = x0 * Math.sin(th) * dir;
      const px1 = x1 * Math.cos(th), z1 = x1 * Math.sin(th) * dir;
      const s0 = f / (f + z0), s1 = f / (f + z1);
      const X0 = W / 2 + px0 * s0, X1 = W / 2 + px1 * s1;
      const hh = H * (s0 + s1) / 2;
      ctx.drawImage(src, i * sw, 0, sw + 1, H, Math.min(X0, X1), H / 2 - hh / 2, Math.abs(X1 - X0) + 1, hh);
    }
    ctx.fillStyle = `rgba(0,0,0,${Math.sin(th) * 0.55})`; ctx.fillRect(0, 0, W, H);
  }
}

let tmp = null;
function makeTmp() { if (!tmp) { const c = makeCanvas(); tmp = { c, x: ctx2d(c) }; } return tmp; }
