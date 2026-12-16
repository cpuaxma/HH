// Static sanity checks for the CONFIG timeline (no browser needed).
//   node render/check-timeline.mjs
// Verifies: subtitle cue lengths/overlaps/safe timing, beat order and range,
// contact info (email present, NO phone number anywhere in the sources).
// The pixel-level subtitle layout check (2 lines max, inside 80px margins)
// runs in the browser: open index.html and call __check() in the console,
// or look at the "subtitle check" line printed by render/render.mjs.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const warn = [];
const D = CONFIG.video.duration;
const minDur = CONFIG.subtitleStyle.minDuration;

// ---- subtitles
const cues = CONFIG.subtitles;
cues.forEach((c, i) => {
  const len = c.end - c.start;
  if (len < minDur - 1e-6) problems.push(`cue ${i + 1} "${c.text.replace(/\n/g, ' / ')}" lasts ${len.toFixed(2)}s (< ${minDur}s)`);
  if (c.start < 0 || c.end > D) problems.push(`cue ${i + 1} outside 0..${D}s`);
  if (c.text.split('\n').length > CONFIG.subtitleStyle.maxLines) problems.push(`cue ${i + 1} has more than ${CONFIG.subtitleStyle.maxLines} lines`);
  if (!['sal', 'pepper', 'crowd', 'caption', 'title'].includes(c.speaker)) warn.push(`cue ${i + 1} unknown speaker "${c.speaker}"`);
  const next = cues[i + 1];
  if (next && next.start < c.end - 1e-6) problems.push(`cue ${i + 1} overlaps cue ${i + 2}`);
  // reading speed: ~17 characters per second is comfortable on a phone
  const cps = c.text.replace(/\n/g, '').length / len;
  if (cps > 21) warn.push(`cue ${i + 1} reads fast (${cps.toFixed(1)} chars/s)`);
});

// ---- beats
const beats = Object.entries(CONFIG.beats).sort((a, b) => a[1] - b[1]);
for (const [k, v] of beats) if (v < 0 || v > D) problems.push(`beat ${k}=${v} outside 0..${D}`);
// required order of the story beats
const order = ['scratch', 'slam', 'whip1', 'passThrough', 'whip2', 'pigeonLand', 'counterCut', 'counterGlitch', 'helpCut', 'wallBurst', 'skidStop', 'heroCut', 'snap', 'sweepStart', 'flip', 'headSnap', 'stampede', 'squish', 'counterSpin', 'kaching', 'badge1', 'badge2', 'badge3', 'salPop', 'wink', 'bell', 'endCard', 'logoForm', 'ding'];
for (let i = 1; i < order.length; i++) {
  const a = CONFIG.beats[order[i - 1]], b = CONFIG.beats[order[i]];
  if (a === undefined || b === undefined) { problems.push(`missing beat ${a === undefined ? order[i - 1] : order[i]}`); continue; }
  if (b < a) problems.push(`beat ${order[i]} (${b}) is before ${order[i - 1]} (${a})`);
}
// dead-time check: longest gap between consecutive beats
let gap = 0, gapAt = '';
for (let i = 1; i < beats.length; i++) { const g = beats[i][1] - beats[i - 1][1]; if (g > gap) { gap = g; gapAt = `${beats[i - 1][0]} -> ${beats[i][0]}`; } }
if (gap > 1.6) warn.push(`longest gap between beats is ${gap.toFixed(2)}s (${gapAt})`);

// ---- contact info
if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(CONFIG.brand.email)) problems.push(`CONFIG.brand.email looks invalid: ${CONFIG.brand.email}`);
const phone = /(\+?\d[\d\s().-]{7,}\d)/;
function scan(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { scan(p); continue; }
    if (!/\.(js|mjs|html)$/.test(f)) continue;
    const txt = readFileSync(p, 'utf8');
    // only look inside string literals that could reach the screen
    const strings = txt.match(/(['"`])(?:\\.|(?!\1).)*\1/g) || [];
    for (const s of strings) {
      const m = s.match(phone);
      if (m && /tel|phone|call|\(\d{3}\)|\d{3}[-. ]\d{3}[-. ]\d{4}/i.test(s)) problems.push(`possible phone number in ${p.replace(ROOT + '/', '')}: ${m[1]}`);
    }
  }
}
scan(join(ROOT, 'src'));
for (const k of ['tagline', 'cta', 'email']) if (!CONFIG.brand[k]) problems.push(`CONFIG.brand.${k} is empty`);

// ---- report
console.log(`timeline: ${D}s @ ${CONFIG.video.fps}fps, ${cues.length} subtitle cues, ${beats.length} beats`);
for (const w of warn) console.log('  warn: ' + w);
if (problems.length) {
  for (const p of problems) console.log('  FAIL: ' + p);
  process.exit(1);
}
console.log('  OK: subtitles timed (>= ' + minDur + 's, no overlaps), beats ordered, email set, no phone numbers');
