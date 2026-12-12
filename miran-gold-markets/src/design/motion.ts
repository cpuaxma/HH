import {Easing, spring} from 'remotion';
import {FPS, Track, TRACKS} from '../timeline';

/** Shared easing + motion helpers. Everything is a pure function of time (seconds). */

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
export const smoother = (x: number) => {
  const k = clamp(x);
  return k * k * k * (k * (k * 6 - 15) + 10);
};

export const EASE = {
  glide: Easing.bezier(0.45, 0, 0.2, 1), // ease-in-out, soft landing
  whip: Easing.bezier(0.75, 0, 0.15, 1), // slow start, very fast middle, soft settle
  swift: Easing.bezier(0.6, 0, 0.1, 1),
  drift: Easing.bezier(0.37, 0, 0.63, 1), // sine-like
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.5, 0, 0.75, 0),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
};

/** 0 -> 1 between a and b (seconds), eased. */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = EASE.inOut) =>
  ease(clamp((t - a) / (b - a)));

/** Rises over [a, a+inDur], holds, falls over [b-outDur, b]. */
export const window = (t: number, a: number, b: number, inDur = 0.3, outDur = 0.3, ease = EASE.inOut) =>
  Math.min(ramp(t, a, a + inDur, ease), 1 - ramp(t, b - outDur, b, ease));

/** Smooth bump centred on c with half-width w. */
export const bump = (t: number, c: number, w: number) => {
  const x = (t - c) / w;
  return Math.abs(x) >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x);
};

/** Remotion spring started at `start` seconds. */
export const springAt = (
  t: number,
  start: number,
  config: {damping?: number; stiffness?: number; mass?: number} = {},
  from = 0,
  to = 1,
) =>
  t < start
    ? from
    : spring({frame: (t - start) * FPS, fps: FPS, from, to, config: {damping: 14, stiffness: 120, mass: 1, ...config}});

/** Decaying oscillation (a jolt) started at `start`. */
export const jolt = (t: number, start: number, freq = 9, decay = 4.5) => {
  if (t < start) return 0;
  const d = t - start;
  return Math.sin(d * freq * Math.PI * 2 * 0.25) * Math.exp(-d * decay);
};

/** Evaluate a keyframed scalar track. */
export const evalTrack = (keys: Track, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      return lerp(v0, v1, smooth((t - t0) / Math.max(1e-6, t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
};

export const track = (name: keyof typeof TRACKS, t: number) => evalTrack(TRACKS[name], t);

/** Deterministic PRNG. */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};

/** Integral of a speed track from 0 to t (for flow phases), sampled per frame. */
export const integrate = (fn: (t: number) => number, t: number, step = 1 / FPS) => {
  let acc = 0;
  for (let s = 0; s < t; s += step) acc += fn(s) * Math.min(step, t - s);
  return acc;
};
