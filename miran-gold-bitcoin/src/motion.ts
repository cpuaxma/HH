// Motion helpers. Everything is a pure function of time so every frame renders deterministically.
import {useCurrentFrame} from 'remotion';
import {VIDEO} from './theme';

export const useTime = () => useCurrentFrame() / VIDEO.fps;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0→1 progress of t across [a, b]. */
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeOut5 = (x: number) => 1 - Math.pow(1 - x, 5);
export const easeIn = (x: number) => x * x * x;
/** Ease out with overshoot: passes the target by ~(s/10)% and settles back. */
export const backOut = (x: number, s = 1.70158) => {
  const c3 = s + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
};
/** Damped spring response 0→1 with overshoot and settle (weight and inertia). */
export const springy = (t: number, freq = 2.2, damping = 5.5) => {
  if (t <= 0) return 0;
  return 1 - Math.exp(-damping * t) * Math.cos(freq * Math.PI * 2 * t);
};
/** A decaying wobble (0 at t<=0), useful for settle after an impact. */
export const wobble = (t: number, amp: number, freq = 6, decay = 7) =>
  t <= 0 ? 0 : amp * Math.exp(-decay * t) * Math.sin(freq * Math.PI * 2 * t);

/** Animate a value from a to b over [t0, t0+dur] with an easing. */
export const tween = (t: number, t0: number, dur: number, a: number, b: number, ease = easeInOut) =>
  lerp(a, b, ease(prog(t, t0, t0 + dur)));

// Deterministic pseudo-random helpers.
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
};

/**
 * Neon "power-on" flicker. Returns brightness 0..1: off before t0, a stutter of on/off
 * for `dur` seconds, then steady on with a faint hum.
 */
export const powerOn = (t: number, t0: number, dur = 0.42, seed = 1) => {
  if (t < t0) return 0;
  const x = (t - t0) / dur;
  if (x >= 1) return 0.94 + 0.06 * noise1(t * 9, seed);
  const step = Math.floor((t - t0) * 30);
  const r = hash(step * 3.1 + seed * 11.7);
  const on = r < 0.25 + x * 0.7;
  return on ? 0.55 + 0.45 * x : 0.05 * x;
};

/** Occasional neon-sign flicker once lit: mostly 1, sometimes dips. */
export const humFlicker = (t: number, seed = 0) => {
  const slot = Math.floor(t * 12);
  const r = hash(slot * 1.37 + seed * 9.1);
  if (r > 0.965) return 0.25;
  if (r > 0.94) return 0.7;
  return 0.92 + 0.08 * noise1(t * 5, seed);
};

/** Camera punch: a quick zoom impulse that overshoots and settles. */
export const punch = (t: number, at: number, amount = 0.08, len = 0.55) => {
  if (t < at - 0.05) return 0;
  if (t < at) return amount * 0.25 * ((t - (at - 0.05)) / 0.05);
  const x = (t - at) / len;
  if (x > 1.6) return 0;
  return amount * Math.exp(-4.5 * x) * Math.cos(x * 4.2) * (x < 0.06 ? 0.4 + x * 10 : 1);
};

/** Camera shake offset after an impact. */
export const shake = (t: number, at: number, amp = 26, seed = 0) => {
  const d = t - at;
  if (d < 0 || d > 0.6) return {x: 0, y: 0, r: 0};
  const k = Math.exp(-7 * d) * amp;
  return {x: noise1(d * 40, seed) * k, y: noise1(d * 40, seed + 3) * k, r: noise1(d * 30, seed + 7) * k * 0.03};
};

export const sec = (s: number) => Math.round(s * VIDEO.fps);
