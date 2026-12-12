// Renders preview stills (one bundle, many frames) and a contact sheet.
// Usage: node scripts/stills.mjs [scale] frame1 frame2 ...   → out/stills/f-<frame>.jpg
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const [scaleArg, ...frames] = process.argv.slice(2);
const scale = Number(scaleArg) || 0.4;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out', 'stills');
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts')});
const chromiumOptions = {gl: 'swangle'};
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const composition = await selectComposition({serveUrl, id: 'MiranGoldMarkets', chromiumOptions, browserExecutable});
for (const fr of frames.map(Number)) {
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame: fr, output: path.join(outDir, `f-${fr}.jpg`), imageFormat: 'jpeg', jpegQuality: 85, scale, chromiumOptions, browserExecutable, overwrite: true});
  console.log(`frame ${fr} ${(Date.now() - t0) / 1000}s`);
}
