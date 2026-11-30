// Usage: node scripts/stills.mjs outDir frame1 frame2 ...   (env SCALE=0.5 for quick checks)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [outDir, ...frames] = process.argv.slice(2);
const scale = Number(process.env.SCALE || 1);
const props = process.env.NOBG ? {showBackground: false} : {showBackground: true};
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const browserExecutable = process.env.REMOTION_BROWSER || null;
const composition = await selectComposition({serveUrl, id: 'Reel23', inputProps: props, browserExecutable});
for (const fr of frames) {
  const out = path.join(outDir, `f${String(fr).padStart(4, '0')}.png`);
  await renderStill({composition, serveUrl, output: out, frame: Number(fr), inputProps: props, scale, browserExecutable, imageFormat: 'png'});
  console.log(out);
}
