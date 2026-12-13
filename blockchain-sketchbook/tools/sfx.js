/* Synthesizes every sound effect in code (no samples), writes one WAV per cue,
   then mixes them with ffmpeg (adelay + amix) into a single track placed at the
   exact cue times exported from the timeline.
   Usage: node tools/sfx.js <cues.json> <out.wav> */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SR = 48000;
let seed = 777;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rand() * 2 - 1;
const TAU = Math.PI * 2;

/* RBJ biquad, coefficients can change per sample */
class Biquad {
  constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(type, f, q) {
    f = Math.max(20, Math.min(SR * 0.45, f));
    const w = TAU * f / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'bp') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}
const buf = d => new Float32Array(Math.ceil(d * SR));
const fade = (b, a = 0.006, r = 0.02) => {
  const na = Math.floor(a * SR), nr = Math.floor(r * SR);
  for (let i = 0; i < na && i < b.length; i++) b[i] *= i / na;
  for (let i = 0; i < nr && i < b.length; i++) b[b.length - 1 - i] *= i / nr;
  return b;
};
const norm = (b, peak = 0.6) => {
  let m = 0; for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m;
  return b;
};

const SYN = {
  /* pencil on paper: band-passed noise in stroke-shaped bursts + grain crackle */
  scratch({ d = 0.5, p = 1 }) {
    const b = buf(d), bp = new Biquad(), hp = new Biquad().set('hp', 1500 * p, 0.7);
    let strokeT = 0, strokeLen = 0.09, phase = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR;
      if (t >= strokeT + strokeLen) { strokeT = t; strokeLen = 0.055 + rand() * 0.09; phase = rand(); }
      const u = (t - strokeT) / strokeLen;
      const env = Math.sin(Math.PI * u) ** 0.6 * (0.55 + 0.45 * phase);
      if (i % 32 === 0) bp.set('bp', (3200 + 1800 * Math.sin(u * Math.PI)) * p, 0.9);
      let x = bp.run(noise()) * env;
      if (rand() < 0.004) x += noise() * 0.6 * env;
      b[i] = hp.run(x);
    }
    return fade(norm(b, 0.5), 0.01, 0.03);
  },
  /* eraser rubbing back and forth */
  erase({ d = 0.6, p = 1 }) {
    const b = buf(d), bp = new Biquad();
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, rub = Math.abs(Math.sin(t * TAU * 7));
      if (i % 32 === 0) bp.set('bp', (1300 + 900 * rub) * p, 1.2);
      b[i] = bp.run(noise()) * (0.25 + 0.75 * rub ** 1.5);
    }
    return fade(norm(b, 0.55), 0.01, 0.05);
  },
  /* paper page turn: swept rustle + a soft slap at the end */
  flip({ d = 0.5, p = 1 }) {
    const b = buf(d + 0.12), bp = new Biquad(), lp = new Biquad().set('lp', 900, 0.7);
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, u = Math.min(1, t / d);
      if (i % 32 === 0) bp.set('bp', (500 + 3200 * u * u) * p, 0.8);
      const env = Math.sin(Math.PI * u) ** 1.4 * (0.6 + 0.4 * Math.abs(Math.sin(t * 60 + Math.sin(t * 9) * 3)));
      let x = bp.run(noise()) * env;
      const ts = t - d * 0.92;
      if (ts > 0) x += lp.run(noise()) * Math.exp(-ts * 45) * 1.6;
      b[i] = x;
    }
    return fade(norm(b, 0.6), 0.01, 0.03);
  },
  /* cartoon pop */
  pop({ p = 1 }) {
    const d = 0.14, b = buf(d);
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, f = (380 + 900 * (1 - Math.exp(-t * 60))) * p;
      ph += TAU * f / SR;
      b[i] = Math.sin(ph) * Math.exp(-t * 34) + (t < 0.004 ? noise() * 0.5 * (1 - t / 0.004) : 0);
    }
    return fade(norm(b, 0.6), 0.001, 0.02);
  },
  /* stamp thump: low body + paper slap */
  thump({ p = 1 }) {
    const d = 0.6, b = buf(d), lp = new Biquad().set('lp', 1200, 0.7), bp = new Biquad().set('bp', 1800, 1.2);
    let ph = 0, ph2 = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, f = (48 + 60 * Math.exp(-t * 18)) * p;
      ph += TAU * f / SR; ph2 += TAU * 150 * p / SR;
      b[i] = Math.sin(ph) * Math.exp(-t * 7) * 1.0 + Math.sin(ph2) * Math.exp(-t * 22) * 0.35 +
        lp.run(noise()) * Math.exp(-t * 40) * 0.9 + bp.run(noise()) * Math.exp(-t * 70) * 0.6;
    }
    return fade(norm(b, 0.9), 0.001, 0.08);
  },
  /* glue squish: wet low noise with a wobbling filter + little bubble blips */
  squish({ p = 1 }) {
    const d = 0.3, b = buf(d), bp = new Biquad();
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, u = t / d;
      if (i % 32 === 0) bp.set('bp', (350 + 1100 * Math.sin(Math.PI * u) + 250 * Math.sin(t * TAU * 23)) * p, 3);
      ph += TAU * (500 + 700 * u) * p / SR;
      const bub = Math.sin(t * TAU * 31) > 0.85 ? Math.sin(ph) * 0.3 : 0;
      b[i] = (bp.run(noise()) * 1.4 + bub) * Math.sin(Math.PI * u) ** 0.8;
    }
    return fade(norm(b, 0.5), 0.005, 0.03);
  },
  /* magnet click: two bright metallic ticks */
  click({ p = 1 }) {
    const d = 0.16, b = buf(d), hp = new Biquad().set('hp', 2500, 0.7);
    for (let i = 0; i < b.length; i++) {
      const t = i / SR;
      let x = 0;
      for (const [t0, a] of [[0, 1], [0.028, 0.7]]) {
        const u = t - t0;
        if (u >= 0) x += a * (Math.sin(TAU * 3400 * p * u) * 0.6 + Math.sin(TAU * 5300 * p * u) * 0.4 + Math.sin(TAU * 950 * p * u) * 0.5) * Math.exp(-u * 70) + a * hp.run(noise()) * Math.exp(-u * 400);
      }
      b[i] = x;
    }
    return fade(norm(b, 0.6), 0.0005, 0.02);
  },
  /* error buzzer: two harsh detuned pulses */
  buzz({ d = 0.6 }) {
    const b = buf(d), lp = new Biquad().set('lp', 2400, 0.8);
    let p1 = 0, p2 = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR;
      p1 += 98 / SR; p2 += 104 / SR;
      const saw = ((p1 % 1) * 2 - 1) + ((p2 % 1) * 2 - 1) * 0.8 + Math.sign(Math.sin(TAU * 196 * t)) * 0.35;
      b[i] = lp.run(Math.tanh(saw * 1.6));
    }
    // smooth the gate edges
    const g = new Float32Array(b.length); let e = 0;
    for (let i = 0; i < b.length; i++) { const t = i / SR, target = (t < 0.24 || (t > 0.3 && t < d - 0.02)) ? 1 : 0; e += (target - e) * 0.004; g[i] = e; }
    for (let i = 0; i < b.length; i++) b[i] *= g[i];
    return fade(norm(b, 0.55), 0.004, 0.03);
  },
  /* success chime: bright bell arpeggio */
  chime({ p = 1 }) {
    const notes = [1046.5, 1318.5, 1568, 2093], d = 1.3, b = buf(d);
    notes.forEach((f0, k) => {
      const t0 = k * 0.075, f = f0 * p * 0.5;
      for (let i = Math.floor(t0 * SR); i < b.length; i++) {
        const u = i / SR - t0;
        b[i] += (Math.sin(TAU * f * u) + 0.35 * Math.sin(TAU * f * 2.76 * u) * Math.exp(-u * 6) + 0.12 * Math.sin(TAU * f * 5.4 * u) * Math.exp(-u * 12)) * Math.exp(-u * 3.2) * (k === 3 ? 1.1 : 0.85);
      }
    });
    return fade(norm(b, 0.55), 0.002, 0.1);
  },
  /* whoosh: swept band-passed air */
  whoosh({ d = 0.45, p = 1 }) {
    const b = buf(d), bp = new Biquad(), lp = new Biquad().set('lp', 5000, 0.7);
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      if (i % 32 === 0) bp.set('bp', (300 + 1800 * Math.sin(Math.PI * Math.min(1, u * 1.2))) * p, 1.1);
      const env = u < 0.55 ? (u / 0.55) ** 2 : ((1 - u) / 0.45) ** 1.5;
      b[i] = lp.run(bp.run(noise())) * env;
    }
    return fade(norm(b, 0.55), 0.005, 0.03);
  },
  /* sparkle chime: scattered high glints */
  sparkle({ p = 1 }) {
    const d = 0.8, b = buf(d);
    for (let k = 0; k < 9; k++) {
      const t0 = k * 0.055 + rand() * 0.02, f = (2400 + rand() * 3200) * p, a = 0.5 + rand() * 0.5;
      for (let i = Math.floor(t0 * SR); i < b.length; i++) {
        const u = i / SR - t0;
        b[i] += Math.sin(TAU * f * u + Math.sin(TAU * 7 * u) * 0.8) * Math.exp(-u * 11) * a;
      }
    }
    return fade(norm(b, 0.45), 0.002, 0.08);
  }
};

