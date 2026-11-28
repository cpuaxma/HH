import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Num, useEnter, Word} from '../components/ui';
import {TEXT, TRADE} from '../content';
import {cue, scene} from '../timeline';
import {C, EASE} from '../theme';

// Chart geometry (px). Time runs left to right, like a trading chart.
const X0 = 130;
const X1 = 720;
const Y_ENTRY = 760;
const Y_EXIT = 1300;
const BRACKET_X = 985;

// A gently noisy downward path from the entry level to the exit level.
const N = 26;
const POINTS = Array.from({length: N + 1}, (_, i) => {
  const u = i / N;
  const trend = 1 - Math.pow(1 - u, 1.6); // sells off early, then settles
  const wiggle = i === 0 || i === N ? 0 : Math.sin(i * 1.7) * 26 + Math.sin(i * 0.63 + 1) * 18;
  return {x: X0 + (X1 - X0) * u, y: Y_ENTRY + (Y_EXIT - Y_ENTRY) * trend + wiggle * Math.sin(u * Math.PI)};
});
const SEGS = POINTS.slice(1).map((p, i) => Math.hypot(p.x - POINTS[i].x, p.y - POINTS[i].y));
const LENGTH = SEGS.reduce((a, b) => a + b, 0);
const PATH = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
const AREA = `${PATH} L${X1},${Y_EXIT + 160} L${X0},${Y_EXIT + 160} Z`;

export const Move: React.FC = () => {
  const frame = useCurrentFrame();
  const words = scene('move').words;
  const start = words[0]?.f ?? 6;
  const draw = interpolate(frame, [start + 4, start + 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
  const grid = useEnter(0, 18);
  const entry = useEnter(start, 14);
  const exit = useEnter(start + 54, 14);
  const bracketAt = cue('move', 'نزل', 1, 77) - 4;
  const bracket = interpolate(frame, [bracketAt, bracketAt + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
  const label = useEnter(cue('move', 'اثني', 1, 83) - 2, 16);
  const head = POINTS[Math.min(N, Math.floor(draw * N + 1e-6))];

  const caption = TEXT.sellRule.split(' ');

  return (
    <AbsoluteFill>
      {/* small caption */}
      <div
        dir="rtl"
        style={{position: 'absolute', top: 500, left: 60, right: 60, textAlign: 'center', fontSize: 50, fontWeight: 700, color: C.white}}
      >
        <div style={{display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap'}}>
          {caption.map((w, i) => (
            <Word key={i} at={start - 4 + i * 4} gold={w === 'ينخفض'}>
              {w}
            </Word>
          ))}
        </div>
      </div>

      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.gold} stopOpacity={0.22} />
            <stop offset="1" stopColor={C.gold} stopOpacity={0} />
          </linearGradient>
          <clipPath id="reveal">
            <rect x={0} y={0} width={X0 + (X1 - X0) * draw} height={1920} />
          </clipPath>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* faint grid */}
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1={90}
            x2={1000}
            y1={690 + i * 175}
            y2={690 + i * 175}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={2}
            opacity={grid}
          />
        ))}

        {/* entry and exit levels */}
        <line x1={90} x2={1000} y1={Y_ENTRY} y2={Y_ENTRY} stroke={C.gold} strokeOpacity={0.55 * entry} strokeWidth={2.5} strokeDasharray="10 12" />
        <line x1={90} x2={1000} y1={Y_EXIT} y2={Y_EXIT} stroke={C.gold} strokeOpacity={0.55 * exit} strokeWidth={2.5} strokeDasharray="10 12" />

        <path d={AREA} fill="url(#area)" clipPath="url(#reveal)" />
        <path
          d={PATH}
          fill="none"
          stroke={C.goldLight}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - draw)}
          filter="url(#glow)"
        />
        {draw > 0 && draw < 1 && <circle cx={head.x} cy={head.y} r={9} fill={C.white} filter="url(#glow)" />}

        {/* markers */}
        <circle cx={X0} cy={Y_ENTRY} r={20 * entry} fill="none" stroke={C.gold} strokeWidth={4} />
        <circle cx={X0} cy={Y_ENTRY} r={9 * entry} fill={C.goldLight} />
        <circle cx={X1} cy={Y_EXIT} r={20 * exit} fill="none" stroke={C.gold} strokeWidth={4} />
        <circle cx={X1} cy={Y_EXIT} r={9 * exit} fill={C.goldLight} />

        {/* bracket between the two levels */}
        <g stroke={C.gold} strokeWidth={5} strokeLinecap="round" fill="none" filter="url(#glow)" opacity={bracket > 0 ? 1 : 0}>
          <path d={`M${BRACKET_X - 26},${Y_ENTRY} L${BRACKET_X},${Y_ENTRY}`} />
          <path d={`M${BRACKET_X},${Y_ENTRY} L${BRACKET_X},${Y_ENTRY + (Y_EXIT - Y_ENTRY) * bracket}`} />
          {bracket >= 1 && <path d={`M${BRACKET_X - 26},${Y_EXIT} L${BRACKET_X},${Y_EXIT}`} />}
        </g>
      </svg>

      {/* level labels */}
      <div
        dir="rtl"
        style={{position: 'absolute', top: Y_ENTRY - 82, left: X0 + 8, fontSize: 38, fontWeight: 700, color: C.soft, opacity: entry}}
      >
        {TEXT.entryLabel} <Num style={{color: C.white, fontWeight: 800}}>{TRADE.entry}</Num>
      </div>
      <div
        dir="rtl"
        style={{position: 'absolute', top: Y_EXIT + 22, right: 1080 - X1 - 160, fontSize: 38, fontWeight: 700, color: C.soft, opacity: exit}}
      >
        {TEXT.exitLabel} <Num style={{color: C.white, fontWeight: 800}}>{TRADE.exit}</Num>
      </div>

      {/* gap label */}
      <div
        dir="rtl"
        style={{
          position: 'absolute',
          top: (Y_ENTRY + Y_EXIT) / 2 - 52,
          right: 1080 - BRACKET_X + 26,
          padding: '14px 34px',
          borderRadius: 26,
          background: 'rgba(20,18,12,0.88)',
          border: `2px solid ${C.cardBorder}`,
          boxShadow: '0 0 50px rgba(212,175,55,0.25)',
          fontSize: 42,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          opacity: label,
          transform: `translateX(${(1 - label) * 36}px)`,
        }}
      >
        {TEXT.moveLabel} <span style={{color: C.gold}}>=</span>{' '}
        <Num style={{color: C.goldLight}}>{TRADE.move} $</Num>
      </div>
    </AbsoluteFill>
  );
};
