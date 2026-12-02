// Guards: numbers come from facts.json only, brand stays in English, timings fit 40s.
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, readJSON, getFact, formatNumber, parseScript, tokenize, TOTAL_SECONDS} from './script-lib.mjs';

const facts = readJSON('facts.json');
const timings = readJSON('timings.json');
const errors = [];

// 1. timings.json words match script.ar.txt, and every spoken number is linked to a fact.
const expected = parseScript().flatMap((s) => tokenize(s.text));
if (expected.length !== timings.words.length) errors.push(`timings.json has ${timings.words.length} words, script has ${expected.length}. Run npm run timings.`);
timings.words.forEach((w, i) => {
  if (expected[i] && expected[i].w !== w.w) errors.push(`word ${i}: timings "${w.w}" vs script "${expected[i].w}"`);
  if (/[0-9٠-٩]/.test(w.w) && !w.fact) errors.push(`word ${i} "${w.w}" is a number with no facts.json link`);
  if (w.fact) {
    const shown = formatNumber(getFact(facts, w.fact), w.fmt) + (w.suffix || '');
    if (shown !== w.w) errors.push(`word ${i}: script says "${w.w}" but facts.json renders "${shown}"`);
  }
  if (w.end <= w.start) errors.push(`word ${i} "${w.w}" ends before it starts`);
  if (i && w.start < timings.words[i - 1].start) errors.push(`word ${i} starts before word ${i - 1}`);
});
const last = timings.words.at(-1).end;
if (last > TOTAL_SECONDS || TOTAL_SECONDS > 40) errors.push(`speech ends at ${last}s; reel is ${TOTAL_SECONDS}s (limit 40s)`);

// 2. No hard-coded Arabic-Indic digits in the code: numbers must be formatted from facts.json.
const scan = (dir) => fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? scan(path.join(dir, e.name)) : [path.join(dir, e.name)]));
for (const f of [...scan(path.join(ROOT, 'scenes')), ...scan(path.join(ROOT, 'src'))]) {
  const src = fs.readFileSync(f, 'utf8');
  if (/[٠-٩]/.test(src)) errors.push(`${path.relative(ROOT, f)} contains a hard-coded Arabic digit`);
  // 3. Brand rule: never spell Miran Gold in Arabic letters.
  if (/ميران/.test(src)) errors.push(`${path.relative(ROOT, f)} writes the brand in Arabic letters`);
}
if (/ميران/.test(fs.readFileSync(path.join(ROOT, 'script.ar.txt'), 'utf8'))) errors.push('script.ar.txt writes the brand in Arabic letters');

if (errors.length) {
  console.error('check-facts FAILED:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`check-facts OK: ${timings.words.length} words, ${timings.words.filter((w) => w.fact).length} numbers linked to facts.json, speech ends at ${last}s of ${TOTAL_SECONDS}s.`);
