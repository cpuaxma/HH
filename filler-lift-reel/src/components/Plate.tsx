import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {camera, camTransform} from '../camera';
import {LAST_MATTE, W, H} from '../theme';

const pad = (n: number) => String(n).padStart(4, '0');
const bgSrc = (f: number) => staticFile(`plate/bg/${pad(f)}.jpg`);
const fgSrc = (f: number) => staticFile(`plate/fg/${pad(Math.min(f, LAST_MATTE))}.webp`);
const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: W, height: H};

/** The graded, upscaled footage (scripts/build_plate.py writes the frames). */
export const PlateBG: React.FC<{blur?: number}> = ({blur = 0}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{...camTransform(camera(frame)), filter: blur ? `blur(${blur}px)` : undefined}}>
      <Img src={bgSrc(frame)} style={full} />
    </AbsoluteFill>
  );
};

/**
 * The speaker cut out by the per-frame matte, laid back over everything that sits "behind"
 * her. A soft, offset silhouette shadow falls on those graphics so they read as layered depth.
 */
export const PlateFG: React.FC<{shadow?: number}> = ({shadow = 0.22}) => {
  const frame = useCurrentFrame();
  if (frame > LAST_MATTE) return null;
  const t = camTransform(camera(frame));
  return (
    <>
      {shadow > 0 && (
        <AbsoluteFill style={{...t, opacity: shadow, filter: 'blur(20px)'}}>
          <Img src={fgSrc(frame)} style={{...full, filter: 'brightness(0)', transform: 'translate(18px, 12px)'}} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={t}>
        <Img src={fgSrc(frame)} style={full} />
      </AbsoluteFill>
    </>
  );
};
