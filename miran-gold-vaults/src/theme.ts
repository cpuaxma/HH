import {Easing} from 'remotion';

export const EASE = Easing.inOut(Easing.cubic);

export const COLORS = {
  gold: '#F3C95F',
  goldBright: '#FFDE86',
  goldDeep: '#B9862F',
  cream: '#F3E7CF',
  white: '#FFFFFF',
  box: 'rgba(14, 20, 36, 0.84)',
  boxBorder: 'rgba(243, 201, 95, 0.28)',
  navy: '#14203A',
  shadow: 'rgba(42, 14, 8, 0.38)',
};

export const FONT = "'Cairo', sans-serif";

/** Text in/out: fade + rise 24px over 0.35 s. */
export const TEXT_IN_FRAMES = Math.round(0.35 * 30);
export const TEXT_RISE = 24;
export const STAGGER_FRAMES = 4;
