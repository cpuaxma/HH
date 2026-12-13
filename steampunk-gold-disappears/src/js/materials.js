// Metals, riveted plates, pipes, rivets and baked textures.
'use strict';

// Each metal: hi (specular), lt (lit), base, dk (shadow), edge (deep crevice).
const METALS = {
  gold: { hi: hex('#FFF3C4'), lt: hex('#F6D27A'), base: hex('#E8B84A'), dk: hex('#9A6A1E'), edge: hex('#4A300C') },
  brass: { hi: hex('#F5DFA0'), lt: hex('#D9B066'), base: hex('#B5893B'), dk: hex('#6E4E1E'), edge: hex('#2E200C') },
  copper: { hi: hex('#F6C3A0'), lt: hex('#D98A5C'), base: hex('#B8643A'), dk: hex('#6A3218'), edge: hex('#2A1208') },
  bronze: { hi: hex('#B89870'), lt: hex('#7A5A38'), base: hex('#4A3320'), dk: hex('#2A1C10'), edge: hex('#120C06') },
  steel: { hi: hex('#D8D9D4'), lt: hex('#9EA09B'), base: hex('#77797A'), dk: hex('#3E4142'), edge: hex('#1A1C1D') },
  dull: { hi: hex('#A9ADA9'), lt: hex('#80847F'), base: hex('#62666A'), dk: hex('#383C3F'), edge: hex('#16191B') },
  iron: { hi: hex('#8C8A84'), lt: hex('#55534E'), base: hex('#38352F'), dk: hex('#1E1C19'), edge: hex('#0A0908') },
};
function metal(a, b, t) {
  const A = typeof a === 'string' ? METALS[a] : a;
  if (b === undefined || t <= 0) return A;
  const Bm = typeof b === 'string' ? METALS[b] : b;
  if (t >= 1) return Bm;
  return { hi: mixc(A.hi, Bm.hi, t), lt: mixc(A.lt, Bm.lt, t), base: mixc(A.base, Bm.base, t), dk: mixc(A.dk, Bm.dk, t), edge: mixc(A.edge, Bm.edge, t) };
}
/** Same metal under dimmer light (k < 1) — used for things further back in the haze. */
function dimMetal(M, k, tint) {
  const f = (c) => (tint ? mixc(shade(c, k), tint, 1 - k) : shade(c, k));
  return { hi: f(M.hi), lt: f(M.lt), base: f(M.base), dk: f(M.dk), edge: f(M.edge) };
}

/** A lit linear gradient across a box: light from upper left. */
function litGrad(ctx, M, x, y, w, h, dir = 'diag') {
  let g;
  if (dir === 'v') g = ctx.createLinearGradient(x, y, x, y + h);
  else if (dir === 'h') g = ctx.createLinearGradient(x, y, x + w, y);
  else g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  g.addColorStop(0, rgba(M.lt));
  g.addColorStop(0.18, rgba(M.hi));
  g.addColorStop(0.35, rgba(M.base));
  g.addColorStop(0.75, rgba(M.dk));
  g.addColorStop(1, rgba(M.base));
  return g;
}
/** Cylinder shading (pipes, bolts, rods) along an axis. */
function cylGrad(ctx, M, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(M.dk));
  g.addColorStop(0.22, rgba(M.lt));
  g.addColorStop(0.32, rgba(M.hi));
  g.addColorStop(0.45, rgba(M.base));
  g.addColorStop(0.8, rgba(M.dk));
  g.addColorStop(1, rgba(M.edge));
  return g;
}

