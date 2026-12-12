import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {FPS} from './timeline';

/** Current time in seconds (absolute, matches timeline.json). */
export const useT = (): number => useCurrentFrame() / FPS;

export const EASE = Easing.bezier(0.45, 0, 0.55, 1); // ease-in-out
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN = Easing.bezier(0.55, 0, 0.9, 0.4);

/** Eased tween of a value between two times (seconds), clamped. */
export const tw = (t: number, t0: number, t1: number, from = 0, to = 1, easing = EASE): number =>
  interpolate(t, [t0, t1], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Multi-key eased tween. */
export const keys = (t: number, times: number[], values: number[], easing = EASE): number =>
  interpolate(t, times, values, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Soft physical spring that starts at time t0 (0 → 1). */
export const spr = (t: number, t0: number, cfg: {damping?: number; stiffness?: number; mass?: number} = {}): number =>
  t < t0
    ? 0
    : spring({frame: (t - t0) * FPS, fps: FPS, config: {damping: cfg.damping ?? 16, stiffness: cfg.stiffness ?? 90, mass: cfg.mass ?? 1}});

/** Smooth, decaying camera/character shake after impact times (never jittery: ~7 Hz, fast decay). */
export const shake = (t: number, times: number[], amp: number, decay = 6): {x: number; y: number; r: number} => {
  let x = 0;
  let y = 0;
  let r = 0;
  for (const ti of times) {
    const d = t - ti;
    if (d < 0 || d > 0.9) continue;
    const k = amp * Math.exp(-d * decay);
    x += k * Math.sin(d * 44 + 0.3);
    y += k * 0.7 * Math.sin(d * 37 + 1.7);
    r += k * 0.05 * Math.sin(d * 31 + 0.9);
  }
  return {x, y, r};
};

/** Gentle periodic wave. */
export const wave = (t: number, period: number, phase = 0): number => Math.sin(((t / period) + phase) * Math.PI * 2);

/** 0 → 1 → 0 window with eased edges. */
export const win = (t: number, a: number, b: number, fadeIn = 0.3, fadeOut = 0.3): number =>
  Math.min(tw(t, a, a + fadeIn), 1 - tw(t, b - fadeOut, b));
