// Synthesizes the soft background music bed and the paper SFX into ./public.
// Pure JS (no samples, royalty-free). Needs ffmpeg on PATH for the mp3 encode.
// Usage: node scripts/make-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pub = path.join(root, 'public');
const SR = 44100;

// deterministic noise
let seed = 1234567;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const writeWav = (file, L, R) => {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767, 44 + i * 4);
    buf.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767, 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
};

const normalize = (L, R, peak) => {
  let m = 0;
  for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
  const g = peak / (m || 1);
  for (let i = 0; i < L.length; i++) {
    L[i] *= g;
    R[i] *= g;
  }
};

const toMp3 = (name, L, R, peak = 0.89) => {
  normalize(L, R, peak);
  const tmp = path.join(os.tmpdir(), `${path.basename(name)}.wav`);
  writeWav(tmp, L, R);
  const out = path.join(pub, name);
  fs.mkdirSync(path.dirname(out), {recursive: true});
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', '192k', out]);
  fs.unlinkSync(tmp);
  console.log('wrote', out);
};

// ---------------------------------------------------------------- music
const music = () => {
  const DUR = 47;
  const n = DUR * SR;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const BPM = 84;
  const beat = 60 / BPM;
  const bar = beat * 4;
  // A minor: Am9, Fmaj7, C(add9), G6 - two bars each
  const chords = [
    {bass: 45, pad: [57, 60, 64, 71]},
    {bass: 41, pad: [53, 57, 60, 64]},
    {bass: 48, pad: [55, 60, 64, 62 + 12]},
    {bass: 43, pad: [55, 59, 62, 64]},
  ];
  const chordAt = (t) => chords[Math.floor(t / (bar * 2)) % chords.length];

  // pad: per chord segment, detuned sines with slow attack/release
  const seg = bar * 2;
  for (let s = 0; s * seg < DUR; s++) {
    const ch = chords[s % chords.length];
    const t0 = s * seg;
    const t1 = t0 + seg + 1.2;
    for (let i = Math.floor(t0 * SR); i < Math.min(n, t1 * SR); i++) {
      const t = i / SR - t0;
      const env = Math.min(1, t / 0.9) * Math.min(1, Math.max(0, (seg + 1.2 - t) / 1.4));
      let vL = 0;
      let vR = 0;
      ch.pad.forEach((m, k) => {
        const f = mtof(m);
        const a = Math.sin(2 * Math.PI * f * 1.002 * t + k);
        const b = Math.sin(2 * Math.PI * f * 0.998 * t + k * 2);
        const h = 0.18 * Math.sin(2 * Math.PI * f * 2 * t + k);
        vL += a + 0.6 * h;
        vR += b + 0.6 * h;
      });
      const trem = 0.9 + 0.1 * Math.sin(2 * Math.PI * 0.2 * (i / SR));
      L[i] += vL * env * 0.05 * trem;
      R[i] += vR * env * 0.05 * trem;
    }
  }

  // bass: soft sine on beats 1 and 3
  for (let t0 = 0; t0 < DUR; t0 += beat * 2) {
    const f = mtof(chordAt(t0 + 0.01).bass);
    for (let i = Math.floor(t0 * SR); i < Math.min(n, (t0 + beat * 2) * SR); i++) {
      const t = i / SR - t0;
      const env = Math.min(1, t / 0.02) * Math.exp(-t * 1.6);
      const v = (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * env * 0.22;
      L[i] += v;
      R[i] += v;
    }
  }

  // pluck arpeggio (eighth notes) with a simple stereo delay
  const pl = new Float32Array(n);
  for (let k = 0; k * beat * 0.5 < DUR; k++) {
    const t0 = k * beat * 0.5;
    const ch = chordAt(t0 + 0.01);
    const pattern = [0, 1, 2, 3, 2, 1, 3, 2];
    const m = ch.pad[pattern[k % 8]] + 12;
    const f = mtof(m);
    const vel = k % 2 === 0 ? 1 : 0.7;
    for (let i = Math.floor(t0 * SR); i < Math.min(n, (t0 + 0.9) * SR); i++) {
      const t = i / SR - t0;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 6);
      pl[i] += (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 12)) * env * 0.07 * vel;
    }
  }
  const dl = Math.floor(beat * 0.75 * SR);
  for (let i = 0; i < n; i++) {
    const dL = i >= dl ? pl[i - dl] * 0.35 : 0;
    const dR = i >= dl * 2 ? pl[i - dl * 2] * 0.22 : 0;
    L[i] += pl[i] * 0.9 + dL;
    R[i] += pl[i] * 0.8 + dR + dL * 0.3;
  }

  // soft kick on 1 and 3, shaker on the off-beats (after the intro bar)
  for (let t0 = bar; t0 < DUR - bar; t0 += beat * 2) {
    for (let i = Math.floor(t0 * SR); i < Math.min(n, (t0 + 0.3) * SR); i++) {
      const t = i / SR - t0;
      const f = 48 + 60 * Math.exp(-t * 30);
      const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 14) * 0.25;
      L[i] += v;
      R[i] += v;
    }
  }
  let hp = 0;
  let prev = 0;
  for (let t0 = bar + beat * 0.5; t0 < DUR - bar; t0 += beat) {
    for (let i = Math.floor(t0 * SR); i < Math.min(n, (t0 + 0.08) * SR); i++) {
      const t = i / SR - t0;
      const x = noise();
      hp = 0.85 * (hp + x - prev);
      prev = x;
      const v = hp * Math.exp(-t * 60) * 0.035;
      L[i] += v * 0.8;
      R[i] += v;
    }
  }

  // gentle one-pole low-pass for warmth
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n; i++) {
    lpL += 0.45 * (L[i] - lpL);
    lpR += 0.45 * (R[i] - lpR);
    L[i] = lpL;
    R[i] = lpR;
  }
  toMp3('music.mp3', L, R, 0.8);
};

