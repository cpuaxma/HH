/* Renders index.html frame by frame in headless Chromium (Playwright) and encodes
   with ffmpeg. Frames are split across parallel workers; each worker writes one
   H.264 segment, and the segments are joined losslessly (no re-encode).
   Usage: node tools/render-frames.js <out.mp4> [workers] [cues.json] */
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'build', 'video_noaudio.mp4'));
const WORKERS = parseInt(process.argv[3] || '4', 10);
const CUES = path.resolve(process.argv[4] || path.join(ROOT, 'build', 'cues.json'));
const BUILD = path.dirname(OUT);
const URL = 'file://' + path.join(ROOT, 'index.html') + '?render=1';

async function openPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[page error]', e.message));
  // offline by design: refuse anything that is not a local file
  await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  return page;
}

async function worker(browser, k, from, to, fps) {
  const page = await openPage(browser);
  const seg = path.join(BUILD, `seg_${k}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-x264-params', 'keyint=60:min-keyint=60:scenecut=0', '-r', String(fps), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  for (let f = from; f < to; f++) {
    await page.evaluate(t => window.__seek(t), f / fps);
    const png = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - from) % 60 === 0) console.log(`  worker ${k}: frame ${f} / ${to - 1}`);
  }
  ff.stdin.end();
  await done;
  await page.context().close();
  return seg;
}

(async () => {
  fs.mkdirSync(BUILD, { recursive: true });
  const browser = await chromium.launch();
  const probe = await openPage(browser);
  const { duration, fps, cues } = await probe.evaluate(() => ({ duration: window.__duration, fps: window.__fps, cues: window.__cues }));
  await probe.context().close();
  const total = Math.round(duration * fps);
  fs.writeFileSync(CUES, JSON.stringify({ duration, fps, frames: total, cues }, null, 1));
  console.log(`rendering ${total} frames (${duration}s @ ${fps}fps) with ${WORKERS} workers; ${cues.length} sound cues`);
  const per = Math.ceil(total / WORKERS);
  const jobs = [];
  for (let k = 0; k < WORKERS; k++) {
    const a = k * per, b = Math.min(total, a + per);
    if (a < b) jobs.push(worker(browser, k, a, b, fps));
  }
  const segs = await Promise.all(jobs);
  await browser.close();
  const list = path.join(BUILD, 'segments.txt');
  fs.writeFileSync(list, segs.map(s => `file '${s}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', OUT]);
  segs.forEach(s => fs.unlinkSync(s));
  fs.unlinkSync(list);
  console.log('video written:', OUT);
})().catch(e => { console.error(e); process.exit(1); });
