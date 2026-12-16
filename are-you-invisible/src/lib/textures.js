// Procedural canvas textures. Everything generated in code, seeded = deterministic.
import * as THREE from 'three';
import { rng } from './anim.js';

export const FONT = '"HPM Inter", Inter, "Helvetica Neue", Arial, sans-serif';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function tex(canvas, { srgb = true, repeat = null, aniso = 8, mips = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = aniso;
  t.generateMipmaps = mips;
  t.needsUpdate = true;
  return t;
}

// Tileable value noise field (size x size), returns Float32Array in [0,1]
export function tileNoise(size, cells, seed, octaves = 4) {
  const out = new Float32Array(size * size);
  let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const c = cells << o;
    const r = rng(seed + o * 101);
    const g = new Float32Array(c * c);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * c, iy = Math.floor(fy), ty = fy - iy;
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * c, ix = Math.floor(fx), tx = fx - ix;
        const sx = tx * tx * (3 - 2 * tx);
        const a = g[(iy % c) * c + (ix % c)], b = g[(iy % c) * c + ((ix + 1) % c)];
        const d = g[((iy + 1) % c) * c + (ix % c)], e = g[((iy + 1) % c) * c + ((ix + 1) % c)];
        out[y * size + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (d * (1 - sx) + e * sx) * sy);
      }
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function fieldToCanvas(field, size, fn) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const [r, g, b] = fn(field[i], i);
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function noiseTexture(size = 256, cells = 8, seed = 1, octaves = 4, repeat = [1, 1]) {
  const f = tileNoise(size, cells, seed, octaves);
  return tex(fieldToCanvas(f, size, (v) => { const g = v * 255; return [g, g, g]; }), { srgb: false, repeat });
}

// ---------------------------------------------------------------- BRICK
export function brickTextures({ seed = 3, base = [150, 62, 44], size = 1024, rows = 24, cols = 8, paint = null } = {}) {
  const r = rng(seed);
  const col = makeCanvas(size, size), bump = makeCanvas(size, size), rough = makeCanvas(size, size);
  const c = col.getContext('2d'), b = bump.getContext('2d'), ro = rough.getContext('2d');
  const mortar = 0.11;
  c.fillStyle = '#8c857c'; c.fillRect(0, 0, size, size);
  b.fillStyle = '#202020'; b.fillRect(0, 0, size, size);
  ro.fillStyle = '#f0f0f0'; ro.fillRect(0, 0, size, size);
  const bh = size / rows, bw = size / cols;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * bw * 0.5;
    for (let x = -1; x <= cols; x++) {
      const x0 = x * bw + off, y0 = y * bh;
      const m = bh * mortar;
      const v = 0.75 + r() * 0.4, burnt = r() < 0.12 ? 0.6 : 1;
      const rr = Math.min(255, base[0] * v * burnt + (r() - 0.5) * 20), gg = Math.min(255, base[1] * v * burnt), bb = Math.min(255, base[2] * v * burnt);
      c.fillStyle = `rgb(${rr|0},${gg|0},${bb|0})`;
      c.fillRect(x0 + m, y0 + m, bw - 2 * m, bh - 2 * m);
      // speckle + soot
      for (let k = 0; k < 40; k++) {
        c.fillStyle = `rgba(${r() < 0.5 ? '30,20,15' : '220,190,170'},${r() * 0.18})`;
        c.fillRect(x0 + m + r() * (bw - 2 * m), y0 + m + r() * (bh - 2 * m), 1 + r() * 3, 1 + r() * 2);
      }
      const hgt = 170 + r() * 60;
      b.fillStyle = `rgb(${hgt|0},${hgt|0},${hgt|0})`;
      b.fillRect(x0 + m, y0 + m, bw - 2 * m, bh - 2 * m);
      // chipped corners
      if (r() < 0.3) { b.fillStyle = '#303030'; b.beginPath(); b.arc(x0 + m + (r() < 0.5 ? 0 : bw - 2 * m), y0 + m + r() * bh, 3 + r() * 6, 0, 7); b.fill(); }
      const rv = 170 + r() * 60;
      ro.fillStyle = `rgb(${rv|0},${rv|0},${rv|0})`;
      ro.fillRect(x0 + m, y0 + m, bw - 2 * m, bh - 2 * m);
    }
  }
  // grime streaks from top
  for (let i = 0; i < 60; i++) {
    const x = r() * size, w = 4 + r() * 30, h = r() * size * 0.5;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(20,18,16,${0.05 + r() * 0.12})`); g.addColorStop(1, 'rgba(20,18,16,0)');
    c.fillStyle = g; c.fillRect(x, 0, w, h);
  }
  if (paint) { c.globalCompositeOperation = 'multiply'; c.fillStyle = paint; c.fillRect(0, 0, size, size); c.globalCompositeOperation = 'source-over'; }
  return { map: tex(col), bump: tex(bump, { srgb: false }), rough: tex(rough, { srgb: false }) };
}

// ---------------------------------------------------------------- CONCRETE SIDEWALK
export function concreteTextures({ seed = 7, size = 1024, slabs = 4 } = {}) {
  const f = tileNoise(size, 16, seed, 5);
  const r = rng(seed);
  const col = fieldToCanvas(f, size, (v) => { const g = 120 + v * 70; return [g * 0.98, g * 0.97, g * 0.95]; });
  const bump = fieldToCanvas(f, size, (v) => { const g = 150 + v * 60; return [g, g, g]; });
  const rough = fieldToCanvas(f, size, (v) => { const g = 190 + v * 50; return [g, g, g]; });
  const c = col.getContext('2d'), b = bump.getContext('2d');
  const s = size / slabs;
  for (let i = 0; i <= slabs; i++) {
    for (const ctx of [c, b]) {
      ctx.fillStyle = ctx === c ? 'rgba(40,40,40,0.75)' : '#303030';
      ctx.fillRect(i * s - 3, 0, 6, size); ctx.fillRect(0, i * s - 3, size, 6);
    }
  }
  // stains and gum dots
  for (let i = 0; i < 140; i++) {
    c.fillStyle = `rgba(30,30,32,${0.05 + r() * 0.15})`;
    c.beginPath(); c.ellipse(r() * size, r() * size, 2 + r() * 18, 2 + r() * 12, r() * 3, 0, 7); c.fill();
  }
  // cracks
  c.strokeStyle = 'rgba(25,25,25,0.6)'; b.strokeStyle = '#202020';
  for (let i = 0; i < 6; i++) {
    let x = r() * size, y = r() * size;
    c.beginPath(); b.beginPath(); c.moveTo(x, y); b.moveTo(x, y);
    for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 40; c.lineTo(x, y); b.lineTo(x, y); }
    c.lineWidth = b.lineWidth = 1.5; c.stroke(); b.stroke();
  }
  return { map: tex(col), bump: tex(bump, { srgb: false }), rough: tex(rough, { srgb: false }) };
}

// ---------------------------------------------------------------- ASPHALT
export function asphaltTextures({ seed = 11, size = 1024 } = {}) {
  const f = tileNoise(size, 32, seed, 5);
  const r = rng(seed);
  const col = fieldToCanvas(f, size, (v) => { const g = 52 + v * 40; return [g, g, g * 1.03]; });
  const c = col.getContext('2d');
  // aggregate speckles
  for (let i = 0; i < 26000; i++) {
    const g = 40 + r() * 120;
    c.fillStyle = `rgba(${g|0},${g|0},${g|0},${0.25 + r() * 0.5})`;
    c.fillRect(r() * size, r() * size, 1 + r() * 2.2, 1 + r() * 2.2);
  }
  // tar snakes
  c.strokeStyle = 'rgba(12,12,14,0.65)'; c.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    let x = r() * size, y = r() * size; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 10; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; c.lineTo(x, y); }
    c.stroke();
  }
  const bump = fieldToCanvas(f, size, (v) => { const g = 110 + v * 120; return [g, g, g]; });
  const bc = bump.getContext('2d');
  for (let i = 0; i < 18000; i++) { const g = r() * 255; bc.fillStyle = `rgba(${g|0},${g|0},${g|0},0.5)`; bc.fillRect(r() * size, r() * size, 2, 2); }
  return { map: tex(col), bump: tex(bump, { srgb: false }) };
}

// Puddle mask for the hero area (non-tiling). white = water.
export function puddleMask({ seed = 21, size = 1024 } = {}) {
  const f = tileNoise(size, 6, seed, 5);
  const f2 = tileNoise(size, 24, seed + 9, 3);
  const can = fieldToCanvas(f, size, (v, i) => {
    let w = (v + (f2[i] - 0.5) * 0.12 - 0.5) * 7.0;
    w = Math.max(0, Math.min(1, w));
    const g = w * 255;
    return [g, g, g];
  });
  return tex(can, { srgb: false, aniso: 4 });
}

// ---------------------------------------------------------------- FABRIC STRIPES (awning)
export function stripeTexture({ a = '#c8201a', b = '#f4ead8', stripes = 12, size = 1024 } = {}) {
  const c = makeCanvas(size, size / 2), x = c.getContext('2d');
  const w = size / stripes;
  for (let i = 0; i < stripes; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * w, 0, w + 1, size); }
  // weave
  const r = rng(5);
  for (let y = 0; y < size / 2; y += 2) { x.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.03})`; x.fillRect(0, y, size, 1); }
  for (let xx = 0; xx < size; xx += 3) { x.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; x.fillRect(xx, 0, 1, size); }
  // weathering
  const g = x.createLinearGradient(0, 0, 0, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size / 2);
  return tex(c);
}

