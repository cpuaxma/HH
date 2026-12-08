import React from 'react';
import {COLORS, FONT, MOTION} from '../config';
import {mix, prog, springAt} from '../lib/anim';

// Hot-red outline stamp: rotate -8deg, scale 1.3 -> 1 with a small bounce.
export const Stamp: React.FC<{text: string; frame: number; at: number; size?: number; color?: string}> = ({
  text,
  frame,
  at,
  size = 92,
  color = COLORS.red,
}) => {
  if (frame < at) return null;
  const s = springAt(frame, at, MOTION.stamp.spring);
  const scale = mix(MOTION.stamp.from, 1, s);
  const opacity = prog(frame, at, 3);
  return (
    <div
      data-qa="stamp"
      data-qa-in="card"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: `translate(-50%, -50%) rotate(${MOTION.stamp.rotate}deg) scale(${scale})`,
        opacity,
        padding: `${size * 0.12}px ${size * 0.3}px`,
        border: `${Math.round(size * 0.07)}px solid ${color}`,
        borderRadius: size * 0.18,
        boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
        background: 'rgba(21,21,21,0.92)',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          fontFamily: FONT.family,
          fontWeight: FONT.headline,
          fontSize: size,
          lineHeight: 1,
          letterSpacing: '0.06em',
          // Stroke painted under an opaque fill hides the font's overlapping
          // inner contours, leaving a clean outline.
          color: '#151515',
          WebkitTextStroke: `${Math.max(4, size * 0.07)}px ${color}`,
          paintOrder: 'stroke fill',
          display: 'block',
        }}
      >
        {text}
      </span>
    </div>
  );
};
