import {Easing, interpolate, spring} from 'remotion';
import {VIDEO} from '../config';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN = Easing.bezier(0.55, 0, 0.75, 0.2);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

// 0 -> 1 over [start, start + duration].
export const prog = (frame: number, start: number, duration: number, easing = EASE_OUT) =>
  interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {...clamp, easing});

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type SpringCfg = {damping: number; stiffness: number; mass: number};
export const springAt = (frame: number, start: number, config: SpringCfg) =>
  spring({frame: frame - start, fps: VIDEO.fps, config});

export const msToFrames = (ms: number) => (ms / 1000) * VIDEO.fps;
