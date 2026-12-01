import {Easing, interpolate} from 'remotion';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN = Easing.in(Easing.cubic);
export const EASE_IO = Easing.inOut(Easing.cubic);

/** 0..1 ramp between two frames with easing (clamped) */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = EASE_OUT) =>
  interpolate(f, [a, b], [0, 1], {...clamp, easing: ease});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** stroke-dashoffset draw-on props for an SVG path with pathLength=1 */
export const draw = (p: number) => ({
  pathLength: 1,
  strokeDasharray: 1,
  strokeDashoffset: 1 - Math.max(0, Math.min(1, p)),
});

/** Deterministic pseudo-random in [0,1) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Decaying shake offset after impact frames */
export const shake = (f: number, impacts: number[], amp = 9, len = 9) => {
  let x = 0;
  let y = 0;
  for (const i of impacts) {
    const d = f - i;
    if (d < 0 || d > len) continue;
    const k = Math.pow(1 - d / len, 2) * amp;
    x += Math.sin(d * 2.9 + i) * k;
    y += Math.cos(d * 3.7 + i * 0.7) * k * 0.8;
  }
  return {x, y};
};

/** Smooth number ticker value (never jumps: eased, then rounded per frame) */
export const tickValue = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.inOut(Easing.quad)});
