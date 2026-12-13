// Frame renderer. window.renderFrame(n) draws frame n (30 fps) deterministically:
// per scene, wall (depth 0.6) -> characters (1.0) -> lamp light map -> puddle
// reflections -> foreground (1.35); then mood saturation, unfiltered accents,
// Arabic cards, scene transitions, film grain and vignette.
import { W, H, FPS, DUR, C, clamp, lerp, ease, makeCanvas, ctx2d, clearCtx, shake, CUES, hexA, hash } from './core.js';
import { OX, OY, lightMap, lampLevel, drawLamp, puddleReflect, drawRain } from './wall.js';
import { buildScenes } from './scenes.js';
import { drawTransition, transitionAt } from './transitions.js';
import { drawCard } from './text.js';

const out = document.getElementById('out');
const octx = ctx2d(out);
const world = makeCanvas(), wctx = ctx2d(world);
const bufA = makeCanvas(), actx = ctx2d(bufA);
const bufB = makeCanvas(), bctx = ctx2d(bufB);
if (location.search.includes('fit')) document.body.classList.add('fit');

async function loadFonts() {
  const F = (fam, file, w = 'normal', range) => new FontFace(fam, `url(node_modules/@fontsource/${file})`, { weight: w, unicodeRange: range });
  const faces = [
    F('Cairo', 'cairo/files/cairo-arabic-900-normal.woff2', '900', 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F, U+060C, U+061F'),
    F('Cairo', 'cairo/files/cairo-latin-900-normal.woff2', '900', 'U+0000-00FF, U+2010-205F, U+20AC, U+2122'),
    F('Permanent Marker', 'permanent-marker/files/permanent-marker-latin-400-normal.woff2'),
    F('Bangers', 'bangers/files/bangers-latin-400-normal.woff2'),
    F('Anton', 'anton/files/anton-latin-400-normal.woff2'),
  ];
  for (const f of faces) { await f.load(); document.fonts.add(f); }
  await document.fonts.ready;
}
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

// ---------------------------------------------------------------- post FX
let grain = [], vignette;
function buildPost() {
  for (let k = 0; k < 6; k++) {
    const c = makeCanvas(540, 960), x = ctx2d(c), id = x.createImageData(540, 960);
    let s = 1234 + k * 999;
    for (let i = 0; i < id.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0; const v = s >>> 24;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0); grain.push(c);
  }
  vignette = makeCanvas(); const v = ctx2d(vignette);
  const g = v.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.5, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  v.fillStyle = g; v.fillRect(0, 0, W, H);
}
function post(ctx, f) {
  ctx.save();
  ctx.drawImage(vignette, 0, 0);
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.11;
  const g = grain[f % grain.length];
  const ox = Math.floor(hash(f * 1.3) * 60), oy = Math.floor(hash(f * 2.7) * 60);
  ctx.drawImage(g, -ox, -oy, W + 120, H + 120);
  ctx.restore();
}

// ---------------------------------------------------------------- scene render
function camMatrix(ctx, cam, depth) {
  const k = 1 + (cam.z - 1) * depth;
  ctx.setTransform(k, 0, 0, k, cam.fx - cam.fx * k + (cam.dx + cam.sx) * depth, cam.fy - cam.fy * k + (cam.dy + cam.sy) * depth);
}

function renderScene(sc, t, target) {
  const lt = t - sc.t0, dur = sc.t1 - sc.t0;
  const push = sc.push ?? 0.04;
  const pz = ease('sine.inOut')(clamp(lt / dur));
  const [sx, sy] = shake(t, sc.shakes || []);
  const cam = { z: 1 + push * pz, fx: sc.focus?.[0] ?? W / 2, fy: sc.focus?.[1] ?? H * 0.45, dx: (sc.drift?.[0] ?? 0) * pz, dy: (sc.drift?.[1] ?? 0) * pz, sx, sy };
  sc.cam = cam;
  const x = wctx;
  clearCtx(x);
  // wall
  camMatrix(x, cam, 0.6);
  x.drawImage(sc.wall, -OX, -OY);
  sc.drawWall?.(x, t);
  // characters / props
  camMatrix(x, cam, 1);
  sc.drawMain?.(x, t);
  // lighting
  x.setTransform(1, 0, 0, 1, 0, 0);
  const lvl = lampLevel(t) * (sc.lamp ?? 1);
  x.globalCompositeOperation = 'multiply';
  x.drawImage(lightMap(lvl, sc.ambient ?? 0.5, sc.lampTint), 0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  puddleReflect(x, world, t, 0.3);
  // foreground
  camMatrix(x, cam, 1.35);
  sc.drawFg?.(x, t);
  drawRain(x, t, sc.rain ? sc.rain(t) : 0);
  x.setTransform(1, 0, 0, 1, 0, 0);
  camMatrix(x, cam, 1.35);
  drawLamp(x, t, lvl);
  x.setTransform(1, 0, 0, 1, 0, 0);

  // compose to target with mood grading
  const tc = target;
  clearCtx(tc);
  const sat = sc.sat ? sc.sat(t) : 1;
  const bri = sc.bri ? sc.bri(t) : 1;
  tc.filter = `saturate(${sat.toFixed(3)}) brightness(${bri.toFixed(3)})${sc.contrast ? ` contrast(${sc.contrast(t).toFixed(3)})` : ''}`;
  tc.drawImage(world, 0, 0);
  tc.filter = 'none';
  // unfiltered accents (blood red, alarm light, gold return)
  camMatrix(tc, cam, 1);
  sc.drawAccent?.(tc, t);
  tc.setTransform(1, 0, 0, 1, 0, 0);
  const al = sc.alarm ? sc.alarm(t) : 0;
  if (al > 0.001) {
    tc.save(); tc.globalCompositeOperation = 'screen';
    const g = tc.createRadialGradient(W / 2, 0, 50, W / 2, H * 0.3, H);
    g.addColorStop(0, hexA(C.blood, 0.85 * al)); g.addColorStop(1, hexA(C.blood, 0.12 * al));
    tc.fillStyle = g; tc.fillRect(0, 0, W, H);
    tc.globalCompositeOperation = 'multiply'; tc.fillStyle = `rgba(255,${Math.round(255 - 120 * al)},${Math.round(255 - 130 * al)},1)`; tc.fillRect(0, 0, W, H);
    tc.restore();
  }
  // UI (cards) – no camera, they're stuck on the lens
  sc.drawUI?.(tc, t);
}

let SCENES = [], TRANS = [], GLOBALS = [];
window.renderFrame = (f) => {
  const t = f / FPS;
  const tr = transitionAt(TRANS, t);
  octx.setTransform(1, 0, 0, 1, 0, 0);
  if (tr) {
    renderScene(tr.a, t, actx);
    renderScene(tr.b, t, bctx);
    clearCtx(octx);
    drawTransition(octx, tr, t, bufA, bufB);
  } else {
    const sc = SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];
    renderScene(sc, t, actx);
    octx.drawImage(bufA, 0, 0);
  }
  for (const c of GLOBALS) drawCard(octx, t, c);
  post(octx, f);
};

window.getCues = () => CUES.slice().sort((a, b) => a.t - b.t);

(async () => {
  await loadFonts();
  const logo = await loadImage('build/logo_graffiti.png').catch(() => loadImage('assets/logo.png'));
  buildPost();
  const built = buildScenes({ logo, query: location.search });
  SCENES = built.scenes; TRANS = built.transitions; GLOBALS = built.globals;
  window.__cards = built.cards.map((c) => ({ t0: c.t0, t1: c.t1, lines: c.lines }));
  window.__scenes = SCENES.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1, push: s.push ?? 0.04 }));
  // plate geometry for scripts/qa.mjs (layout is computed on first draw)
  window.__cardGeom = () => built.cards.map((c) => (c._lay ? { t0: c.t0, y: c.y, pw: c._lay.pw, ph: c._lay.ph, fs: c._lay.fs, lines: c.lines.length } : null));
  window.__ready = true;
  const m = location.search.match(/[?&]t=([\d.]+)/);
  if (m) window.renderFrame(Math.round(parseFloat(m[1]) * FPS));
  else if (location.search.includes('play')) {
    const st = performance.now();
    const loop = () => { const f = Math.floor(((performance.now() - st) / 1000) * FPS) % (DUR * FPS); window.renderFrame(f); requestAnimationFrame(loop); };
    loop();
  } else window.renderFrame(0);
})();
