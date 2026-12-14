import React from 'react';
import {C, S, PW, PH} from '../theme';
import {TAU, clamp, rnd, rrange} from '../motion';

/** Dust motes drifting up through the light, twinkling softly. */
export const Dust: React.FC<{
  f: number;
  n?: number;
  seed?: string;
  color?: string;
  area?: [number, number, number, number];
  size?: [number, number];
  speed?: number;
  opacity?: number;
}> = ({f, n = 36, seed = 'dust', color = C.cream, area = [0, 0, PW, PH], size = [2, 6], speed = 0.6, opacity = 0.8}) => {
  const [x0, y0, w, h] = area;
  return (
    <svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <radialGradient id={`dg-${seed}`}>
          <stop offset="0" stopColor={color} stopOpacity="1" />
          <stop offset="0.4" stopColor={color} stopOpacity="0.6" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({length: n}, (_, i) => {
        const sp = rrange(`${seed}s${i}`, 0.4, 1) * speed;
        const y = y0 + ((rnd(`${seed}y${i}`) * h - f * sp) % h + h) % h;
        const x = x0 + rnd(`${seed}x${i}`) * w + Math.sin(f / rrange(`${seed}p${i}`, 30, 70) + i) * 14;
        const r = rrange(`${seed}r${i}`, size[0], size[1]);
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f / rrange(`${seed}t${i}`, 8, 20) + i * 2.1));
        const edge = clamp((y - y0) / 80) * clamp((y0 + h - y) / 80);
        return <circle key={i} cx={x} cy={y} r={r * 2.2} fill={`url(#dg-${seed})`} opacity={tw * edge * opacity} />;
      })}
    </svg>
  );
};

/** Four-point twinkle star path centred on 0,0. */
export const starPath = (r: number, w = 0.22) =>
  `M0 ${-r} Q${r * w} ${-r * w} ${r} 0 Q${r * w} ${r * w} 0 ${r} Q${-r * w} ${r * w} ${-r} 0 Q${-r * w} ${-r * w} 0 ${-r} Z`;

/** Starfield of tiny twinkling stars. */
export const Stars: React.FC<{f: number; n?: number; seed?: string; area?: [number, number, number, number]; color?: string}> = ({
  f,
  n = 40,
  seed = 'stars',
  area = [0, 0, PW, PH * 0.55],
  color = C.cream,
}) => (
  <svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0}}>
    {Array.from({length: n}, (_, i) => {
      const x = area[0] + rnd(`${seed}x${i}`) * area[2];
      const y = area[1] + rnd(`${seed}y${i}`) * area[3];
      const big = rnd(`${seed}b${i}`) > 0.82;
      const r = big ? rrange(`${seed}r${i}`, 7, 12) : rrange(`${seed}r${i}`, 1.5, 3.2);
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(f / rrange(`${seed}t${i}`, 9, 26) + i));
      return big ? (
        <path key={i} d={starPath(r * (0.8 + 0.25 * tw))} transform={`translate(${x} ${y})`} fill={color} opacity={0.5 + 0.5 * tw} />
      ) : (
        <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.3 + 0.6 * tw} />
      );
    })}
  </svg>
);

