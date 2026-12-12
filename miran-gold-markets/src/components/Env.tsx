import React from 'react';
import {AbsoluteFill, Img, random} from 'remotion';
import {bgPng} from '../assets';
import {W, H} from '../theme';
import {wave} from '../motion';
import {useLabels} from './LabelContext';

/* ─────────── Floating dust / rising embers ─────────── */
export const Particles: React.FC<{
  t: number;
  seed: string;
  count: number;
  kind: 'dust' | 'ember' | 'spark';
  color?: string;
  area?: {x: number; y: number; w: number; h: number};
  intensity?: number;
}> = ({t, seed, count, kind, color, area = {x: 0, y: 0, w: W, h: H}, intensity = 1}) => {
  const items = Array.from({length: count}, (_, i) => {
    const r = (k: string) => random(`${seed}-${i}-${k}`);
    const size = kind === 'dust' ? 2 + r('s') * 5 : 3 + r('s') * 6;
    const speed = kind === 'dust' ? 8 + r('v') * 16 : 70 + r('v') * 120;
    const life = area.h / speed;
    const ph = r('p') * life;
    const age = ((t + ph) % life) / life; // 0..1
    const x = area.x + r('x') * area.w + (kind === 'dust' ? 30 * wave(t, 7 + r('w') * 6, r('q')) : 40 * Math.sin(t * (1 + r('w')) + r('q') * 6) * age);
    const y = kind === 'dust' ? area.y + ((r('y') * area.h + t * speed * (r('d') > 0.5 ? 1 : -1)) % area.h + area.h) % area.h : area.y + area.h * (1 - age);
    const fade = kind === 'dust' ? 0.35 + 0.65 * Math.abs(wave(t, 3 + r('f') * 4, r('g'))) : Math.sin(age * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(t * 9 + i)));
    const c = color ?? (kind === 'ember' ? (r('c') > 0.5 ? '#ffb347' : '#ff6a2a') : kind === 'spark' ? '#ffe7a3' : '#e8dcc0');
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: '50%',
          background: c,
          boxShadow: `0 0 ${size * 3}px ${c}`,
          opacity: fade * intensity * (kind === 'dust' ? 0.5 : 0.95),
        }}
      />
    );
  });
  return <AbsoluteFill style={{pointerEvents: 'none'}}>{items}</AbsoluteFill>;
};

/* ─────────── Volumetric light rays ─────────── */
export const LightRays: React.FC<{t: number; x: number; y: number; color: string; opacity?: number; spread?: number; length?: number; angle?: number; count?: number}> = ({
  t,
  x,
  y,
  color,
  opacity = 0.5,
  spread = 50,
  length = 1900,
  angle = 180,
  count = 7,
}) => {
  const rays = Array.from({length: count}, (_, i) => {
    const a0 = angle - spread / 2 + (i / Math.max(1, count - 1)) * spread + 3 * wave(t, 9 + i, i * 0.17);
    const wdt = 3 + random(`ray-${i}`) * 6;
    const a1 = ((a0 - wdt / 2) * Math.PI) / 180;
    const a2 = ((a0 + wdt / 2) * Math.PI) / 180;
    const p1 = [x + Math.sin(a1) * length, y - Math.cos(a1) * length];
    const p2 = [x + Math.sin(a2) * length, y - Math.cos(a2) * length];
    const o = opacity * (0.35 + 0.65 * Math.abs(wave(t, 5 + i * 0.7, random(`rp-${i}`))));
    return <polygon key={i} points={`${x},${y} ${p1.join(',')} ${p2.join(',')}`} fill="url(#rayg)" opacity={o} />;
  });
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', filter: 'blur(14px)'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <radialGradient id="rayg" cx={x} cy={y} r={length} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={color} stopOpacity={0.9} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </radialGradient>
        </defs>
        {rays}
      </svg>
    </AbsoluteFill>
  );
};

/* ─────────── Spotlight pool + cone ─────────── */
export const Spot: React.FC<{x: number; y: number; w: number; h: number; color: string; opacity?: number}> = ({x, y, w, h, color, opacity = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      borderRadius: '50%',
      background: `radial-gradient(closest-side, ${color}, rgba(0,0,0,0))`,
      opacity,
      mixBlendMode: 'screen',
    }}
  />
);

