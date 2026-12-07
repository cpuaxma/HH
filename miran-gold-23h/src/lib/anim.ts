import {Easing, interpolate, spring} from 'remotion';
import {VIDEO} from '../config';

export const FPS = VIDEO.fps;
export const sec = (s: number) => Math.round(s * FPS);

export const easeInOut = Easing.bezier(0.45, 0, 0.55, 1);
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeIn = Easing.bezier(0.55, 0, 0.9, 0.4);
export const backOut = Easing.out(Easing.back(1.7));

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Clamped tween between two frames. */
export const tween = (
  f: number,
  f0: number,
  f1: number,
  from: number,
  to: number,
  easing: (t: number) => number = easeInOut,
) => interpolate(f, [f0, f1], [from, to], {...CL, easing});

/** 0 -> 1 spring with a gentle overshoot and settle. */
export const pop = (f: number, f0: number, opts?: {damping?: number; stiffness?: number; mass?: number}) =>
  f < f0
    ? 0
    : spring({
        frame: f - f0,
        fps: FPS,
        config: {damping: opts?.damping ?? 12, stiffness: opts?.stiffness ?? 160, mass: opts?.mass ?? 0.8},
      });

/** Smooth 0..1 progress. */
export const prog = (f: number, f0: number, f1: number, easing: (t: number) => number = easeInOut) =>
  tween(f, f0, f1, 0, 1, easing);

/** Deterministic pseudo random in [0,1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Slow camera drift for parallax: -1..1 over the scene. */
export const drift = (f: number, dur: number) => interpolate(f, [0, dur], [-1, 1], {...CL, easing: easeInOut});