// ---------------------------------------------------------------- SHOP SIGN (painted metal)
export function shopSignTextures(text) {
  const W = 2048, H = 440;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(77);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7e1a12'); g.addColorStop(1, '#5a0f0a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // brushed + scratches
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(255,220,200,${r() * 0.05})`; x.fillRect(r() * W, r() * H, 20 + r() * 120, 1); }
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(230,200,180,${0.08 + r() * 0.15})`; x.beginPath(); const sx = r() * W, sy = r() * H; x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 80, sy + (r() - 0.5) * 20); x.stroke(); }
  // rust at edges
  for (let i = 0; i < 300; i++) { const e = r() < 0.5; x.fillStyle = `rgba(120,60,20,${r() * 0.35})`; x.beginPath(); x.arc(e ? r() * W : (r() < 0.5 ? r() * 30 : W - r() * 30), e ? (r() < 0.5 ? r() * 24 : H - r() * 24) : r() * H, 2 + r() * 8, 0, 7); x.fill(); }
  // border
  x.strokeStyle = '#e8d6b0'; x.lineWidth = 14; x.strokeRect(26, 26, W - 52, H - 52);
  x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.strokeRect(40, 40, W - 80, H - 80);
  // lettering (painted cream with drop shadow)
  x.font = `900 250px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillText(text, W / 2 + 8, H / 2 + 14);
  x.fillStyle = '#f3e4c2'; x.fillText(text, W / 2, H / 2 + 6);
  // metalness/roughness map
  const rc = makeCanvas(W, H), rx = rc.getContext('2d');
  rx.fillStyle = '#7a7a7a'; rx.fillRect(0, 0, W, H);
  for (let i = 0; i < 800; i++) { const v = 90 + r() * 100; rx.fillStyle = `rgb(${v|0},${v|0},${v|0})`; rx.fillRect(r() * W, r() * H, 10 + r() * 80, 2); }
  return { map: tex(c), rough: tex(rc, { srgb: false }) };
}

// Neon lettering: an emissive mask (tubes) for the sign
export function neonTexture(text, color = '#ff3b2f') {
  const W = 2048, H = 440;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.font = `900 250px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.strokeStyle = color; x.lineWidth = 16; x.strokeText(text, W / 2, H / 2 + 6);
  x.strokeStyle = '#fff4ee'; x.lineWidth = 5; x.strokeText(text, W / 2, H / 2 + 6);
  x.strokeStyle = color; x.lineWidth = 12; x.strokeRect(70, 70, W - 140, H - 140);
  x.strokeStyle = '#ffe9e0'; x.lineWidth = 4; x.strokeRect(70, 70, W - 140, H - 140);
  return tex(c);
}

