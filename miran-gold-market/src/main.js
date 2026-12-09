// Boots the page. The renderer calls window.renderFrame(t) for every frame.
// Open index.html through a local server (npx http-server .) to preview:
//   ?t=12.5  freezes on one moment;  ?play  plays in real time with the audio.
import { createWorld } from './world.js';
import { createOverlay } from './overlay.js';

window.DURATION = 40;
const stage = document.getElementById('stage');

(async () => {
  await Promise.all(['700', '800', '900'].map(w => document.fonts.load(`${w} 60px Cairo`, 'عربي Miran Gold 245')));
  await document.fonts.ready;
  const world = await createWorld(document.getElementById('gl'));
  const overlay = createOverlay();
  window.renderFrame = t => { world.render(t); overlay.update(t); };
  window.WORLD = world;

  const q = new URLSearchParams(location.search);
  const fit = () => {
    const k = Math.min(innerWidth / 1080, innerHeight / 1920, 1);
    stage.style.transform = k < 1 ? `scale(${k})` : '';
  };
  if (!navigator.webdriver) { fit(); addEventListener('resize', fit); }
  if (q.has('play')) {
    const audio = new Audio('audio/mix.wav');
    const t0 = performance.now();
    audio.play().catch(() => {});
    const loop = () => {
      const t = Math.min(window.DURATION, (performance.now() - t0) / 1000);
      window.renderFrame(t);
      if (t < window.DURATION) requestAnimationFrame(loop);
    };
    loop();
  } else {
    window.renderFrame(+(q.get('t') || 0));
  }
  stage.classList.remove('waiting');
  window.READY = true;
})().catch(e => { console.error(e); window.BOOT_ERROR = String(e && e.stack || e); });
