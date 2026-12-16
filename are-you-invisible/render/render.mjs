// Render final.mp4 + final.srt: exact 30fps frames from the deterministic timeline (headless Chrome via Puppeteer),
// offline-rendered synthesized audio (WAV), two-pass loudnorm to -14 LUFS, muxed with ffmpeg.
//
//   node render/render.mjs                       full quality -> out/final.mp4, out/final.srt, out/final.wav
//   node render/render.mjs --quality draft       quick low-res check
//   node render/render.mjs --workers 4           parallel browsers (default: min(4, CPU cores))
//   node render/render.mjs --gpu                 ask Chrome for the hardware GPU backend (much faster)
//   node render/render.mjs --stills 1,5.5,14.4   PNG stills at given seconds -> out/stills/
//   node render/render.mjs --from 300 --to 420   render only a frame range (debug)
//   node render/render.mjs --srt-only | --audio-only
// Env: CHROME_PATH=/path/to/chrome   FFMPEG=/path/to/ffmpeg
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { startServer, ROOT } from './serve.mjs';
import { CONFIG } from '../src/config.js';
import { buildSRT } from '../src/srt.js';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : d; };
const quality = arg('quality', 'final');
const outDir = path.resolve(ROOT, arg('out-dir', 'out'));
const workers = parseInt(arg('workers', String(Math.max(1, Math.min(4, os.cpus().length)))), 10);
const FPS = CONFIG.video.fps, TOTAL = Math.round(CONFIG.video.duration * FPS);
const from = parseInt(arg('from', '0'), 10), to = parseInt(arg('to', String(TOTAL)), 10);
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const crf = arg('crf', '18');
fs.mkdirSync(outDir, { recursive: true });

function writeSRT() {
  const p = path.join(outDir, 'final.srt');
  fs.writeFileSync(p, buildSRT(CONFIG));
  console.log('wrote', path.relative(process.cwd(), p));
}

async function launch() {
  const { default: puppeteer } = await import('puppeteer');
  const args = ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'];
  if (arg('gpu', false)) {
    const angle = process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'vulkan';
    args.push('--enable-gpu', `--use-angle=${angle}`, '--enable-features=Vulkan');
  } else args.push('--use-angle=swiftshader');
  return puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args, protocolTimeout: 0 });
}