/* ─────────── Vignette + film grain (global finishing) ─────────── */
export const Vignette: React.FC<{strength?: number}> = ({strength = 0.85}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: 'none',
    }}
  />
);

export const Grain: React.FC<{frame: number; opacity?: number}> = ({frame, opacity = 0.06}) => (
  <AbsoluteFill style={{opacity, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
    <svg width={W} height={H}>
      <filter id="grainf">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves={2} seed={Math.floor(frame / 2) % 50} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={W} height={H} filter="url(#grainf)" />
    </svg>
  </AbsoluteFill>
);

/** Full-frame background image from public/backgrounds (cover), or null. */
export const BgImage: React.FC<{name: 'trading-floor' | 'skyline' | 'fed-chamber'; fallback: React.ReactNode}> = ({name, fallback}) => {
  const src = bgPng(name);
  const labels = useLabels();
  if (src) return <Img src={src} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />;
  return (
    <>
      {fallback}
      {labels ? (
        <div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontFamily: 'monospace', fontSize: 17, color: 'rgba(255,255,255,0.3)'}}>
          backgrounds/{name}.png
        </div>
      ) : null}
    </>
  );
};

/* ─────────── Mini chart drawn inside a glowing glass screen ─────────── */
const walk = (seed: string, n: number, drift: number) => {
  let v = 0.5;
  return Array.from({length: n}, (_, i) => {
    v += (random(`${seed}-${i}`) - 0.5) * 0.22 + drift / n;
    v = Math.max(0.08, Math.min(0.92, v));
    return v;
  });
};

