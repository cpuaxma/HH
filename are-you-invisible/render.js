#!/usr/bin/env node
/*
  Renders the ad to final.mp4: every frame at exactly CONFIG.fps, plus the
  synthesized soundtrack rendered offline (OfflineAudioContext) to WAV.

    npm install
    npm run render                      # -> final.mp4 (+ build/audio.wav)

  Options:
    --out file.mp4        output path            (default final.mp4)
    --from 12 --to 16     render only part of it (seconds) for quick checks
    --crf 16              x264 quality, lower = better/bigger (default 16)
    --jpeg                faster capture: JPEG q=0.95 frames instead of PNG
    --frames dir          also keep every frame as a PNG/JPEG in this folder

  Needs Node 18+, ffmpeg on PATH, and Puppeteer (installed by `npm install`).
  To use an already installed Chrome/Chromium: PUPPETEER_EXECUTABLE_PATH=/path/to/chrome
*/
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const OUT = path.resolve(opt('out', 'final.mp4'));
const CRF = String(opt('crf', 16));
const JPEG = !!opt('jpeg', false);
const FRAMES_DIR = opt('frames', null);
const BUILD = path.resolve(__dirname, 'build');

(async () => {
  fs.mkdirSync(BUILD, { recursive: true });
  if (FRAMES_DIR) fs.mkdirSync(FRAMES_DIR, { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('page error:', e.message));
  await page.goto('file://' + path.join(__dirname, 'index.html') + '?render=1');
  await page.waitForFunction(() => window.__ready === true);
  const cfg = await page.evaluate(() => ({ fps: AD.CONFIG.fps, duration: AD.CONFIG.duration, font: AD.font.family }));
  const from = +opt('from', 0), to = Math.min(+opt('to', cfg.duration), cfg.duration);
  const first = Math.round(from * cfg.fps), last = Math.round(to * cfg.fps); // [first, last)
  console.log(`Font: ${cfg.font}`);

  // ---- 1. audio ----
  process.stdout.write('Rendering audio (OfflineAudioContext)... ');
  const wavB64 = await page.evaluate(() => AD.renderWavBase64());
  const lufs = await page.evaluate(async () => (await AD.renderAudio()).__lufs);
  const wavPath = path.join(BUILD, 'audio.wav');
  fs.writeFileSync(wavPath, Buffer.from(wavB64, 'base64'));
  console.log(`done (${lufs.toFixed(1)} LUFS) -> ${path.relative(process.cwd(), wavPath)}`);

  // ---- 2. frames -> ffmpeg ----
  const ffArgs = ['-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(cfg.fps), '-c:v', JPEG ? 'mjpeg' : 'png', '-i', '-',
    '-ss', String(first / cfg.fps), '-t', String((last - first) / cfg.fps), '-i', wavPath,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-pix_fmt', 'yuv420p', '-r', String(cfg.fps),
    '-profile:v', 'high', '-tune', 'animation',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart', OUT];
  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg exited with code ' + c)) : res())));
  ff.on('error', e => { console.error('Could not start ffmpeg. Is it installed and on PATH?', e.message); process.exit(1); });

  const t0 = Date.now();
  for (let f = first; f < last; f++) {
    const dataUrl = await page.evaluate((t, jpeg) => { AD.renderFrame(t); return AD.canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.95); }, f / cfg.fps, JPEG);
    const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    if (FRAMES_DIR) fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(f).padStart(4, '0')}.${JPEG ? 'jpg' : 'png'}`), buf);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - first) % cfg.fps === 0 || f === last - 1) {
      const done = f - first + 1, total = last - first, el = (Date.now() - t0) / 1000;
      process.stdout.write(`\rFrames ${done}/${total}  (${(done / el).toFixed(1)} fps, ~${Math.max(0, (total - done) / (done / el)).toFixed(0)}s left)   `);
    }
  }
  ff.stdin.end();
  await ffDone;
  await browser.close();
  console.log(`\nSaved ${OUT}`);
})().catch(e => { console.error(e); process.exit(1); });