// ---------------------------------------------------------------- sfx
const whoosh = () => {
  const d = 0.6;
  const n = Math.floor(d * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let low = 0;
  let band = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / d;
    const fc = 300 + 2400 * Math.sin(Math.PI * Math.min(1, p * 1.1)) ** 2;
    const f = 2 * Math.sin((Math.PI * fc) / SR);
    const x = noise();
    low += f * band;
    const high = x - low - 0.7 * band;
    band += f * high;
    const env = Math.sin(Math.PI * p) ** 2;
    const crackle = rnd() < 0.004 ? noise() * 0.5 : 0;
    const v = (band * 0.6 + crackle) * env;
    L[i] = v * (1 - p * 0.5);
    R[i] = v * (0.5 + p * 0.5);
  }
  toMp3('sfx/whoosh.mp3', L, R, 0.7);
};

const popSfx = () => {
  const d = 0.25;
  const n = Math.floor(d * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 260 + 520 * Math.exp(-t * 40);
    ph += (2 * Math.PI * f) / SR;
    const v = Math.sin(ph) * Math.exp(-t * 22) + (t < 0.004 ? noise() * 0.4 : 0);
    L[i] = v;
    R[i] = v;
  }
  toMp3('sfx/pop.mp3', L, R, 0.7);
};

const click = () => {
  const d = 0.2;
  const n = Math.floor(d * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (const t0 of [0, 0.045]) {
    for (let i = Math.floor(t0 * SR); i < n; i++) {
      const t = i / SR - t0;
      const v = (Math.sin(2 * Math.PI * 1900 * t) * 0.6 + noise() * 0.5) * Math.exp(-t * 90) * (t0 ? 0.7 : 1);
      L[i] += v;
      R[i] += v;
    }
  }
  toMp3('sfx/click.mp3', L, R, 0.7);
};

music();
whoosh();
popSfx();
click();
