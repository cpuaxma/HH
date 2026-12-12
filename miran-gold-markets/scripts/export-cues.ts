/**
 * Exports the SFX cue list from src/timeline.ts (plus a soft UI pop for every
 * subtitle chunk) to public/audio/cues.json, which scripts/make_sfx.py reads.
 */
import {writeFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {DURATION_S, ROOM_TONE_GAIN, SFX, SUBTITLE_TIMES, CHIPS} from '../src/timeline';

const pops = Object.values(SUBTITLE_TIMES)
  .flat()
  .map(([t0]) => ({t: t0 + 0.02, type: 'pop', gain: 0.32}));
const chipPops = CHIPS.map((c) => ({t: c.t0, type: 'pop', gain: 0.4, pitch: 1.35}));

const out = {
  duration: DURATION_S,
  sampleRate: 48000,
  roomTone: ROOM_TONE_GAIN,
  cues: [...SFX, ...pops, ...chipPops].sort((a, b) => a.t - b.t),
};
const dir = join(__dirname, '..', 'public', 'audio');
mkdirSync(dir, {recursive: true});
writeFileSync(join(dir, 'cues.json'), JSON.stringify(out, null, 2));
console.log(`Wrote ${out.cues.length} cues (${DURATION_S}s) to public/audio/cues.json`);
