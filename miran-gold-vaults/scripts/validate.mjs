// Checks the deliverables against the brief's rules. Exit code 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, RULES, readJson, LRI, PDI} from './lib.mjs';

const errors = [];
const notes = [];
const fail = (m) => errors.push(m);
const facts = readJson('facts.json');
const t = readJson('timings.json');
const EPS = 1e-3;

// 1. Western digits only, everywhere.
const files = ['script.ar.txt', 'timings.json', 'facts.json', 'data/script-source.json', 'image_prompts.md'];
const walk = (d) => fs.readdirSync(path.join(ROOT, d), {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
files.push(...walk('src'));
for (const f of files) {
  if (!fs.existsSync(path.join(ROOT, f))) { fail(`missing ${f}`); continue; }
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (/[٠-٩۰-۹]/.test(s)) fail(`${f}: Arabic-Indic digits found`);
  // 2. "Miran Gold" never in Arabic letters
  if (/ميران|ميران/.test(s)) fail(`${f}: "Miran Gold" written in Arabic letters`);
}

// 3. Every number in the script text is isolated (LRI…PDI) and comes from facts.json.
const displays = new Set(Object.values(facts.facts).flatMap((g) => Object.values(g.numbers).filter((n) => n.onScreen !== false).map((n) => n.display)));
const checkText = (where, s) => {
  for (const m of s.matchAll(/[0-9][0-9,.]*/g)) {
    const before = s[m.index - 1], after = s[m.index + m[0].length];
    if (before !== LRI || after !== PDI) fail(`${where}: number ${m[0]} is not wrapped in LRI/PDI`);
    if (!displays.has(m[0])) fail(`${where}: number ${m[0]} is not an on-screen value in facts.json`);
  }
};
const script = fs.readFileSync(path.join(ROOT, 'script.ar.txt'), 'utf8').split('\n').filter((l) => !l.startsWith('#') && !l.startsWith('['));
script.forEach((l, i) => checkText(`script.ar.txt line ${i}`, l));

// 4. Timeline rules.
if (t.totalSeconds > RULES.maxTotalSeconds + EPS) fail(`total ${t.totalSeconds}s > ${RULES.maxTotalSeconds}s`);
for (const s of t.scenes) {
  if (s.transitionOutStart - s.voiceEnd < RULES.holdAfterVoiceSeconds - EPS) fail(`${s.id}: hold after voice ${(s.transitionOutStart - s.voiceEnd).toFixed(2)}s < 1s`);
  s.phrases.forEach((p, i) => {
    checkText(p.id, p.text);
    const legibleEnd = i === s.phrases.length - 1 ? s.transitionOutStart : p.end;
    if (legibleEnd - p.start < RULES.minPhraseSeconds - EPS) fail(`${p.id}: on screen ${(legibleEnd - p.start).toFixed(2)}s < 2.5s`);
    if (p.end < p.voiceEnd - EPS) fail(`${p.id}: disappears before the voice finishes it`);
    const lines = [[]];
    p.words.forEach((w) => (w.br ? lines.push([w]) : lines[lines.length - 1].push(w)));
    if (lines.length > RULES.maxLines) fail(`${p.id}: ${lines.length} lines > ${RULES.maxLines}`);
    lines.forEach((l, li) => l.length > RULES.maxWordsPerLine && fail(`${p.id} line ${li + 1}: ${l.length} words > ${RULES.maxWordsPerLine}`));
  });
  for (const c of s.cards) if (c.end - c.start < RULES.minCardSeconds - EPS) fail(`${s.id}: card ${c.fact} on screen ${(c.end - c.start).toFixed(2)}s < 3s`);
}

console.log(`timings: ${t.source}, total ${t.totalSeconds.toFixed(2)}s, ${t.pace.wordsPerSecond.toFixed(2)} words/s`);
notes.forEach((n) => console.log(`  note  ${n}`));
if (errors.length) {
  errors.forEach((e) => console.error(`  FAIL  ${e}`));
  process.exit(1);
}
console.log('  all checks passed');
