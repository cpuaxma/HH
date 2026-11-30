import {COLORS, EASE, LAYOUT} from './brand';
import {colorTrack, smoothNoise, track} from './lib/anim';

/** Shot ranges (global frames). Every boundary sits on a beat (30f). */
export const SHOTS = {
  s1: [0, 180],
  s2: [180, 360],
  s3: [360, 570],
  s4: [570, 780],
  s5: [780, 1050],
  s6: [1050, 1380],
  s7: [1380, 1590],
  s8: [1590, 1800],
} as const;
export type ShotId = keyof typeof SHOTS;

const E = EASE.enter;
const M = EASE.move;

export type RingState = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  start: number; // lit arc start hour (may be negative = previous day)
  end: number;
  mix: number; // 0 = stocks blue, 1 = gold
  gapAlert: number;
  nightFocus: number;
  sheen: number; // -1 = off, else 0..1 progress around the arc
  rot: number; // degrees
};

/** Stocks ring (blue). Lives S1-S5 and S7. */
export const stocksRing = (f: number): RingState => ({
  x: track(f, [[0, 540], [778, 540], [810, 862, M], [1040, 862], [1074, 1420, M], [1391, 1420], [1392, 1420], [1470, 540, M]]),
  y: track(f, [[0, LAYOUT.ringCy], [172, LAYOUT.ringCy], [206, 852, M], [362, 852], [394, 990, M], [778, 990], [810, 1010, M], [1391, 1010], [1392, 965]]),
  scale: track(f, [[0, 1], [172, 1], [206, 0.5, M], [362, 0.5], [394, 1.12, M], [570, 1.12], [600, 1.06, M], [778, 1.06], [810, 0.28, M], [1391, 0.28], [1392, 1]]),
  opacity: track(f, [[0, 1], [1528, 1], [1542, 0]]),
  start: track(f, [[0, 9.5], [60, 9.5], [90, 4, E], [120, 4], [150, -3, E]]),
  end: track(f, [[0, 9.5], [6, 9.5], [30, 16, E], [60, 16], [90, 20, E]]),
  mix: track(f, [[0, 0], [1470, 0], [1528, 1, M]]),
  gapAlert: track(f, [[0, 0], [372, 0], [400, 1, E], [545, 1], [570, 0]]),
  nightFocus: track(f, [[0, 0], [572, 0], [602, 1, E], [768, 1], [792, 0]]),
  sheen: f >= 150 && f < 186 ? (f - 150) / 36 : f >= 480 && f < 516 ? (f - 480) / 36 : -1,
  rot: track(f, [[0, 0], [572, 0], [602, -7.5, M], [778, -7.5], [810, 0, M]]),
});

/** Gold ring. Arrives already 23h lit in S5, returns in S7. */
export const goldRing = (f: number): RingState => ({
  x: track(f, [[0, -440], [780, -440], [814, 470, E], [1040, 470], [1072, -440, M], [1391, -440], [1470, 540, M]]),
  y: track(f, [[0, 1000], [1391, 1000], [1392, 965]]),
  scale: track(f, [[0, 0.86], [1391, 0.86], [1392, 1]]),
  opacity: track(f, [[0, 1], [1528, 1], [1542, 0]]),
  start: -6, // 18:00 ET previous day
  end: 17, // 17:00 ET
  mix: 1,
  gapAlert: 0,
  nightFocus: 0,
  sheen: f >= 836 && f < 876 ? (f - 836) / 40 : -1,
  rot: 0,
});

/** Merged ring (S7 -> S8). Union of both sessions = the full dial, then collapses into the logo ring. */
export const LOGO = {size: 420, cy: 800, ringFrac: 0.482};
export const mergedRing = (f: number): RingState => {
  const logoScale = (LOGO.size * LOGO.ringFrac) / LAYOUT.ringR;
  return {
    x: 540,
    y: track(f, [[0, 965], [1590, 965], [1650, LOGO.cy, M]]),
    scale: track(f, [[0, 1], [1590, 1], [1650, logoScale, M]]),
    opacity: track(f, [[0, 0], [1524, 0], [1540, 1], [1652, 1], [1672, 0]]),
    start: 0,
    end: 24,
    mix: 1,
    gapAlert: 0,
    nightFocus: 0,
    sheen: f >= 1530 && f < 1580 ? (f - 1530) / 50 : -1,
    rot: track(f, [[0, 0], [1590, 0], [1650, -120, M]]),
  };
};

/** RunningLine camera: band centre + amplitude multiplier. */
export const chartCam = (f: number) => ({
  cy: track(f, [[0, LAYOUT.bandCy], [1044, LAYOUT.bandCy], [1080, 1075, M], [1374, 1075], [1410, LAYOUT.bandCy, M]]),
  amp: track(f, [[0, 1], [1044, 1], [1080, 2.2, M], [1374, 2.2], [1410, 1, M]]),
  opacity: track(f, [[0, 1], [1440, 1], [1500, 0]]),
});

export const LINE = {speed: 4, startX: 60, headX: 780};

/** Line value at world time u (frame it was drawn). Positive = up. */
export const lineValue = (u: number) => {
  const calm = 1 - 0.55 * track(u, [[1050, 0], [1085, 1], [1300, 1], [1380, 0.4]]);
  const base = 0.34 * smoothNoise(u / 38) + 0.16 * smoothNoise(u / 11 + 50) + 0.22 * Math.sin(u / 95) + 0.12 * Math.min(1, u / 180);
  const event = track(u, [[0, 0], [1092, 0], [1150, 1.7, E], [1186, 1.52], [1246, -1.35, M], [1300, -0.95], [1380, -0.3, M]]);
  return base * calm + event;
};

export const lineColorAt = (u: number) =>
  colorTrack(u, [
    [0, COLORS.stocks],
    [772, COLORS.stocks],
    [804, COLORS.gold2],
    [1088, COLORS.gold2],
    [1102, COLORS.green],
    [1164, COLORS.green],
    [1184, COLORS.red],
    [1256, COLORS.red],
    [1292, COLORS.gold2],
  ]);

export const headX = (f: number) => Math.min(LINE.startX + LINE.speed * f, LINE.headX);
export const chartPoint = (f: number, u: number) => {
  const cam = chartCam(f);
  return {
    x: headX(f) - (f - u) * LINE.speed,
    y: cam.cy - lineValue(u) * LAYOUT.bandAmp * cam.amp,
  };
};

/** Background chapter tint (bottom bloom) + brightness step for the end. */
export const bgTint = (f: number) =>
  colorTrack(f, [
    [0, COLORS.stocks],
    [770, COLORS.stocks],
    [806, COLORS.gold2],
    [1050, COLORS.gold2],
    [1090, '#9A8FB8'],
    [1380, '#9A8FB8'],
    [1420, COLORS.gold2],
  ]);
export const bgBright = (f: number) => track(f, [[0, 0], [1440, 0], [1560, 0.55, M], [1620, 1, M]]);
