import React from 'react';
import {random, spring} from 'remotion';
import {COLORS, EASE} from '../theme';
import {FPS, ramp, wobble} from '../timing';
import {Cam} from './Camera';
import {Logo} from './Logo';

/** Slow cinematic push-in with a gentle drift, for most scenes. */
export const driftCam = (
  t: number,
  dur: number,
  o: {from?: number; to?: number; fx?: number; fy?: number; drift?: number; seed?: number} = {},
): Partial<Cam> => ({
  zoom: ramp(t, 0, dur, [o.from ?? 1, o.to ?? 1.1], EASE.inOut),
  x: Math.sin(t / 45 + (o.seed ?? 0)) * (o.drift ?? 18),
  y: Math.cos(t / 60 + (o.seed ?? 0)) * (o.drift ?? 18) * 0.6,
  rot: wobble(t / 25, o.seed ?? 0) * 0.35,
  focusX: o.fx ?? 540,
  focusY: o.fy ?? 820,
});

/** A spring that starts at a given frame (0 before it). */
export const pop = (t: number, at: number, cfg: {damping?: number; stiffness?: number; mass?: number} = {}) =>
  t < at ? 0 : spring({frame: t - at, fps: FPS, config: {damping: 12, stiffness: 170, mass: 0.8, ...cfg}});

/** Night studio backdrop: navy gradient, distant bokeh, gold horizon haze, perspective floor grid. */
export const NightBackdrop: React.FC<{uid: string; t: number; tint?: string; grid?: boolean; horizon?: number}> = ({
  uid,
  t,
  tint = COLORS.gold,
  grid = true,
  horizon = 1180,
}) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    <defs>
      <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={COLORS.night0} />
        <stop offset="0.55" stopColor={COLORS.navy} />
        <stop offset="1" stopColor={COLORS.night0} />
      </linearGradient>
      <radialGradient id={`${uid}-haze`}>
        <stop offset="0" stopColor={tint} stopOpacity={0.45} />
        <stop offset="1" stopColor={tint} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}-bokeh`}>
        <stop offset="0" stopColor={COLORS.goldLight} stopOpacity={0.5} />
        <stop offset="0.6" stopColor={COLORS.goldLight} stopOpacity={0.15} />
        <stop offset="1" stopColor={COLORS.goldLight} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-gridfade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={tint} stopOpacity={0} />
        <stop offset="0.25" stopColor={tint} stopOpacity={0.35} />
        <stop offset="1" stopColor={tint} stopOpacity={0.05} />
      </linearGradient>
    </defs>
    <rect x={-400} y={-400} width={1880} height={2720} fill={`url(#${uid}-bg)`} />
    <ellipse cx={540} cy={horizon} rx={900} ry={260} fill={`url(#${uid}-haze)`} />
    {new Array(16).fill(0).map((_, i) => (
      <circle
        key={i}
        cx={-100 + random(`${uid}bx${i}`) * 1280 + Math.sin(t / 70 + i) * 10}
        cy={150 + random(`${uid}by${i}`) * (horizon - 200)}
        r={20 + random(`${uid}br${i}`) * 50}
        fill={`url(#${uid}-bokeh)`}
        opacity={0.25 + 0.25 * Math.sin(t / 30 + i * 2)}
      />
    ))}
    {grid ? (
      <g stroke={`url(#${uid}-gridfade)`} strokeWidth={2}>
        {new Array(23).fill(0).map((_, i) => {
          const x = -1100 + i * 150;
          return <line key={`v${i}`} x1={540 + (x - 540) * 0.08} y1={horizon} x2={x} y2={2100} />;
        })}
        {new Array(9).fill(0).map((_, i) => {
          const k = (((i + (t / 40) % 1) / 9) ** 2) * (2100 - horizon);
          return <line key={`h${i}`} x1={-400} y1={horizon + k} x2={1480} y2={horizon + k} />;
        })}
      </g>
    ) : null}
  </svg>
);

