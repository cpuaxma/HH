import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {fmt, Num, Pill, useEnter} from '../components/ui';
import {TEXT, TRADE} from '../content';
import {cue} from '../timeline';
import {C, EASE, GOLD_FILL} from '../theme';

/** One token of the equation rising into place. */
const Tok: React.FC<{at: number; children: React.ReactNode; color?: string; pad?: boolean}> = ({at, children, color, pad}) => {
  const p = useEnter(at, 12);
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: p,
        transform: `translateY(${(1 - p) * 40}px)`,
        filter: `blur(${(1 - p) * 6}px)`,
        color,
        margin: pad ? '0 0.22em' : 0,
      }}
    >
      {children}
    </span>
  );
};

export const Calc: React.FC = () => {
  const frame = useCurrentFrame();
  const at = {
    lot: cue('calc', 'صفر', 1, 6) - 2,
    x1: cue('calc', 'في', 1, 49) - 2,
    contract: cue('calc', 'مئة', 1, 54) - 2,
    x2: cue('calc', 'في', 2, 67) - 2,
    move: cue('calc', 'اثني', 1, 70) - 2,
    eq: cue('calc', 'يساوي', 1, 120) - 2,
  };
  const countFrom = at.eq + 6;
  const countTo = cue('calc', 'وعشرين', 1, 164) + 6;
  const value = interpolate(frame, [countFrom, countTo], [0, TRADE.profit], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.out,
  });
  const result = useEnter(at.eq + 4, 12);
  const done = useEnter(countTo, 16);
  const check = interpolate(frame, [countTo + 4, countTo + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
  const title = useEnter(0, 14);

  return (
    <AbsoluteFill dir="rtl">
      <div style={{position: 'absolute', top: 500, width: '100%', textAlign: 'center', opacity: title}}>
        <Pill>{TEXT.calcTitle}</Pill>
      </div>

      {/* The whole equation is one LTR isolate: 0.05 × 100 × 12.05 = 60.25 $ */}
      <div style={{position: 'absolute', top: 650, width: '100%', textAlign: 'center'}}>
        <Num style={{display: 'inline-block', fontWeight: 800}}>
          <div style={{fontSize: 96, lineHeight: 1.3}}>
            <Tok at={at.lot}>{TRADE.lot}</Tok>
            <Tok at={at.x1} color={C.gold} pad>×</Tok>
            <Tok at={at.contract}>{TRADE.contract}</Tok>
            <Tok at={at.x2} color={C.gold} pad>×</Tok>
            <Tok at={at.move}>{TRADE.move}</Tok>
          </div>
          <div style={{fontSize: 128, lineHeight: 1.3, marginTop: 6}}>
            <Tok at={at.eq} color={C.gold} pad>=</Tok>
            <span
              style={{
                display: 'inline-block',
                opacity: result,
                color: C.goldLight,
                textShadow: `0 0 ${20 + done * 30}px rgba(212,175,55,${0.35 + done * 0.3})`,
              }}
            >
              {fmt(value)}&nbsp;$
            </span>
          </div>
        </Num>
      </div>

      {/* check badge */}
      <div
        style={{
          position: 'absolute',
          top: 1090,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 34,
          opacity: done,
          transform: `scale(${0.85 + done * 0.15})`,
        }}
      >
        <div
          style={{
            width: 170,
            height: 170,
            borderRadius: '50%',
            background: GOLD_FILL,
            boxShadow: '0 0 70px rgba(212,175,55,0.55), inset 0 3px 0 rgba(255,255,255,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width={96} height={96} viewBox="0 0 24 24">
            <path
              d="M5 12.5l4.6 4.5L19 7.5"
              fill="none"
              stroke="#16120A"
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={22}
              strokeDashoffset={22 * (1 - check)}
            />
          </svg>
        </div>
        <div
          style={{
            padding: '14px 56px',
            borderRadius: 999,
            border: `2px solid ${C.cardBorder}`,
            background: 'rgba(212,175,55,0.12)',
            fontSize: 72,
            fontWeight: 800,
            whiteSpace: 'nowrap',
          }}
        >
          {TEXT.profitLabel} <Num style={{color: C.goldLight}}>{TRADE.profit.toFixed(2)} $</Num>
        </div>
      </div>
    </AbsoluteFill>
  );
};
