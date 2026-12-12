// Renders several stills with one bundle: node scripts/stills.mjs 75 204 ... (frames), --scale=0.5
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const args = process.argv.slice(2);
const scale = Number((args.find((a) => a.startsWith('--scale=')) ?? '--scale=0.5').split('=')[1]);
const frames = args.filter((a) => !a.startsWith('--')).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browserExecutable = process.env.CHROME_PATH;
const composition = await selectComposition({serveUrl, id: 'StainedGlassAR', browserExecutable});
for (const f of frames) {
  const out = `out/stills/f${String(f).padStart(4, '0')}.png`;
  await renderStill({serveUrl, composition, frame: f, output: out, scale, browserExecutable});
  console.log(out);
}
