import React from 'react';
import {AbsoluteFill, interpolateColors} from 'remotion';
import {BACKGROUND, COLORS, LAYOUT} from '../config';

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
export {hexA};

// Charcoal ground, 40px cream grid, hot-red glow behind the hero card.
// `toRed` (0..1) shifts the whole ground to hot red for the end card.
export const Background: React.FC<{toRed: number; glowPulse: number}> = ({toRed, glowPulse}) => {
  const g = LAYOUT.grid;
  const base = interpolateColors(toRed, [0, 1], [COLORS.charcoal, COLORS.red]);
  const gridA = BACKGROUND.gridOpacity * (1 - toRed * 0.4);
  const glowA = BACKGROUND.glowOpacity * glowPulse * (1 - toRed);
  const {x, y} = BACKGROUND.glowCenter;
  return (
    <AbsoluteFill style={{backgroundColor: base}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle ${BACKGROUND.glowRadius}px at ${x}px ${y}px, ${hexA(COLORS.red, glowA)} 0%, ${hexA(
            COLORS.red,
            glowA * 0.45,
          )} 45%, ${hexA(COLORS.red, 0)} 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${hexA(COLORS.cream, gridA)} 1px, transparent 1px), linear-gradient(90deg, ${hexA(
            COLORS.cream,
            gridA,
          )} 1px, transparent 1px)`,
          backgroundSize: `${g}px ${g}px`,
          backgroundPosition: '0 0',
        }}
      />
    </AbsoluteFill>
  );
};
