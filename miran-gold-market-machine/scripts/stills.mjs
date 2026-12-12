// QA stills: node scripts/stills.mjs <outDir> <scale> <t1,t2,...seconds> [--safe]
// Bundles once, renders each time point, and writes a contact sheet (sheet.jpg) with ffmpeg.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {findBrowser} from './browser.mjs';

const [outDir = 'out/stills', scaleArg = '0.5', timesArg = '0,3,6,10,12.3,14,16,20,24,27,30,33,35,36.5,38,41,43,47.5,50.5,54,56.97'] = process.argv.slice(2);
const safe = process.argv.includes('--safe');
const scale = Number(scaleArg);
const times = timesArg.split(',').map(Number);
fs.mkdirSync(outDir, {recursive: true});

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const inputProps = {sfx: false, showSafeZones: safe};
const browserExecutable = findBrowser();
const composition = await selectComposition({serveUrl, id: 'MarketMachine', inputProps, browserExecutable});
const files = [];
for (const t of times) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps));
  const output = path.join(outDir, `t${String(t).padStart(5, '0')}.jpg`);
  const s = Date.now();
  await renderStill({serveUrl, composition, frame, output, inputProps, scale, imageFormat: 'jpeg', jpegQuality: 88, chromiumOptions: {gl: 'swangle'}, browserExecutable});
  console.log(`t=${t}s frame ${frame} -> ${output} (${Date.now() - s} ms)`);
  files.push(output);
}
if (files.length > 1) {
  const cols = Math.min(7, files.length);
  const args = ['-y', '-loglevel', 'error'];
  for (const f of files) args.push('-i', f);
  const w = Math.round(1080 * scale * 0.5);
  const filters = files.map((_, i) => `[${i}:v]scale=${w}:-1[v${i}]`).join(';');
  const rows = Math.ceil(files.length / cols);
  const layout = files.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * Math.round(w * 16 / 9)}`).join('|');
  args.push('-filter_complex', `${filters};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black[out]`, '-map', '[out]', path.join(outDir, 'sheet.jpg'));
  if (rows > 0) execFileSync('ffmpeg', args);
  console.log(`sheet -> ${path.join(outDir, 'sheet.jpg')}`);
}
