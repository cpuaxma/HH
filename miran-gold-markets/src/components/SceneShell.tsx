import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EASE, tw} from '../motion';
import {SCENES, SceneId, TRANSITION} from '../timeline';

/**
 * Wraps one scene and applies its entry transition (whip-pan or crossfade, 0.5 s, eased) and, for a
 * following whip-pan, its exit. Later scenes stack on top, so a crossfade never dips through black.
 */
export const SceneShell: React.FC<{id: SceneId; t: number; children: React.ReactNode}> = ({id, t, children}) => {
  const idx = SCENES.findIndex((s) => s.id === id);
  const s = SCENES[idx];
  const next = SCENES[idx + 1];
  const half = TRANSITION / 2;

  let x = 0;
  let opacity = 1;
  let scale = 1;
  let blurX = 0;
  let flash = 0;

  if (s.enter !== 'none') {
    const k = tw(t, s.start - half, s.start + half, 0, 1, EASE);
    if (s.enter === 'whip') {
      x = (1 - k) * -1080 * 0.85;
      blurX = Math.sin(k * Math.PI) * 40;
      opacity = Math.min(1, k * 3);
      flash = Math.sin(k * Math.PI) * 0.18;
    } else {
      opacity = k;
      scale = 1.04 - 0.04 * k;
    }
  }
  if (next && next.enter === 'whip') {
    const k = tw(t, next.start - half, next.start + half, 0, 1, EASE);
    x += k * 1080 * 0.85;
    blurX = Math.max(blurX, Math.sin(k * Math.PI) * 40);
  }

  const filterId = `whip-${id}`;
  return (
    <AbsoluteFill style={{opacity}}>
      {blurX > 0.5 ? (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={filterId} x="-10%" y="0" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </svg>
      ) : null}
      <AbsoluteFill
        style={{
          transform: `translateX(${x}px) scale(${scale})`,
          filter: blurX > 0.5 ? `url(#${filterId})` : undefined,
          overflow: 'hidden',
        }}
      >
        {children}
      </AbsoluteFill>
      {flash > 0.01 ? <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(255,231,163,0), rgba(255,231,163,0.9), rgba(255,231,163,0))', opacity: flash, mixBlendMode: 'screen'}} /> : null}
    </AbsoluteFill>
  );
};

/** Is scene `id` on screen at time t (including its transition overlap)? */
export const sceneVisible = (id: SceneId, t: number): boolean => {
  const idx = SCENES.findIndex((s) => s.id === id);
  const s = SCENES[idx];
  const half = TRANSITION / 2;
  return t >= s.start - half && t < s.end + half;
};
