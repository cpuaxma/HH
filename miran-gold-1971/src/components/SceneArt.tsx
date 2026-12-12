import {AbsoluteFill, Img, interpolate, Easing, staticFile, useCurrentFrame} from 'remotion';
import {CAMERA} from '../timeline';

// One still per scene with a slow push-in / pan. The frame count covers the scene plus its crossfade tail.
export const SceneArt: React.FC<{id: string; frames: number}> = ({id, frames}) => {
  const frame = useCurrentFrame();
  const cam = CAMERA[id];
  const p = interpolate(frame, [0, frames], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const s = cam.s[0] + (cam.s[1] - cam.s[0]) * p;
  const x = cam.x[0] + (cam.x[1] - cam.x[0]) * p;
  const y = cam.y[0] + (cam.y[1] - cam.y[0]) * p;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0a1220'}}>
      <Img src={staticFile(`scenes/${id}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}%, ${y}%) scale(${s})`}} />
    </AbsoluteFill>
  );
};
