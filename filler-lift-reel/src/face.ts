import faceData from './data/face.json';
import {camera, toScreen} from './camera';
import {W, H} from './theme';

/** Per-frame face landmarks (MediaPipe Face Landmarker, normalised, 5-frame smoothed). */
type Frame = Record<string, number[]>;
const FACE = faceData as unknown as Frame[];

export type Landmark = 'temple' | 'brow' | 'cheek' | 'jaw' | 'jowl' | 'chin' | 'leftEdge' | 'rightEdge' | 'noseTip' | 'mouth';

/** Landmark position on screen at a frame, after the virtual camera. */
export const landmark = (frame: number, key: Landmark, dx = 0, dy = 0) => {
  const d = FACE[Math.min(Math.max(frame, 0), FACE.length - 1)];
  const [nx, ny] = d[key];
  return toScreen(camera(frame), nx * W + dx, ny * H + dy);
};
