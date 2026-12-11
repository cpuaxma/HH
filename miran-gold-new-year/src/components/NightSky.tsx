import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SHADOW} from '../theme';
import {drift, rng} from '../motion';
import {sparklePath, wavyTop} from './Paper';

/** Papercut night: dark gradient, cut-paper stars and three layers of paper hills with parallax. */
export const NightSky: React.FC<{t: number; hillsY?: number}> = ({t, hillsY = 1480}) => {
  const d = drift(t);
  const R = rng(42);
  const stars = Array.from({length: 34}, () => ({x: R() * 1080, y: 160 + R() * 1250, s: 5 + R() * 9, ph: R() * 6}));
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, #08080C 0%, ${C.black} 40%, #1A1720 100%)`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
        <g transform={`translate(${d.x * 0.3},${d.y * 0.3})`}>
          {stars.map((s, i) => (
            <path
              key={i}
              d={sparklePath(s.s * (0.75 + 0.25 * Math.sin(t * 2.2 + s.ph)))}
              transform={`translate(${s.x},${s.y})`}
              fill={i % 3 === 0 ? C.goldLight : C.cream}
              opacity={0.55 + 0.35 * Math.sin(t * 1.7 + s.ph)}
            />
          ))}
        </g>
        <g transform={`translate(${d.x * 0.6},${d.y * 0.6})`} style={{filter: SHADOW}}>
          <path d={wavyTop(1080, hillsY - 60, 40, 1.4, 0.4)} fill="#16151C" />
        </g>
        <g transform={`translate(${d.x * 1.0},${d.y * 1.0})`} style={{filter: SHADOW}}>
          <path d={wavyTop(1080, hillsY + 60, 46, 1.1, 2.1)} fill="#1F1D26" />
        </g>
        <g transform={`translate(${d.x * 1.5},${d.y * 1.5})`} style={{filter: SHADOW}}>
          <path d={wavyTop(1080, hillsY + 190, 36, 0.9, 4.0)} fill="#2A2832" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
