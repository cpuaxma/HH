// Estimate word timings from script.ar.txt (used until a real voice-over exists).
import {parseScript, tokenize, pauseAfter, writeTimings} from './script-lib.mjs';

const words = [];
for (const sec of parseScript()) {
  const toks = tokenize(sec.text);
  const [a, b] = sec.speech;
  const weight = (t) => t.w.replace(/[^\p{L}\p{N}]/gu, '').length + 2.5;
  const pauses = toks.slice(0, -1).reduce((s, t) => s + pauseAfter(t.w), 0);
  const unit = (b - a - pauses) / toks.reduce((s, t) => s + weight(t), 0);
  let t = a;
  for (const tok of toks) {
    const d = weight(tok) * unit;
    words.push({...tok, section: sec.id, start: +t.toFixed(3), end: +(t + d * 0.94).toFixed(3)});
    t += d + pauseAfter(tok.w);
  }
}
writeTimings('estimated', words);
console.log(`timings.json: ${words.length} words, last ends at ${words.at(-1).end}s`);
