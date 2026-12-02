import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease} from './motion';
import {H, W, WIPE_FRAMES} from './theme';

// Torn right-hand edge of the incoming sheet.
const TORN = (() => {
  const pts: string[] = ['0% 0%'];
  for (let y = 0; y <= H; y += 48) pts.push(`${(55 + random(`torn-${y}`) * 45).toFixed(1)}% ${y}px`);
  pts.push('0% 100%');
  return `polygon(${pts.join(', ')})`;
})();

/**
 * Paper-slide wipe. The incoming scene slides in from the left as a sheet of paper
 * (torn cream edge + shadow) over 0.5s while the outgoing one drifts right and dims.
 */
export const SceneShell: React.FC<{enter: boolean; exit: boolean; children: React.ReactNode}> = ({enter, exit, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const tIn = enter ? ease(frame, 0, WIPE_FRAMES) : 1;
  const exitAt = durationInFrames - WIPE_FRAMES;
  const tOut = exit ? ease(frame, exitAt, durationInFrames) : 0;
  const x = (tIn - 1) * (W + 60) + tOut * W * 0.28;
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px)`}}>
      <AbsoluteFill style={{overflow: 'hidden'}}>{children}</AbsoluteFill>
      {tOut > 0 ? <AbsoluteFill style={{backgroundColor: '#0C0604', opacity: 0.35 * tOut}} /> : null}
      {tIn < 1 ? (
        <div style={{position: 'absolute', top: 0, left: W - 2, width: 58, height: H, filter: 'drop-shadow(14px 0 16px rgba(30, 8, 2, 0.55))'}}>
          <div style={{width: '100%', height: '100%', background: 'linear-gradient(90deg, #EADBBD, #F6ECD6)', clipPath: TORN}} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Static paper grain + soft vignette over everything (no motion, so no flicker). */
export const PaperFinish: React.FC = () => (
  <>
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.32}}>
      <Img src={staticFile('paper-grain.png')} style={{width: '100%', height: '100%'}} />
    </AbsoluteFill>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(30, 8, 4, 0.38) 100%)', pointerEvents: 'none'}} />
  </>
);
