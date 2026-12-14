// Night city: layered skyline, neon signs that flicker on in sequence, and a rain-slick street
// that mirrors everything with a blurred, rippling reflection.
import React from 'react';
import {C, FONT_AR, FONT_EN, VIDEO} from '../theme';
import {hash, humFlicker, noise1, powerOn} from '../motion';

const W = VIDEO.width;

type Bld = {x: number; w: number; h: number; pat: number};
const mk = (n: number, seed: number, minH: number, maxH: number, minW: number, maxW: number) => {
  const out: Bld[] = [];
  let x = -60;
  let i = 0;
  while (x < W + 60 && i < n) {
    const w = minW + hash(seed + i * 3.1) * (maxW - minW);
    out.push({x, w, h: minH + hash(seed + i * 7.7) * (maxH - minH), pat: Math.floor(hash(seed + i * 1.3) * 3)});
    x += w + hash(seed + i * 2.2) * 18 - 6;
    i++;
  }
  return out;
};
const FAR = mk(40, 11, 420, 820, 70, 150);
const MID = mk(30, 37, 560, 1120, 100, 210);

type Sign = {x: number; y: number; kind: 'vbar' | 'ring' | 'box' | 'arrow' | 'word' | 'hbar'; color: string; size: number; label?: string; en?: boolean};
const SIGNS: Sign[] = [
  {x: 120, y: -1010, kind: 'vbar', color: C.magenta, size: 300},
  {x: 940, y: -1180, kind: 'word', color: C.gold, size: 74, label: 'ذهب'},
  {x: 300, y: -760, kind: 'ring', color: C.cyan, size: 70},
  {x: 800, y: -820, kind: 'box', color: C.violet, size: 120},
  {x: 560, y: -1040, kind: 'hbar', color: C.cyan, size: 190},
  {x: 70, y: -560, kind: 'arrow', color: C.gold, size: 70},
  {x: 1010, y: -600, kind: 'vbar', color: C.cyan, size: 230},
  {x: 430, y: -470, kind: 'word', color: C.magenta, size: 46, label: '24H', en: true},
  {x: 690, y: -560, kind: 'ring', color: C.magenta, size: 44},
  {x: 220, y: -330, kind: 'hbar', color: C.violet, size: 140},
  {x: 880, y: -380, kind: 'box', color: C.cyan, size: 70},
];

const SignShape: React.FC<{s: Sign; lit: number}> = ({s, lit}) => {
  const stroke = {stroke: s.color, strokeWidth: 7, fill: 'none', strokeLinecap: 'round' as const};
  const core = {stroke: '#ffffff', strokeWidth: 2.4, fill: 'none', strokeLinecap: 'round' as const, opacity: 0.8};
  let body: React.ReactNode;
  switch (s.kind) {
    case 'vbar':
      body = (
        <>
          <rect x={-22} y={0} width={44} height={s.size} rx={10} {...stroke} />
          {[0.2, 0.45, 0.7].map((k) => (
            <line key={k} x1={-10} x2={10} y1={s.size * k} y2={s.size * k} {...stroke} />
          ))}
          <rect x={-22} y={0} width={44} height={s.size} rx={10} {...core} />
        </>
      );
      break;
    case 'hbar':
      body = (
        <>
          <line x1={-s.size / 2} x2={s.size / 2} y1={0} y2={0} {...stroke} strokeWidth={9} />
          <line x1={-s.size / 2} x2={s.size / 2} y1={22} y2={22} {...stroke} strokeWidth={5} opacity={0.7} />
          <line x1={-s.size / 2} x2={s.size / 2} y1={0} y2={0} {...core} />
        </>
      );
      break;
    case 'ring':
      body = (
        <>
          <circle r={s.size} {...stroke} />
          <circle r={s.size * 0.6} {...stroke} strokeWidth={4} />
          <circle r={s.size} {...core} />
        </>
      );
      break;
    case 'box':
      body = (
        <>
          <rect x={-s.size / 2} y={-s.size / 2} width={s.size} height={s.size} {...stroke} transform="rotate(45)" />
          <rect x={-s.size / 2} y={-s.size / 2} width={s.size} height={s.size} {...core} transform="rotate(45)" />
        </>
      );
      break;
    case 'arrow':
      body = (
        <>
          <polyline points={`${-s.size},${s.size / 2} 0,${-s.size / 2} ${s.size},${s.size / 2}`} {...stroke} />
          <polyline points={`${-s.size},${s.size} 0,0 ${s.size},${s.size}`} {...stroke} strokeWidth={5} />
        </>
      );
      break;
    case 'word':
      body = (
        <text
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={s.en ? FONT_EN : FONT_AR}
          fontWeight={900}
          fontSize={s.size}
          fill="#fff"
          stroke={s.color}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {s.label}
        </text>
      );
      break;
  }
  return (
    <g opacity={lit} filter="url(#signGlow)" style={{color: s.color}}>
      {body}
    </g>
  );
};