/** Glassy card in SVG coordinates. */
export const GlassRect: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  uid: string;
  stroke?: string;
  fill?: string;
  glow?: number;
}> = ({x, y, w, h, r = 28, uid, stroke = COLORS.gold, fill, glow = 0.5}) => (
  <g>
    <defs>
      <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#25345a" stopOpacity={0.92} />
        <stop offset="1" stopColor="#0b1226" stopOpacity={0.94} />
      </linearGradient>
      <linearGradient id={`${uid}-edge`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={COLORS.goldPale} />
        <stop offset="0.5" stopColor={stroke} stopOpacity={0.5} />
        <stop offset="1" stopColor={stroke} />
      </linearGradient>
    </defs>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={stroke} opacity={0.12 * glow} transform={`translate(0 14)`} />
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill ?? `url(#${uid}-glass)`} />
    <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} rx={r - 1} fill="none" stroke={`url(#${uid}-edge)`} strokeWidth={3} />
    <path d={`M ${x + r} ${y + 3} L ${x + w * 0.6} ${y + 3}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
  </g>
);

/** Gold coin, SVG coordinates. */
export const Coin: React.FC<{x: number; y: number; r: number; spin?: number; opacity?: number}> = ({x, y, r, spin = 0, opacity = 1}) => {
  const sx = Math.max(0.12, Math.abs(Math.cos(spin)));
  return (
    <g transform={`translate(${x} ${y}) scale(${sx} 1)`} opacity={opacity}>
      <circle r={r} fill={COLORS.goldDeep} />
      <circle r={r * 0.92} fill={COLORS.gold} />
      <circle r={r * 0.7} fill="none" stroke={COLORS.goldPale} strokeWidth={r * 0.08} opacity={0.8} />
      <ellipse cx={-r * 0.3} cy={-r * 0.35} rx={r * 0.25} ry={r * 0.12} fill="#fff" opacity={0.6} />
    </g>
  );
};

/** Logo with halo, rotating rays and a gold light sweep across it. `p` 0..1 entrance, `sweep` 0..1. */
export const LogoReveal: React.FC<{size: number; x: number; y: number; p: number; sweep: number; t: number}> = ({
  size,
  x,
  y,
  p,
  sweep,
  t,
}) => {
  const s = 0.6 + 0.4 * p;
  return (
    <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: Math.min(1, p * 1.6)}}>
      {/* rays */}
      <div
        style={{
          position: 'absolute',
          inset: -size * 0.9,
          background: `repeating-conic-gradient(from ${t * 0.6}deg, rgba(246,220,133,0.22) 0deg 5deg, rgba(246,220,133,0) 5deg 18deg)`,
          WebkitMaskImage: 'radial-gradient(circle, #000 18%, transparent 62%)',
          maskImage: 'radial-gradient(circle, #000 18%, transparent 62%)',
          mixBlendMode: 'screen',
          opacity: p,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -size * 0.45,
          borderRadius: '50%',
          background: `radial-gradient(circle, rgba(212,175,55,0.55) 0%, rgba(212,175,55,0.18) 45%, transparent 70%)`,
          mixBlendMode: 'screen',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${s})`,
          borderRadius: '50%',
          boxShadow: `0 0 ${60 * p}px rgba(212,175,55,0.75), 0 0 ${160 * p}px rgba(212,175,55,0.35)`,
        }}
      >
        <Logo size={size} />
        {/* light sweep, laid over the logo (the logo itself is untouched) */}
        <div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', mixBlendMode: 'screen'}}>
          <div
            style={{
              position: 'absolute',
              top: -size * 0.2,
              bottom: -size * 0.2,
              width: size * 0.35,
              left: -size * 0.5 + sweep * size * 1.8,
              transform: 'rotate(18deg)',
              background: 'linear-gradient(90deg, rgba(255,240,190,0) 0%, rgba(255,240,190,0.85) 50%, rgba(255,240,190,0) 100%)',
              opacity: sweep > 0 && sweep < 1 ? 1 : 0,
            }}
          />
        </div>
      </div>
    </div>
  );
};
