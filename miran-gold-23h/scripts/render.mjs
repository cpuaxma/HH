// Renders the reel to /out/miran_gold_23h_trading.mp4 (H.264, yuv420p, faststart).
// Usage: npm run render            (or: node scripts/render.mjs [outputPath])
import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const finalOut = path.resolve(process.argv[2] ?? '/out/miran_gold_23h_trading.mp4');
const pub = path.join(root, 'public');

// 1) Logo: if the supplied file exists at /assets/logo.png, use it byte-for-byte.
const SUPPLIED_LOGO = '/assets/logo.png';
if (fs.existsSync(SUPPLIED_LOGO)) {
  fs.copyFileSync(SUPPLIED_LOGO, path.join(pub, 'logo.png'));
  console.log('logo: using', SUPPLIED_LOGO);
} else {
  console.log('logo: /assets/logo.png not found, using public/logo.png');
}

// 2) Audio report.
const vo = path.join(pub, 'voiceover.mp3');
console.log(fs.existsSync(vo) ? 'voice-over: public/voiceover.mp3 found' : 'voice-over: none yet (silent VO slot; subtitles only)');
if (fs.existsSync(vo)) {
  const d = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo]).toString().trim(),
  );
  console.log(`voice-over length: ${d.toFixed(2)} s`);
}

// 3) Render.
const LOCAL_SHELL = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = process.env.REMOTION_BROWSER ?? (fs.existsSync(LOCAL_SHELL) ? LOCAL_SHELL : null);
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: pub});
const composition = await selectComposition({serveUrl, id: 'TwentyThreeHourAR', browserExecutable});
const tmpOut = path.join(root, 'out', 'render-raw.mp4');
fs.mkdirSync(path.dirname(tmpOut), {recursive: true});
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  codec: 'h264',
  outputLocation: tmpOut,
  browserExecutable,
  crf: 14,
  x264Preset: 'slow',
  encodingMaxRate: '24M',
  encodingBufferSize: '48M',
  pixelFormat: 'yuv420p',
  colorSpace: 'bt709',
  imageFormat: 'jpeg',
  jpegQuality: 100,
  audioCodec: 'aac',
  audioBitrate: '320k',
  onProgress: ({progress}) => {
    const p = Math.floor(progress * 20);
    if (p !== last) {
      last = p;
      console.log(`render ${Math.round(progress * 100)}%`);
    }
  },
});

// 4) Move the moov atom to the front (faststart) without re-encoding.
fs.mkdirSync(path.dirname(finalOut), {recursive: true});
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmpOut, '-c', 'copy', '-movflags', '+faststart', finalOut]);
fs.copyFileSync(finalOut, path.join(root, 'out', path.basename(finalOut)));
fs.unlinkSync(tmpOut);
console.log('done:', finalOut);
