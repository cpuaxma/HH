import React from 'react';
import {COLORS} from '../config';

// The chili-stem motif: a thin line that runs straight, then curls like a
// pepper stem. Drawn on with `progress` (0..1).
const PATHS = {
  // 210 x 44: a short rule that curls up at its right end (headline divider).
  divider: {vb: '0 0 210 44', d: 'M2 34 C 50 34 110 34 148 31 C 176 29 196 20 196 10 C 196 2 185 0 180 6 C 175 12 180 20 188 18'},
  // 120 x 120: runs along a card's top edge and curls into the corner.
  corner: {vb: '0 0 120 120', d: 'M2 14 C 40 14 74 12 92 22 C 110 32 114 54 106 72 C 100 86 84 90 79 80 C 74 70 84 62 93 68'},
  // 400 x 400: oversized sweep for the end card.
  end: {
    vb: '0 0 400 400',
    d: 'M398 392 C 300 372 214 318 192 236 C 172 160 206 92 268 80 C 322 70 352 112 332 150 C 316 180 276 176 272 146 C 269 124 292 112 306 126',
  },
} as const;

export const ChiliStem: React.FC<{
  variant: keyof typeof PATHS;
  progress: number;
  width: number;
  height: number;
  strokeWidth?: number;
  color?: string;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({variant, progress, width, height, strokeWidth = 3, color = COLORS.peach, opacity = 1, style}) => {
  const p = PATHS[variant];
  // stroke width is given in screen px; convert to viewBox units
  const vbW = Number(p.vb.split(' ')[2]);
  const sw = strokeWidth * (vbW / width);
  return (
    <svg width={width} height={height} viewBox={p.vb} style={{overflow: 'visible', opacity, ...style}}>
      <path
        d={p.d}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 1"
        strokeDashoffset={1 - progress}
      />
    </svg>
  );
};
