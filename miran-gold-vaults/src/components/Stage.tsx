import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {EASE} from '../theme';
import {SceneId} from '../data';

export type LayerName = 'sky' | 'far' | 'mid' | 'hero' | 'fg';
export const LAYERS: LayerName[] = ['sky', 'far', 'mid', 'hero', 'fg'];

/** Parallax depth per layer: 0 = infinitely far, 1 = closest to the lens. */
export const DEPTH: Record<LayerName, number> = {sky: 0.1, far: 0.3, mid: 0.55, hero: 0.75, fg: 1};

/** Soft cut-paper shadow each layer casts on the ones behind it (closer = deeper shadow). */
const SHADOW: Record<LayerName, string> = {
  sky: 'none',
  far: 'drop-shadow(0 8px 12px rgba(42,14,8,0.30))',
  mid: 'drop-shadow(0 12px 16px rgba(42,14,8,0.34))',
  hero: 'drop-shadow(0 14px 20px rgba(42,14,8,0.38))',
  fg: 'drop-shadow(0 18px 24px rgba(42,14,8,0.42))',
};

/** Whole-scene eased progress 0..1 (Easing.inOut(cubic)), used by the push-in and parallax. */
export const useSceneProgress = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return interpolate(frame, [0, durationInFrames - 1], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};

/** Paper "breathing": 2.5 px eased ping-pong (inOut cubic, so it eases at both ends; no jitter). */
export const useBreath = (periodSeconds = 3.6, amplitude = 2.5) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const period = periodSeconds * fps;
  const phase = (frame % period) / period;
  const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;
  return -amplitude * EASE(tri);
};

type StageProps = {
  scene: SceneId;
  /** Canvas size of the layer PNGs (the hook is taller for its dolly). */
  canvasHeight?: number;
  /** Camera drift across the scene for depth=1 (px). */
  pan?: {x: number; y: number};
  /** Where the push-in aims (px, in frame coordinates). */
  focus?: {x: number; y: number};
  /** Extra vertical camera move in canvas px (the hook's dolly), already eased 0..1 * distance. */
  dollyY?: number;
  /** How much each layer follows the dolly (parallax on the vertical move). */
  dollyFactor?: Partial<Record<LayerName, number>>;
  /** Content rendered inside a layer's transform, on top of that layer's image. */
  attach?: Partial<Record<LayerName, React.ReactNode>>;
  /** Content inserted between two layers (e.g. the CTA logo between mid and hero). */
  between?: Partial<Record<LayerName, React.ReactNode>>;
  /** Extra transform for a layer (e.g. carts moving). */
  layerOffset?: Partial<Record<LayerName, {x?: number; y?: number}>>;
};

export const PaperStage: React.FC<StageProps> = ({
  scene,
  canvasHeight = 1920,
  pan = {x: -36, y: -14},
  focus = {x: 540, y: 960},
  dollyY = 0,
  dollyFactor = {},
  attach = {},
  between = {},
  layerOffset = {},
}) => {
  const p = useSceneProgress();
  const breath = useBreath();
  const push = 1 + 0.08 * p; // camera push-in 1.00 -> 1.08 over the whole scene
  const k = (p - 0.5) * 2; // -1..1

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#2B1A1E'}}>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: `${focus.x}px ${focus.y}px`}}>
        {LAYERS.map((name) => {
          const d = DEPTH[name];
          const off = layerOffset[name] ?? {};
          const x = pan.x * d * k + (off.x ?? 0);
          const y = pan.y * d * k + (off.y ?? 0) - dollyY * (dollyFactor[name] ?? 1) + (name === 'hero' ? breath : 0);
          // full-bleed back layers get a little overscan so parallax never shows an edge
          const s = (name === 'sky' ? 1.03 : name === 'far' ? 1.02 : 1) * (1 + 0.03 * d * p);
          return (
            <React.Fragment key={name}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 1080,
                  height: canvasHeight,
                  transform: `translate(${x}px, ${y}px) scale(${s})`,
                  transformOrigin: `${focus.x}px ${focus.y + dollyY}px`,
                  filter: SHADOW[name],
                  willChange: 'transform',
                }}
              >
                <Img src={staticFile(`layers/${scene}/${name}.png`)} style={{width: 1080, height: canvasHeight, display: 'block'}} />
                {attach[name] ? <div style={{position: 'absolute', inset: 0}}>{attach[name]}</div> : null}
              </div>
              {between[name] ?? null}
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      {/* warm paper vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(30,8,4,0.35) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
