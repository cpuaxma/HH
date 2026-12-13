// Renders every frame (1140 at 30fps) in parallel headless Chromium pages and encodes each
// worker's range to a near-lossless intermediate. tools/mux.js then joins them with the audio.
// Usage: node tools/render.js [workers=3] [from=0] [to=1140]
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { openPage } = require('./page');

const FPS = 30, DURATION = 38;
const TOTAL = FPS * DURATION;
const workers = +(process.argv[2] || 3);
const from = +(process.argv[3] || 0), to = +(process.argv[4] || TOTAL);
const outDir = path.resolve(__dirname, '../out/segments');
fs.mkdirSync(outDir, { recursive: true });

async function worker(k, a, b) {
  const P = await openPage();
  const file = path.join(outDir, `seg_${String(a).padStart(4, '0')}.mkv`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv444p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    const png = await P.png(f / FPS);
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - a) % 60 === 0) console.log(`[w${k}] frame ${f} (${f - a}/${b - a}) ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  if (P.errors.length) { console.error(`[w${k}] PAGE ERRORS`, P.errors.slice(0, 5)); process.exitCode = 1; }
  await P.browser.close();
  return file;
}

(async () => {
  const n = to - from;
  const per = Math.ceil(n / workers);
  const jobs = [];
  for (let k = 0; k < workers; k++) {
    const a = from + k * per, b = Math.min(to, a + per);
    if (a < b) jobs.push(worker(k, a, b));
  }
  const files = await Promise.all(jobs);
  fs.writeFileSync(path.join(outDir, 'list.txt'), files.sort().map((f) => `file '${f}'`).join('\n') + '\n');
  console.log('segments:', files.length);
})().catch((e) => { console.error(e); process.exit(1); });
