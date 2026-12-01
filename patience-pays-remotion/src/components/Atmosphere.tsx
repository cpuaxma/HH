import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {HEIGHT, WIDTH} from '../theme';

/** Film grain (new seed every 2 frames, generated at half-res for a filmic grain size) + soft vignette. */
export const Atmosphere: React.FC<{grain?: number}> = ({grain = 0.075}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 78% 58% at 47% 45%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0.92) 100%)',
        }}
      />
      <svg
        viewBox={`0 0 ${WIDTH / 2} ${HEIGHT / 2}`}
        preserveAspectRatio="none"
        style={{position: 'absolute', inset: 0, width: WIDTH, height: HEIGHT, opacity: grain, mixBlendMode: 'screen'}}
      >
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(frame / 2) % 24} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.6 0 0 0 -0.55" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/** Very faint perspective floor grid, for depth on the far parallax plane */
export const FloorGrid: React.FC<{y: number; opacity?: number}> = ({y, opacity = 0.09}) => {
  const lines = [];
  for (let i = -8; i <= 8; i++) {
    lines.push(<line key={`v${i}`} x1={WIDTH / 2 + i * 60} y1={y} x2={WIDTH / 2 + i * 260} y2={HEIGHT + 200} />);
  }
  for (let j = 0; j < 7; j++) {
    const yy = y + Math.pow(j / 6, 1.8) * (HEIGHT + 200 - y);
    lines.push(<line key={`h${j}`} x1={0} y1={yy} x2={WIDTH} y2={yy} />);
  }
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, opacity}}>
      <defs>
        <linearGradient id={`fg${y}`} x1="0" y1={y} x2="0" y2={HEIGHT} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <g stroke={`url(#fg${y})`} strokeWidth={1.5}>{lines}</g>
    </svg>
  );
};
