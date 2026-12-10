import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Dust, Glow} from '../components/Atmosphere';
import {COLORS} from '../theme';

/** Stand-in for a scene that is not built yet: night gradient, gold glow, dust. */
export const Placeholder: React.FC = () => (
  <AbsoluteFill style={{background: `linear-gradient(180deg, ${COLORS.night1}, ${COLORS.navy})`}}>
    <Glow x={540} y={760} r={520} color={COLORS.gold} opacity={0.35} />
    <Dust seed="ph" count={40} />
  </AbsoluteFill>
);
