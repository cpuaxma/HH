import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, clamp} from '../theme';

/**
 * A photograph or diagram that slides out from behind the speaker (render it in the behind
 * layer) and settles with a little rotation. `kind`:
 *   card   - photo print: ivory border + layered shadow
 *   cutout - transparent PNG/WebP with a drop shadow that follows the silhouette
 */
export const Photo: React.FC<{
  src: string;
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  rot?: number;
  dx?: number;
  dy?: number;
  drot?: number;
  kind?: 'card' | 'cutout';
  tag?: string;
  tagSide?: 'top' | 'bottom';
  children?: React.ReactNode;
}> = ({src, from, to, x, y, w, rot = 0, dx = 0, dy = 260, drot = 8, kind = 'card', tag, tagSide = 'bottom', children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from - 1 || frame > to + 1) return null;
  const p = spring({frame: frame - from, fps, config: {damping: 15, stiffness: 95, mass: 0.9}});
  const q = interpolate(frame, [to - 10, to], [0, 1], {...clamp, easing: EASE.in});
  const tx = (1 - p) * dx + q * dx * 0.7;
  const ty = (1 - p) * dy + q * dy * 0.7;
  const r = rot + (1 - p) * drot + q * drot * 0.5;
  const s = 0.9 + 0.1 * p;
  const card = kind === 'card';
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y,
        width: w,
        transform: `translate(${tx}px, ${ty}px) rotate(${r}deg) scale(${s})`,
        opacity: Math.min(1, p * 2.5) * (1 - q),
      }}
    >
      <div
        style={{
          position: 'relative',
          background: card ? C.ivory : undefined,
          padding: card ? 12 : 0,
          borderRadius: card ? 6 : 0,
          boxShadow: card ? '0 34px 60px rgba(48,12,22,0.32), 0 8px 16px rgba(0,0,0,0.16)' : undefined,
          filter: card ? undefined : 'drop-shadow(0 26px 30px rgba(48,12,22,0.32))',
        }}
      >
        <div style={{position: 'relative'}}>
          <Img src={staticFile(src)} style={{width: '100%', display: 'block', borderRadius: card ? 2 : 0}} />
          {children}
        </div>
      </div>
      {tag && (
        <div
          style={{
            position: 'absolute',
            [tagSide === 'bottom' ? 'bottom' : 'top']: -22,
            left: '50%',
            transform: 'translateX(-50%) rotate(-1.5deg)',
            background: C.wine,
            color: C.ivory,
            fontFamily: FONT.ui,
            fontWeight: 600,
            fontSize: 21,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            padding: '9px 16px 8px',
            borderRadius: 4,
            whiteSpace: 'nowrap',
            boxShadow: '0 8px 18px rgba(48,12,22,0.3)',
          }}
        >
          {tag}
        </div>
      )}
    </div>
  );
};

/** Pulsing ring + numbered dot on top of a photo (positions in % of the image). */
export const Marker: React.FC<{x: number; y: number; at: number; n?: string; r?: number; color?: string}> = ({x, y, at, n, r = 26, color = C.wine}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - at, fps, config: {damping: 11, stiffness: 160}});
  const pulse = ((frame - at) % 36) / 36;
  if (frame < at) return null;
  return (
    <div style={{position: 'absolute', left: `${x}%`, top: `${y}%`, transform: `translate(-50%,-50%) scale(${p})`}}>
      <div
        style={{
          position: 'absolute',
          left: -r * (1 + pulse),
          top: -r * (1 + pulse),
          width: r * 2 * (1 + pulse),
          height: r * 2 * (1 + pulse),
          borderRadius: '50%',
          border: `3px solid ${color}`,
          opacity: 0.7 * (1 - pulse),
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -r,
          top: -r,
          width: r * 2,
          height: r * 2,
          borderRadius: '50%',
          background: color,
          color: C.ivory,
          fontFamily: FONT.ui,
          fontWeight: 700,
          fontSize: r * 0.8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        }}
      >
        {n}
      </div>
    </div>
  );
};

/** Upward lift vector drawn over a photo (positions in % of the image). */
export const LiftVector: React.FC<{x: number; y0: number; y1: number; at: number; color?: string; width?: number}> = ({x, y0, y1, at, color = C.wine, width = 10}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], {...clamp, easing: EASE.out});
  if (frame < at) return null;
  const y = y0 + (y1 - y0) * p;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible'}} viewBox="0 0 100 100" preserveAspectRatio="none">
      <line x1={x} y1={y0} x2={x} y2={y} stroke={color} strokeWidth={width / 10} strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{strokeWidth: width}} />
      <polyline
        points={`${x - 4},${y + 5} ${x},${y} ${x + 4},${y + 5}`}
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        style={{strokeWidth: width, opacity: p}}
      />
    </svg>
  );
};