function wav(path_, b) {
  const n = b.length, out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVE', 8); out.write('fmt ', 12);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(path_, out);
}

/* base level per sound so the mix is balanced before per-cue gains */
const LEVEL = { scratch: 0.5, erase: 0.6, flip: 0.85, pop: 0.6, thump: 1.0, squish: 0.75, click: 0.8, buzz: 0.55, chime: 0.7, whoosh: 0.6, sparkle: 0.55 };

if (require.main === module) {
  const [cuesPath, outPath] = process.argv.slice(2);
  const { duration, cues } = JSON.parse(fs.readFileSync(cuesPath, 'utf8'));
  const dir = path.join(path.dirname(outPath), 'sfx');
  fs.mkdirSync(dir, { recursive: true });
  const args = ['-y', '-loglevel', 'error'];
  const filters = [];
  cues.forEach((c, i) => {
    if (!SYN[c.name]) throw new Error('unknown sfx ' + c.name);
    seed = 1000 + i * 7919;
    const f = path.join(dir, `cue_${String(i).padStart(3, '0')}_${c.name}.wav`);
    wav(f, SYN[c.name](c));
    args.push('-i', f);
    const ms = Math.round(c.t * 1000), vol = ((c.g ?? 1) * LEVEL[c.name]).toFixed(3);
    filters.push(`[${i}:a]adelay=${ms}:all=1,volume=${vol}[a${i}]`);
  });
  const mix = cues.map((_, i) => `[a${i}]`).join('') +
    `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,` +
    `highpass=f=35,volume=3.4,acompressor=threshold=0.3:ratio=3:attack=3:release=120:makeup=1,alimiter=limit=0.89:level=false,` +
    `apad,atrim=0:${duration},aformat=sample_rates=48000:channel_layouts=stereo[out]`;
  const fc = path.join(dir, 'mix.filter');
  fs.writeFileSync(fc, filters.join(';\n') + ';\n' + mix);
  args.push('-filter_complex_script', fc, '-map', '[out]', '-c:a', 'pcm_s16le', outPath);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  console.log(`audio mixed: ${cues.length} cues -> ${outPath}`);
}
module.exports = { SYN };