// Cardboard sign with marker text
export function heldSignTexture(text) {
  const W = 1024, H = 512;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(42);
  x.fillStyle = '#c9a26b'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '240,210,160'},${r() * 0.08})`; x.fillRect(0, r() * H, W, 1 + r() * 3); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,50,20,${r() * 0.12})`; x.beginPath(); x.arc(r() * W, r() * H, 5 + r() * 40, 0, 7); x.fill(); }
  x.font = `900 150px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.save(); x.translate(W / 2, H / 2); x.rotate(-0.04);
  x.fillStyle = '#c4160e'; x.fillText(text, 0, 6);
  x.restore();
  x.strokeStyle = '#1b1b1b'; x.lineWidth = 10; x.strokeRect(18, 18, W - 36, H - 36);
  return tex(c);
}

// ---------------------------------------------------------------- BUILDING FACADE WINDOWS (distant city)
export function cityWindowTextures(seed = 5) {
  const W = 512, H = 1024;
  const col = makeCanvas(W, H), em = makeCanvas(W, H);
  const c = col.getContext('2d'), e = em.getContext('2d');
  const r = rng(seed);
  c.fillStyle = '#6b6360'; c.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.08})`; c.fillRect(r() * W, r() * H, 3, 3); }
  const cols = 6, rows = 16;
  for (let y = 0; y < rows; y++) for (let xx = 0; xx < cols; xx++) {
    const x0 = 18 + xx * (W - 36) / cols, y0 = 20 + y * (H - 40) / rows;
    const w = (W - 36) / cols - 26, h = (H - 40) / rows - 28;
    c.fillStyle = '#1e2228'; c.fillRect(x0, y0, w, h);
    c.fillStyle = 'rgba(160,180,200,0.25)'; c.fillRect(x0, y0, w, h * 0.35);
    if (r() < 0.55) {
      const warm = r();
      e.fillStyle = warm < 0.7 ? `rgb(255,${170 + r() * 60 | 0},${90 + r() * 60 | 0})` : `rgb(${150 + r() * 60 | 0},${200 + r() * 50 | 0},255)`;
      e.globalAlpha = 0.4 + r() * 0.6; e.fillRect(x0, y0, w, h); e.globalAlpha = 1;
    }
  }
  return { map: tex(col, { repeat: [1, 1] }), emissive: tex(em, { repeat: [1, 1] }) };
}

