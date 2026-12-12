// End-to-end render: SFX → main pass → motion-blur sub-frame passes → blend + mux → verify.
//
//   node scripts/render.mjs              full video  → out/miran-gold-markets.mp4
//   node scripts/render.mjs --preview    3-second hook preview → out/preview.mp4
//
// Options: --no-blur (skip the sub-frame passes), --skip-sfx (reuse public/audio/sfx.wav),
//          --keep (keep out/tmp), CONCURRENCY=n env (default 1; SwiftShader already uses every core).
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {findBrowser} from './browser.mjs';

const args = process.argv.slice(2);
const preview = args.includes('--preview');
const blurOn = !args.includes('--no-blur');
const OUT = path.resolve(preview ? 'out/preview.mp4' : 'out/miran-gold-markets.mp4');
const TMP = path.resolve(preview ? 'out/tmp-preview' : 'out/tmp');
const concurrency = Number(process.env.CONCURRENCY ?? 1);
const browserExecutable = findBrowser();
fs.mkdirSync(TMP, {recursive: true});

const run = (cmd, a) => execFileSync(cmd, a, {stdio: 'inherit'});
const clock = () => new Date().toLocaleTimeString('en-GB');

// 1) cues + sound effects
if (!args.includes('--skip-sfx') || !fs.existsSync('public/audio/sfx.wav')) {
  run('npx', ['tsx', 'scripts/export-cues.ts']);
  run('python3', ['scripts/make_sfx.py']);
} else {
  run('npx', ['tsx', 'scripts/export-cues.ts']);
}
const cues = JSON.parse(fs.readFileSync('public/audio/cues.json', 'utf8'));
const fps = cues.fps;
const totalFrames = Math.round(cues.duration * fps);
const [first, last] = preview ? [0, 3 * fps - 1] : [0, totalFrames - 1];
const nFrames = last - first + 1;

// 2) bundle once
console.log(`[${clock()}] bundling…`);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const baseProps = {sfx: false, showSafeZones: false};
const composition = await selectComposition({serveUrl, id: 'MarketMachine', inputProps: baseProps, browserExecutable});

const pass = async (label, frameRange, timeOffset, output) => {
  const inputProps = {...baseProps, timeOffset};
  let lastPct = -1;
  const s = Date.now();
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: 'h264',
    crf: 10,
    x264Preset: 'fast',
    pixelFormat: 'yuv420p',
    colorSpace: 'bt709',
    imageFormat: 'jpeg',
    jpegQuality: 95,
    muted: true,
    frameRange,
    outputLocation: output,
    concurrency,
    browserExecutable,
    chromiumOptions: {gl: 'swangle'},
    timeoutInMilliseconds: 120000,
    overwrite: true,
    onProgress: ({progress}) => {
      const pct = Math.floor(progress * 20) * 5;
      if (pct !== lastPct) {
        lastPct = pct;
        console.log(`[${clock()}] ${label}: ${pct}%`);
      }
    },
  });
  console.log(`[${clock()}] ${label} done in ${((Date.now() - s) / 1000).toFixed(0)}s`);
};

// 3) main pass
const mainFile = path.join(TMP, 'main.mp4');
await pass('main pass', [first, last], 0, mainFile);

// 4) motion-blur sub-frame passes over the fast moves
const segments = []; // {a, b, files: []}  (frame indices relative to `first`, b exclusive)
if (blurOn) {
  for (const [ri, r] of cues.blur.entries()) {
    const a = Math.max(first, Math.round(r.t0 * fps));
    const b = Math.min(last + 1, Math.round(r.t1 * fps));
    if (b - a < 2) continue;
    const files = [];
    for (let k = 1; k < r.samples; k++) {
      const offset = (k * r.shutter) / (r.samples * fps);
      const f = path.join(TMP, `blur_${ri}_${k}.mp4`);
      await pass(`blur ${ri} sample ${k}/${r.samples - 1} (${r.t0}-${r.t1}s)`, [a, b - 1], offset, f);
      files.push(f);
    }
    segments.push({a: a - first, b: b - first, files});
  }
}
segments.sort((x, y) => x.a - y.a);

// 5) blend + mux with ffmpeg
const inputs = ['-i', mainFile];
let inputIndex = 1;
const pieces = []; // {a, b, blur?: {indices}}
let cursor = 0;
for (const s of segments) {
  if (s.a > cursor) pieces.push({a: cursor, b: s.a});
  const idx = s.files.map((f) => {
    inputs.push('-i', f);
    return inputIndex++;
  });
  pieces.push({a: s.a, b: s.b, idx});
  cursor = s.b;
}
if (cursor < nFrames) pieces.push({a: cursor, b: nFrames});
const audioIndex = inputIndex;
inputs.push('-ss', String(first / fps), '-t', String(nFrames / fps), '-i', path.resolve('public/audio/sfx.wav'));

const f = [`[0:v]split=${pieces.length}${pieces.map((_, i) => `[m${i}]`).join('')}`];
pieces.forEach((p, i) => {
  f.push(`[m${i}]trim=start_frame=${p.a}:end_frame=${p.b},setpts=PTS-STARTPTS[t${i}]`);
  if (p.idx) {
    const ins = [`[t${i}]`, ...p.idx.map((k) => `[${k}:v]`)].join('');
    f.push(`${ins}mix=inputs=${p.idx.length + 1}:weights=${Array(p.idx.length + 1).fill(1).join(' ')}:duration=shortest[p${i}]`);
  } else {
    f.push(`[t${i}]null[p${i}]`);
  }
});
f.push(`${pieces.map((_, i) => `[p${i}]`).join('')}concat=n=${pieces.length}:v=1:a=0,format=yuv420p[v]`);

console.log(`[${clock()}] blending ${segments.length} motion-blur ranges and muxing audio…`);
run('ffmpeg', [
  '-y', '-loglevel', 'error', ...inputs,
  '-filter_complex', f.join(';'),
  '-map', '[v]', '-map', `${audioIndex}:a`,
  '-c:v', 'libx264', '-preset', preview ? 'medium' : 'slow', '-crf', '17', '-profile:v', 'high', '-level:v', '4.2',
  '-pix_fmt', 'yuv420p', '-r', String(fps),
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-t', String(nFrames / fps), '-movflags', '+faststart',
  OUT,
]);

// 6) verify
const probe = (entries) =>
  execFileSync('ffprobe', ['-v', 'error', ...entries, '-of', 'default=nw=1', OUT], {encoding: 'utf8'}).trim();
const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', OUT], {encoding: 'utf8'}));
console.log(probe(['-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames']));
console.log(probe(['-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels']));
console.log(`\nOutput: ${OUT}\nDuration: ${duration.toFixed(3)} s`);
if (!preview) {
  const ok = duration >= 55 && duration <= 58;
  console.log(ok ? 'OK: duration is between 55 and 58 seconds.' : 'WARNING: duration is outside 55-58 seconds!');
  if (!ok) process.exitCode = 1;
}
if (!args.includes('--keep')) fs.rmSync(TMP, {recursive: true, force: true});
