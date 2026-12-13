// Full render: node scripts/render.mjs [--workers=4] [--from=0] [--to=1140] [--out=final_video.mp4]
// Each worker is its own headless Chromium page rendering a contiguous frame range
// (the renderer is a pure function of the frame number, so ranges are independent)
// and piping PNG frames into its own ffmpeg (H.264 segment). Segments are then
// concatenated losslessly and muxed with audio/sfx.wav (AAC).
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const FPS = 30, TOTAL = 1140;
const workers = +arg('workers', Math.max(1, Math.min(4, os.cpus().length)));
const from = +arg('from', 0), to = +arg('to', TOTAL);
const outFile = arg('out', 'final_video.mp4');
const tmp = 'out/segments';
fs.mkdirSync(tmp, { recursive: true });

const srv = await serve();
const url = `http://127.0.0.1:${srv.address().port}/index.html`;
const browser = await chromium.launch();
const t0 = Date.now();
let done = 0;
const n = to - from, per = Math.ceil(n / workers);

async function work(w) {
  const a = from + w * per, b = Math.min(to, a + per);
  if (a >= b) return null;
  const seg = path.join(tmp, `seg${String(w).padStart(2, '0')}.mp4`);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.log(`[w${w} pageerror]`, e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '15M', '-bufsize', '30M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'grain',
    '-g', '60', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(FPS), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg w${w} exit ${c}`)))));
  for (let f = a; f < b; f++) {
    const b64 = await page.evaluate((f) => { window.renderFrame(f); return document.getElementById('out').toDataURL('image/png').split(',')[1]; }, f);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    done++;
    if (done % 60 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`${done}/${n} frames  ${el.toFixed(0)}s  eta ${((el / done) * (n - done)).toFixed(0)}s`);
    }
  }
  ff.stdin.end();
  await closed;
  await page.close();
  return seg;
}

const segs = (await Promise.all([...Array(workers)].map((_, w) => work(w)))).filter(Boolean);
await browser.close();
srv.close();

const list = path.join(tmp, 'list.txt');
fs.writeFileSync(list, segs.map((s) => `file '${path.resolve(s)}'`).join('\n') + '\n');
const hasAudio = fs.existsSync('audio/sfx.wav') && from === 0 && to === TOTAL;
const args = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list];
if (hasAudio) args.push('-i', 'audio/sfx.wav', '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000');
args.push('-c:v', 'copy', '-movflags', '+faststart', '-t', String(n / FPS), outFile);
const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
for (const s of segs) fs.unlinkSync(s);
console.log(`wrote ${outFile} (${n} frames, ${(n / FPS).toFixed(2)}s${hasAudio ? ', with SFX' : ''}) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
