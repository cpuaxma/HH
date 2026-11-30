import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Landmark, landmark} from '../face';
import {C, EASE, FONT, clamp} from '../theme';

/**
 * Label pill with a leader line that follows a facial landmark frame by frame. The line stops
 * short of the face (gap) so nothing is drawn on her features.
 */
export const TrackedLabel: React.FC<{
  from: number;
  to: number;
  lm: Landmark;
  /** offset from the landmark, in plate px (e.g. push the target to the edge of the face) */
  off?: [number, number];
  labelX: number;
  labelDy: number;
  ar: string;
  en: string;
  gap?: number;
}> = ({from, to, lm, off = [0, 0], labelX, labelDy, ar, en, gap = 18}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame > to + 8) return null;
  const pt = landmark(frame, lm, off[0], off[1]);
  const ly = pt.y + labelDy;
  const draw = interpolate(frame, [from + 4, from + 16], [0, 1], {...clamp, easing: EASE.out});
  const p = spring({frame: frame - from, fps, config: {damping: 15, stiffness: 150}});
  const q = interpolate(frame, [to - 2, to + 8], [0, 1], {...clamp, easing: EASE.in});
  // leader: from label right edge to the target, with an elbow
  const sx = labelX + 128;
  const sy = ly;
  const dx = pt.x - sx;
  const dy = pt.y - sy;
  const len = Math.hypot(dx, dy) || 1;
  const ex = pt.x - (dx / len) * gap;
  const ey = pt.y - (dy / len) * gap;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - q}}>
      <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible'}}>
        <line x1={sx} y1={sy} x2={sx + (ex - sx) * draw} y2={sy + (ey - sy) * draw} stroke="rgba(20,8,12,0.35)" strokeWidth={6} strokeLinecap="round" />
        <line x1={sx} y1={sy} x2={sx + (ex - sx) * draw} y2={sy + (ey - sy) * draw} stroke={C.ivory} strokeWidth={3} strokeLinecap="round" />
        <circle cx={ex} cy={ey} r={9 * draw} fill={C.ivory} stroke={C.wine} strokeWidth={4} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: labelX - 128,
          width: 256,
          top: ly - 46,
          direction: 'rtl',
          textAlign: 'center',
          padding: '10px 14px 12px',
          borderRadius: 18,
          background: 'rgba(248,243,236,0.94)',
          boxShadow: '0 14px 34px rgba(30,8,14,0.3)',
          transform: `scale(${0.8 + 0.2 * p})`,
          opacity: Math.min(1, p * 2),
        }}
      >
        <div style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 32, color: C.ink, lineHeight: 1.25}}>{ar}</div>
        <div style={{fontFamily: FONT.ui, fontWeight: 600, fontSize: 15, letterSpacing: '0.18em', color: C.wine, direction: 'ltr'}}>{en}</div>
      </div>
    </div>
  );
};
