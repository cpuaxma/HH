import {Easing} from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const COLORS = {
  gold: '#F6C453',
  goldDeep: '#C98F2A',
  cream: '#F3E6CC',
  navy: '#141A30',
  box: 'rgba(16, 20, 38, 0.86)',
  boxEdge: 'rgba(246, 196, 83, 0.35)',
  white: '#FFFFFF',
  dim: 'rgba(255, 255, 255, 0.5)',
  ink: '#1A0E0C',
};

export const FONT = "'Cairo', sans-serif";

/** The only easing used for timed motion (springs are used for the logo). */
export const EASE = Easing.inOut(Easing.cubic);

/** Text reveal: fade + rise 24px over 0.35s. */
export const TEXT_IN_FRAMES = 0.35 * FPS;
export const TEXT_RISE_PX = 24;

/** Scene transition: 0.5s paper-slide wipe, overlapping the scenes. */
export const WIPE_FRAMES = 15;
