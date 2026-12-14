import React from 'react';
import {C, S} from '../theme';
import {blink as blinkAt} from '../motion';
import {BMark} from './Coins';

export type BtcMood = 'happy' | 'laugh' | 'dizzy' | 'wow' | 'grin';

/**
 * "Bitcoin": a young, bouncy coin. Soft-orange core, teal circuit lines glowing across its
 * body (a light pulse runs along them), big sparkly eyes. Drawn around its feet at (0, 0);
 * about 280 px tall at scale 1. The spark trail is drawn by the scene (SparkTrail).
 */
export const BtcChar: React.FC<{
  f: number;
  mood?: BtcMood;
  look?: number;
  lookY?: number;
  blinkOffset?: number;
  sx?: number;
  sy?: number;
  wave?: number; // 0..1 right arm waving
  armsUp?: number; // 0..1 both arms up (cheering)
  spin?: number; // coin turn (1 = face on, 0 = edge on)
  legs?: boolean;
  glow?: number;
}> = ({f, mood = 'happy', look = 0, lookY = 0, blinkOffset = 0, sx = 1, sy = 1, wave = 0, armsUp = 0, spin = 1, legs = true, glow = 1}) => {
  const lid = mood === 'dizzy' ? 0 : blinkAt(f, blinkOffset, 71);
  const px = look * 8;
  const py = lookY * 6;
  const pulse = (f / 40) % 1;
  const id = 'bc';
  const waveA = Math.sin(f / 2.6) * 22 * wave;
  const armL = -30 - armsUp * 110;
  const armR = 30 + armsUp * 110 + wave * 110 + waveA;
  const cy = -150;
  return (
    <svg width={360} height={360} viewBox="-180 -320 360 360" style={{position: 'absolute', left: -180, top: -320, overflow: 'visible'}}>
      <defs>
        <radialGradient id={`${id}-core`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor={S.orangeLight} />
          <stop offset="0.5" stopColor={C.orange} />
          <stop offset="1" stopColor={S.orangeDark} />
        </radialGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={C.teal} stopOpacity="0.55" />
          <stop offset="1" stopColor={C.teal} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-body`}>
          <circle cx={0} cy={cy} r={100} />
        </clipPath>
      </defs>
      {glow > 0 && <circle cx={0} cy={cy} r={190} fill={`url(#${id}-glow)`} opacity={glow} />}
      <ellipse cx={0} cy={4} rx={86 * sx} ry={12} fill={S.indigoDeep} opacity={0.35} />
      <g transform={`scale(${sx} ${sy})`}>
        {legs && (
          <g stroke={S.orangeDark} strokeWidth={9} strokeLinecap="round" fill="none">
            <path d="M-30 -60 L-36 -16" />
            <path d="M30 -60 L36 -16" />
          </g>
        )}
        {legs && (
          <g fill={C.teal} stroke={S.tealDeep} strokeWidth={3}>
            <path d="M-62 -2 Q-62 -24 -36 -24 Q-14 -24 -14 -2 Z" />
            <path d="M14 -2 Q14 -24 36 -24 Q62 -24 62 -2 Z" />
          </g>
        )}
        {/* arms */}
        <g stroke={S.orangeDark} strokeWidth={9} strokeLinecap="round" fill={C.orange}>
          <g transform={`translate(-92 ${cy + 20}) rotate(${-armL})`}>
            <line x1={0} y1={0} x2={0} y2={58} />
            <circle cx={0} cy={64} r={13} strokeWidth={4} />
          </g>
          <g transform={`translate(92 ${cy + 20}) rotate(${-armR})`}>
            <line x1={0} y1={0} x2={0} y2={58} />
            <circle cx={0} cy={64} r={13} strokeWidth={4} />
          </g>
        </g>
        <g transform={`translate(0 ${cy}) scale(${spin} 1) translate(0 ${-cy})`}>
          {/* coin edge (thickness) */}
          <circle cx={0} cy={cy + 10} r={100} fill={S.orangeDark} />
          <circle cx={0} cy={cy} r={100} fill={`url(#${id}-core)`} />
          <circle cx={0} cy={cy} r={86} fill="none" stroke={S.orangeLight} strokeWidth={5} opacity={0.8} />
          {/* teal circuit lines across the body, with a travelling light pulse */}
          <g clipPath={`url(#${id}-body)`} style={{filter: `drop-shadow(0 0 6px ${C.teal})`}}>
            {CIRCUITS.map((d, i) => (
              <g key={i}>
                <path d={d} fill="none" stroke={C.teal} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
                <path
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={C.cream}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray="0.12 0.88"
                  strokeDashoffset={-((pulse + i * 0.27) % 1)}
                />
              </g>
            ))}
            {NODES.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={6} fill={C.cream} stroke={C.teal} strokeWidth={3} />
            ))}
          </g>
          {/* teal-glowing B emblem on the forehead */}
          <g transform={`translate(0 ${cy - 58})`} style={{filter: `drop-shadow(0 0 5px ${C.teal})`}}>
            <BMark s={0.56} color={C.teal} w={7} />
          </g>
          {/* face */}
          <g transform={`translate(0 ${cy + 8})`}>
            <ellipse cx={-56} cy={26} rx={14} ry={8} fill={C.coral} opacity={0.55} />
            <ellipse cx={56} cy={26} rx={14} ry={8} fill={C.coral} opacity={0.55} />
            {[-32, 32].map((ex, i) => (
              <g key={i} transform={`translate(${ex} -4)`}>
                <ellipse rx={21} ry={25 * (1 - lid * 0.92)} fill="#fff" stroke={S.orangeDark} strokeWidth={3} />
                {mood === 'dizzy' ? (
                  <path d={spiral(i ? 1 : -1, f)} stroke={C.indigo} strokeWidth={3.5} fill="none" strokeLinecap="round" />
                ) : lid < 0.7 ? (
                  <g transform={`translate(${px} ${py + 2}) scale(1 ${1 - lid})`}>
                    <circle r={13} fill={C.indigo} />
                    <circle r={13} fill="none" stroke={C.teal} strokeWidth={2.5} opacity={0.8} />
                    <circle cx={-5} cy={-5} r={4.5} fill="#fff" />
                    <circle cx={5} cy={4} r={2} fill="#fff" />
                  </g>
                ) : null}
                <path d={i ? 'M-14 -36 Q2 -46 18 -38' : 'M14 -36 Q-2 -46 -18 -38'} stroke={C.indigo} strokeWidth={6} fill="none" strokeLinecap="round" transform={mood === 'wow' || mood === 'laugh' ? 'translate(0 -6)' : undefined} />
              </g>
            ))}
            {mood === 'dizzy' ? (
              <path d="M-22 40 Q-11 32 0 40 Q11 48 22 40" stroke={C.indigo} strokeWidth={5} fill="none" strokeLinecap="round" />
            ) : mood === 'wow' ? (
              <ellipse cx={0} cy={42} rx={12} ry={15} fill={C.indigo} />
            ) : mood === 'laugh' ? (
              <g>
                <path d="M-30 26 Q0 30 30 26 Q26 68 0 68 Q-26 68 -30 26 Z" fill={C.indigo} />
                <path d="M-14 56 Q0 46 14 56 Q8 66 0 66 Q-8 66 -14 56 Z" fill={C.coral} />
                <path d="M-24 28 L24 28 L22 34 L-22 34 Z" fill="#fff" />
              </g>
            ) : mood === 'grin' ? (
              <g>
                <path d="M-26 28 Q0 34 26 28 Q22 54 0 54 Q-22 54 -26 28 Z" fill={C.indigo} />
                <path d="M-10 46 Q0 40 10 46 Q6 52 0 52 Q-6 52 -10 46 Z" fill={C.coral} />
              </g>
            ) : (
              <path d="M-22 30 Q0 52 22 30" stroke={C.indigo} strokeWidth={6} fill="none" strokeLinecap="round" />
            )}
          </g>
          {/* rim highlight */}
          <path d={`M-70 ${cy - 70} A100 100 0 0 1 40 ${cy - 92}`} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.45} />
        </g>
      </g>
    </svg>
  );
};