export function billboardTexture(lines, lit) {
  const W = 1024, H = 512;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  if (!lit) {
    x.fillStyle = '#d8d8d4'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#9a9a96'; x.font = `800 72px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(lines, W / 2, H / 2);
    const r = rng(9);
    for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(60,60,60,${r() * 0.1})`; x.fillRect(r() * W, r() * H, 30, 3); }
  } else {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ff2d1a'); g.addColorStop(0.6, '#ff7a18'); g.addColorStop(1, '#ffd23a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff8ec'; x.font = `900 150px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(lines, W / 2, H / 2 - 40);
    x.font = `800 58px ${FONT}`; x.fillStyle = '#3a0a04'; x.fillText('hot pepper media', W / 2, H / 2 + 100);
  }
  return tex(c);
}

// ---------------------------------------------------------------- SPRITES
export function radialSprite(stops, size = 128) {
  const c = makeCanvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

export function dustSprite(seed = 1) {
  const size = 128, c = makeCanvas(size, size), x = c.getContext('2d');
  const r = rng(seed);
  for (let i = 0; i < 14; i++) {
    const px = size / 2 + (r() - 0.5) * size * 0.35, py = size / 2 + (r() - 0.5) * size * 0.35, rad = size * (0.15 + r() * 0.22);
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, size, size);
  }
  return tex(c, { srgb: false });
}

export function flameSprite() {
  const size = 128, c = makeCanvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size * 0.62, 2, size / 2, size * 0.55, size * 0.48);
  g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.25, 'rgba(255,200,80,0.9)');
  g.addColorStop(0.55, 'rgba(255,90,20,0.55)'); g.addColorStop(1, 'rgba(120,10,0,0)');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(size / 2, 4);
  x.bezierCurveTo(size * 0.85, size * 0.4, size * 0.95, size * 0.8, size / 2, size * 0.98);
  x.bezierCurveTo(size * 0.05, size * 0.8, size * 0.15, size * 0.4, size / 2, 4); x.fill();
  return tex(c, { srgb: false });
}

export function starSprite() {
  const size = 256, c = makeCanvas(size, size), x = c.getContext('2d');
  x.translate(size / 2, size / 2);
  for (const [len, w, rot] of [[size * 0.5, 5, 0], [size * 0.5, 5, Math.PI / 2], [size * 0.25, 3, Math.PI / 4], [size * 0.25, 3, -Math.PI / 4]]) {
    x.save(); x.rotate(rot);
    const g = x.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, len, w, 0, 0, 7); x.fill(); x.restore();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, size * 0.18);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(-size / 2, -size / 2, size, size);
  return tex(c, { srgb: false });
}

