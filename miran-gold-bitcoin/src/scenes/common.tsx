import React from 'react';
import {C, S, PW, PH} from '../theme';
import {Wash} from '../components/Paper';
import {Stars} from '../components/Fx';
import {rnd, rrange} from '../motion';

export type Cue = {at: number; src: string; vol?: number};

/** Night page background: indigo watercolor sky with stars. */
export const NightSky: React.FC<{f: number; seed?: string; warm?: number}> = ({f, seed = 'sky', warm = 0.18}) => (
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${S.indigoDeep} 0%, ${C.indigo} 45%, ${S.indigoMid} 100%)`}}>
    <Wash x={PW * 0.82} y={PH * 0.16} w={900} color={C.teal} opacity={0.13} n={1} blend="screen" />
    <Wash x={PW * 0.12} y={PH * 0.3} w={1000} color={S.indigoMist} opacity={0.3} n={0} />
    <Wash x={PW * 0.5} y={PH * 0.66} w={1200} h={900} color={C.gold} opacity={warm * 0.8} n={2} blend="screen" />
    <Wash x={PW * 0.95} y={PH * 0.5} w={700} color={C.coral} opacity={0.08} n={3} blend="screen" />
    <Stars f={f} seed={seed} />
  </div>
);

/** Paper-cut futuristic skyline: towers, domes and spires with teal windows. */
export const Skyline: React.FC<{f: number; base: number; seed?: string; color?: string; lit?: number; height?: number}> = ({
  f,
  base,
  seed = 'city',
  color = S.indigoLight,
  lit = 1,
  height = 1,
}) => {
  const items: React.ReactNode[] = [];
  let x = -20;
  let i = 0;
  while (x < PW + 20) {
    const w = rrange(`${seed}w${i}`, 60, 130);
    const h = rrange(`${seed}h${i}`, 120, 380) * height;
    const kind = Math.floor(rnd(`${seed}k${i}`) * 4);
    const top = base - h;
    let d = '';
    if (kind === 0) d = `M${x} ${base} V${top + 20} Q${x} ${top} ${x + 20} ${top} H${x + w - 20} Q${x + w} ${top} ${x + w} ${top + 20} V${base} Z`;
    else if (kind === 1) d = `M${x} ${base} V${top + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2} V${base} Z`;
    else if (kind === 2) d = `M${x} ${base} V${top + 40} L${x + w / 2} ${top - 60} L${x + w} ${top + 40} V${base} Z`;
    else d = `M${x} ${base} V${top} H${x + w * 0.3} V${top - 50} H${x + w * 0.7} V${top} H${x + w} V${base} Z`;
    items.push(<path key={`b${i}`} d={d} fill={color} stroke={C.teal} strokeWidth={2} strokeOpacity={0.35} />);
    const cols = Math.max(1, Math.floor(w / 28));
    const rows = Math.floor((h - 50) / 34);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const on = rnd(`${seed}l${i}-${r}-${c}`);
        if (on < 0.55) continue;
        const flick = 0.55 + 0.45 * Math.sin(f / rrange(`${seed}fl${i}${r}${c}`, 10, 30) + on * 10);
        items.push(
          <rect
            key={`w${i}-${r}-${c}`}
            x={x + 12 + c * ((w - 24) / cols)}
            y={top + 40 + r * 34}
            width={Math.min(14, (w - 24) / cols - 6)}
            height={14}
            rx={3}
            fill={on > 0.85 ? C.gold : C.teal}
            opacity={flick * lit}
          />,
        );
      }
    if (kind === 2) items.push(<circle key={`t${i}`} cx={x + w / 2} cy={top - 64} r={6} fill={C.coral} opacity={0.6 + 0.4 * Math.sin(f / 6 + i)} />);
    x += w + rrange(`${seed}g${i}`, -10, 18);
    i++;
  }
  return (
    <svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0}}>
      {items}
    </svg>
  );
};

/** A paper hill band with a gold-foil top edge. `top(x)` gives the edge height. */
export const Hill: React.FC<{d: string; fill: string; foil?: boolean; stroke?: string}> = ({d, fill, foil = true, stroke = C.gold}) => (
  <svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <path d={d} fill={fill} />
    {foil && <path d={d} fill="none" stroke={stroke} strokeWidth={4} opacity={0.9} />}
  </svg>
);

/** Smooth wavy hill path from y values sampled across the page (closed at the bottom). */
export const wavyHill = (ys: number[], bottom = PH + 40) => {
  const step = (PW + 80) / (ys.length - 1);
  let d = `M-40 ${bottom} L-40 ${ys[0]}`;
  for (let i = 1; i < ys.length; i++) {
    const x0 = -40 + (i - 1) * step;
    const x1 = -40 + i * step;
    d += ` C${x0 + step / 2} ${ys[i - 1]} ${x1 - step / 2} ${ys[i]} ${x1} ${ys[i]}`;
  }
  return d + ` L${PW + 40} ${bottom} Z`;
};
