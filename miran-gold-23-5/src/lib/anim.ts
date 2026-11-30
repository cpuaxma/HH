import {interpolate, interpolateColors} from 'remotion';
import {EASE} from '../brand';

type Ease = (t: number) => number;
export type Key = [frame: number, value: number, ease?: Ease];

/** Piecewise keyframe track. Each key's ease applies to the segment that ENDS at that key. */
export const track = (f: number, keys: Key[]): number => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1, e] = keys[i];
    const [f0, v0] = keys[i - 1];
    if (f <= f1) {
      if (f1 === f0) return v1;
      return interpolate(f, [f0, f1], [v0, v1], {easing: e ?? EASE.move, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    }
  }
  return keys[keys.length - 1][1];
};

export const colorTrack = (f: number, keys: [number, string][]): string => {
  if (f <= keys[0][0]) return keys[0][1];
  if (f >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
  return interpolateColors(f, keys.map((k) => k[0]), keys.map((k) => k[1]));
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ramp = (f: number, a: number, b: number, ease: Ease = EASE.enter) =>
  interpolate(f, [a, b], [0, 1], {easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Visible window [in, out] with fade lengths; returns opacity 0..1. */
export const life = (f: number, inF: number, outF: number, fadeIn = 10, fadeOut = 10) =>
  Math.min(ramp(f, inF, inF + fadeIn), 1 - ramp(f, outF - fadeOut, outF, EASE.exit));

export const hexA = (hex: string, a: number) => {
  const m = hex.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(',').map((x) => parseFloat(x));
    return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
  }
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Deterministic hash noise in [-1, 1]. */
export const hash = (x: number) => {
  const s = Math.sin(x * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
export const smoothNoise = (x: number) => {
  const i = Math.floor(x);
  const t = x - i;
  const u = t * t * (3 - 2 * t);
  return hash(i) * (1 - u) + hash(i + 1) * u;
};