const CIRCUITS = [
  'M-100 -190 H-70 L-55 -175 H-40',
  'M-100 -110 H-78 L-62 -94 V-70',
  'M100 -200 H76 L60 -184 H46',
  'M100 -120 H80 L66 -106 H56 L46 -96 V-70',
  'M-20 -50 V-66 L-6 -80',
  'M30 -50 V-62',
  'M-86 -150 H-74',
];
const NODES = [
  [-40, -175],
  [-62, -70],
  [46, -184],
  [46, -70],
  [-6, -80],
  [30, -62],
  [-74, -150],
];

function spiral(dir: number, f: number) {
  let d = '';
  const rot = f * 0.5 * dir;
  for (let i = 0; i <= 28; i++) {
    const a = rot + (i / 28) * Math.PI * 4.2 * dir;
    const r = 1 + i * 0.55;
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)} `;
  }
  return d;
}

/** Playful spark trail: little sparks left behind along a path (pos(frame) → [x, y]). */
export const SparkTrail: React.FC<{f: number; pos: (f: number) => [number, number] | null; n?: number; from?: number}> = ({f, pos, n = 12, from = -1e9}) => (
  <svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    {Array.from({length: n}, (_, i) => {
      const fr = f - i * 1.5;
      if (fr < from) return null;
      const p = pos(fr);
      if (!p) return null;
      const k = 1 - i / n;
      const jx = Math.sin(fr * 3.1 + i) * 10 * (1 - k);
      const jy = Math.cos(fr * 2.3 + i) * 10 * (1 - k);
      return (
        <g key={i} transform={`translate(${p[0] + jx} ${p[1] + jy}) rotate(${fr * 12})`} opacity={k}>
          <path d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5 Z" fill={i % 2 ? C.teal : C.orange} transform={`scale(${0.5 + k})`} />
        </g>
      );
    })}
  </svg>
);