/** Radial burst of sparks from (x, y) at frame `at`: drag, a little gravity, fade. */
export const Burst: React.FC<{
  f: number;
  at: number;
  x: number;
  y: number;
  n?: number;
  seed?: string;
  colors?: string[];
  speed?: number;
  life?: number;
  size?: number;
  gravity?: number;
  spread?: [number, number];
}> = ({f, at, x, y, n = 26, seed = 'burst', colors = [C.gold, C.cream, S.goldLight], speed = 26, life = 26, size = 10, gravity = 0.25, spread = [0, TAU]}) => {
  const t = f - at;
  if (t < 0 || t > life + 4) return null;
  return (
    <svg width={PW} height={PH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      {Array.from({length: n}, (_, i) => {
        const a = spread[0] + rnd(`${seed}a${i}`) * (spread[1] - spread[0]);
        const v = speed * rrange(`${seed}v${i}`, 0.35, 1);
        const drag = 0.88;
        const dist = (v * (1 - Math.pow(drag, t))) / (1 - drag);
        const px = x + Math.cos(a) * dist;
        const py = y + Math.sin(a) * dist + gravity * t * t * 0.5;
        const k = clamp(1 - t / (life * rrange(`${seed}l${i}`, 0.6, 1)));
        const r = size * rrange(`${seed}s${i}`, 0.4, 1) * (0.4 + 0.6 * k);
        const col = colors[i % colors.length];
        return i % 3 === 0 ? (
          <path key={i} d={starPath(r * 1.4)} transform={`translate(${px} ${py}) rotate(${t * 6 + i * 20})`} fill={col} opacity={k} />
        ) : (
          <circle key={i} cx={px} cy={py} r={r * 0.55} fill={col} opacity={k} />
        );
      })}
    </svg>
  );
};

/** Soft radial light (glow) element. */
export const Glow: React.FC<{x: number; y: number; r: number; color: string; o?: number; blend?: React.CSSProperties['mixBlendMode']}> = ({
  x,
  y,
  r,
  color,
  o = 1,
  blend = 'screen',
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color} 0%, ${color}88 22%, ${color}22 55%, transparent 72%)`,
      opacity: o,
      mixBlendMode: blend,
    }}
  />
);

/**
 * Light circuit that grows like a vine along an SVG path: drawn on with `p` (0..1),
 * a light pulse running along it, and nodes that bloom when the line reaches them.
 */
export const Vine: React.FC<{
  d: string;
  p: number;
  f: number;
  color?: string;
  width?: number;
  nodes?: {x: number; y: number; at: number}[];
  pulse?: boolean;
  glow?: number;
  phase?: number;
}> = ({d, p, f, color = C.teal, width = 5, nodes = [], pulse = true, glow = 10, phase = 0}) => {
  if (p <= 0) return null;
  const breath = 0.75 + 0.25 * Math.sin(f / 22 + phase);
  return (
    <g style={{filter: `drop-shadow(0 0 ${glow}px ${color})`}} opacity={breath}>
      <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${p} 2`} />
      {pulse && p > 0.3 && (
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke={C.cream}
          strokeWidth={width * 0.8}
          strokeLinecap="round"
          strokeDasharray="0.03 0.97"
          strokeDashoffset={-((f / 60 + phase) % 1) * p}
          opacity={0.9}
        />
      )}
      {nodes.map((n, i) => {
        const k = clamp((p - n.at) / 0.08);
        if (k <= 0) return null;
        return (
          <g key={i} transform={`translate(${n.x} ${n.y}) scale(${k * (1 + 0.15 * Math.sin(f / 9 + i))})`}>
            <circle r={width * 2.1} fill={S.indigoDeep} stroke={color} strokeWidth={width * 0.7} />
            <circle r={width * 0.8} fill={C.cream} />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Hologram panel: teal glass with scanlines, a shimmering edge and corner brackets.
 * `on` (0..1) powers it up: it unfolds vertically with a flicker.
 */
export const Holo: React.FC<{
  f: number;
  on: number;
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  radius?: number;
}> = ({f, on, x, y, w, h, children, radius = 18}) => {
  if (on <= 0) return null;
  const flick = on < 1 ? (Math.sin(f * 7.3) > 0 ? 1 : 0.55) : 0.92 + 0.08 * Math.sin(f * 1.7) * Math.sin(f * 0.37);
  const sweep = ((f * 9) % (h * 2.4)) - h * 0.7;
  const shimmer = (f * 2.2) % 360;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transform: `scaleY(${Math.max(0.02, on)}) scaleX(${0.85 + 0.15 * on})`,
        opacity: flick * Math.min(1, on * 2),
        borderRadius: radius,
        border: `3px solid ${C.teal}`,
        boxShadow: `0 0 18px ${C.teal}, inset 0 0 26px ${C.teal}66`,
        background: `linear-gradient(180deg, ${C.teal}40 0%, ${C.teal}14 60%, ${C.teal}30 100%)`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `repeating-linear-gradient(0deg, ${C.teal}2a 0px, ${C.teal}2a 2px, transparent 2px, transparent 7px)`,
          backgroundPosition: `0 ${(f * 1.5) % 7}px`,
        }}
      />
      <div style={{position: 'absolute', left: 0, right: 0, top: sweep, height: h * 0.18, background: `linear-gradient(180deg, transparent, ${C.teal}55, transparent)`}} />
      {/* shimmering edge: a bright arc running around the border */}
      <div
        style={{
          position: 'absolute',
          inset: -3,
          borderRadius: radius,
          padding: 3,
          background: `conic-gradient(from ${shimmer}deg, transparent 0deg, ${C.cream} 30deg, transparent 70deg, transparent 180deg, ${C.teal} 220deg, transparent 260deg)`,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          opacity: 0.9,
        }}
      />
      {children}
    </div>
  );
};