export function heartSprite(color = '#ff2b55') {
  const s = 256, c = makeCanvas(s, s), x = c.getContext('2d');
  x.shadowColor = color; x.shadowBlur = 30;
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(s / 2, s * 0.84);
  x.bezierCurveTo(s * 0.08, s * 0.55, s * 0.12, s * 0.16, s / 2, s * 0.32);
  x.bezierCurveTo(s * 0.88, s * 0.16, s * 0.92, s * 0.55, s / 2, s * 0.84);
  x.fill();
  x.shadowBlur = 0;
  x.fillStyle = 'rgba(255,255,255,0.65)'; x.beginPath(); x.ellipse(s * 0.36, s * 0.36, s * 0.07, s * 0.04, -0.6, 0, 7); x.fill();
  return tex(c);
}

export function dollarSprite(color = '#3fff7a') {
  const s = 256, c = makeCanvas(s, s), x = c.getContext('2d');
  x.shadowColor = color; x.shadowBlur = 30;
  x.fillStyle = color; x.font = `900 220px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('$', s / 2, s / 2 + 10);
  return tex(c);
}

export function banknoteTexture() {
  const W = 512, H = 220, c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#9fc79a'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#2f5d34'; x.lineWidth = 8; x.strokeRect(10, 10, W - 20, H - 20);
  x.lineWidth = 2; x.strokeRect(24, 24, W - 48, H - 48);
  x.fillStyle = '#2f5d34'; x.font = `900 80px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('100', 90, H / 2); x.fillText('100', W - 90, H / 2);
  x.beginPath(); x.ellipse(W / 2, H / 2, 60, 75, 0, 0, 7); x.fillStyle = '#c9e2c2'; x.fill(); x.stroke();
  x.fillStyle = '#2f5d34'; x.font = `900 70px ${FONT}`; x.fillText('$', W / 2, H / 2 + 4);
  return tex(c);
}

export function phoneScreenTexture(seed, lit) {
  const W = 128, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(seed);
  if (!lit) {
    x.fillStyle = '#2a3038'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(120,130,140,0.5)'; x.fillRect(12, 20 + i * 28, 104 * (0.5 + r() * 0.5), 10); }
  } else {
    const hues = [[255, 59, 47], [255, 160, 30], [255, 220, 60], [255, 80, 140]];
    const h = hues[seed % hues.length];
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${h[0]},${h[1]},${h[2]})`); g.addColorStop(1, '#2a0a20');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.font = `900 52px ${FONT}`; x.textAlign = 'center';
    x.fillText(seed % 2 ? '♥' : '$', W / 2, 110);
    x.font = `800 18px ${FONT}`; x.fillText("SAL'S SHOP", W / 2, 160);
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(24, 190, 80, 22);
  }
  return tex(c);
}

export function featherTexture(seed = 1) {
  const W = 128, H = 512, c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(seed);
  x.clearRect(0, 0, W, H);
  // vane shape
  x.beginPath(); x.moveTo(W / 2, 0);
  x.bezierCurveTo(W * 1.0, H * 0.2, W * 0.95, H * 0.8, W / 2, H);
  x.bezierCurveTo(W * 0.05, H * 0.8, W * 0.0, H * 0.2, W / 2, 0); x.closePath();
  x.save(); x.clip();
  x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, W, H);
  // barbs
  for (let y = 0; y < H; y += 3) {
    const v = 170 + r() * 70;
    x.strokeStyle = `rgba(${v|0},${v|0},${v|0},0.7)`; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(W / 2, y); x.lineTo(0, y + 22); x.moveTo(W / 2, y); x.lineTo(W, y + 22); x.stroke();
  }
  // dark tip band
  const g = x.createLinearGradient(0, H * 0.75, 0, H);
  g.addColorStop(0, 'rgba(40,40,40,0)'); g.addColorStop(0.3, 'rgba(40,40,40,0.55)'); g.addColorStop(1, 'rgba(30,30,30,0.85)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.restore();
  // rachis
  x.strokeStyle = '#f2f2f2'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
  return tex(c);
}

export function woodTexture() {
  const W = 512, H = 128, c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(31);
  x.fillStyle = '#b07a45'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '90,50,20' : '210,160,110'},${0.1 + r() * 0.25})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const y = r() * H; x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * W / 8, y + Math.sin(k + i) * 3); x.stroke(); }
  return tex(c);
}

export function deckBottomTexture() {
  const W = 512, H = 128, c = makeCanvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#1b1b1b'); g.addColorStop(1, '#2a0a06');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) {
    x.fillStyle = i % 2 ? '#ffb020' : '#ff3a14';
    x.beginPath(); const bx = 40 + i * 50; x.moveTo(bx, H); x.quadraticCurveTo(bx + 30, H * 0.3, bx + 10, 10); x.quadraticCurveTo(bx + 60, H * 0.5, bx + 50, H); x.fill();
  }
  x.fillStyle = '#fff6e8'; x.font = `900 40px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HOT', W / 2, H / 2);
  return tex(c);
}

