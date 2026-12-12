import React from 'react';
import {Gp, Circ, Ell, Line} from './kit';
import {LEAD, clamp} from '../glass/palette';

/** Money bag hanging from (x, y). */
export const MoneyBag: React.FC<{x: number; y: number; s?: number; swing?: number}> = ({x, y, s = 1, swing = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${swing}) scale(${s})`}>
    <Gp g="amber" d="M -14 6 C -56 24 -64 96 -44 112 Q 0 126 44 112 C 64 96 56 24 14 6 Z" />
    <Gp g="ruby" d="M -18 0 L 18 0 L 16 12 L -16 12 Z" sw={5} />
    <Gp g="amber" d="M -14 0 L -24 -16 L 0 -8 L 24 -16 L 14 0 Z" sw={5} />
    <Circ x={0} y={68} r={22} fill="url(#g-coin)" sw={5} />
    <Gp g="ruby" d="M -9 68 L 0 56 L 9 68 L 0 80 Z" sw={3} />
  </g>
);

export const Coin: React.FC<{x: number; y: number; r?: number; tilt?: number}> = ({x, y, r = 22, tilt = 0.55}) => (
  <g>
    <ellipse cx={x} cy={y + r * tilt * 0.35} rx={r} ry={r * tilt} fill="#7E5F10" stroke={LEAD} strokeWidth={4} />
    <ellipse cx={x} cy={y} rx={r} ry={r * tilt} fill="url(#g-coin)" stroke={LEAD} strokeWidth={4} />
  </g>
);

export const CoinStack: React.FC<{x: number; y: number; n: number; r?: number}> = ({x, y, n, r = 26}) => (
  <g>{Array.from({length: n}, (_, i) => <Coin key={i} x={x} y={y - i * 9} r={r} />)}</g>
);

export const GoldBar: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Gp g="gold" d="M -46 0 L 46 0 L 34 -26 L -34 -26 Z" sw={5} />
    <Gp g="amber" d="M -34 -26 L 34 -26 L 30 -32 L -30 -32 Z" sw={4} />
  </g>
);

/** Bundle of banknotes (emerald glass) — what the merchant gets for selling. */
export const Cash: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 1, 2].map((i) => (
      <Gp key={i} g="emerald" d={`M ${-48 + i * 4} ${-30 - i * 10} L ${48 + i * 4} ${-30 - i * 10} L ${48 + i * 4} ${10 - i * 10} L ${-48 + i * 4} ${10 - i * 10} Z`} sw={5} />
    ))}
    <Ell x={8} y={-40} rx={16} ry={14} fill="none" sw={3} />
    <Gp g="gold" d="M -6 -54 L 22 -54 L 22 -16 L -6 -16 Z" sw={4} />
  </g>
);

/** The golden balance. tilt in degrees (+ = right pan down). Pans render children via left/right slots. */
export const Scale: React.FC<{x: number; y: number; tilt: number; left?: React.ReactNode; right?: React.ReactNode}> = ({x, y, tilt, left, right}) => {
  const a = (tilt * Math.PI) / 180, L = 210;
  const lx = -Math.cos(a) * L, ly = -Math.sin(a) * L, rx = Math.cos(a) * L, ry = Math.sin(a) * L;
  const pan = (px: number, py: number, slot?: React.ReactNode) => (
    <g>
      <Line d={`M ${px} ${py} L ${px - 70} ${py + 150} M ${px} ${py} L ${px + 70} ${py + 150}`} w={4} color="#B8962E" />
      <g transform={`translate(${px} ${py + 150})`}>{slot}</g>
      <Gp g="gold" d={`M ${px - 86} ${py + 150} Q ${px} ${py + 196} ${px + 86} ${py + 150} Z`} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <Gp g="gold" d="M -14 -6 L 14 -6 L 20 330 L -20 330 Z" />
      <Gp g="amber" d="M -90 330 L 90 330 L 70 300 L -70 300 Z" />
      <Gp g="gold" d={`M ${lx} ${ly - 8} L ${rx} ${ry - 8} L ${rx} ${ry + 8} L ${lx} ${ly + 8} Z`} />
      <Circ x={0} y={0} r={20} g="ruby" />
      <Gp g="gold" d="M 0 -60 L 12 -24 L -12 -24 Z" sw={5} />
      {pan(lx, ly, left)}
      {pan(rx, ry, right)}
    </g>
  );
};

export const TeaCup: React.FC<{x: number; y: number; t: number; steam?: boolean}> = ({x, y, t, steam = true}) => (
  <g transform={`translate(${x} ${y})`}>
    {steam && [0, 0.5].map((k) => {
      const p = (t * 0.6 + k) % 1;
      return <Line key={k} d={`M ${-4 + Math.sin(p * 6) * 4} ${-18 - p * 40} q 8 -10 0 -20 q -8 -10 0 -20`} w={3} color={`rgba(243,235,216,${(1 - p) * 0.8})`} />;
    })}
    <Gp g="pearl" d="M -20 -18 L 20 -18 L 16 6 Q 0 14 -16 6 Z" sw={5} />
    <Gp g="ruby" d="M -18 -10 L 18 -10 L 17 -4 L -17 -4 Z" sw={3} />
    <path d="M 20 -12 q 14 2 8 14 q -4 4 -10 2" fill="none" stroke={LEAD} strokeWidth={5} />
  </g>
);

/** A hanging scroll showing a price line; `draw` reveals the line, `dip` highlights the final dip in ruby. */
export const Scroll: React.FC<{x: number; y: number; w: number; h: number; open: number; draw: number; dip: number; path: [number, number][]}> = ({x, y, w, h, open, draw, dip, path}) => {
  const ow = w * open;
  const x0 = path[0][0], x1 = path[path.length - 1][0];
  const ymax = Math.max(...path.map((p) => p[1]));
  const px = (yr: number) => 30 + ((yr - x0) / (x1 - x0)) * (w - 60) - w / 2;
  const py = (v: number) => h - 34 - (v / ymax) * (h - 74);
  const all = path.map(([a, b]) => [px(a), py(b)] as [number, number]);
  const main = all.slice(0, -1), last = all.slice(-2);
  const toD = (pts: [number, number][]) => 'M' + pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L');
  const seg = (pts: [number, number][]) => {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  };
  const L1 = seg(main), L2 = seg(last);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id="scroll-clip"><rect x={-ow / 2} y={0} width={ow} height={h} /></clipPath>
      </defs>
      <Line d={`M ${-w / 2 + 20} 0 L 0 -50 L ${w / 2 - 20} 0`} w={4} color="#B8962E" />
      <g clipPath="url(#scroll-clip)">
        <Gp g="pearl" d={`M ${-w / 2} 0 L ${w / 2} 0 L ${w / 2} ${h} L ${-w / 2} ${h} Z`} sw={7} />
        <path d={`${toD(main)} L ${main[main.length - 1][0]} ${h - 34} L ${main[0][0]} ${h - 34} Z`} fill="#D4AF37" opacity={0.55 * clamp(draw * 1.5 - 0.5)} />
        <path d={toD(main)} fill="none" stroke="#6E520C" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L1} strokeDashoffset={L1 * (1 - draw)} />
        <path d={toD(main)} fill="none" stroke="#F6DC86" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L1} strokeDashoffset={L1 * (1 - draw)} />
        <path d={toD(last)} fill="none" stroke="#9B1B30" strokeWidth={14} strokeLinecap="round" strokeDasharray={L2} strokeDashoffset={L2 * (1 - dip)} />
        {dip > 0.95 && <Circ x={last[1][0]} y={last[1][1]} r={9} g="ruby" sw={4} />}
        <Line d={`M ${-w / 2 + 24} ${h - 34} L ${w / 2 - 24} ${h - 34}`} w={3} color="#8E6E14" />
      </g>
      <Gp g="amber" d={`M ${-ow / 2 - 14} -10 L ${-ow / 2 + 4} -10 L ${-ow / 2 + 4} ${h + 10} L ${-ow / 2 - 14} ${h + 10} Z`} sw={5} />
      <Gp g="amber" d={`M ${ow / 2 - 4} -10 L ${ow / 2 + 14} -10 L ${ow / 2 + 14} ${h + 10} L ${ow / 2 - 4} ${h + 10} Z`} sw={5} />
    </g>
  );
};

/** Rain: thin glass streaks falling through the window. */
export const Rain: React.FC<{t: number; n?: number; w: number; h: number; op?: number}> = ({t, n = 46, w, h, op = 1}) => (
  <g opacity={op}>
    {Array.from({length: n}, (_, i) => {
      const sx = ((i * 137.5) % w);
      const sp = 900 + (i % 5) * 120;
      const y = ((t * sp + i * 211) % (h + 200)) - 100;
      return <line key={i} x1={sx + y * 0.18} y1={y} x2={sx + y * 0.18 + 10} y2={y + 46} stroke="#9CC0F2" strokeWidth={3} strokeLinecap="round" opacity={0.65} />;
    })}
  </g>
);
