import {interpolate} from 'remotion';
import {EASE, clamp} from './theme';

/**
 * Virtual camera over the 1080x1920 plate: one framing per jump-cut segment, a slow push
 * inside each, and short punch-ins on emphasis words. Scale is always >= 1 around an origin
 * inside the frame, so the plate always covers the frame.
 */
export type Cam = {s: number; ox: number; oy: number};

type Seg = {
  from: number;
  to: number;
  s0: number;
  s1: number;
  ox: number;
  oy: number;
  /** punch-ins: frame, extra scale, hold frames */
  punch?: {at: number; amt: number; hold: number}[];
  /** zoom-in-from-wide at the very start (hook) */
  slam?: number;
};

// Segment boundaries come from src/data/edl.json (every boundary is a jump cut).
export const SEGMENTS: Seg[] = [
  {from: 0, to: 104, s0: 1.06, s1: 1.1, ox: 560, oy: 640, slam: 1.2},
  {from: 104, to: 228, s0: 1.0, s1: 1.035, ox: 560, oy: 700},
  {from: 228, to: 375, s0: 1.09, s1: 1.13, ox: 540, oy: 700, punch: [{at: 289, amt: 0.035, hold: 26}, {at: 352, amt: 0.03, hold: 20}]},
  {from: 375, to: 460, s0: 1.2, s1: 1.25, ox: 470, oy: 780},
  {from: 460, to: 637, s0: 1.0, s1: 1.04, ox: 560, oy: 720, punch: [{at: 600, amt: 0.06, hold: 36}]},
  {from: 637, to: 714, s0: 1.11, s1: 1.15, ox: 520, oy: 800},
];

export const camera = (frame: number): Cam => {
  const seg = SEGMENTS.find((s) => frame >= s.from && frame < s.to) ?? SEGMENTS[SEGMENTS.length - 1];
  const local = frame - seg.from;
  let s = interpolate(frame, [seg.from, seg.to], [seg.s0, seg.s1], {...clamp, easing: EASE.inOut});
  if (seg.slam) s += interpolate(local, [0, 16], [seg.slam - seg.s0, 0], {...clamp, easing: EASE.out});
  for (const p of seg.punch ?? []) {
    s += interpolate(frame, [p.at - 2, p.at + 4, p.at + p.hold, p.at + p.hold + 10], [0, p.amt, p.amt, 0], {...clamp, easing: EASE.out});
  }
  return {s, ox: seg.ox, oy: seg.oy};
};

export const camTransform = (c: Cam, depth = 1) => ({
  transform: `scale(${1 + (c.s - 1) * depth})`,
  transformOrigin: `${c.ox}px ${c.oy}px`,
});

/** plate pixel -> screen pixel */
export const toScreen = (c: Cam, x: number, y: number) => ({
  x: c.ox + (x - c.ox) * c.s,
  y: c.oy + (y - c.oy) * c.s,
});