export function gripTexture() {
  const W = 256, H = 64, c = makeCanvas(W, H), x = c.getContext('2d');
  const r = rng(3);
  x.fillStyle = '#151515'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 4000; i++) { const v = 20 + r() * 50; x.fillStyle = `rgb(${v|0},${v|0},${v|0})`; x.fillRect(r() * W, r() * H, 1, 1); }
  return tex(c);
}

export function bagTexture() {
  const W = 256, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#e5261b'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff6e8'; x.font = `900 70px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('HPM', W / 2, H / 2);
  return tex(c);
}

// LED counter panel (dynamic). Returns {texture, draw(valueText, mode)}
export function makeCounterPanel(label) {
  const W = 1024, H = 640;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  const t = tex(c);
  let last = null;
  function draw(text, glitch = 0, lit = 1, seed = 0) {
    const key = text + '|' + glitch.toFixed(2) + '|' + lit.toFixed(2) + '|' + seed;
    if (key === last) return; last = key;
    x.fillStyle = '#07090b'; x.fillRect(0, 0, W, H);
    // dot grid
    x.fillStyle = 'rgba(255,255,255,0.035)';
    for (let yy = 8; yy < H; yy += 12) for (let xx = 8; xx < W; xx += 12) x.fillRect(xx, yy, 5, 5);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 74px ${FONT}`;
    x.fillStyle = `rgba(255,190,90,${0.55 + 0.45 * lit})`;
    x.fillText(label + ':', W / 2, 105);
    const rr = rng(seed + 1);
    const off = glitch > 0 ? (rr() - 0.5) * 60 * glitch : 0;
    x.font = `900 300px ${FONT}`;
    if (glitch > 0) {
      x.fillStyle = 'rgba(255,0,60,0.8)'; x.fillText(text, W / 2 + off - 14, 380);
      x.fillStyle = 'rgba(0,255,230,0.8)'; x.fillText(text, W / 2 - off + 14, 380);
    }
    x.shadowColor = lit > 0.5 ? '#ff5a1a' : '#ff9a40'; x.shadowBlur = 30;
    x.fillStyle = lit > 0.5 ? '#ffe2a0' : '#ffb35a';
    x.fillText(text, W / 2 + off * 0.3, 380);
    x.shadowBlur = 0;
    if (glitch > 0) {
      for (let i = 0; i < 10; i++) {
        const yy = rr() * H, hh = 4 + rr() * 30;
        x.drawImage(c, 0, yy, W, hh, (rr() - 0.5) * 120 * glitch, yy, W, hh);
      }
    }
    // scanlines
    x.fillStyle = 'rgba(0,0,0,0.25)';
    for (let yy = 0; yy < H; yy += 4) x.fillRect(0, yy, W, 1);
    t.needsUpdate = true;
  }
  return { texture: t, draw };
}

// Badge face texture
export function badgeFaceTexture(label, accent) {
  const S = 1024, c = makeCanvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(S * 0.4, S * 0.35, 20, S / 2, S / 2, S * 0.55);
  g.addColorStop(0, '#fff8ee'); g.addColorStop(1, '#f1dfc6');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // ring with label
  x.strokeStyle = accent; x.lineWidth = 120; x.beginPath(); x.arc(S / 2, S / 2, S * 0.43, 0, 7); x.stroke();
  x.fillStyle = '#fff'; x.font = `900 92px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  // curved text (top arc)
  const text = label;
  const R = S * 0.43;
  const total = Math.min(Math.PI * 1.25, text.length * 0.115);
  for (let i = 0; i < text.length; i++) {
    const a = -Math.PI / 2 - total / 2 + (i + 0.5) * (total / text.length);
    x.save(); x.translate(S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R); x.rotate(a + Math.PI / 2);
    x.fillText(text[i], 0, 4); x.restore();
  }
  // bottom stars
  x.fillStyle = '#ffd34a';
  for (let i = -1; i <= 1; i++) {
    const a = Math.PI / 2 + i * 0.32;
    x.save(); x.translate(S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R);
    x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 16 : 38; const aa = k * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } x.fill(); x.restore();
  }
  return tex(c);
}
