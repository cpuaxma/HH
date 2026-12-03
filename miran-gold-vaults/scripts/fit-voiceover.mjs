// Fits YOUR recorded voice-over to the reel.
//
//   1. Record one take per line from voiceover_recording_script.md, named by its Take code
//      (hook-1.wav, newyork-3.m4a, ...), into assets/vo-takes/
//   2. node scripts/fit-voiceover.mjs      (npm run fit-voiceover)
//   3. npm run render
//
// Each take is trimmed of leading/trailing silence and measured. Word timings inside a take are
// spread in proportion to the words' spoken length (for the karaoke highlight). The timeline is then
// rebuilt around your real delivery with the same rules (2.5 s per subtitle, 1 s hold, 0.5 s wipes,
// 3 s cards). If it comes out over 60 s, the voice is sped up in small steps, at most 12% with the
// pitch unchanged; beyond that it stops and lists the lines to tighten.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, RULES, readJson, tokenize, estimateWord, pauseAfter} from './lib.mjs';
import {buildTimings, fitTimings} from './build-timings.mjs';
import {finalize, probe} from './voice-common.mjs';

const TAKES = path.join(ROOT, 'assets/vo-takes');
const WORK = path.join(ROOT, 'assets/vo');
const LIMIT = RULES.maxTotalSeconds - 0.15;
const MAX_SPEED = 1.12;
const EDGE = 0.06; // silence the trim leaves at each end of a take
const EXT = ['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg'];

const facts = readJson('facts.json');
const src = readJson('data/script-source.json');
const phrases = src.scenes.flatMap((sc) => sc.phrases.map((raw, i) => ({id: `${sc.id}-${i + 1}`, tokens: tokenize(raw, facts)})));

const missing = [];
const files = {};
for (const p of phrases) {
  const f = EXT.map((e) => path.join(TAKES, p.id + e)).find((x) => fs.existsSync(x));
  if (f) files[p.id] = f;
  else missing.push(p.id);
}
if (missing.length) {
  console.error(`Missing takes in assets/vo-takes/: ${missing.join(', ')}`);
  console.error('Name each take after its Take code in voiceover_recording_script.md (e.g. hook-1.wav).');
  process.exit(1);
}

// Trim silence at both ends (keeps ~60 ms) and measure.
fs.mkdirSync(WORK, {recursive: true});
const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06';
const trimmed = {};
const raw = {};
for (const p of phrases) {
  const out = path.join(WORK, `${p.id}.take.wav`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', files[p.id], '-af', `${trim},areverse,${trim},areverse`, '-ac', '1', '-ar', '44100', out]);
  trimmed[p.id] = out;
  raw[p.id] = probe(out);
  if (raw[p.id] < 0.3) throw new Error(`${p.id}: take is almost silent after trimming (${raw[p.id].toFixed(2)} s). Check the recording level.`);
}

/** Word timings inside a take: proportional to estimated spoken length (+ comma pauses). */
function measuredAt(speed) {
  const m = {source: 'recorded takes', speed, phrases: {}};
  for (const p of phrases) {
    const clip = raw[p.id] / speed;
    const lead = EDGE / speed;
    const dur = Math.max(0.2, clip - 2 * lead); // speech only
    const est = p.tokens.map((t) => estimateWord(t.spoken));
    const gaps = p.tokens.map((t, i) => (i < p.tokens.length - 1 ? pauseAfter(t.punct) : 0));
    const total = est.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    const k = dur / total;
    let t = lead;
    const words = est.map((e, i) => {
      const w = {start: t, end: t + e * k};
      t = w.end + gaps[i] * k;
      return w;
    });
    m.phrases[p.id] = {duration: lead + dur, lead, clipSeconds: clip, words};
  }
  return m;
}

let speed = 1;
let measured = measuredAt(speed);
let timings = buildTimings({measured});
while (timings.totalSeconds > LIMIT && speed < MAX_SPEED) {
  speed = Math.min(MAX_SPEED, Math.round((speed + 0.01) * 100) / 100);
  measured = measuredAt(speed);
  timings = buildTimings({measured});
}

// Report each line against its target (estimated layout) so tightening is easy.
const target = fitTimings(undefined, {ignoreMeasured: true});
const tgt = Object.fromEntries(target.scenes.flatMap((s) => s.phrases.map((p) => [p.id, p.voiceEnd - p.voiceStart])));
console.log('Take          recorded  target');
for (const p of phrases) {
  const d = raw[p.id];
  console.log(`  ${p.id.padEnd(11)} ${d.toFixed(2).padStart(6)} s  ${tgt[p.id].toFixed(2).padStart(6)} s${d > tgt[p.id] * 1.12 ? '   <- long' : ''}`);
}

if (timings.totalSeconds > LIMIT) {
  console.error(`\nEven at +${Math.round((MAX_SPEED - 1) * 100)}% the reel is ${timings.totalSeconds.toFixed(2)} s (limit ${RULES.maxTotalSeconds} s).`);
  console.error('Re-record the lines marked "long" a little tighter, then run this again. Nothing was written.');
  process.exit(1);
}

finalize({timings, files: trimmed, measured, speed});
console.log(`\nFitted: ${timings.totalSeconds.toFixed(2)} s${speed > 1 ? ` (voice sped up ${Math.round((speed - 1) * 100)}%, pitch unchanged)` : ''}.`);
console.log('Wrote assets/voiceover.mp3, timings.json, script.ar.txt, voiceover_recording_script.md. Next: npm run validate && npm run render');
