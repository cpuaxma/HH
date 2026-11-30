import {Easing} from 'remotion';

/** Canvas + timing. 120 BPM at 60fps -> 1 beat = 30 frames. */
export const VIDEO = {width: 1080, height: 1920, fps: 60, durationInFrames: 1800};
export const BEAT = 30;

export const COLORS = {
  bgInner: '#0B1838',
  bgOuter: '#060B1A',
  bgInnerBright: '#16295C',
  bgOuterBright: '#0A1430',
  text: '#F3F0E8',
  slate: '#8A93AD',
  red: '#FF5A5F',
  green: '#4ADE80',
  stocks: '#7C8CFF',
  stocksDeep: '#4D5BD6',
  gold1: '#F7DE8C',
  gold2: '#D4AF37',
  gold3: '#A8801F',
  glassFill: 'rgba(11,24,56,0.70)',
  glassBorder: 'rgba(212,175,55,0.25)',
};

export const GOLD_GRADIENT = `linear-gradient(100deg, ${COLORS.gold1} 0%, ${COLORS.gold2} 55%, ${COLORS.gold3} 100%)`;
export const STOCKS_GRADIENT = `linear-gradient(100deg, #B4BEFF 0%, ${COLORS.stocks} 55%, ${COLORS.stocksDeep} 100%)`;

export const FONTS = {
  ar: "'IBM Plex Sans Arabic', sans-serif",
  en: "'Poppins', sans-serif",
};

export const TYPE = {
  eyebrow: 26,
  headline: 60,
  sub: 40,
  source: 18,
  disclaimer: 24,
  hero: 260,
};

/** Easing: entries / moves. Linear only for clocks and scrolling. */
export const EASE = {
  enter: Easing.bezier(0.22, 1, 0.36, 1),
  move: Easing.bezier(0.65, 0, 0.35, 1),
  exit: Easing.bezier(0.55, 0, 1, 0.45),
  linear: (t: number) => t,
};

export const SPRING = {
  pill: {damping: 15, stiffness: 170, mass: 0.9},
  card: {damping: 16, stiffness: 120, mass: 1},
  hero: {damping: 14, stiffness: 140, mass: 1},
};

export const WORD = {
  stagger: 4, // ~70ms at 60fps
  dur: 26,
  blur: 8,
  rise: 24,
  exitDur: 12,
};

/** Layout (px). Text never above SAFE.top or below 1920 - SAFE.bottom. */
export const SAFE = {top: 220, bottom: 380, right: 140, side: 72};
export const LAYOUT = {
  topBarY: 236,
  textTop: 330,
  ringCx: 540,
  ringCy: 985,
  ringR: 220,
  bandCy: 1330,
  bandAmp: 52,
  footnoteY: 1438,
  disclaimerY: 1488,
};
