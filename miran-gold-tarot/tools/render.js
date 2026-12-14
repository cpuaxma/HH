// Render every frame in headless Chromium, encode H.264, synthesise SFX, mix in the voiceover and mux.
// usage: node tools/render.js [out.mp4] [--workers 3] [--from s --to s] [--no-vo]
// The voiceover is build/vo.wav (made by tools/voiceover.py; generated here if missing). --no-vo = effects only.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { DURATION, FPS, buildSfx } = require('../src/timeline.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(__dirname, '../output/fear-greed-tarot.mp4'));
const workers = +opt('--workers', 3), from = +opt('--from', 0), to = +opt('--to', DURATION);
const root = path.join(__dirname, '..'), build = path.join(root, 'build'), frames = path.join(build, 'frames');
fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS);

(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  let next = f0, done = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('pageerror', (e) => console.error('ERR', e.message));
    await page.goto('file://' + path.join(root, 'src/index.html'));
    await page.evaluate(() => window.ready);
    while (next < f1) {
      const f = next++;
      const b64 = await page.evaluate((t) => { renderFrame(t); return document.getElementById('stage').toDataURL('image/jpeg', 0.97).split(',')[1]; }, f / FPS);
      fs.writeFileSync(path.join(frames, `f${String(f - f0).padStart(5, '0')}.jpg`), Buffer.from(b64, 'base64'));
      if (++done % 60 === 0) console.log(`${done}/${f1 - f0} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }));
  await browser.close();
  // sound effects
  fs.writeFileSync(path.join(build, 'cues.json'), JSON.stringify(buildSfx()));
  execFileSync('python3', [path.join(__dirname, 'sfx.py'), path.join(build, 'cues.json'), path.join(build, 'sfx.wav'), String(DURATION)], { stdio: 'inherit' });
  let audio = path.join(build, 'sfx.wav');
  if (!args.includes('--no-vo')) {
    const vo = path.join(build, 'vo.wav');
    if (!fs.existsSync(vo)) execFileSync('python3', [path.join(__dirname, 'voiceover.py'), path.join(root, 'voiceover-script-ar.md'), vo], { stdio: 'inherit' });
    execFileSync('python3', [path.join(__dirname, 'mix.py'), audio, vo, path.join(build, 'mix.wav')], { stdio: 'inherit' });
    audio = path.join(build, 'mix.wav');
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ff = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%05d.jpg')];
  if (from === 0 && to === DURATION) ff.push('-i', audio, '-c:a', 'aac', '-b:a', '256k', '-shortest');
  else ff.push('-ss', '0');
  ff.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS), '-movflags', '+faststart', out);
  execFileSync('ffmpeg', ff, { stdio: 'inherit' });
  console.log('wrote', out, `in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})();
