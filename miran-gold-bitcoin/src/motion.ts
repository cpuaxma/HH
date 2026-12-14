import {Easing, interpolate, random} from 'remotion';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;

/** interpolate() with clamping on both ends and an optional easing. */
export const tween = (f: number, inp: number[], out: number[], easing: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, inp, out, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

export const easeIO = Easing.inOut(Easing.cubic);
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInQuad = Easing.in(Easing.quad);
export const backOut = Easing.out(Easing.back(1.7));

/** 0 → 1 over `dur` frames starting at `at`, eased in/out. */
export const prog = (f: number, at: number, dur: number, easing = easeIO) => tween(f, [at, at + dur], [0, 1], easing);

/**
 * Damped spring settle from 0 to 1 (with overshoot) starting at `at`.
 * stiffness ~ how fast, damping ~ how much overshoot is kept.
 */
export const settle = (f: number, at: number, freq = 2.2, damp = 5.5) => {
  const t = (f - at) / 24;
  if (t <= 0) return 0;
  return 1 - Math.exp(-damp * t) * Math.cos(freq * TAU * t);
};

/** Text pop-up from the brief: scale 80% → 105% → 100%, with fade-in. */
export const pop = (f: number, at: number, dur = 11) => {
  const t = f - at;
  if (t <= 0) return {scale: 0.8, opacity: 0};
  const scale = interpolate(t, [0, dur * 0.6, dur], [0.8, 1.05, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  return {scale, opacity: clamp(t / (dur * 0.45))};
};

/**
 * Pop-up-book fold: a paper element lying flat on the page swings up on its bottom hinge,
 * overshoots a little and settles. Returns rotateX in degrees (90 = flat, 0 = standing).
 */
export const foldUp = (f: number, at: number, dur = 14) => {
  const t = f - at;
  if (t <= 0) return 90;
  const s = settle(f, at, 1.6, 6.5);
  return 90 * (1 - s) * (t < dur * 3 ? 1 : 1);
};

/** Squash & stretch for a landing at frame `at`: returns [scaleX, scaleY]. */
export const landSquash = (f: number, at: number, amount = 0.22, decay = 7) => {
  const t = (f - at) / 24;
  if (t < 0) return [1, 1];
  const s = amount * Math.exp(-decay * t) * Math.cos(t * 3.2 * TAU);
  return [1 + s, 1 - s];
};

/** Gentle idle bob/breath. */
export const breathe = (f: number, period = 60, amp = 0.012, phase = 0) => 1 + Math.sin((f / period) * TAU + phase) * amp;

/** Seeded random helpers. */
export const rnd = (seed: string | number) => random(seed);
export const rrange = (seed: string | number, a: number, b: number) => a + random(seed) * (b - a);

/** Blink: returns eyelid closure 0..1 for a natural blink every ~3 s. */
export const blink = (f: number, offset = 0, every = 77) => {
  const t = (f + offset) % every;
  return t < 2 ? t / 2 : t < 5 ? 1 - (t - 2) / 3 : 0;
};

/** Quadratic bezier point. */
export const qbez = (p0: number[], p1: number[], p2: number[], t: number) => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};
