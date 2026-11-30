import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, W, clamp} from '../theme';

/** Oversized editorial keyword placed BEHIND the speaker; letters rise out of a baseline mask. */
export const BehindWord: React.FC<{
  text: string;
  from: number;
  to: number;
  top: number;
  size: number;
  color?: string;
  italic?: boolean;
  tracking?: number;
  x?: number;
  stagger?: number;
}> = ({text, from, to, top, size, color = C.wine, italic = false, tracking = -0.01, x = W / 2, stagger = 2}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from - 2 || frame > to + 14) return null;
  const letters = [...text];
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: x,
        transform: 'translateX(-50%)',
        display: 'flex',
        direction: 'ltr',
        whiteSpace: 'nowrap',
        fontFamily: FONT.serif,
        fontStyle: italic ? 'italic' : 'normal',
        fontSize: size,
        lineHeight: 1,
        letterSpacing: `${tracking}em`,
        color,
        overflow: 'hidden',
        padding: `0 0.1em ${size * 0.08}px`,
      }}
    >
      {letters.map((ch, i) => {
        const p = spring({frame: frame - from - i * stagger, fps, config: {damping: 17, stiffness: 120, mass: 0.9}});
        const q = interpolate(frame, [to - 4 + i, to + 6 + i], [0, 1], {...clamp, easing: EASE.in});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              transform: `translateY(${(1 - p) * size * 0.95 - q * size * 0.95}px)`,
              whiteSpace: 'pre',
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};
