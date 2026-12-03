// Generates an ORIGINAL, royalty-free background bed: warm pad chords + soft kalimba-like
// arpeggio + low drone, ~62 s, mastered quiet. Writes assets/music.mp3 (via ffmpeg).
// Replace assets/music.mp3 with your licensed track any time; ducking under the voice is
// applied in Remotion (src/components/AudioTracks.tsx), not baked in here.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT} from './lib.mjs';

const SR = 44100;
const DUR = 62;
const BPM = 84;
const beat = 60 / BPM;
const bar = beat * 4;
const n = Math.floor(SR * DUR);
const L = new Float32Array(n);
const R = new Float32Array(n);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// i - VI - III - VII in A minor, 2 bars each
const CHORDS = [
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
  [48, 55, 60, 64], // C
  [55, 59, 62, 67], // G
];
const chordLen = bar * 2;

for (let i = 0; i < n; i++) {
  const t = i / SR;
  const ci = Math.floor(t / chordLen) % CHORDS.length;
  const tin = t % chordLen;
  // smooth crossfade between chords (raised cosine over 1.2 s)
  const xf = Math.min(1, tin / 1.2);
  const wNew = 0.5 - 0.5 * Math.cos(Math.PI * xf);
  const prev = CHORDS[(ci + CHORDS.length - 1) % CHORDS.length];
  let pad = 0;
  for (const [chord, w] of [[CHORDS[ci], t < 1.2 ? 1 : wNew], [prev, t < 1.2 ? 0 : 1 - wNew]]) {
    if (w <= 0) continue;
    for (const m of chord) {
      const f = hz(m);
      const trem = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.21 * t + m);
      pad += w * trem * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.003 * t) + 0.12 * Math.sin(2 * Math.PI * f * 3 * t));
    }
  }
  pad *= 0.045;
  const drone = 0.06 * Math.sin(2 * Math.PI * hz(CHORDS[ci][0] - 12) * t) * (0.8 + 0.2 * Math.sin(2 * Math.PI * 0.1 * t));

  // arpeggio: eighth notes, pattern over chord tones, exponential pluck
  const step = beat / 2;
  const k = Math.floor(t / step);
  const tk = t - k * step;
  const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
  const chordNow = CHORDS[Math.floor((k * step) / chordLen) % CHORDS.length];
  const note = chordNow[pattern[k % pattern.length]] + 12;
  const f = hz(note);
  const env = Math.exp(-tk * 5.5) * Math.min(1, tk * 400);
  const accent = k % 4 === 0 ? 1 : 0.7;
  const pluck = 0.07 * accent * env * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-tk * 9));
  const pan = 0.5 + 0.3 * Math.sin(k * 1.7);

  // global fade in/out
  const g = Math.min(1, t / 2) * Math.min(1, (DUR - t) / 3);
  L[i] = g * (pad + drone + pluck * (1 - pan) * 1.4);
  R[i] = g * (pad + drone + pluck * pan * 1.4);
}

// write 16-bit WAV
const tmp = path.join(ROOT, 'assets/.music.wav');
const buf = Buffer.alloc(44 + n * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) {
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
}
fs.writeFileSync(tmp, buf);
const out = path.join(ROOT, 'assets/music.mp3');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-af', 'aecho=0.8:0.7:60|140:0.25|0.15,lowpass=f=5200,loudnorm=I=-20:TP=-2:LRA=7', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', out]);
fs.unlinkSync(tmp);
console.log(`wrote ${path.relative(ROOT, out)}`);
