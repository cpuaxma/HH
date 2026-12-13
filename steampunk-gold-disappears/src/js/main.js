// Frame compositor. render(t) draws the whole frame for time t (seconds).
//
// A paused GSAP master timeline carries the scene schedule (labels + the active-scene
// switch). render(t) seeks it, then every scene draws itself as a pure function of time.
'use strict';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

const SCENE_IMPL = {
  hook: () => HookScene,
  city: () => (typeof CityScene !== 'undefined' ? CityScene : null),
  vault: () => (typeof VaultScene !== 'undefined' ? VaultScene : null),
  workshop: () => (typeof WorkshopScene !== 'undefined' ? WorkshopScene : null),
  jewelry: () => (typeof JewelryScene !== 'undefined' ? JewelryScene : null),
  closing: () => (typeof ClosingScene !== 'undefined' ? ClosingScene : null),
  outro: () => (typeof OutroScene !== 'undefined' ? OutroScene : null),
};

// ---- GSAP master timeline --------------------------------------------------------------
const STATE = { scene: 'hook' };
const master = gsap.timeline({ paused: true });
TL.SCENES.forEach((s, i) => {
  master.addLabel(s.id, s.start);
  // the scene switch happens at the centre of each transition (when it fully covers the frame)
  if (i > 0) master.set(STATE, { scene: s.id }, s.start);
});
master.set({}, {}, TL.DURATION);

function render(t) {
  t = clamp(t, 0, TL.DURATION - 1e-6);
  master.seek(t, false);
  const frame = Math.round(t * FPS);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0b0805';
  ctx.fillRect(0, 0, W, H);

  const shake = shakeAt(t, TL.SHAKES);
  const sc = SCENE_IMPL[STATE.scene]();
  if (sc) sc.draw(ctx, t, shake);

  // subtitles ride the camera shake too (they're bolted to the same machine)
  ctx.save();
  ctx.translate(shake[0] * 0.6, shake[1] * 0.6);
  for (const s of TL.SUBS) drawSubtitle(ctx, s, t);
  ctx.restore();

  Transitions.draw(ctx, t);
  finishFrame(ctx, t, frame);
}

async function boot() {
  const fams = ['700 60px Cairo', '800 60px Cairo', '600 60px Cairo', '700 60px Cinzel', '900 60px Cinzel'];
  await Promise.all(fams.map((f) => document.fonts.load(f, 'ماذا لو اختفى الذهب 30,000 MIRAN GOLD')));
  await document.fonts.ready;
  bakeTextures();
  bakePuffs();
  for (const k in SCENE_IMPL) {
    const sc = SCENE_IMPL[k]();
    if (sc && sc.init) await sc.init();
  }
  window.READY = true;
  const q = new URLSearchParams(location.search);
  if (q.has('t')) render(+q.get('t'));
  if (q.has('play')) {
    document.body.classList.add('preview');
    const t0 = performance.now() - (+q.get('play') || 0) * 1000;
    const loop = () => {
      render(((performance.now() - t0) / 1000) % TL.DURATION);
      requestAnimationFrame(loop);
    };
    loop();
  }
}
window.render = render;
window.DURATION = TL.DURATION;
boot().catch((e) => { console.error(e); window.BOOT_ERROR = String(e && e.stack || e); });
