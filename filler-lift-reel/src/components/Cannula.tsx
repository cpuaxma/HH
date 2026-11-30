import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, clamp} from '../theme';

/**
 * Technical drawing of a blunt-tip microcannula (hub, shaft, rounded tip, side port).
 * Drawn on as a line illustration, so it stays a diagram rather than posing as a product photo.
 */
export const Cannula: React.FC<{from: number; to: number; x: number; y: number; rot?: number}> = ({from, to, x, y, rot = -16}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame > to + 1) return null;
  const p = spring({frame: frame - from, fps, config: {damping: 15, stiffness: 95}});
  const q = interpolate(frame, [to - 10, to], [0, 1], {...clamp, easing: EASE.in});
  const draw = interpolate(frame, [from + 3, from + 20], [0, 1], {...clamp, easing: EASE.out});
  const dash = (len: number) => ({strokeDasharray: len, strokeDashoffset: len * (1 - draw)});
  const W = 560, H = 250;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - W / 2,
        top: y,
        width: W,
        height: H,
        transform: `translate(${(1 - p) * 220 + q * 160}px, ${(1 - p) * 60}px) rotate(${rot + (1 - p) * 6}deg)`,
        opacity: Math.min(1, p * 2.5) * (1 - q),
        background: C.ivory,
        borderRadius: 10,
        boxShadow: '0 34px 60px rgba(48,12,22,0.3), 0 8px 16px rgba(0,0,0,0.14)',
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
        {/* hub */}
        <path d="M 40 100 L 120 108 L 120 132 L 40 140 Z" fill="none" stroke={C.wine} strokeWidth={4} strokeLinejoin="round" style={dash(260)} />
        <path d="M 58 92 L 58 148 M 76 94 L 76 146" stroke={C.wine} strokeWidth={4} strokeLinecap="round" style={dash(120)} />
        <path d="M 120 112 L 150 116 L 150 124 L 120 128" fill="none" stroke={C.wine} strokeWidth={4} style={dash(80)} />
        {/* shaft */}
        <path d="M 150 117.5 L 488 117.5 M 150 122.5 L 488 122.5" stroke={C.ink} strokeWidth={3} style={dash(680)} />
        {/* blunt rounded tip */}
        <path d="M 488 117.5 Q 500 120 488 122.5" fill="none" stroke={C.ink} strokeWidth={3} style={dash(30)} />
        {/* side port */}
        <ellipse cx={470} cy={117.5} rx={7} ry={2.5} fill={C.wine} opacity={draw} />
        {/* callouts */}
        <path d="M 494 120 L 516 74" stroke={C.wine} strokeWidth={2} opacity={draw} />
        <circle cx={494} cy={120} r={12} fill="none" stroke={C.wine} strokeWidth={2.5} opacity={draw} />
      </svg>
      <div style={{position: 'absolute', right: 22, top: 22, textAlign: 'right', direction: 'rtl', opacity: draw}}>
        <div style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 34, color: C.ink, lineHeight: 1.2}}>كانيولا</div>
        <div style={{fontFamily: FONT.ar, fontWeight: 400, fontSize: 22, color: C.wine}}>رأس غير حادّ</div>
      </div>
      <div style={{position: 'absolute', left: 30, bottom: 24, fontFamily: FONT.ui, fontWeight: 600, fontSize: 17, letterSpacing: '0.2em', color: C.wine, opacity: draw}}>
        BLUNT-TIP CANNULA
      </div>
    </div>
  );
};
