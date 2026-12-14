import React from 'react';
import {PW, PH} from '../theme';
import {foldUp} from '../motion';

/** Camera for one page: x/y drift in px and z = push-in (0 → ~0.05 over the scene). */
export type Cam = {x: number; y: number; z: number};

/**
 * One paper-cut depth layer. Deeper layers (small depth) move and push less than near ones,
 * which gives the parallax. `bob` makes the paper sway a few pixels, like it is hanging
 * on its fold.
 */
export const Layer: React.FC<{
  cam: Cam;
  depth: number;
  f: number;
  bob?: number;
  phase?: number;
  shadow?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({cam, depth, f, bob = 0, phase = 0, shadow = 1, children, style}) => {
  const s = 1 + cam.z * depth;
  const bx = bob ? Math.sin(f / 37 + phase) * bob : 0;
  const by = bob ? Math.sin(f / 53 + phase * 1.7) * bob * 0.6 : 0;
  const sh = shadow
    ? `drop-shadow(0 ${(4 + depth * 7) * shadow}px ${(5 + depth * 5) * shadow}px rgba(8,8,32,${Math.min(0.55, 0.26 + depth * 0.12)}))`
    : undefined;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate(${cam.x * depth + bx}px, ${cam.y * depth + by}px) scale(${s})`,
        transformOrigin: `${PW / 2}px ${PH * 0.62}px`,
        filter: sh,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** A pop-up piece: lies flat on the page, then swings up on its bottom hinge at (ox, oy). */
export const Fold: React.FC<{
  f: number;
  at: number;
  ox: number;
  oy: number;
  children: React.ReactNode;
  persp?: number;
}> = ({f, at, ox, oy, children, persp = 1600}) => {
  const a = foldUp(f, at);
  if (a >= 89.5) return null;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transformOrigin: `${ox}px ${oy}px`,
        transform: `perspective(${persp}px) rotateX(${a}deg)`,
      }}
    >
      {children}
    </div>
  );
};

/** Absolutely placed SVG covering the page, in page coordinates. */
export const PageSvg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg width={PW} height={PH} viewBox={`0 0 ${PW} ${PH}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style}}>
    {children}
  </svg>
);

/** Places children so that (x, y) is their anchor, with scale/rotate and squash around it. */
export const At: React.FC<{
  x: number;
  y: number;
  s?: number;
  sx?: number;
  sy?: number;
  r?: number;
  o?: number;
  children: React.ReactNode;
  z?: number;
}> = ({x, y, s = 1, sx = 1, sy = 1, r = 0, o = 1, children, z}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: 0,
      height: 0,
      transform: `rotate(${r}deg) scale(${s * sx}, ${s * sy})`,
      opacity: o,
      zIndex: z,
    }}
  >
    {children}
  </div>
);
