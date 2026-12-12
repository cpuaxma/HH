import React, {createContext, useContext} from 'react';
import {AbsoluteFill} from 'remotion';

export type Cam = {zoom: number; x: number; y: number; rot: number};
const CamCtx = createContext<Cam>({zoom: 1, x: 0, y: 0, rot: 0});

/** Provides a virtual camera; <Layer depth> children move with parallax relative to it. */
export const Camera: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => (
  <CamCtx.Provider value={cam}>
    <AbsoluteFill style={{overflow: 'hidden'}}>{children}</AbsoluteFill>
  </CamCtx.Provider>
);

/**
 * depth 1 = moves exactly with the camera (foreground), 0.2 = far background (barely moves).
 * blur adds depth-of-field softness.
 */
export const Layer: React.FC<{depth: number; blur?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  depth,
  blur,
  children,
  style,
}) => {
  const c = useContext(CamCtx);
  const z = 1 + (c.zoom - 1) * depth;
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${c.x * depth}px, ${c.y * depth}px) scale(${z}) rotate(${c.rot * depth}deg)`,
        transformOrigin: '50% 45%',
        filter: blur ? `blur(${blur}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