function rivet(ctx, x, y, r, M, light = 1) {
  ctx.fillStyle = rgba(M.edge, 0.55);
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y + r * 0.45, r * 1.05, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, rgba(shade(M.hi, light)));
  g.addColorStop(0.45, rgba(shade(M.base, light)));
  g.addColorStop(1, rgba(shade(M.dk, light)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function screwHead(ctx, x, y, r, M, ang) {
  rivet(ctx, x, y, r, M);
  ctx.strokeStyle = rgba(M.edge, 0.8);
  ctx.lineWidth = Math.max(1, r * 0.25);
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * r * 0.7, y - Math.sin(ang) * r * 0.7);
  ctx.lineTo(x + Math.cos(ang) * r * 0.7, y + Math.sin(ang) * r * 0.7);
  ctx.stroke();
}

// ---- Baked noise textures ------------------------------------------------------------
const TEX = {};
function bakeTextures() {
  // grime: low-frequency stains for metal plates (multiply)
  TEX.grime = (() => {
    const w = 540, h = 960, c = makeCanvas(w, h), g = c.getContext('2d');
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm2(x / 90, y / 90, 5, 3);
      const s = fbm2(x / 14, y / 30, 3, 9);
      const v = clamp(0.55 + (n - 0.5) * 1.3 + (s - 0.5) * 0.35);
      const i = (y * w + x) * 4;
      img.data[i] = 255 * v; img.data[i + 1] = 245 * v; img.data[i + 2] = 230 * v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  })();
  // brushed: fine horizontal streaks (overlay)
  TEX.brushed = (() => {
    const w = 512, h = 512, c = makeCanvas(w, h), g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const rnd = mulberry32(7);
    const rows = new Float32Array(h);
    for (let y = 0; y < h; y++) rows[y] = rnd();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = 0.5 + (rows[y] - 0.5) * 0.5 + (noise2(x / 40, y * 3, 2) - 0.5) * 0.4;
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255 * clamp(v); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  })();
  // film grain tiles (overlay, cycled per frame)
  TEX.grain = [];
  for (let k = 0; k < 6; k++) {
    const w = 360, h = 640, c = makeCanvas(w, h), g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const rnd = mulberry32(100 + k);
    for (let i = 0; i < w * h; i++) {
      // roughly gaussian
      const v = (rnd() + rnd() + rnd() - 1.5) * 0.9;
      const p = clamp(0.5 + v * 0.5) * 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = p;
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    TEX.grain.push(c);
  }
  // vignette
  TEX.vignette = (() => {
    const c = makeCanvas(W, H), g = c.getContext('2d');
    const gr = g.createRadialGradient(W / 2, H * 0.47, H * 0.22, W / 2, H * 0.5, H * 0.72);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.6, 'rgba(10,6,2,0.22)');
    gr.addColorStop(1, 'rgba(6,3,1,0.78)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    return c;
  })();
}

/**
 * A wall of riveted metal plates (baked once per scene into its background layer).
 * opts: {M, cols, rows, rivetGap, light:[lx,ly], seed}
 */
function drawPlateWall(ctx, x, y, w, h, opts) {
  const M = opts.M;
  const rnd = mulberry32(opts.seed || 1);
  const pw = w / opts.cols, ph = h / opts.rows;
  for (let r = 0; r < opts.rows; r++) {
    const stagger = r % 2 ? pw * 0.5 : 0;
    for (let c = -1; c < opts.cols + 1; c++) {
      const px = x + c * pw + stagger, py = y + r * ph;
      if (px > x + w || px + pw < x) continue;
      const k = 0.82 + rnd() * 0.3;
      const Mk = dimMetal(M, k);
      // plate body
      const g = ctx.createLinearGradient(px, py, px + pw * 0.4, py + ph);
      g.addColorStop(0, rgba(Mk.lt));
      g.addColorStop(0.5, rgba(Mk.base));
      g.addColorStop(1, rgba(Mk.dk));
      ctx.fillStyle = g;
      ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
      // bevel: light top/left, dark bottom/right
      ctx.fillStyle = rgba(Mk.hi, 0.35);
      ctx.fillRect(px + 2, py + 2, pw - 4, 3);
      ctx.fillRect(px + 2, py + 2, 3, ph - 4);
      ctx.fillStyle = rgba(Mk.edge, 0.7);
      ctx.fillRect(px + 2, py + ph - 5, pw - 4, 3);
      ctx.fillRect(px + pw - 5, py + 2, 3, ph - 4);
      // seam
      ctx.strokeStyle = rgba(M.edge, 0.95);
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
      // rivets along edges
      const gap = opts.rivetGap || 46;
      const rr = opts.rivetR || 5;
      const nx = Math.max(2, Math.round((pw - 24) / gap));
      const ny = Math.max(2, Math.round((ph - 24) / gap));
      for (let i = 0; i <= nx; i++) {
        const rx = px + 12 + (pw - 24) * i / nx;
        rivet(ctx, rx, py + 12, rr, Mk);
        rivet(ctx, rx, py + ph - 12, rr, Mk);
      }
      for (let j = 1; j < ny; j++) {
        const ry = py + 12 + (ph - 24) * j / ny;
        rivet(ctx, px + 12, ry, rr, Mk);
        rivet(ctx, px + pw - 12, ry, rr, Mk);
      }
    }
  }
  // grime + streaks
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = opts.grime == null ? 0.85 : opts.grime;
  ctx.drawImage(TEX.grime, x, y, w, h);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.18;
  ctx.drawImage(TEX.brushed, x, y, w, h);
  ctx.restore();
  // rust drips under some rivets
  ctx.save();
  for (let i = 0; i < (opts.drips || 14); i++) {
    const dx = x + rnd() * w, dy = y + rnd() * h, len = 40 + rnd() * 140;
    const g = ctx.createLinearGradient(dx, dy, dx, dy + len);
    g.addColorStop(0, 'rgba(70,30,10,0.35)');
    g.addColorStop(1, 'rgba(70,30,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(dx, dy, 3 + rnd() * 5, len);
  }
  ctx.restore();
}

/** A pipe run along a polyline, with flanges and bolts at the joints. */
function drawPipe(ctx, pts, r, M, opts = {}) {
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;
    // shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = r * 2;
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y0 + 9);
    ctx.lineTo(x1 + 6, y1 + 9);
    ctx.stroke();
    // gradient across the pipe, lit from the upper left
    const gx0 = x0 - nx * r, gy0 = y0 - ny * r, gx1 = x0 + nx * r, gy1 = y0 + ny * r;
    const flip = (gy0 > gy1) || (Math.abs(gy0 - gy1) < 1e-3 && gx0 > gx1);
    ctx.strokeStyle = flip ? cylGrad(ctx, M, gx1, gy1, gx0, gy0) : cylGrad(ctx, M, gx0, gy0, gx1, gy1);
    ctx.lineWidth = r * 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // joints: flanges
  for (let i = 0; i < pts.length; i++) {
    if (opts.noEnds && (i === 0 || i === pts.length - 1)) continue;
    const [x, y] = pts[i];
    const fr = r * 1.45;
    const g = ctx.createRadialGradient(x - fr * 0.4, y - fr * 0.4, fr * 0.1, x, y, fr);
    g.addColorStop(0, rgba(M.hi));
    g.addColorStop(0.5, rgba(M.base));
    g.addColorStop(1, rgba(M.dk));
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(x + 5, y + 7, fr, 0, TAU); ctx.fill();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, fr, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(M.edge, 0.8);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + 0.3;
      rivet(ctx, x + Math.cos(a) * fr * 0.74, y + Math.sin(a) * fr * 0.74, Math.max(2, r * 0.16), M);
    }
  }
  ctx.restore();
}

/** Pressure gauge. needle: 0..1 across the dial. */
function drawGauge(ctx, x, y, r, needle, M, opts = {}) {
  // bezel
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(x + r * 0.08, y + r * 0.12, r * 1.12, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, rgba(M.hi)); g.addColorStop(0.4, rgba(M.base)); g.addColorStop(1, rgba(M.edge));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, TAU); ctx.fill();
  const g2 = ctx.createLinearGradient(x + r, y + r, x - r, y - r);
  g2.addColorStop(0, rgba(M.lt)); g2.addColorStop(0.5, rgba(M.base)); g2.addColorStop(1, rgba(M.dk));
  ctx.fillStyle = g2;
  ctx.beginPath(); ctx.arc(x, y, r * 1.0, 0, TAU); ctx.fill();
  // dial face (parchment)
  const face = opts.face || PAL.parchment;
  const fg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 0.9);
  fg.addColorStop(0, rgba(shade(face, 1.02)));
  fg.addColorStop(1, rgba(shade(face, 0.7)));
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, TAU); ctx.fill();
  // ticks
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  ctx.strokeStyle = 'rgba(40,25,10,0.85)';
  for (let i = 0; i <= 40; i++) {
    const a = lerp(a0, a1, i / 40);
    const L = i % 5 === 0 ? 0.16 : 0.08;
    ctx.lineWidth = i % 5 === 0 ? Math.max(1.2, r * 0.03) : Math.max(0.7, r * 0.015);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.lineTo(x + Math.cos(a) * r * (0.82 - L), y + Math.sin(a) * r * (0.82 - L));
    ctx.stroke();
  }
  // red zone
  ctx.strokeStyle = 'rgba(150,40,20,0.75)';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath(); ctx.arc(x, y, r * 0.76, lerp(a0, a1, 0.8), a1); ctx.stroke();
  // needle
  const na = lerp(a0, a1, needle);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(na);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.06); ctx.lineTo(r * 0.72, r * 0.06 + 2); ctx.lineTo(-r * 0.12, r * 0.12); ctx.fill();
  ctx.fillStyle = '#1d120a';
  ctx.beginPath(); ctx.moveTo(-r * 0.15, -r * 0.035); ctx.lineTo(r * 0.74, 0); ctx.lineTo(-r * 0.15, r * 0.035); ctx.closePath(); ctx.fill();
  ctx.restore();
  rivet(ctx, x, y, r * 0.08, METALS.brass);
  // glass glare
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, TAU); ctx.clip();
  const gg = ctx.createLinearGradient(x - r, y - r, x + r * 0.2, y + r * 0.2);
  gg.addColorStop(0, 'rgba(255,250,235,0.32)');
  gg.addColorStop(0.45, 'rgba(255,250,235,0.06)');
  gg.addColorStop(0.5, 'rgba(255,250,235,0)');
  ctx.fillStyle = gg;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** A brass valve wheel (hand wheel) with N spokes. */
function drawValveWheel(ctx, x, y, r, ang, M, spokes = 5) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = r * 0.2;
  ctx.beginPath(); ctx.arc(x + 4, y + 6, r, 0, TAU); ctx.stroke();
  for (let i = 0; i < spokes; i++) {
    const a = ang + i / spokes * TAU;
    ctx.strokeStyle = rgba(M.dk);
    ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke();
    ctx.strokeStyle = rgba(M.lt, 0.7);
    ctx.lineWidth = r * 0.04;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.02); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r - r * 0.02); ctx.stroke();
  }
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, rgba(M.hi)); g.addColorStop(0.35, rgba(M.base)); g.addColorStop(0.7, rgba(M.dk)); g.addColorStop(1, rgba(M.base));
  ctx.strokeStyle = g;
  ctx.lineWidth = r * 0.18;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.restore();
  rivet(ctx, x, y, r * 0.2, M);
}
