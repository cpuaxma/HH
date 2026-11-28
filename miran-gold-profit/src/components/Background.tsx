import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {EASE, H, W} from '../theme';

/** A soft diagonal band of gold light. */
const Streak: React.FC<{x: number; width: number; opacity: number; blur: number}> = ({x, width, opacity, blur}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: -600,
      width,
      height: H + 1200,
      transform: 'rotate(24deg)',
      background: `linear-gradient(90deg, rgba(212,175,55,0) 0%, rgba(232,198,95,${opacity}) 50%, rgba(212,175,55,0) 100%)`,
      filter: `blur(${blur}px)`,
    }}
  />
);

/** Charcoal background with a gold glow, parallax light streaks and a vignette. */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const glowX = 50 + Math.sin(t * 0.35) * 8;
  const glowY = 44 + Math.cos(t * 0.27) * 5;
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse 120% 80% at 50% 42%, #1A1814 0%, #151515 38%, #0B0B0B 100%)'}}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle 620px at ${glowX}% ${glowY}%, rgba(212,175,55,0.13), rgba(212,175,55,0) 70%)`,
        }}
      />
      {/* Parallax: far streaks drift slowly, near ones faster. */}
      <Streak x={-500 + t * 9} width={520} opacity={0.05} blur={50} />
      <Streak x={260 + t * 16} width={260} opacity={0.06} blur={30} />
      <Streak x={760 - t * 6} width={680} opacity={0.035} blur={70} />
      <Streak x={-200 + t * 24} width={90} opacity={0.07} blur={14} />
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)'}}
      />
    </AbsoluteFill>
  );
};

/** One bright pass of gold light across the frame (used for the hook and the logo reveal). */
export const LightSweep: React.FC<{at: number; dur?: number; strength?: number}> = ({at, dur = 42, strength = 0.32}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
  if (p <= 0 || p >= 1) return null;
  const x = interpolate(p, [0, 1], [W + 300, -900]); // right to left
  const o = Math.sin(p * Math.PI) * strength;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: -500,
          width: 360,
          height: H + 1000,
          transform: 'rotate(24deg)',
          background: `linear-gradient(90deg, rgba(212,175,55,0), rgba(255,226,140,${o}) 50%, rgba(212,175,55,0))`,
          filter: 'blur(26px)',
        }}
      />
    </AbsoluteFill>
  );
};

/** Subtle animated film grain. */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 0.07, mixBlendMode: 'screen'}}>
      <svg width={W} height={H}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={W} height={H} filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
