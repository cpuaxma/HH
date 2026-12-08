// Renders the 40 s video: frames are stepped in headless Chromium (Three.js + HTML text),
// split across WORKERS parallel browsers, encoded to H.264 and muxed with audio/mix.wav.
// Usage: node scripts/render.js [out/miran-gold-market.mp4]     env: WORKERS=3 FPS=30
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const serve = require('./serve');
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'out', 'miran-gold-market.mp4'));
const FPS = +(process.env.FPS || 30), DURATION = 40, FRAMES = FPS * DURATION;
const WORKERS = +(process.env.WORKERS || 3);
const TMP = path.join(ROOT, 'out', 'parts');

async function worker(port, k, from, to, progress) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.error('page error:', e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?t=0`);
  await page.waitForFunction(() => window.READY || window.BOOT_ERROR, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.BOOT_ERROR);
  if (err) throw new Error(err);
  const file = path.join(TMP, `part${k}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = from; f < to; f++) {
    await page.evaluate(t => window.renderFrame(t), f / FPS);
    const png = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
    progress();
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg exited ' + c)) : res())));
  await browser.close();
  return file;
}

(async () => {
  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const srv = await serve();
  const port = srv.address().port;
  let done = 0; const t0 = Date.now();
  const progress = () => {
    done++;
    if (done % 30 === 0) {
      const el = (Date.now() - t0) / 1000;
      process.stdout.write(`\r${done}/${FRAMES} frames  ${el.toFixed(0)}s elapsed  ~${(el / done * (FRAMES - done)).toFixed(0)}s left   `);
    }
  };
  const per = Math.ceil(FRAMES / WORKERS);
  const parts = await Promise.all([...Array(WORKERS)].map((_, k) => worker(port, k, k * per, Math.min(FRAMES, (k + 1) * per), progress)));
  srv.close();
  const list = path.join(TMP, 'list.txt');
  fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n'));
  console.log('\nmuxing audio...');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
    '-i', path.join(ROOT, 'audio', 'mix.wav'),
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
    '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-t', String(DURATION), '-movflags', '+faststart', OUT]);
  console.log('Saved', OUT, `(${((Date.now() - t0) / 60000).toFixed(1)} min)`);
})().catch(e => { console.error(e); process.exit(1); });
