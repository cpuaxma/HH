import {Easing} from 'remotion';

/** Shared look for every scene: cinematic night, warm gold accents. */
export const COLORS = {
  // night backgrounds
  night0: '#04060D',
  night1: '#070B16',
  night2: '#0C1324',
  navy: '#111B33',
  navyLight: '#1C2A4A',
  charcoal: '#15171D',
  steel: '#2A3348',
  // gold
  gold: '#D4AF37',
  goldLight: '#F6DC85',
  goldPale: '#FFF2C6',
  goldDeep: '#8E6C1C',
  goldShadow: '#4A3709',
  // signals
  red: '#F0454B',
  redDeep: '#8E1C22',
  redGlow: '#FF3B42',
  green: '#35C27A',
  greenDeep: '#14653E',
  telegram: '#2AABEE',
  // neutrals
  white: '#F5F1E6',
  paper: '#E9E3D3',
  ink: '#0A0E18',
  mute: '#8C93A6',
};

export const GOLD_GRADIENT = `linear-gradient(180deg, ${COLORS.goldPale} 0%, ${COLORS.goldLight} 30%, ${COLORS.gold} 62%, ${COLORS.goldDeep} 100%)`;

export const FONT = {
  family: "'Cairo', sans-serif",
  regular: 500,
  bold: 700,
  black: 900,
};

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  back: Easing.bezier(0.34, 1.56, 0.64, 1),
};
