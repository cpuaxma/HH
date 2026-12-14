import React from 'react';
import {C, S} from '../theme';

/** Bitcoin "B" with its two ticks, drawn as strokes, centred on 0,0 and ~1 unit tall * s. */
export const BMark: React.FC<{s?: number; color?: string; w?: number}> = ({s = 1, color = C.teal, w = 6}) => (
  <g transform={`scale(${s})`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-13 -24 H4 a11 11 0 0 1 0 22 H-13 Z" />
    <path d="M-13 -2 H7 a12.5 12.5 0 0 1 0 25 H-13 Z" />
    <path d="M-6 -32 V-24 M4 -32 V-24 M-6 23 V31 M4 23 V31" />
  </g>
);

let uid = 0;
const useId = (p: string) => React.useMemo(() => `${p}${uid++}`, [p]);

/** Warm, shiny gold coin (paper-cut, with a rim and an embossed sun). Centred on 0,0. */
export const GoldCoin: React.FC<{r: number; tilt?: number; shine?: number}> = ({r, tilt = 1, shine = 0}) => {
  const id = useId('gc');
  return (
    <g transform={`scale(${tilt} 1)`}>
      <defs>
        <radialGradient id={id} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={S.goldPale} />
          <stop offset="0.45" stopColor={C.gold} />
          <stop offset="1" stopColor={S.goldDark} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={r * 0.12} r={r} fill={S.goldDeep} />
      <circle r={r} fill={`url(#${id})`} stroke={S.goldDeep} strokeWidth={r * 0.05} />
      <circle r={r * 0.76} fill="none" stroke={S.goldDark} strokeWidth={r * 0.07} />
      <circle r={r * 0.76} fill="none" stroke={S.goldPale} strokeWidth={r * 0.025} transform={`translate(${-r * 0.02} ${-r * 0.03})`} opacity={0.8} />
      <g stroke={S.goldDark} strokeWidth={r * 0.06} strokeLinecap="round">
        {Array.from({length: 8}, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <line key={i} x1={Math.cos(a) * r * 0.28} y1={Math.sin(a) * r * 0.28} x2={Math.cos(a) * r * 0.52} y2={Math.sin(a) * r * 0.52} />;
        })}
      </g>
      <circle r={r * 0.18} fill={S.goldDark} />
      {shine > 0 && <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.12} fill="#fff" opacity={0.55 * shine} transform="rotate(-35)" />}
    </g>
  );
};

/** Bitcoin coin: soft-orange core, teal glowing ring and B. Centred on 0,0. */
export const BtcCoin: React.FC<{r: number; tilt?: number; glow?: number}> = ({r, tilt = 1, glow = 1}) => {
  const id = useId('bc');
  return (
    <g transform={`scale(${tilt} 1)`} style={glow ? {filter: `drop-shadow(0 0 ${r * 0.35 * glow}px ${C.teal})`} : undefined}>
      <defs>
        <radialGradient id={id} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={S.orangeLight} />
          <stop offset="0.5" stopColor={C.orange} />
          <stop offset="1" stopColor={S.orangeDark} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={r * 0.12} r={r} fill={S.orangeDark} />
      <circle r={r} fill={`url(#${id})`} />
      <circle r={r * 0.8} fill="none" stroke={C.teal} strokeWidth={r * 0.08} />
      <BMark s={r / 48} color={C.cream} w={7} />
    </g>
  );
};