export const ChartScreen: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  seed: string;
  color: string;
  progress: number;
  flash?: number;
  kind?: 'line' | 'candles' | 'bars';
  drift?: number;
  opacity?: number;
}> = ({x, y, w, h, seed, color, progress, flash = 0, kind = 'line', drift = 0.4, opacity = 1}) => {
  const n = kind === 'line' ? 40 : 14;
  const pts = walk(seed, n, drift);
  const pad = 18;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const shown = Math.max(1, Math.floor(progress * n));
  const line = pts
    .slice(0, shown)
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${pad + (i / (n - 1)) * iw} ${pad + (1 - v) * ih}`)
    .join(' ');
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 14,
        background: 'linear-gradient(160deg, rgba(22,34,56,0.92), rgba(6,10,18,0.95))',
        border: `2px solid ${color}`,
        boxShadow: `0 0 ${24 + flash * 60}px ${color}, inset 0 0 30px rgba(0,0,0,0.6)`,
        opacity,
        overflow: 'hidden',
      }}
    >
      <svg width={w} height={h}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={pad} x2={w - pad} y1={pad + g * ih} y2={pad + g * ih} stroke="#ffffff" strokeOpacity={0.07} />
        ))}
        {kind === 'line' ? (
          <>
            <path d={`${line} L ${pad + ((shown - 1) / (n - 1)) * iw} ${h - pad} L ${pad} ${h - pad} Z`} fill={color} opacity={0.14} />
            <path d={line} fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" />
          </>
        ) : null}
        {kind === 'candles'
          ? pts.slice(0, shown).map((v, i) => {
              const prev = i === 0 ? 0.5 : pts[i - 1];
              const up = v >= prev;
              const cx = pad + ((i + 0.5) / n) * iw;
              const top = pad + (1 - Math.max(v, prev)) * ih;
              const bot = pad + (1 - Math.min(v, prev)) * ih;
              const c = up ? '#3ddc84' : '#e2483b';
              return (
                <g key={i}>
                  <line x1={cx} x2={cx} y1={top - 12} y2={bot + 12} stroke={c} strokeWidth={2} />
                  <rect x={cx - iw / n / 3} y={top} width={(iw / n) * 0.66} height={Math.max(4, bot - top)} fill={c} />
                </g>
              );
            })
          : null}
        {kind === 'bars'
          ? pts.slice(0, shown).map((v, i) => {
              const bw = (iw / n) * 0.7;
              const bh = v * ih;
              return <rect key={i} x={pad + (i / n) * iw} y={h - pad - bh} width={bw} height={bh} rx={3} fill={color} opacity={0.85} />;
            })
          : null}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 40%)',
        }}
      />
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: flash * 0.35}} />
    </div>
  );
};

/* ─────────── Procedural trading floor ─────────── */
export const TradingFloorArt: React.FC<{t: number; flicker?: number}> = ({t, flicker = 0}) => {
  const screens = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const i = row * 4 + col;
      const x = 40 + col * 255;
      const y = 300 + row * 200;
      const c = random(`tf-c-${i}`) > 0.55 ? '#e2483b' : random(`tf-c2-${i}`) > 0.4 ? '#3ddc84' : '#d9b25a';
      const fl = flicker * (0.5 + 0.5 * Math.sin(t * 40 + i * 1.7));
      screens.push(
        <ChartScreen key={i} x={x} y={y} w={235} h={170} seed={`tf-${i}`} color={c} progress={1} flash={Math.max(0, fl)} kind={i % 3 === 1 ? 'candles' : 'line'} drift={c === '#e2483b' ? -0.6 : 0.6} opacity={0.9} />,
      );
    }
  }
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #03050a 0%, #0a1424 45%, #060a12 100%)'}}>
      <Spot x={540} y={620} w={1500} h={900} color="rgba(60,110,180,0.45)" />
      {screens}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="tf-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1828" />
            <stop offset="1" stopColor="#020408" />
          </linearGradient>
        </defs>
        <rect x={0} y={960} width={W} height={H - 960} fill="url(#tf-floor)" />
        {Array.from({length: 15}, (_, i) => (
          <line key={i} x1={540} y1={960} x2={-1600 + i * 300} y2={H} stroke="#3a5d8f" strokeOpacity={0.16} strokeWidth={2} />
        ))}
        {Array.from({length: 7}, (_, i) => {
          const y = 960 + Math.pow(i / 6, 1.8) * 960;
          return <line key={i} x1={0} x2={W} y1={y} y2={y} stroke="#3a5d8f" strokeOpacity={0.12} strokeWidth={2} />;
        })}
        {[0, 1, 2].map((row) => {
          const y = 1020 + row * 130;
          const s = 0.7 + row * 0.25;
          return Array.from({length: 4 - (row === 2 ? 1 : 0)}, (_, i) => {
            const x = (row === 2 ? 180 : 60) + i * (row === 2 ? 360 : 270);
            return (
              <g key={`${row}-${i}`} transform={`translate(${x} ${y}) scale(${s})`}>
                <rect x={0} y={40} width={220} height={60} rx={6} fill="#05080e" />
                <rect x={30} y={-10} width={70} height={46} rx={4} fill="#0e2038" stroke="#4b86d8" strokeOpacity={0.6} />
                <rect x={115} y={-10} width={70} height={46} rx={4} fill="#0e2038" stroke="#3ddc84" strokeOpacity={0.5} />
              </g>
            );
          });
        })}
      </svg>
      {Array.from({length: 14}, (_, i) => (
        <Spot
          key={i}
          x={random(`bk-x-${i}`) * W}
          y={160 + random(`bk-y-${i}`) * 900}
          w={60 + random(`bk-s-${i}`) * 90}
          h={60 + random(`bk-s-${i}`) * 90}
          color={['rgba(217,178,90,0.5)', 'rgba(61,220,132,0.4)', 'rgba(100,160,255,0.45)'][i % 3]}
        />
      ))}
    </AbsoluteFill>
  );
};

/* ─────────── Procedural night skyline with steel workers ─────────── */
export const SkylineArt: React.FC<{t: number}> = ({t}) => {
  const buildings = Array.from({length: 16}, (_, i) => {
    const bw = 70 + random(`sk-w-${i}`) * 90;
    const bh = 280 + random(`sk-h-${i}`) * 560;
    const x = -40 + i * 74 + random(`sk-x-${i}`) * 20;
    return {x, bw, bh, i};
  });
  const worker = (x: number, y: number, s: number, k: number) => {
    const sw = 6 * Math.sin(t * 1.6 + k);
    return (
      <g key={`w${k}`} transform={`translate(${x} ${y}) scale(${s})`} fill="#06080d">
        <ellipse cx={0} cy={-92} rx={16} ry={9} />
        <circle cx={0} cy={-80} r={11} />
        <rect x={-12} y={-70} width={24} height={40} rx={8} />
        <rect x={-9} y={-32} width={8} height={34} transform={`rotate(${sw} -5 -32)`} />
        <rect x={1} y={-32} width={8} height={34} transform={`rotate(${-sw} 5 -32)`} />
        <rect x={-22} y={-66} width={8} height={30} rx={4} transform={`rotate(${20 + sw} -18 -66)`} />
        <rect x={14} y={-66} width={8} height={30} rx={4} transform={`rotate(${-20 - sw} 18 -66)`} />
      </g>
    );
  };
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #050913 0%, #101c33 40%, #3b2a2a 70%, #8a5a2c 84%, #120c08 100%)'}}>
      <Spot x={540} y={1250} w={1800} h={700} color="rgba(255,170,80,0.55)" />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {buildings.map(({x, bw, bh, i}) => (
          <g key={i}>
            <rect x={x} y={1350 - bh} width={bw} height={bh + 600} fill={i % 2 ? '#0a0f1a' : '#0d1422'} />
            {Array.from({length: Math.floor(bh / 38)}, (_, r) =>
              Array.from({length: Math.floor(bw / 26)}, (_, c) =>
                random(`win-${i}-${r}-${c}`) > 0.62 ? (
                  <rect key={`${r}-${c}`} x={x + 8 + c * 26} y={1350 - bh + 14 + r * 38} width={12} height={18} fill="#ffcf7a" opacity={0.35 + 0.5 * random(`wo-${i}-${r}-${c}`)} />
                ) : null,
              ),
            )}
          </g>
        ))}
        {/* crane + steel beam */}
        <rect x={860} y={300} width={16} height={1100} fill="#090c12" />
        <rect x={420} y={300} width={600} height={14} fill="#090c12" />
        <line x1={600} y1={314} x2={600} y2={560} stroke="#090c12" strokeWidth={4} />
        <g transform={`rotate(${2 * Math.sin(t * 0.8)} 600 560)`}>
          <rect x={430} y={560} width={340} height={22} fill="#0b0e14" />
          {worker(520, 560, 0.9, 1)}
          {worker(690, 560, 0.9, 2)}
        </g>
        {worker(140, 1350 - 640, 0.8, 3)}
        {worker(300, 1350 - 420, 0.7, 4)}
        <rect x={0} y={1340} width={W} height={600} fill="#07090e" />
      </svg>
    </AbsoluteFill>
  );
};

/* ─────────── Procedural marble chamber ─────────── */
export const ChamberArt: React.FC<{tint?: string}> = ({tint = 'rgba(160,190,230,0.35)'}) => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg, #07090d 0%, #141820 45%, #0a0c10 70%, #050608 100%)'}}>
    <Spot x={540} y={520} w={1400} h={1100} color={tint} />
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="ch-col" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a2d33" />
          <stop offset="0.4" stopColor="#6b6e74" />
          <stop offset="1" stopColor="#1a1c20" />
        </linearGradient>
        <linearGradient id="ch-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2b2f" />
          <stop offset="1" stopColor="#050506" />
        </linearGradient>
      </defs>
      {[-20, 180, 820, 1020].map((x, i) => (
        <g key={i} opacity={0.75}>
          <rect x={x} y={100} width={120} height={1150} fill="url(#ch-col)" />
          <rect x={x - 16} y={90} width={152} height={40} fill="#3a3d43" />
        </g>
      ))}
      <rect x={0} y={1250} width={W} height={H - 1250} fill="url(#ch-floor)" />
      {Array.from({length: 8}, (_, i) => (
        <path key={i} d={`M ${i * 160 - 60} ${1250 + (i % 3) * 60} C ${i * 160 + 80} ${1320}, ${i * 160 + 40} ${1420}, ${i * 160 + 160} ${1520}`} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={3} fill="none" />
      ))}
    </svg>
  </AbsoluteFill>
);