export type CityProps = {
  t: number;
  /** When the signs start flickering on (they light one after another). */
  signsAt?: number;
  floorY?: number;
  /** 0..1 overall exposure */
  light?: number;
  /** parallax offset in px (positive moves the skyline right) */
  pan?: number;
  showSigns?: boolean;
};

export const City: React.FC<CityProps> = ({t, signsAt = 0, floorY = 1480, light = 1, pan = 0, showSigns = true}) => {
  const lits = SIGNS.map((_, i) => (showSigns ? powerOn(t, signsAt + i * 0.16, 0.45, i + 2) * humFlicker(t, i + 5) : 0));

  const skyline = (
    <g>
      <g transform={`translate(${pan * 0.25},0)`}>
        {FAR.map((b, i) => (
          <g key={`f${i}`}>
            <rect x={b.x} y={floorY - b.h} width={b.w} height={b.h} fill="#0b1030" />
            <rect x={b.x + 6} y={floorY - b.h + 14} width={b.w - 12} height={b.h - 14} fill={`url(#win${b.pat})`} opacity={0.45} />
          </g>
        ))}
      </g>
      <g transform={`translate(${pan * 0.6},0)`}>
        {MID.map((b, i) => (
          <g key={`m${i}`}>
            <rect x={b.x} y={floorY - b.h} width={b.w} height={b.h} fill="#060920" />
            <rect x={b.x} y={floorY - b.h} width={b.w} height={3} fill={i % 3 === 0 ? C.violet : i % 3 === 1 ? C.cyan : C.magenta} opacity={0.35} />
            <rect x={b.x + 8} y={floorY - b.h + 20} width={b.w - 16} height={b.h - 20} fill={`url(#win${(b.pat + 1) % 3})`} opacity={0.8} />
          </g>
        ))}
        {showSigns &&
          SIGNS.map((s, i) => (
            <g key={`s${i}`} transform={`translate(${s.x},${floorY + s.y})`}>
              <SignShape s={s} lit={lits[i]} />
            </g>
          ))}
      </g>
    </g>
  );

  const ripple = noise1(t * 2, 4) * 4;
  return (
    <svg width={W} height={VIDEO.height} style={{position: 'absolute', inset: 0}} opacity={light}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020309" />
          <stop offset="0.55" stopColor="#0a0d2c" />
          <stop offset="1" stopColor="#1a0f3d" />
        </linearGradient>
        <radialGradient id="haze" cx="0.5" cy="1" r="0.7">
          <stop offset="0" stopColor={C.magenta} stopOpacity="0.28" />
          <stop offset="0.5" stopColor={C.violet} stopOpacity="0.12" />
          <stop offset="1" stopColor={C.violet} stopOpacity="0" />
        </radialGradient>
        {[0, 1, 2].map((p) => (
          <pattern key={p} id={`win${p}`} width="110" height="150" patternUnits="userSpaceOnUse" x={p * 37} y={p * 53}>
            {Array.from({length: 25}, (_, k) => {
              const cx = k % 5;
              const cy = Math.floor(k / 5);
              const r = hash(k * 7.7 + p * 31.1);
              if (r < 0.55) return null;
              const col = r > 0.93 ? (p === 1 ? '#ff9ae9' : '#7ff6ff') : p === 0 ? '#5a74ff' : p === 1 ? '#ffd27a' : '#8fe6ff';
              return <rect key={k} x={cx * 22 + 5} y={cy * 30 + 7} width="10" height="13" fill={col} opacity={0.3 + 0.5 * hash(k * 3.3 + p)} />;
            })}
          </pattern>
        ))}
        <filter id="signGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b2" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="b1" />
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="reflBlur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4 14" />
        </filter>
        <linearGradient id="floorFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.05" />
        </linearGradient>
        <mask id="floorMask">
          <rect x="0" y={floorY} width={W} height={VIDEO.height - floorY} fill="url(#floorFade)" />
        </mask>
        <linearGradient id="street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0c26" />
          <stop offset="1" stopColor="#020208" />
        </linearGradient>
      </defs>
      <rect width={W} height={VIDEO.height} fill="url(#sky)" />
      <rect y={floorY - 900} width={W} height={900} fill="url(#haze)" />
      {skyline}
      {/* Wet street */}
      <rect x={0} y={floorY} width={W} height={VIDEO.height - floorY} fill="url(#street)" />
      <g mask="url(#floorMask)">
        <g transform={`translate(${ripple},${2 * floorY}) scale(1,-1)`} filter="url(#reflBlur)">
          {skyline}
        </g>
        {/* long neon streak reflections */}
        {showSigns &&
          SIGNS.map((s, i) => (
            <rect
              key={i}
              x={s.x + pan * 0.6 - 16}
              y={floorY + 10}
              width={32}
              height={260 + (i % 3) * 120}
              fill={s.color}
              opacity={0.22 * lits[i]}
              filter="url(#reflBlur)"
            />
          ))}
      </g>
      <line x1={0} x2={W} y1={floorY} y2={floorY} stroke={C.violet} strokeWidth={2} opacity={0.5} />
    </svg>
  );
};
