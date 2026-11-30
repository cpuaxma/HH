import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {landmark} from '../face';
import {C, EASE, clamp} from '../theme';

/** Four corner brackets that frame the "box" she is drawing on her lower face (tracked). */
export const BoxBrackets: React.FC<{from: number; to: number}> = ({from, to}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame > to + 6) return null;
  const a = landmark(frame, 'leftEdge', -30, 10);
  const b = landmark(frame, 'jaw', 40, 40);
  const x0 = a.x, y0 = a.y, x1 = b.x, y1 = b.y;
  const p = interpolate(frame, [from, from + 10], [0, 1], {...clamp, easing: EASE.out});
  const q = interpolate(frame, [to - 2, to + 6], [0, 1], clamp);
  const grow = 26 * (1 - p);
  const L = 36;
  const corners: [number, number, number, number][] = [
    [x0 - grow, y0 - grow, 1, 1],
    [x1 + grow, y0 - grow, -1, 1],
    [x0 - grow, y1 + grow, 1, -1],
    [x1 + grow, y1 + grow, -1, -1],
  ];
  return (
    <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: p * (1 - q)}}>
      {corners.map(([x, y, sx, sy], i) => (
        <g key={i}>
          <path d={`M ${x} ${y + sy * L} L ${x} ${y} L ${x + sx * L} ${y}`} fill="none" stroke="rgba(20,8,12,0.35)" strokeWidth={8} strokeLinecap="round" />
          <path d={`M ${x} ${y + sy * L} L ${x} ${y} L ${x + sx * L} ${y}`} fill="none" stroke={C.ivory} strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
};
