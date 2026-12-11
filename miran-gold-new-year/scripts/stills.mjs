// Renders preview stills: node scripts/stills.mjs <outDir> <scale> <frame> [frame...]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [outDir, scale, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const puppeteerInstance = await openBrowser('chrome', {browserExecutable});
const composition = await selectComposition({serveUrl, id: 'MiranGoldNewYear', puppeteerInstance});
for (const fr of frames) {
  const [frame, name] = fr.split(':');
  const output = path.join(outDir, `${name ?? 'f' + frame.padStart(4, '0')}.png`);
  await renderStill({composition, serveUrl, frame: Number(frame), output, scale: Number(scale), puppeteerInstance});
  console.log(output);
}
await puppeteerInstance.close({silent: true});
