import React from 'react';
import {GLASS, GlassName, LEAD, G} from '../glass/palette';

/** A glass piece: jewel fill + thick lead outline. */
export const Gp: React.FC<{d: string; g?: GlassName; fill?: string; sw?: number; op?: number; rule?: 'evenodd'}> = ({d, g, fill, sw = 6, op, rule}) => (
  <path d={d} fill={fill ?? (g ? G(g) : 'none')} stroke={LEAD} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" opacity={op} fillRule={rule} />
);

/** A limb: a lead outline stroke with a glass-coloured stroke inside it. */
export const Tube: React.FC<{pts: [number, number][]; w: number; g: GlassName; tone?: 0 | 1 | 2}> = ({pts, w, g, tone = 1}) => {
  const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L');
  return (
    <g>
      <path d={d} fill="none" stroke={LEAD} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={GLASS[g][tone]} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={GLASS[g][0]} strokeWidth={w * 0.28} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} transform={`translate(${-w * 0.18} ${-w * 0.12})`} />
    </g>
  );
};

export const Circ: React.FC<{x: number; y: number; r: number; g?: GlassName; fill?: string; sw?: number}> = ({x, y, r, g, fill, sw = 6}) => (
  <circle cx={x} cy={y} r={r} fill={fill ?? (g ? G(g) : 'none')} stroke={LEAD} strokeWidth={sw} />
);

export const Ell: React.FC<{x: number; y: number; rx: number; ry: number; g?: GlassName; fill?: string; sw?: number}> = ({x, y, rx, ry, g, fill, sw = 6}) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill ?? (g ? G(g) : 'none')} stroke={LEAD} strokeWidth={sw} />
);

/** A lead line with no fill (features: brows, mouths). */
export const Line: React.FC<{d: string; w?: number; color?: string}> = ({d, w = 5, color = LEAD}) => (
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

/** Blink: 1 = open, ~0.1 = shut, for a short moment every `every` seconds. */
export const blink = (t: number, every = 3.2, offset = 0) => {
  const p = (t + offset) % every;
  return p < 0.13 ? 0.1 + Math.abs(p - 0.065) / 0.065 * 0.9 : 1;
};

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerpP = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** Character placement in the stage: x, y = feet; s = scale; flip = face left. */
export const Place: React.FC<{x: number; y: number; s?: number; flip?: boolean; rot?: number; children: React.ReactNode}> = ({x, y, s = 1, flip, rot = 0, children}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>{children}</g>
);