async function openPage(browser, port) {
  const page = await browser.newPage();
  page.on('console', (m) => { const s = m.text(); if (/error|warn|Subtitle/i.test(s) && !/GPU stall|GL Driver/.test(s)) console.log('[page]', s); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/index.html?render=1&quality=${quality}${arg('cam', false) ? '&cam=' + arg('cam') : ''}`, { waitUntil: 'load', timeout: 0 });
  await page.waitForFunction('window.__ready || window.__error', { timeout: 0, polling: 200 });
  const err = await page.evaluate('window.__error');
  if (err) throw new Error(err);
  return page;
}

function ffmpegSegment(file) {
  const p = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  return p;
}

// One worker = one browser page that renders chunks from a shared queue.
// Each chunk is encoded to its own segment file, written under a temporary
// name and renamed when complete, so an interrupted render can be resumed:
// run the same command again and finished chunks are skipped.
// Each worker gets its own browser: pages of one browser share a single GPU
// process, which would serialise all WebGL work.
async function renderWorker(port, queue, label, stats) {
  const browser = await launch();
  try {
  const page = await openPage(browser, port);
  if (label === 0) {
    const info = await page.evaluate(() => { const gl = window.__engine.r.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
    console.log('WebGL renderer:', info, /swiftshader/i.test(info) ? '(software - add --gpu for hardware acceleration if you have a GPU)' : '');
    const probs = await page.evaluate('window.__check()');
    console.log(probs.length ? 'Subtitle check problems:\n  ' + probs.join('\n  ') : 'Subtitle check: OK (>=1s each, no overlaps, <=2 lines, inside safe margins)');
  }
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { a, b, file } = job;
    const tmp = file.replace(/\.mp4$/, '.part.mp4');
    const ff = ffmpegSegment(tmp);
    for (let f = a; f < b; f++) {
      const url = await page.evaluate((fr) => window.__renderFrame(fr, 'image/png'), f);
      const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      stats.done++;
    }
    ff.stdin.end();
    const code = await new Promise((r) => ff.on('close', r));
    if (code !== 0) throw new Error(`ffmpeg failed on frames ${a}..${b - 1}`);
    fs.renameSync(tmp, file);
    const el = (Date.now() - stats.t0) / 1000, rate = el / stats.done;
    console.log(`  [w${label}] frames ${a}-${b - 1} done  (${stats.done}/${stats.total}, ${rate.toFixed(2)}s/frame overall, eta ${Math.round(rate * (stats.total - stats.done))}s)`);
  }
  await page.close();
  } finally { await browser.close(); }
}

async function renderStills(browser, port, times) {
  const page = await openPage(browser, port);
  const dir = path.join(outDir, 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const s of times) {
    const f = Math.round(parseFloat(s) * FPS);
    const url = await page.evaluate((fr) => window.__renderFrame(fr, 'image/png'), f);
    const file = path.join(dir, `t${(f / FPS).toFixed(2).padStart(5, '0')}.png`);
    fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
    console.log('still', path.relative(process.cwd(), file));
  }
  await page.close();
}

async function renderAudio(browser, port) {
  const page = await openPage(browser, port);
  const b64 = await page.evaluate('window.__renderAudio()');
  const raw = path.join(outDir, 'sfx_raw.wav');
  fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
  await page.close();
  // two-pass EBU R128 loudness normalization
  const tgt = CONFIG.audio.targetLUFS, tp = CONFIG.audio.truePeak;
  const m = spawnSync(FFMPEG, ['-hide_banner', '-i', raw, '-af', `loudnorm=I=${tgt}:TP=${tp}:LRA=11:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const js = JSON.parse(m.stderr.slice(m.stderr.lastIndexOf('{'), m.stderr.lastIndexOf('}') + 1));
  console.log(`audio measured: ${js.input_i} LUFS, true peak ${js.input_tp} dBTP`);
  const wav = path.join(outDir, 'final.wav');
  const r2 = spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af',
    `loudnorm=I=${tgt}:TP=${tp}:LRA=11:measured_I=${js.input_i}:measured_TP=${js.input_tp}:measured_LRA=${js.input_lra}:measured_thresh=${js.input_thresh}:offset=${js.target_offset}:linear=true,aresample=48000`,
    '-c:a', 'pcm_s16le', wav], { stdio: 'inherit' });
  if (r2.status !== 0) throw new Error('loudnorm failed');
  const chk = spawnSync(FFMPEG, ['-hide_banner', '-i', wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const j2 = JSON.parse(chk.stderr.slice(chk.stderr.lastIndexOf('{'), chk.stderr.lastIndexOf('}') + 1));
  console.log(`audio normalized: ${j2.input_i} LUFS, true peak ${j2.input_tp} dBTP -> ${path.relative(process.cwd(), wav)}`);
  return wav;
}

async function main() {
  writeSRT();
  if (arg('srt-only', false)) return;
  const srv = await startServer(0);
  const port = srv.address().port;
  const browser = await launch();
  try {
    const stills = arg('stills', null);
    if (stills) { await renderStills(browser, port, String(stills).split(',')); return; }
    const wav = await renderAudio(browser, port);
    if (arg('audio-only', false)) return;
    const segDir = path.join(outDir, 'segments'); fs.mkdirSync(segDir, { recursive: true });
    const chunk = Math.max(1, parseInt(arg('chunk', '30'), 10));
    const segs = [], queue = [];
    for (let a = from; a < to; a += chunk) {
      const b = Math.min(to, a + chunk);
      const file = path.join(segDir, `${quality}_crf${crf}_${String(a).padStart(4, '0')}-${String(b - 1).padStart(4, '0')}.mp4`);
      segs.push(file);
      if (!fs.existsSync(file)) queue.push({ a, b, file });
    }
    const n = Math.max(1, Math.min(workers, queue.length));
    const total = queue.reduce((s, j) => s + j.b - j.a, 0);
    console.log(`rendering frames ${from}..${to - 1} at quality "${quality}" with ${n} worker(s): ${total} frames to render, ${segs.length - queue.length} chunk(s) already done`);
    const stats = { done: 0, total, t0: Date.now() };
    const jobs = [];
    for (let i = 0; i < n && queue.length; i++) jobs.push(renderWorker(port, queue, i, stats));
    await Promise.all(jobs);
    const list = path.join(segDir, 'list.txt');
    fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/'/g, "'\\''")}'`).join('\n'));
    const video = path.join(outDir, 'video_only.mp4');
    spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', video], { stdio: 'inherit' });
    const outName = from === 0 && to === TOTAL ? 'final.mp4' : `partial_${from}_${to}.mp4`;
    const final = path.join(outDir, outName);
    const ss = (from / FPS).toFixed(3), dur = ((to - from) / FPS).toFixed(3);
    const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', video, '-ss', ss, '-t', dur, '-i', wav, '-map', '0:v', '-map', '1:a',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('mux failed');
    console.log('wrote', path.relative(process.cwd(), final));
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
