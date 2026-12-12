import T from './timeline.json';

export const FPS = T.fps;
// Hard cap: 39.5 s = 1185 frames at 30 fps. Never round up.
export const TOTAL_FRAMES = Math.floor(T.duration * T.fps);
export const f = (seconds: number) => Math.round(seconds * FPS);
export const TL = T;
