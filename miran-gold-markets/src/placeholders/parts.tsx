import React from 'react';

/** Live facial state, driven per frame by <Character>. */
export type Face = {
  uid: string;
  t: number;
  /** 0 closed → 1 wide open (speaking). */
  talk: number;
  /** -1 frown → 1 smile. */
  smile: number;
  /** -1 worried → 1 angry (brow tilt). */
  anger: number;
  /** Eye glow multiplier (1 = normal). */
  glow: number;
  /** Pupil look direction, -1 left → 1 right. */
  look: number;
  /** Eyelid openness 0..1 (blink). */
  open: number;
  /** Hand raise 0..1 (left / right). */
  handL: number;
  handR: number;
};

export const Eye: React.FC<{cx: number; cy: number; r: number; color: string; f: Face; id: string}> = ({cx, cy, r, color, f, id}) => {
  const open = Math.max(0.08, f.open);
  const lx = f.look * r * 0.28;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={r * 1.42} ry={r * 1.18} fill="#07080a" opacity={0.78} />
      <ellipse cx={cx} cy={cy} rx={r * 1.9} ry={r * 1.7} fill={color} opacity={0.22 * f.glow} filter={`url(#${id}-soft)`} />
      <ellipse cx={cx + lx * 0.4} cy={cy} rx={r} ry={r * 0.86 * open} fill={color} filter={`url(#${id}-glow)`} />
      <ellipse cx={cx + lx} cy={cy} rx={r * 0.46} ry={r * 0.42 * open} fill="#fffdf4" opacity={0.95} />
      <circle cx={cx + lx - r * 0.25} cy={cy - r * 0.3 * open} r={r * 0.13} fill="#fff" opacity={open > 0.4 ? 0.9 : 0} />
    </g>
  );
};

export const Brows: React.FC<{eyes: [number, number][]; r: number; f: Face; color: string; lift?: number}> = ({eyes, r, f, color, lift = 1.9}) => (
  <g stroke={color} strokeWidth={r * 0.34} strokeLinecap="round" fill="none">
    {eyes.map(([x, y], i) => {
      const side = i === 0 ? -1 : 1; // outer direction
      const inner = x - side * r * 1.0;
      const outer = x + side * r * 1.15;
      const by = y - r * lift;
      const tilt = f.anger * r * 0.55;
      return <path key={i} d={`M ${outer} ${by - tilt * 0.2} Q ${x} ${by - r * 0.35} ${inner} ${by + tilt}`} />;
    })}
  </g>
);

export const Mouth: React.FC<{cx: number; cy: number; w: number; f: Face; inner?: string}> = ({cx, cy, w, f, inner = '#3a0d06'}) => {
  const curve = f.smile * w * 0.22;
  const open = f.talk * w * 0.42;
  const l = cx - w / 2;
  const r = cx + w / 2;
  const d = `M ${l} ${cy} Q ${cx} ${cy + curve * 2} ${r} ${cy} Q ${cx} ${cy + curve * 2 + open * 2} ${l} ${cy} Z`;
  return (
    <g>
      <path d={d} fill="#140806" stroke="#140806" strokeWidth={w * 0.07} strokeLinejoin="round" strokeLinecap="round" />
      {f.talk > 0.15 ? (
        <ellipse cx={cx} cy={cy + curve + open * 0.85} rx={w * 0.2} ry={open * 0.32} fill={inner} opacity={0.9} />
      ) : null}
    </g>
  );
};

/** Small rounded mitten hand. */
export const Hand: React.FC<{x: number; y: number; s: number; rot: number; fill: string; stroke: string; flip?: boolean}> = ({x, y, s, rot, fill, stroke, flip}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
    <path d="M -6 30 C -30 22 -34 -14 -14 -26 C 2 -36 26 -30 30 -8 C 34 14 22 30 -6 30 Z" fill={fill} stroke={stroke} strokeWidth={3.5} />
    <path d="M -16 -6 C -34 -14 -40 -2 -30 8 C -24 14 -18 10 -14 6" fill={fill} stroke={stroke} strokeWidth={3.5} strokeLinecap="round" />
    <path d="M 4 -22 C 14 -20 20 -12 22 -2" fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
  </g>
);

/** Shared SVG filters, scoped by id. */
export const Filters: React.FC<{id: string; r: number}> = ({id, r}) => (
  <>
    <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation={r * 0.18} result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id={`${id}-soft`} x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation={r * 0.7} />
    </filter>
    <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={7} result="n" />
      <feColorMatrix in="n" type="saturate" values="0" result="g" />
      <feComponentTransfer in="g" result="a">
        <feFuncA type="table" tableValues="0 0.10" />
      </feComponentTransfer>
      <feComposite in="a" in2="SourceGraphic" operator="in" />
    </filter>
    <filter id={`${id}-brushed`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.6" numOctaves={2} seed={3} result="n" />
      <feColorMatrix in="n" type="saturate" values="0" result="g" />
      <feComponentTransfer in="g" result="a">
        <feFuncA type="table" tableValues="0 0.16" />
      </feComponentTransfer>
      <feComposite in="a" in2="SourceGraphic" operator="in" />
    </filter>
    <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation={r * 0.5} />
    </filter>
  </>
);
