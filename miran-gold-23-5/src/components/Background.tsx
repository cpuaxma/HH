import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {COLORS} from '../brand';
import {hexA} from '../lib/anim';
import {bgBright, bgTint} from '../timeline';

/** Navy radial gradient + chapter bloom + perspective grid floor + vignette. */
export const Background: React.FC = () => {
  const f = useCurrentFrame();
  const b = bgBright(f);
  const inner = interpolateColors(b, [0, 1], [COLORS.bgInner, COLORS.bgInnerBright]);
  const outer = interpolateColors(b, [0, 1], [COLORS.bgOuter, COLORS.bgOuterBright]);
  const tint = bgTint(f);
  const driftX = Math.sin(f / 160) * 18;
  const driftY = Math.cos(f / 190) * 12;

  return (
    <AbsoluteFill style={{background: outer}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 95% 70% at ${50 + driftX / 30}% ${42 + driftY / 30}%, ${inner} 0%, ${outer} 100%)`,
        }}
      />
      {/* chapter bloom at the bottom */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 38% at 50% 98%, ${hexA(tint, 0.1 + 0.04 * b)} 0%, rgba(0,0,0,0) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 30% at 50% 46%, ${hexA(tint, 0.05)} 0%, rgba(0,0,0,0) 100%)`,
        }}
      />
      <GridFloor f={f} />
      {/* vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 120% 90% at 50% 45%, rgba(0,0,0,0) 55%, rgba(2,5,14,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

const GridFloor: React.FC<{f: number}> = ({f}) => {
  const scroll = (f * 0.9) % 90;
  return (
    <div
      style={{
        position: 'absolute',
        left: -700,
        width: 2480,
        top: 1180,
        height: 1300,
        transformOrigin: '50% 0%',
        transform: `perspective(800px) rotateX(74deg) translateX(${Math.sin(f / 200) * 30}px)`,
        backgroundImage:
          'linear-gradient(rgba(138,147,173,0.22) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(138,147,173,0.22) 1.5px, transparent 1.5px)',
        backgroundSize: '90px 90px',
        backgroundPosition: `0px ${scroll}px`,
        WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.9) 35%, rgba(0,0,0,0.9) 100%)',
        maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.9) 35%, rgba(0,0,0,0.9) 100%)',
        opacity: 0.32,
      }}
    />
  );
};

/** Film grain. Seed changes every 2 frames (30 grain fps). Rendered above everything at low opacity. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2) % 97;
  return (
    <AbsoluteFill style={{opacity, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
      <svg width="1080" height="1920">
        <filter id={`grain-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
