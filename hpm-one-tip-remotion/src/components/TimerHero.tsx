import React from 'react';
import {Easing} from 'remotion';
import {COLORS, FONT, Hero, VIDEO} from '../config';
import {prog} from '../lib/anim';
import {hexA} from './Background';

type TimerProps = Extract<Hero, {kind: 'timer'}>;

// Giant "2s" with a hot-red ring that drains clockwise over `drainSeconds`.
export const TimerHero: React.FC<{hero: TimerProps; local: number; w: number; h: number}> = ({hero, local, w, h}) => {
  const cx = w / 2;
  const cy = h / 2 + 24;
  const r = 250;
  const stroke = 16;
  const drain = prog(local, hero.drainFrom, hero.drainSeconds * VIDEO.fps, Easing.linear);
  const remaining = 1 - drain;
  const ang = -Math.PI / 2 + remaining * Math.PI * 2;
  const tip = {x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang)};
  const numPop = prog(local, 0, 16);
  const done = prog(local, hero.drainFrom + hero.drainSeconds * VIDEO.fps, 10);
  const ticks = Array.from({length: 60}, (_, i) => i);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        {ticks.map((i) => {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const major = i % 5 === 0;
          const r0 = r + 26;
          const r1 = r + (major ? 44 : 36);
          return (
            <line
              key={i}
              x1={cx + r0 * Math.cos(a)}
              y1={cy + r0 * Math.sin(a)}
              x2={cx + r1 * Math.cos(a)}
              y2={cy + r1 * Math.sin(a)}
              stroke={hexA(COLORS.grey, major ? 0.28 : 0.12)}
              strokeWidth={major ? 3 : 2}
              strokeLinecap="round"
            />
          );
        })}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={hexA(COLORS.grey, 0.12)} strokeWidth={stroke} />
        {remaining > 0.001 ? (
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={COLORS.red}
            strokeWidth={stroke}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${remaining} 1`}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{filter: `drop-shadow(0 0 14px ${hexA(COLORS.red, 0.55)})`}}
          />
        ) : null}
        {remaining > 0.001 ? <circle cx={tip.x} cy={tip.y} r={stroke * 0.85} fill={COLORS.cream} /> : null}
      </svg>
      <div
        data-qa="timer-number"
        data-qa-in="card"
        style={{
          position: 'absolute',
          left: cx,
          top: cy,
          transform: `translate(-50%, -54%) scale(${0.9 + 0.1 * numPop})`,
          opacity: numPop * (1 - 0.25 * done),
          fontFamily: FONT.family,
          fontWeight: FONT.headline,
          color: COLORS.cream,
          whiteSpace: 'nowrap',
          lineHeight: 1,
          letterSpacing: '-0.04em',
        }}
      >
        <span style={{fontSize: 300}}>{hero.big}</span>
        <span style={{fontSize: 150}}>{hero.small}</span>
      </div>
    </div>
  );
};
