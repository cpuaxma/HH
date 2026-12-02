import {interpolate} from 'remotion';
import {EASE, TEXT_IN_FRAMES, TEXT_RISE_PX} from './theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Eased 0..1 between two frames (cubic in-out). */
export const ease = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], {...clamp, easing: EASE});

/** Fade + rise 24px over 0.35s, starting at `at`. */
export const rise = (frame: number, at: number, px = TEXT_RISE_PX) => {
  const t = ease(frame, at, at + TEXT_IN_FRAMES);
  return {opacity: t, transform: `translateY(${(1 - t) * px}px)`};
};

/**
 * Paper "breathing": a 2-3px float. Ping-pong between -amp and +amp with
 * cubic in-out on each half, so velocity is zero at both ends (no jitter).
 */
export const breathe = (frame: number, amp = 2.5, period = 96, phase = 0) => {
  const t = (((frame + phase) % period) + period) % period / period;
  const tri = t < 0.5 ? t * 2 : 2 - t * 2;
  return interpolate(tri, [0, 1], [-amp, amp], {easing: EASE});
};
