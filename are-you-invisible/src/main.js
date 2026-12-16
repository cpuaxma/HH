// Engine bootstrap: deterministic frame renderer + preview UI + render API (used by render/render.mjs)
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Story } from './story.js';
import { Pipeline } from './post/pipeline.js';
import { U } from './lib/materials.js';
import { drawSubtitles, drawEndCard, checkSubtitles } from './overlay.js';
import { scheduleAll, renderOffline, encodeWAV } from './audio.js';
import { buildSRT } from './srt.js';
import { clamp } from './lib/anim.js';

const params = new URLSearchParams(location.search);
const RENDER_MODE = params.has('render');
const qualityName = params.get('quality') || (RENDER_MODE ? 'final' : 'preview');
const Q = CONFIG.quality[qualityName] || CONFIG.quality.preview;
const DEBUG_CAM = params.get('cam') ? params.get('cam').split(',').map(Number) : null;
const OW = CONFIG.video.width, OH = CONFIG.video.height, FPS = CONFIG.video.fps, DUR = CONFIG.video.duration;

async function loadFonts() {
  const faces = [new FontFace('HPM Inter', 'url(fonts/Inter-ExtraBold.otf)', { weight: '800' }), new FontFace('HPM Inter', 'url(fonts/Inter-Black.otf)', { weight: '900' })];
  await Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff)).catch((e) => console.warn('font', e))));
}

class Engine {
  constructor(q) {
    this.q = q;
    this.W = Math.round(OW * q.scale); this.H = Math.round(OH * q.scale);
    this.gl = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas: this.gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
    r.setPixelRatio(1); r.setSize(this.W, this.H, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    this.r = r;
    this.out = document.createElement('canvas'); this.out.width = OW; this.out.height = OH;
    this.ctx = this.out.getContext('2d');
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(42, OW / OH, 0.05, 1200);
    this.story = new Story(r, this.scene, this.cam, q);
    this.pipe = new Pipeline(r, this.W, this.H, q);
  }

  renderFrame(t) {
    const q = this.q, story = this.story;
    t = clamp(t, 0, DUR - 1e-4);
    const P = story.apply(t, true);
    if (DEBUG_CAM) { this.cam.position.set(DEBUG_CAM[0], DEBUG_CAM[1], DEBUG_CAM[2]); this.cam.lookAt(DEBUG_CAM[3], DEBUG_CAM[4], DEBUG_CAM[5]); if (DEBUG_CAM[6]) this.cam.fov = DEBUG_CAM[6]; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); P.focus = this.cam.position.distanceTo(new THREE.Vector3(DEBUG_CAM[3], DEBUG_CAM[4], DEBUG_CAM[5])); P.whip = null; }
    // planar reflection for wet pavement (center time)
    if (t < CONFIG.beats.endCard) {
      const refl = this.pipe.renderReflection(this.scene, this.cam, story.city.groundMeshes, 0.0);
      U.reflTex.value = refl.texture; U.reflMatrix.value.copy(refl.matrix);
    }
    const N = Math.max(1, q.motionBlurSamples | 0);
    const shot = story.shotAt(t);
    const span = q.shutter / FPS;
    const offs = [];
    if (N > 1) {
      for (let i = 0; i < N; i++) offs.push((i / (N - 1) - 0.5) * span);
      offs.sort((a, b) => Math.abs(b) - Math.abs(a)); // closest to center rendered last (its depth drives AO/DOF)
    }
    this.pipe.render(this.scene, this.cam, (i) => {
      if (N > 1 && !DEBUG_CAM) story.apply(clamp(t + offs[i], shot.t0, shot.t1 - 1e-4), false);
    }, N, P);
    // composite: 3D frame + burned-in subtitles + end-card typography
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.gl, 0, 0, OW, OH);
    drawEndCard(c, t);
    drawSubtitles(c, t);
    return P;
  }
}

// ------------------------------------------------------------------ BOOT
const status = document.getElementById('status');
const setStatus = (s) => { if (status) status.textContent = s; };
let engine;

async function boot() {
  setStatus('Loading fonts…');
  await loadFonts();
  setStatus('Building world…');
  await new Promise((r) => setTimeout(r, 10));
  engine = new Engine(Q);
  // warm up: compile shaders for both looks
  for (const t of [1, 5.5, 12, 15, 27.5]) engine.renderFrame(t);
  window.__engine = engine;
  window.__ready = true;
  setStatus('');
  if (!RENDER_MODE) setupUI();
  else { document.body.classList.add('render'); }
}

