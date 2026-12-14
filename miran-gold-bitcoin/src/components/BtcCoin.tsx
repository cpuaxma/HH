// A glowing Bitcoin coin: dark face, cyan→magenta neon rim, circuit details and a neon-tube ₿.
// `spin` flips it around its vertical axis and shows the rim thickness.
import React from 'react';
import {C} from '../theme';

export const BTC_PATH_TOP = 'M -24 -46 H 8 C 36 -46 36 -4 8 -4 H -24';
export const BTC_PATH_BOT = 'M -24 -4 H 14 C 44 -4 44 46 14 46 H -24';

export const BtcGlyph: React.FC<{stroke?: string; width?: number; glow?: string}> = ({stroke = '#fff', width = 7, glow}) => (
  <g transform="rotate(-12)" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {glow && (
      <g stroke={glow} strokeWidth={width * 2.6} opacity={0.55}>
        <line x1={-24} y1={-46} x2={-24} y2={46} />
        <path d={BTC_PATH_TOP} />
        <path d={BTC_PATH_BOT} />
      </g>
    )}
    <g stroke={stroke} strokeWidth={width}>
      <line x1={-24} y1={-46} x2={-24} y2={46} />
      <path d={BTC_PATH_TOP} />
      <path d={BTC_PATH_BOT} />
      <line x1={-8} y1={-62} x2={-8} y2={-46} />
      <line x1={8} y1={-62} x2={8} y2={-46} />
      <line x1={-8} y1={46} x2={-8} y2={62} />
      <line x1={8} y1={46} x2={8} y2={62} />
    </g>
  </g>
);

export const BtcCoin: React.FC<{
  id: string;
  size: number; // diameter in px
  spin?: number; // radians
  glow?: number;
  tilt?: number; // degrees, small z-rotation
  style?: React.CSSProperties;
}> = ({id, size, spin = 0, glow = 1, tilt = 0, style}) => {
  const sx = Math.cos(spin);
  const thick = 14 * Math.sin(spin);
  const front = sx >= 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox="-110 -110 220 220"
      style={{
        overflow: 'visible',
        filter: `drop-shadow(0 0 ${7 * glow}px ${C.cyan}) drop-shadow(0 0 ${26 * glow}px rgba(255,43,214,${0.8 * Math.min(1, glow)}))`,
        transform: `rotate(${tilt}deg)`,
        ...style,
      }}
    >
      <defs>
        <radialGradient id={`${id}-face`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#1b2a66" />
          <stop offset="0.6" stopColor="#0a0f33" />
          <stop offset="1" stopColor="#05061a" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.cyan} />
          <stop offset="0.5" stopColor={C.violet} />
          <stop offset="1" stopColor={C.magenta} />
        </linearGradient>
      </defs>
      {/* rim thickness */}
      {Array.from({length: 7}, (_, i) => (
        <ellipse key={i} cx={(thick * i) / 6} cy={0} rx={Math.abs(sx) * 100} ry={100} fill="#2a0f4a" stroke={i === 6 ? C.magenta : '#3d1670'} strokeWidth={2} />
      ))}
      <g transform={`translate(${thick},0) scale(${Math.max(0.02, Math.abs(sx))},1)`}>
        <circle r={100} fill={`url(#${id}-face)`} />
        <circle r={95} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={8} />
        <circle r={95} fill="none" stroke="#fff" strokeWidth={2} opacity={0.7} />
        <circle r={80} fill="none" stroke={C.cyan} strokeWidth={2.5} strokeDasharray="10 6" opacity={0.75} />
        {Array.from({length: 12}, (_, i) => {
          const a = (i / 12) * Math.PI * 2 + 0.13;
          return (
            <g key={i} opacity={0.6}>
              <line x1={Math.cos(a) * 66} y1={Math.sin(a) * 66} x2={Math.cos(a) * 76} y2={Math.sin(a) * 76} stroke={i % 2 ? C.magenta : C.cyan} strokeWidth={2.4} />
              <circle cx={Math.cos(a) * 64} cy={Math.sin(a) * 64} r={2.6} fill={i % 2 ? C.magenta : C.cyan} />
            </g>
          );
        })}
        <g transform={front ? '' : 'scale(-1,1)'}>
          <BtcGlyph stroke="#ffffff" width={7} glow={C.cyan} />
        </g>
      </g>
    </svg>
  );
};
