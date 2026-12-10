import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {COLORS} from '../theme';
import {Svg} from './Camera';

/** Soft radial glow (bloom) at a point. */
export const Glow: React.FC<{
  x: number;
  y: number;
  r: number;
  color: string;
  opacity?: number;
  squash?: number;
}> = ({x, y, r, color, opacity = 1, squash = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: x - r,
      top: y - r * squash,
      width: r * 2,
      height: r * 2 * squash,
      borderRadius: '50%',
      background: `radial-gradient(closest-side, ${color} 0%, ${color}55 40%, transparent 100%)`,
      opacity,
      mixBlendMode: 'screen',
      pointerEvents: 'none',
    }}
  />
);

/** Floating dust motes catching the light. Deterministic per seed. */
export const Dust: React.FC<{
  count?: number;
  seed?: string;
  color?: string;
  area?: [number, number, number, number]; // x, y, w, h
  size?: [number, number];
  speed?: number;
  opacity?: number;
  frameOverride?: number;
}> = ({
  count = 40,
  seed = 'dust',
  color = COLORS.goldLight,
  area = [0, 0, 1080, 1920],
  size = [2, 6],
  speed = 1,
  opacity = 0.8,
  frameOverride,
}) => {
  const f = useCurrentFrame();
  const frame = frameOverride ?? f;
  const [ax, ay, aw, ah] = area;
  return (
    <Svg style={{mixBlendMode: 'screen'}}>
      <defs>
        <radialGradient id={`dust-${seed}`}>
          <stop offset="0%" stopColor={color} stopOpacity={1} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      {new Array(count).fill(0).map((_, i) => {
        const rx = random(`${seed}-x-${i}`);
        const ry = random(`${seed}-y-${i}`);
        const rs = random(`${seed}-s-${i}`);
        const rp = random(`${seed}-p-${i}`);
        const vy = (0.25 + rs * 0.6) * speed;
        const x = ax + ((rx * aw + Math.sin(frame / (40 + rp * 30) + i) * 18) % aw);
        const y = ay + ((((ry * ah - frame * vy) % ah) + ah) % ah);
        const r = size[0] + rs * (size[1] - size[0]);
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(frame / (14 + rp * 20) + i * 1.7));
        return <circle key={i} cx={x} cy={y} r={r * 2.2} fill={`url(#dust-${seed})`} opacity={opacity * tw} />;
      })}
    </Svg>
  );
};

/** Volumetric light rays fanning out from a source. */
export const LightRays: React.FC<{
  x: number;
  y: number;
  angle: number; // centre direction in degrees (0 = right, 90 = down)
  spread: number;
  length: number;
  count?: number;
  color?: string;
  opacity?: number;
  seed?: string;
}> = ({x, y, angle, spread, length, count = 6, color = COLORS.goldLight, opacity = 0.25, seed = 'rays'}) => {
  const frame = useCurrentFrame();
  const id = `rays-${seed}`;
  return (
    <Svg style={{mixBlendMode: 'screen'}}>
      <defs>
        <radialGradient id={id} cx={x} cy={y} r={length} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={color} stopOpacity={0.9} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      <g filter={`url(#${id}-blur)`}>
        {new Array(count).fill(0).map((_, i) => {
          const a0 = angle - spread / 2 + (spread / count) * i + random(`${seed}-a-${i}`) * 4;
          const w = 1.5 + random(`${seed}-w-${i}`) * 4;
          const a1 = ((a0 - w / 2) * Math.PI) / 180;
          const a2 = ((a0 + w / 2) * Math.PI) / 180;
          const flick = 0.55 + 0.45 * Math.sin(frame / (18 + i * 3) + i);
          return (
            <polygon
              key={i}
              points={`${x},${y} ${x + Math.cos(a1) * length},${y + Math.sin(a1) * length} ${x + Math.cos(a2) * length},${y + Math.sin(a2) * length}`}
              fill={`url(#${id})`}
              opacity={opacity * flick}
            />
          );
        })}
      </g>
    </Svg>
  );
};

/** Darkened edges plus a dark band at the bottom so captions stay readable. */
export const Vignette: React.FC<{strength?: number}> = ({strength = 1}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse 75% 60% at 50% 42%, transparent 45%, rgba(2,4,10,0.85) 100%)',
        opacity: strength,
      }}
    />
    <AbsoluteFill
      style={{
        background:
          'linear-gradient(180deg, transparent 0%, transparent 66%, rgba(3,5,12,0.72) 78%, rgba(3,5,12,0.92) 100%)',
      }}
    />
  </AbsoluteFill>
);

/** Fine animated film grain. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, mixBlendMode: 'overlay'}}>
      <svg width="100%" height="100%">
        <filter id="grain-f">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-f)" />
      </svg>
    </AbsoluteFill>
  );
};
