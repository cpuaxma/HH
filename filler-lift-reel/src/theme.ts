import {Easing} from 'remotion';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
/** Frames in the edited plate (pauses already removed by scripts/edit.py). */
export const DURATION = 714;
/** Last frame that has a person matte (the end card covers the rest). */
export const LAST_MATTE = 698;

/** seconds on the edited timeline -> frame */
export const f = (s: number) => Math.round(s * FPS);

// Palette pulled from the footage: her wine scrubs, the warm white wall, skin-safe champagne.
export const C = {
  ink: '#1C1315',
  wine: '#6A1C2E',
  wineDeep: '#43101C',
  rose: '#B35468',
  ivory: '#F8F3EC',
  paper: '#EEE6DA',
  champagne: '#E2BE92',
  gold: '#C8965C',
  line: 'rgba(28,19,21,0.18)',
};

export const FONT = {
  ar: "'IBM Plex Sans Arabic', sans-serif",
  serif: "'Instrument Serif', serif",
  ui: "'Inter', sans-serif",
};

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
