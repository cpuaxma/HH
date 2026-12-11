import {Easing} from 'remotion';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const inOut = Easing.bezier(0.45, 0, 0.2, 1);
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inn = Easing.bezier(0.5, 0, 0.75, 0);
export const prog = (t: number, a: number, b: number, e: (x: number) => number = inOut) => e(clamp01((t - a) / (b - a)));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** 0 → 1 with a soft overshoot (back-out), for paper pieces popping into place. */
export const pop = (t: number, at: number, dur = 0.45, overshoot = 1.6) => {
  const x = clamp01((t - at) / dur);
  if (x <= 0) return 0;
  const c = overshoot;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

/** In over `fadeIn`, hold, out over `fadeOut`. */
export const window01 = (t: number, a: number, b: number, fadeIn = 0.25, fadeOut = 0.25) =>
  Math.min(prog(t, a, a + fadeIn), 1 - prog(t, b - fadeOut, b));

/** Deterministic PRNG. */
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

/** Slow, smooth camera drift used for the paper parallax (px at depth 1). */
export const drift = (t: number) => ({
  x: Math.sin(t * 0.42) * 12 + Math.sin(t * 0.83 + 1.3) * 4,
  y: Math.cos(t * 0.35) * 9 + Math.sin(t * 0.71) * 3,
});

/** Decaying camera shake after an impact (smooth sines, no random jitter). */
export const shake = (t: number, at: number, amp = 14, dur = 0.4) => {
  const k = (t - at) / dur;
  if (k < 0 || k > 1) return {x: 0, y: 0, r: 0};
  const d = Math.pow(1 - k, 2) * amp;
  return {x: Math.sin(k * 38) * d, y: Math.cos(k * 31) * d * 0.8, r: Math.sin(k * 27) * d * 0.04};
};
