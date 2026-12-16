// Deterministic animation helpers. Everything is a pure function of time t.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const remap = (x, a, b, c, d) => lerp(c, d, invLerp(a, b, x));
export const smooth = (x) => x * x * (3 - 2 * x);
export const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const sstep = (a, b, x) => smooth(invLerp(a, b, x));
export const win = (t, a, b) => t >= a && t < b;

export const ease = {
  linear: (x) => x,
  inQuad: (x) => x * x,
  outQuad: (x) => 1 - (1 - x) * (1 - x),
  inOutQuad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  inCubic: (x) => x * x * x,
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outQuart: (x) => 1 - Math.pow(1 - x, 4),
  inQuart: (x) => x * x * x * x,
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  outBack: (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
  inBack: (x, s = 1.70158) => (s + 1) * x * x * x - s * x * x,
  outElastic: (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
  },
  outBounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
};

// Piecewise keyframes: keys = [[t, value, easeFn?], ...]. value: number or array.
export function keys(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    const [t1, v1, e] = ks[i];
    if (t < t1) {
      const [t0, v0] = ks[i - 1];
      const k = (e || ease.inOutCubic)((t - t0) / (t1 - t0));
      if (Array.isArray(v0)) return v0.map((a, j) => lerp(a, v1[j], k));
      return lerp(v0, v1, k);
    }
  }
  return ks[ks.length - 1][1];
}

// Anticipate -> move -> overshoot -> settle.
// Goes from a to b starting at t0 over dur; antic = fraction pulled back before, over = overshoot fraction.
export function act(t, t0, dur, a, b, antic = 0.12, over = 0.12, settle = 0.35) {
  const d = b - a;
  const ta = dur * 0.28;           // anticipation time
  if (t <= t0 - ta) return a;
  if (t < t0) { const k = ease.inOutSine((t - (t0 - ta)) / ta); return a - d * antic * k; }
  if (t < t0 + dur) {
    const k = ease.outCubic((t - t0) / dur);
    return lerp(a - d * antic, b + d * over, k);
  }
  // damped settle from overshoot
  const tau = t - (t0 + dur);
  return b + d * over * Math.exp(-tau / (settle * 0.35)) * Math.cos(tau * Math.PI / settle);
}

// Damped spring response to a step at t0 (from a to b). Gives overshoot & settle.
export function springStep(t, t0, a, b, freq = 3, damping = 0.35) {
  if (t <= t0) return a;
  const tau = t - t0;
  const w = 2 * Math.PI * freq;
  const z = damping;
  const wd = w * Math.sqrt(1 - z * z);
  const env = Math.exp(-z * w * tau);
  const k = 1 - env * (Math.cos(wd * tau) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * tau));
  return lerp(a, b, k);
}

// Decaying oscillation impulse ("boing"/wobble) starting at t0.
export function wobble(t, t0, amp = 1, freq = 4, decay = 4) {
  if (t < t0) return 0;
  const tau = t - t0;
  return amp * Math.exp(-decay * tau) * Math.sin(2 * Math.PI * freq * tau);
}

// Pop-in scale with overshoot (0 -> 1).
export function pop(t, t0, dur = 0.35, over = 1.7) {
  if (t <= t0) return 0;
  const x = (t - t0) / dur;
  if (x >= 1) return 1;
  return ease.outBack(x, over);
}

// Seeded RNG (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Smooth 1D value noise in [-1,1]
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash1(i + seed * 57.0) * 2 - 1, b = hash1(i + 1 + seed * 57.0) * 2 - 1;
  return lerp(a, b, smoother(f));
}
// Fractal handheld noise
export function fbm1(x, seed = 0) {
  return noise1(x, seed) * 0.6 + noise1(x * 2.13, seed + 3) * 0.28 + noise1(x * 4.71, seed + 7) * 0.12;
}

// Camera-shake impulse sum: list of [time, amplitude, decay]
export function impulses(t, list, freq = 22) {
  let s = 0;
  for (const [t0, amp, decay = 7] of list) {
    if (t < t0 || t > t0 + 2.5) continue;
    const tau = t - t0;
    s += amp * Math.exp(-decay * tau) * Math.sin(tau * freq * 6.283 + t0 * 13.1);
  }
  return s;
}

// Precomputed spring follower: simulates a damped spring driven by target(t) from 0..duration.
// Deterministic and scrubbable (lookup into a precomputed table).
export class SpringTrack {
  constructor(target, { duration = 31, dt = 1 / 240, stiffness = 120, damping = 9, dims = 1 } = {}) {
    this.dt = dt; this.dims = dims;
    const n = Math.ceil(duration / dt) + 2;
    this.data = new Float32Array(n * dims);
    let x = [].concat(target(0)), v = new Array(dims).fill(0);
    for (let i = 0; i < n; i++) {
      const tg = [].concat(target(i * dt));
      for (let d = 0; d < dims; d++) {
        const a = stiffness * (tg[d] - x[d]) - damping * v[d];
        v[d] += a * dt; x[d] += v[d] * dt;
        this.data[i * dims + d] = x[d];
      }
    }
    this.n = n;
  }
  at(t, d = 0) {
    const f = clamp(t / this.dt, 0, this.n - 1.001);
    const i = Math.floor(f), k = f - i;
    return lerp(this.data[i * this.dims + d], this.data[(i + 1) * this.dims + d], k);
  }
}

// Derivative helper for driving secondary motion
export const deriv = (f, t, h = 1 / 120) => (f(t + h) - f(t - h)) / (2 * h);
