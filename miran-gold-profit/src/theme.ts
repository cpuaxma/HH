import {Easing} from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const C = {
  bg0: '#0B0B0B',
  bg1: '#151515',
  gold: '#D4AF37',
  goldLight: '#F3DC8A',
  goldDeep: '#8C6E1E',
  white: '#FFFFFF',
  soft: 'rgba(255,255,255,0.78)',
  dim: 'rgba(255,255,255,0.55)',
  card: 'rgba(255,255,255,0.045)',
  cardBorder: 'rgba(212,175,55,0.38)',
};

export const GOLD_TEXT = `linear-gradient(100deg, #B8922A 0%, ${C.goldLight} 48%, ${C.gold} 70%, #B8922A 100%)`;
export const GOLD_FILL = `linear-gradient(160deg, #F6E3A1 0%, ${C.gold} 45%, #A9831F 100%)`;

export const FONT = "'Cairo', 'Noto Sans Arabic', sans-serif";

/** Instagram UI safe zone. */
export const SAFE = {top: 150, bottom: 250, side: 60};

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.5, 0, 0.75, 0),
};

/** Cross-dissolve length between scenes (frames). */
export const XFADE = 12;
