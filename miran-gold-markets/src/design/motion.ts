/** Motion helpers. Every movement in the video goes through spring() or an eased interpolate(). */
import {Easing, interpolate, spring} from 'remotion';
import {FPS} from '../timeline';

export const EASE = {
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  soft: Easing.bezier(0.45, 0, 0.25, 1),
};

/** Clamped, eased interpolate over frames. */
export const ease = (
  frame: number,
  input: [number, number],
  output: [number, number] = [0, 1],
  easing: (t: number) => number = EASE.inOut,
) => interpolate(frame, input, output, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Multi-stop eased interpolate. */
export const keys = (frame: number, input: number[], output: number[], easing: (t: number) => number = EASE.inOut) =>
  interpolate(frame, input, output, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

export type SpringKind = 'pop' | 'soft' | 'heavy' | 'snap';
const SPRINGS: Record<SpringKind, {damping: number; stiffness: number; mass: number}> = {
  /** Scale-in with a gentle overshoot. */
  pop: {damping: 11, stiffness: 120, mass: 0.9},
  /** Smooth settle, no visible overshoot. */
  soft: {damping: 20, stiffness: 70, mass: 1},
  /** Heavy landing (buildings, scales). */
  heavy: {damping: 14, stiffness: 90, mass: 1.6},
  /** Quicker overshoot for small pops. */
  snap: {damping: 10, stiffness: 180, mass: 0.6},
};

/** Spring that starts at local frame `at`. */
export const sp = (frame: number, at: number, kind: SpringKind = 'pop', durationInFrames?: number) =>
  spring({frame: frame - at, fps: FPS, config: SPRINGS[kind], durationInFrames});

/** Decaying oscillation after `at` (jolts, shakes, wobbles). Returns ~[-1, 1]. */
export const wobble = (frame: number, at: number, hz = 3, decay = 3.5) => {
  const t = (frame - at) / FPS;
  if (t < 0) return 0;
  return Math.sin(t * hz * Math.PI * 2) * Math.exp(-t * decay) * Math.min(1, t * 20);
};

/** Idle float: slow bob in world units. */
export const bob = (frame: number, seed = 0, amp = 0.08, period = 3.2) =>
  Math.sin(((frame / FPS) * Math.PI * 2) / period + seed * 1.7) * amp;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Deterministic pseudo-random in [0,1). */
export const rand = (i: number, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