// ------------------------------------------------------------------ RENDER API (Puppeteer)
window.__renderFrame = (frame, type = 'image/png', quality = 0.95) => {
  engine.renderFrame(frame / FPS);
  return engine.out.toDataURL(type, quality);
};
window.__renderAudio = async () => {
  const buf = await renderOffline();
  const wav = encodeWAV(buf);
  const bytes = new Uint8Array(wav);
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
};
window.__srt = () => buildSRT(CONFIG);
window.__check = () => checkSubtitles(engine.ctx);

// ------------------------------------------------------------------ PREVIEW UI
function setupUI() {
  const view = document.getElementById('view');
  view.appendChild(engine.out);
  const play = document.getElementById('play'), restart = document.getElementById('restart'), scrub = document.getElementById('scrub');
  const time = document.getElementById('time'), mute = document.getElementById('mute'), qual = document.getElementById('quality'), srtBtn = document.getElementById('srt');
  const fpsEl = document.getElementById('fps');
  qual.value = qualityName;
  qual.onchange = () => { const u = new URL(location.href); u.searchParams.set('quality', qual.value); location.href = u.toString(); };
  scrub.max = DUR; scrub.step = 1 / FPS;
  let t = parseFloat(params.get('t') || '0') || 0, playing = false, audioCtx = null, ctxStart = 0, tStart = 0, wallStart = 0, muted = false;
  let lastFrame = performance.now(), fpsAvg = 0;
  const stopAudio = () => { if (audioCtx) { audioCtx.close(); audioCtx = null; } };
  const startAudio = () => {
    stopAudio();
    if (muted) return;
    audioCtx = new AudioContext({ sampleRate: CONFIG.audio.sampleRate });
    ctxStart = audioCtx.currentTime + 0.08;
    scheduleAll(audioCtx, audioCtx.destination, t, ctxStart);
  };
  const doPlay = () => { if (t >= DUR - 0.05) t = 0; playing = true; tStart = t; wallStart = performance.now() + 80; startAudio(); play.textContent = 'Pause'; };
  const doPause = () => { playing = false; stopAudio(); play.textContent = 'Play'; };
  play.onclick = () => (playing ? doPause() : doPlay());
  restart.onclick = () => { t = 0; doPlay(); };
  scrub.oninput = () => { t = parseFloat(scrub.value); if (playing) { doPause(); } draw(); };
  mute.onclick = () => { muted = !muted; mute.textContent = muted ? 'Sound: off' : 'Sound: on'; if (playing) startAudio(); };
  srtBtn.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buildSRT(CONFIG)], { type: 'text/plain' })); a.download = 'final.srt'; a.click(); };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); play.click(); }
    if (e.code === 'ArrowRight') { t = Math.min(DUR, t + (e.shiftKey ? 1 : 1 / FPS)); doPause(); draw(); }
    if (e.code === 'ArrowLeft') { t = Math.max(0, t - (e.shiftKey ? 1 : 1 / FPS)); doPause(); draw(); }
    if (e.code === 'KeyR' || e.code === 'Home') { e.preventDefault(); restart.click(); }
  });
  function draw() {
    engine.renderFrame(t);
    scrub.value = t; time.textContent = `${t.toFixed(2)}s  /  frame ${Math.round(t * FPS)}`;
  }
  function loop() {
    if (playing) {
      t = audioCtx ? tStart + Math.max(0, audioCtx.currentTime - ctxStart) : tStart + Math.max(0, (performance.now() - wallStart) / 1000);
      if (t >= DUR) { t = DUR - 1e-3; draw(); doPause(); }
      else draw();
      const now = performance.now(); fpsAvg = fpsAvg * 0.9 + (1000 / Math.max(1, now - lastFrame)) * 0.1; lastFrame = now;
      fpsEl.textContent = `${fpsAvg.toFixed(0)} fps (${qualityName})`;
    }
    requestAnimationFrame(loop);
  }
  draw();
  const probs = checkSubtitles(engine.ctx);
  if (probs.length) console.warn('Subtitle check:', probs); else console.log('Subtitle check: OK');
  loop();
}

boot().catch((e) => { console.error(e); setStatus('Error: ' + e.message); window.__error = String(e && e.stack || e); });
