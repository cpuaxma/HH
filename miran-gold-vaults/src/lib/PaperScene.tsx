import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {breathe, ease} from './motion';
import {EASE, H, W} from './theme';

export type PaperLayer = {
  /** PNG under assets/, e.g. "layers/s2/mid.png". Omit to use `node` instead. */
  src?: string;
  /** Any React content placed at this depth (e.g. the logo). Uses the layer's 1080-wide coordinate space. */
  node?: React.ReactNode;
  /** 0 = sky (barely moves) … 1 = hero … 1.4 = foreground (moves most). */
  depth: number;
  /** Dolly only: how fast this layer travels relative to the camera (default 0.9 + depth * 0.1). */
  speed?: number;
  /** Hero layer: adds the 2-3px paper breathing float. */
  breathe?: boolean;
  /** Extra per-frame offset, e.g. the NY cart travelling between cages. */
  move?: (frame: number) => {x?: number; y?: number; rotate?: number; origin?: string};
  /** Overlays drawn inside the layer (same coordinates as the PNG, 1080 px wide). */
  children?: React.ReactNode;
};

type Props = {
  layers: PaperLayer[];
  /** Horizontal parallax travel (px at depth 1) across the scene. */
  drift?: number;
  /**
   * Vertical dolly for tall layers (Scene 1). Layers are `height` px tall at 1080 wide;
   * the camera travels (height - 1920) px between frames `from` and `to`.
   */
  dolly?: {height: number; from: number; to: number};
  children?: React.ReactNode;
};

// Layers are drawn 10% larger than the frame so parallax never shows an edge.
const OVERSCAN = 1.1;

export const PaperScene: React.FC<Props> = ({layers, drift = 70, dolly, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const p = ease(frame, 0, durationInFrames);
  const push = 1 + 0.08 * p; // slow camera push-in 1.00 -> 1.08

  const q = dolly ? ease(frame, dolly.from, dolly.to) : 0;
  const travel = dolly ? dolly.height - H : 0;

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#2A100C'}}>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '50% 50%'}}>
        {layers.map((layer, i) => {
          const boxW = dolly ? W : W * OVERSCAN;
          const boxH = dolly ? dolly.height : H * OVERSCAN;
          const k = boxW / W; // layer coords -> screen px
          const m = layer.move?.(frame) ?? {};
          const speed = layer.speed ?? 0.9 + layer.depth * 0.1; // dolly: far layers lag, foreground leads
          const x = (dolly ? 0 : (0.5 - p) * drift * layer.depth) + (m.x ?? 0) * k;
          const y = (dolly ? -travel * q * speed : 0) + (m.y ?? 0) * k + (layer.breathe ? breathe(frame, 2.5, 96, i * 13) : 0);
          const depthZoom = dolly ? 1 : 1 + 0.03 * layer.depth * p;
          const shadow =
            layer.depth === 0
              ? 'none'
              : `drop-shadow(0px ${Math.round(4 + 8 * layer.depth)}px ${Math.round(8 + 10 * layer.depth)}px rgba(48, 14, 6, ${(0.32 + 0.12 * layer.depth).toFixed(2)}))`;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: (W - boxW) / 2,
                top: dolly ? 0 : (H - boxH) / 2,
                width: boxW,
                height: boxH,
                transform: `translate(${x}px, ${y}px) scale(${depthZoom})`,
                transformOrigin: '50% 50%',
                filter: shadow,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: m.rotate ? `rotate(${m.rotate}deg)` : undefined,
                  transformOrigin: m.origin ?? '50% 50%',
                }}
              >
                {layer.src ? <Img src={staticFile(layer.src)} style={{width: '100%', height: '100%', display: 'block'}} /> : null}
                {layer.node || layer.children ? (
                  <div style={{position: 'absolute', left: 0, top: 0, width: W, height: boxH / k, transform: `scale(${k})`, transformOrigin: '0 0'}}>
                    {layer.node}
                    {layer.children}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
      {children}
    </AbsoluteFill>
  );
};

/** A soft radial glow (used for the vault light and spotlights). */
export const Glow: React.FC<{x: number; y: number; r: number; color: string; opacity: number}> = ({x, y, r, color, opacity}) => (
  <div
    style={{
      position: 'absolute',
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
      opacity,
      mixBlendMode: 'screen',
    }}
  />
);

export {interpolate, EASE};
