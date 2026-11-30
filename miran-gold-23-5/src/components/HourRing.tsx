import React from 'react';
import {interpolateColors, useCurrentFrame} from 'remotion';
import {COLORS, FONTS, LAYOUT} from '../brand';
import {hexA} from '../lib/anim';
import type {RingState} from '../timeline';

const R = LAYOUT.ringR;
const PAD = 120; // room for glow + outer labels
const SIZE = (R + PAD) * 2;
const C = SIZE / 2;

const pt = (h: number, r: number) => {
  const a = (h / 24) * Math.PI * 2;
  return {x: C + r * Math.sin(a), y: C - r * Math.cos(a)};
};

export const arcPath = (h0: number, h1: number, r: number) => {
  const span = h1 - h0;
  if (span <= 0.001) return '';
  if (span >= 23.999) {
    const a = pt(0, r);
    const b = pt(12, r);
    return `M ${a.x} ${a.y} A ${r} ${r} 0 1 1 ${b.x} ${b.y} A ${r} ${r} 0 1 1 ${a.x} ${a.y}`;
  }
  const a = pt(h0, r);
  const b = pt(h1, r);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${span > 12 ? 1 : 0} 1 ${b.x} ${b.y}`;
};

/** Stocks blue <-> gold, as 3 gradient stops. */
const stops = (mix: number) => [
  interpolateColors(mix, [0, 1], ['#C3CBFF', COLORS.gold1]),
  interpolateColors(mix, [0, 1], [COLORS.stocks, COLORS.gold2]),
  interpolateColors(mix, [0, 1], [COLORS.stocksDeep, COLORS.gold3]),
];

/**
 * The 24-Hour Ring. A 24h ET dial: 00 at the top, clockwise.
 * Lit arc = trading hours. Positioned by RingState (centre in canvas px).
 */
export const HourRing: React.FC<{s: RingState; id: string; labels?: boolean; blurX?: number}> = ({s, id, labels = true, blurX = 0}) => {
  const f = useCurrentFrame();
  if (s.opacity <= 0.001 || s.x < -R * 2 - PAD || s.x > 1080 + R * 2 + PAD) return null;
  const [c1, c2, c3] = stops(s.mix);
  const span = s.end - s.start;
  const pulse = 0.5 + 0.5 * Math.sin((f / 15) * Math.PI); // 2 pulses per beat-pair
  const dim = 1 - 0.62 * s.nightFocus;
  const labelOpacity = Math.max(0, Math.min(1, (s.scale - 0.55) / 0.3));
  const tilt = 9 + Math.sin(f / 120) * 2;

  const sheenPos = s.sheen >= 0 ? s.start + span * s.sheen : null;

  return (
    <div
      style={{
        position: 'absolute',
        left: s.x - C,
        top: s.y - C,
        width: SIZE,
        height: SIZE,
        opacity: s.opacity,
        transform: `perspective(1600px) rotateX(${tilt}deg) rotateY(${Math.sin(f / 150) * 4}deg) scale(${s.scale})`,
        filter: blurX > 0.5 ? `url(#mb-${Math.min(20, Math.round(blurX / 2))})` : undefined,
      }}
    >
      <svg width={SIZE} height={SIZE} style={{overflow: 'visible', transform: `rotate(${s.rot}deg)`}}>
        <defs>
          <linearGradient id={`rg-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c1} />
            <stop offset="55%" stopColor={c2} />
            <stop offset="100%" stopColor={c3} />
          </linearGradient>
          <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <radialGradient id={`face-${id}`}>
            <stop offset="0%" stopColor={hexA(c2, 0.10)} />
            <stop offset="70%" stopColor={hexA(c2, 0.03)} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>

        {/* glass face */}
        <circle cx={C} cy={C} r={R - 14} fill={`url(#face-${id})`} />
        <circle cx={C} cy={C} r={R - 14} fill="none" stroke="rgba(243,240,232,0.06)" strokeWidth={1} />

        {/* base track */}
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(138,147,173,0.18)" strokeWidth={14} />

        {/* hour ticks */}
        {Array.from({length: 24}).map((_, h) => {
          const major = h % 6 === 0;
          const a = pt(h, R + 20);
          const b = pt(h, R + (major ? 40 : 30));
          const lit = isLit(h, s.start, s.end);
          return (
            <line
              key={h}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={lit ? c1 : 'rgba(138,147,173,0.45)'}
              strokeOpacity={lit ? 0.9 * dim + 0.1 : 0.7}
              strokeWidth={major ? 4 : 2.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* lit arc: glow + core */}
        {span > 0.01 && (
          <>
            <path d={arcPath(s.start, s.end, R)} fill="none" stroke={c2} strokeOpacity={0.55 * dim} strokeWidth={30} strokeLinecap="round" filter={`url(#glow-${id})`} />
            <path d={arcPath(s.start, s.end, R)} fill="none" stroke={`url(#rg-${id})`} strokeOpacity={dim} strokeWidth={16} strokeLinecap={span >= 23.99 ? 'butt' : 'round'} />
            {span < 23.99 && (
              <>
                <circle cx={pt(s.end, R).x} cy={pt(s.end, R).y} r={7} fill="#FFFFFF" opacity={0.9 * dim} />
                <circle cx={pt(s.start, R).x} cy={pt(s.start, R).y} r={5} fill="#FFFFFF" opacity={0.6 * dim} />
              </>
            )}
          </>
        )}

        {/* night band focus (21:00 -> 04:00) */}
        {s.nightFocus > 0.01 && (
          <g opacity={s.nightFocus}>
            <path d={arcPath(-3, 4, R)} fill="none" stroke={c1} strokeOpacity={0.7} strokeWidth={44} strokeLinecap="round" filter={`url(#glow-${id})`} />
            <path d={arcPath(-3, 4, R)} fill="none" stroke="#E6EAFF" strokeWidth={22} strokeLinecap="round" />
          </g>
        )}

        {/* 1-hour gap alert (20:00 -> 21:00) */}
        {s.gapAlert > 0.01 && (
          <g opacity={s.gapAlert}>
            <path d={arcPath(20.08, 20.92, R)} fill="none" stroke={COLORS.red} strokeOpacity={0.5 + 0.5 * pulse} strokeWidth={34} filter={`url(#glow-${id})`} />
            <path d={arcPath(20.08, 20.92, R)} fill="none" stroke={COLORS.red} strokeWidth={16} />
          </g>
        )}

        {/* specular sheen travelling along the arc */}
        {sheenPos !== null && (
          <circle cx={pt(sheenPos, R).x} cy={pt(sheenPos, R).y} r={26} fill="#FFF6D6" opacity={0.85 * Math.sin(Math.PI * s.sheen)} filter={`url(#glow-${id})`} />
        )}

        {/* hour labels (ET), counter-rotated to stay upright */}
        {labels && labelOpacity > 0 && (
          <g opacity={labelOpacity}>
            {[0, 6, 12, 18].map((h) => {
              const p = pt(h, R - 40);
              return (
                <text
                  key={h}
                  x={p.x}
                  y={p.y}
                  transform={`rotate(${-s.rot} ${p.x} ${p.y})`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily={FONTS.en}
                  fontWeight={600}
                  fontSize={22}
                  fill={COLORS.slate}
                  letterSpacing="0.04em"
                >
                  {String(h).padStart(2, '0')}
                </text>
              );
            })}
            <text
              x={pt(0, R - 72).x}
              y={pt(0, R - 72).y}
              transform={`rotate(${-s.rot} ${pt(0, R - 72).x} ${pt(0, R - 72).y})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={FONTS.en}
              fontWeight={600}
              fontSize={16}
              fill={COLORS.slate}
              opacity={0.7}
              letterSpacing="0.18em"
            >
              ET
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

const isLit = (h: number, start: number, end: number) => {
  if (end - start >= 23.99) return true;
  for (const hh of [h, h - 24, h + 24]) if (hh >= start - 0.01 && hh <= end + 0.01) return true;
  return false;
};

/** Point on a ring in canvas coordinates (for callouts). */
export const ringPoint = (s: RingState, hour: number, rOffset = 0) => {
  const a = ((hour / 24) * 360 + s.rot) * (Math.PI / 180);
  const r = (R + rOffset) * s.scale;
  return {x: s.x + r * Math.sin(a), y: s.y - r * Math.cos(a)};
};
