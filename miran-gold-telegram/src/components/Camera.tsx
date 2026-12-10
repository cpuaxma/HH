import React, {createContext, useContext} from 'react';
import {AbsoluteFill} from 'remotion';
import {VIDEO} from '../config';

/**
 * A 2.5D camera. Every <Layer> has a depth (0 = far wall, 1 = mid-ground, >1 = in front
 * of the subject). Zoom, pan and roll are scaled by depth, so near layers move more than
 * far ones: that difference is what fakes the depth (parallax).
 */
export type Cam = {
  zoom: number; // 1 = framed as drawn
  x: number; // pan in px (applied in full at depth 1)
  y: number;
  rot: number; // roll in degrees (applied in full at depth 1)
  focusX: number; // the point the camera pushes in towards
  focusY: number;
};

const DEFAULT: Cam = {zoom: 1, x: 0, y: 0, rot: 0, focusX: VIDEO.width / 2, focusY: VIDEO.height / 2};
const CamCtx = createContext<Cam>(DEFAULT);

export const Stage: React.FC<{cam?: Partial<Cam>; children: React.ReactNode; style?: React.CSSProperties}> = ({
  cam,
  children,
  style,
}) => (
  <CamCtx.Provider value={{...DEFAULT, ...cam}}>
    <AbsoluteFill style={{overflow: 'hidden', ...style}}>{children}</AbsoluteFill>
  </CamCtx.Provider>
);

export const Layer: React.FC<{
  depth: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({depth, children, style}) => {
  const c = useContext(CamCtx);
  const scale = Math.max(0.05, 1 + (c.zoom - 1) * depth);
  return (
    <AbsoluteFill
      style={{
        transformOrigin: `${c.focusX}px ${c.focusY}px`,
        transform: `translate(${c.x * depth}px, ${c.y * depth}px) rotate(${c.rot * depth}deg) scale(${scale})`,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** A full-frame SVG in the 1080x1920 design space (content may spill past the edges). */
export const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg
    width={VIDEO.width}
    height={VIDEO.height}
    viewBox={`0 0 ${VIDEO.width} ${VIDEO.height}`}
    style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}
  >
    {children}
  </svg>
);
