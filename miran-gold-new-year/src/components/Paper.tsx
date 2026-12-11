import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {C, SHADOW_LG} from '../theme';
import {clamp01, inOut} from '../motion';
import {FPS} from '../timeline';

export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.5}) => (
  <AbsoluteFill
    style={{
      backgroundImage: `url(${staticFile('paper-grain.png')})`,
      backgroundSize: '512px 512px',
      mixBlendMode: 'overlay',
      opacity,
      pointerEvents: 'none',
    }}
  />
);

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.55}) => (
  <AbsoluteFill
    style={{background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)`}}
  />
);

/** Four-point sparkle centred on 0,0. */
export const sparklePath = (s: number) =>
  `M0,${-s} Q${s * 0.12},${-s * 0.12} ${s},0 Q${s * 0.12},${s * 0.12} 0,${s} Q${-s * 0.12},${s * 0.12} ${-s},0 Q${-s * 0.12},${-s * 0.12} 0,${-s} Z`;

/** Five-point star centred on 0,0. */
export const starPath = (r: number, inner = 0.45) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * inner;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
};

/** Wavy/torn edge polyline across a width, used for hills, paper sheets and sky bands. */
export const wavyTop = (w: number, y: number, amp: number, waves: number, phase = 0, bottom = 4000, x0 = -100) => {
  const pts: string[] = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((w - 2 * x0) * i) / n;
    const yy = y + Math.sin((i / n) * Math.PI * 2 * waves + phase) * amp + Math.sin((i / n) * Math.PI * 2 * waves * 2.3 + phase * 1.7) * amp * 0.35;
    pts.push(`${x.toFixed(1)},${yy.toFixed(1)}`);
  }
  return `M${x0},${bottom} L${pts.join(' L')} L${w - x0},${bottom} Z`;
};

/** Torn zig-zag edge for the transition sheet. */
const zig = (w: number, y: number, dir: 1 | -1, seed: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 36; i++) {
    const x = -20 + (i * (w + 40)) / 36;
    const j = Math.sin(i * 12.9898 + seed) * 43758.5453;
    const r = j - Math.floor(j);
    pts.push(`${x.toFixed(1)},${(y + dir * (i % 2 === 0 ? 0 : 14 + r * 16)).toFixed(1)}`);
  }
  return pts;
};

/** A layered paper sheet sweeps up across the frame and hides the cut between two scenes. */
export const PaperWipe: React.FC<{at: number; dur?: number}> = ({at, dur = 0.62}) => {
  const t = useCurrentFrame() / FPS;
  const p = clamp01((t - (at - dur / 2)) / dur);
  if (p <= 0 || p >= 1) return null;
  const e = inOut(p);
  const sheetH = 2500;
  const top = 1920 + (-sheetH - 1920) * e;
  const W = 1080;
  const layer = (yOff: number, h: number, fill: string, seed: number) => {
    const a = zig(W, yOff, -1, seed);
    const b = zig(W, yOff + h, 1, seed + 3).reverse();
    return <path d={`M${a.join(' L')} L${b.join(' L')} Z`} fill={fill} />;
  };
  return (
    <AbsoluteFill style={{transform: `translateY(${top}px)`}}>
      <svg width={W} height={sheetH + 200} style={{overflow: 'visible', filter: SHADOW_LG}}>
        {layer(0, sheetH, C.goldDeep, 1)}
        {layer(40, sheetH - 80, C.gold, 7)}
        {layer(95, sheetH - 190, C.cream, 13)}
      </svg>
    </AbsoluteFill>
  );
};
