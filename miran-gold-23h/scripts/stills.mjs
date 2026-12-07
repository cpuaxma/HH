// Renders preview stills and a contact sheet per scene for QA.
// Usage: node scripts/stills.mjs [outDir] [scale] [frame,frame,...]
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.resolve(process.argv[2] ?? path.join(root, 'out/stills'));
const scale = Number(process.argv[3] ?? 0.5);
const frames = (process.argv[4] ?? '30,75,120,165,240,330,390,450,560,600,700,810,870,950,1000,1080,1150,1170,1220,1280,1310,1340')
  .split(',')
  .map(Number);
const LOCAL_SHELL = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = process.env.REMOTION_BROWSER ?? (fs.existsSync(LOCAL_SHELL) ? LOCAL_SHELL : null);

fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'TwentyThreeHourAR', browserExecutable});
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, '0')}.png`);
  await renderStill({serveUrl, composition, frame, output, scale, browserExecutable});
  console.log('still', frame, '->', output);
}
