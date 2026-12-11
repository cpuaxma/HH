import React from 'react';
import {C} from '../theme';

/** One gold ingot seen from the front: front face + bevelled top. Origin top-left of the front face. */
export const Ingot: React.FC<{x: number; y: number; w: number; h: number; tone?: number}> = ({x, y, w, h, tone = 1}) => {
  const mix = (a: string, b: string) => (tone >= 1 ? a : b);
  const bevel = Math.min(12, h * 0.35);
  return (
    <g>
      <path d={`M${x},${y} L${x + bevel},${y - bevel} L${x + w - bevel},${y - bevel} L${x + w},${y} Z`} fill={mix(C.goldLight, '#EFE0B0')} />
      <rect x={x} y={y} width={w} height={h} fill={mix(C.gold, C.goldPale)} />
      <rect x={x} y={y + h - 5} width={w} height={5} fill={mix(C.goldDeep, '#D8C38A')} />
      <rect x={x + 8} y={y + 6} width={w * 0.22} height={h - 14} rx={2} fill="rgba(255,255,255,0.22)" />
    </g>
  );
};

/** A tower built from stacked ingots (brick bond). Origin bottom-left. */
export const IngotTower: React.FC<{x: number; y: number; w: number; rows: number; rowH?: number; tone?: number; cap?: boolean}> = ({
  x,
  y,
  w,
  rows,
  rowH = 34,
  tone = 1,
  cap = false,
}) => {
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const yy = y - (r + 1) * rowH;
    if (r % 2 === 0) {
      items.push(<Ingot key={`${r}a`} x={x} y={yy + 10} w={w / 2 - 2} h={rowH - 10} tone={tone} />);
      items.push(<Ingot key={`${r}b`} x={x + w / 2 + 2} y={yy + 10} w={w / 2 - 2} h={rowH - 10} tone={tone} />);
    } else {
      items.push(<Ingot key={`${r}a`} x={x + 6} y={yy + 10} w={w - 12} h={rowH - 10} tone={tone} />);
    }
  }
  const top = y - rows * rowH;
  return (
    <g>
      {items}
      {cap ? (
        <g>
          <rect x={x + w / 2 - 2} y={top - 50} width={4} height={50} fill={tone >= 1 ? C.goldDeep : '#D8C38A'} />
          <path d={`M${x + w / 2 + 2},${top - 50} L${x + w / 2 + 34},${top - 40} L${x + w / 2 + 2},${top - 30} Z`} fill={tone >= 1 ? C.cream : C.paperWhite} />
        </g>
      ) : null}
    </g>
  );
};

/** A gold coin; `flip` 0..1 is its scaleX when turning. */
export const Coin: React.FC<{x: number; y: number; r: number; flip?: number}> = ({x, y, r, flip = 1}) => (
  <g transform={`translate(${x},${y}) scale(${flip},1)`}>
    <circle r={r} fill={C.goldDeep} transform={`translate(0,${r * 0.12})`} />
    <circle r={r} fill={C.gold} />
    <circle r={r * 0.76} fill="none" stroke={C.goldLight} strokeWidth={r * 0.1} />
    <path
      d={`M0,${-r * 0.42} L${r * 0.12},${-r * 0.12} L${r * 0.42},0 L${r * 0.12},${r * 0.12} L0,${r * 0.42} L${-r * 0.12},${r * 0.12} L${-r * 0.42},0 L${-r * 0.12},${-r * 0.12} Z`}
      fill={C.goldLight}
    />
    <path d={`M${-r * 0.55},${-r * 0.55} A ${r * 0.78} ${r * 0.78} 0 0 1 ${r * 0.2},${-r * 0.75}`} stroke="rgba(255,255,255,0.6)" strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
  </g>
);
