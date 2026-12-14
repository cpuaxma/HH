// Holographic UI panel: cut-corner frame, translucent fill, inner scanlines and corner brackets.
// It unfolds from a horizontal line (scaleY) with a flicker, like a projection powering on.
import React from 'react';
import {C} from '../theme';
import {backOut, easeIn, humFlicker, powerOn, prog} from '../motion';

export const HoloPanel: React.FC<{
  t: number;
  at: number;
  out?: number;
  x: number; // centre
  y: number;
  w: number;
  h: number;
  color?: string;
  children?: React.ReactNode;
  seed?: number;
}> = ({t, at, out, x, y, w, h, color = C.cyan, children, seed = 2}) => {
  if (t < at) return null;
  const outK = out === undefined ? 0 : prog(t, out, out + 0.3);
  if (outK >= 1) return null;
  const open = backOut(prog(t, at + 0.12, at + 0.45), 1.4);
  const sy = Math.max(0.02, open) * (1 - easeIn(outK));
  const sx = 0.6 + 0.4 * Math.min(1, prog(t, at, at + 0.2) * 1.0) + outK * 0.15;
  const lit = powerOn(t, at, 0.35, seed) * humFlicker(t, seed + 3);
  const cut = 26;
  const poly = `${cut},0 ${w - cut},0 ${w},${cut} ${w},${h - cut} ${w - cut},${h} ${cut},${h} 0,${h - cut} 0,${cut}`;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transform: `scale(${sx}, ${sy})`,
        opacity: (t - at > 0.4 ? 0.95 + 0.05 * lit : Math.max(0.1, lit)) * (1 - outK),
      }}
    >
      <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: `drop-shadow(0 0 10px ${color})`}}>
        <defs>
          <linearGradient id={`holo-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0.06" />
          </linearGradient>
          <pattern id={`hscan-${seed}`} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="2" fill={color} opacity="0.13" />
          </pattern>
        </defs>
        <polygon points={poly} fill={`url(#holo-${seed})`} />
        <polygon points={poly} fill={`url(#hscan-${seed})`} />
        <polygon points={poly} fill="none" stroke={color} strokeWidth={3} />
        {/* corner brackets */}
        {[
          [0, 0, 1, 1],
          [w, 0, -1, 1],
          [0, h, 1, -1],
          [w, h, -1, -1],
        ].map(([px, py, dx, dy], i) => (
          <polyline
            key={i}
            points={`${px + dx * 8},${py + dy * (cut + 34)} ${px + dx * 8},${py + dy * (cut + 8)} ${px + dx * (cut + 8)},${py + dy * 8} ${px + dx * (cut + 34)},${py + dy * 8}`}
            fill="none"
            stroke="#fff"
            strokeWidth={3}
            opacity={0.85}
          />
        ))}
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
    </div>
  );
};
