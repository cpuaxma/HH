// Bundles once, then renders one still per beat (or the frames you pass).
// Usage: node scripts/stills.mjs <outDir> [frame...]
//   COMP=PatiencePaysMiranAR  renders the Arabic Miran Gold version (adds the outro still)
//   SCALE=0.5                 renders at half size
//   REMOTION_BROWSER=/path    uses a specific Chrome/Chromium binary
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';

const id = process.env.COMP ?? 'PatiencePays';
const SCENES = {
  '1-hook': 70,
  '2-setup': 150,
  '3-left-clicks': 310,
  '4-right-waits': 362,
  '5-one-click': 432,
  '6-payoff': 545,
  '7-answer': 645,
  '8-end-card': 740,
  ...(id === 'PatiencePaysMiranAR' ? {'9-miran-outro': 870} : {}),
};

const [outDir = 'out/stills', ...frames] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const scale = Number(process.env.SCALE ?? 1);
const jobs = frames.length ? frames.map((f) => [`f${String(f).padStart(4, '0')}`, Number(f)]) : Object.entries(SCENES);

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id, browserExecutable});
for (const [name, frame] of jobs) {
  const output = path.join(outDir, `${name}.png`);
  await renderStill({composition, serveUrl, output, frame, scale, browserExecutable});
  console.log(output);
}
