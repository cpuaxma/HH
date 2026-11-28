import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Num, Pill, useEnter} from '../components/ui';
import {TEXT, TRADE} from '../content';
import {cue} from '../timeline';
import {C, EASE} from '../theme';

const DownArrow: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 4v14M5 12l7 7 7-7" stroke={C.gold} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Star: React.FC = () => (
  <svg width={34} height={34} viewBox="0 0 24 24">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill={C.gold} />
  </svg>
);

export const Example: React.FC = () => {
  const frame = useCurrentFrame();
  const badge = useEnter(0, 16);
  const card = useEnter(8, 20);
  const rowAt = [cue('example', 'بيع', 1, 52), cue('example', 'دخلنا', 1, 66), cue('example', 'وخرجنا', 1, 193)];
  const active = rowAt.reduce((acc, at, i) => (frame >= at ? i : acc), -1);

  return (
    <AbsoluteFill dir="rtl">
      <div
        style={{
          position: 'absolute',
          top: 500,
          width: '100%',
          textAlign: 'center',
          opacity: badge,
          transform: `scale(${0.92 + badge * 0.08})`,
        }}
      >
        <Pill size={38}>
          <Star />
          {TEXT.badge}
        </Pill>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 650,
          left: 70,
          right: 70,
          padding: '44px 52px 26px',
          borderRadius: 40,
          background: 'linear-gradient(165deg, rgba(255,255,255,0.075), rgba(255,255,255,0.02))',
          border: `2px solid ${C.cardBorder}`,
          boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 70px rgba(212,175,55,0.12), inset 0 1px 0 rgba(255,255,255,0.08)',
          opacity: card,
          transform: `translateX(${(1 - card) * 140}px)`,
        }}
      >
        {/* header */}
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{fontSize: 50, fontWeight: 800}}>{TEXT.tradeTitle}</div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 20px 4px 14px',
                borderRadius: 999,
                background: 'rgba(212,175,55,0.14)',
                color: C.goldLight,
                fontSize: 34,
                fontWeight: 800,
              }}
            >
              {TEXT.sell}
              <DownArrow size={32} />
            </div>
          </div>
        </div>
        <div style={{marginTop: 10, fontSize: 34, fontWeight: 700, color: C.gold, letterSpacing: 3}}>
          <Num>{TRADE.symbol}</Num>
        </div>

        <div style={{height: 2, margin: '30px 0 8px', background: 'linear-gradient(90deg, rgba(212,175,55,0), rgba(212,175,55,0.5), rgba(212,175,55,0))'}} />

        {TEXT.rows.map(([label, value], i) => {
          const p = interpolate(frame, [rowAt[i], rowAt[i] + 14], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE.out,
          });
          const on = active === i;
          return (
            <div
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: 150,
                padding: '0 26px',
                margin: '8px -26px',
                borderRadius: 24,
                background: on ? 'rgba(212,175,55,0.10)' : 'rgba(255,255,255,0)',
                boxShadow: on ? 'inset 0 0 0 2px rgba(212,175,55,0.35)' : 'none',
                opacity: 0.15 + p * 0.85,
              }}
            >
              <div style={{fontSize: 44, fontWeight: 700, color: C.soft}}>{label}</div>
              <div
                style={{
                  fontSize: 76,
                  fontWeight: 800,
                  color: on ? C.goldLight : C.white,
                  opacity: p,
                  transform: `translateX(${(1 - p) * 40}px)`,
                  textShadow: on ? '0 0 30px rgba(212,175,55,0.45)' : 'none',
                }}
              >
                <Num>{value}</Num>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
