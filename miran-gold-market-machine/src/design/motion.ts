import {Easing, interpolate, spring, type SpringConfig} from 'remotion';

/**
 * Motion helpers. Everything in the video is a pure function of time in seconds,
 * so the same code drives the 30fps output and the 60fps motion-blur master.
 */

export type Ease = (x: number) => number;

export const EASE = {
  linear: (x: number) => x,
  inOut: Easing.inOut(Easing.cubic),
  inOutSoft: Easing.bezier(0.45, 0, 0.25, 1),
  out: Easing.out(Easing.cubic),
  in: Easing.in(Easing.cubic),
  outBack: Easing.out(Easing.back(1.6)),
  /** Whip-pan: slow start, a very fast middle, a long settle. */
  whip: Easing.bezier(0.7, 0, 0.12, 1),
  /** Dive into a module: accelerate in, decelerate gently onto the part. */
  dive: Easing.bezier(0.55, 0, 0.18, 1),
  fast: Easing.bezier(0.6, 0, 0.2, 1),
} satisfies Record<string, Ease>;

export type EaseName = keyof typeof EASE;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** 0 → 1 between t0 and t1 with easing (clamped). */
export const ramp = (t: number, t0: number, t1: number, ease: Ease = EASE.inOut) =>
  interpolate(t, [t0, t1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

/** 0 → 1 → 0 window with eased edges. */
export const windowed = (t: number, t0: number, t1: number, fadeIn = 0.25, fadeOut = 0.25) =>
  Math.min(ramp(t, t0, t0 + fadeIn), 1 - ramp(t, t1 - fadeOut, t1));

/** Smooth bump that peaks halfway through [t0, t0+dur]. */
export const bump = (t: number, t0: number, dur: number) => {
  const x = (t - t0) / dur;
  if (x <= 0 || x >= 1) return 0;
  return Math.sin(Math.PI * x) ** 2;
};

/** Decaying oscillation starting at t0 (shudders, jolts, settles). */
export const damped = (t: number, t0: number, freq = 6, decay = 4) => {
  const x = t - t0;
  if (x <= 0) return 0;
  return Math.sin(2 * Math.PI * freq * x) * Math.exp(-decay * x);
};

/** Exponential decay impulse (flashes, glow kicks). */
export const kick = (t: number, t0: number, decay = 5) => {
  const x = t - t0;
  return x < 0 ? 0 : Math.exp(-decay * x);
};

const SPRING_FPS = 60;
/** Remotion spring() evaluated in seconds: 0 before t0, settles to 1 with overshoot. */
export const springAt = (t: number, t0: number, config: Partial<SpringConfig> = {}) => {
  if (t <= t0) return 0;
  return spring({frame: (t - t0) * SPRING_FPS, fps: SPRING_FPS, config: {damping: 14, stiffness: 120, mass: 1, ...config}});
};

/** Accent light switching on: a few deterministic flickers then steady. */
export const flickerOn = (t: number, t0: number, dur = 0.45) => {
  if (t < t0) return 0;
  if (t >= t0 + dur) return 1;
  const x = (t - t0) / dur;
  const pattern = [1, 0.1, 0.85, 0.05, 0.6, 0.2, 1, 0.7, 1, 1];
  return pattern[Math.min(pattern.length - 1, Math.floor(x * pattern.length))] * (0.6 + 0.4 * x);
};

/** A keyframe track: [time, value, ease-into-this-key?]. Holds the ends. */
export type Key = readonly [number, number, EaseName?];

export const track = (keys: readonly Key[]) => (t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const k = t1 === t0 ? 1 : (EASE[e ?? 'inOut'])((t - t0) / (t1 - t0));
      return lerp(v0, v1, k);
    }
  }
  return keys[keys.length - 1][1];
};

/** Precomputed integral of a rate function, for rotations and distances that change speed smoothly. */
export const integral = (rate: (t: number) => number, tMax: number, step = 1 / 240) => {
  const n = Math.ceil(tMax / step) + 2;
  const acc = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const a = (i - 1) * step;
    acc[i] = acc[i - 1] + 0.5 * (rate(a) + rate(a + step)) * step;
  }
  return (t: number) => {
    if (t <= 0) return 0;
    const f = t / step;
    const i = Math.min(n - 2, Math.floor(f));
    return lerp(acc[i], acc[i + 1], f - i);
  };
};

/** Deterministic hash noise in [0,1). */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
