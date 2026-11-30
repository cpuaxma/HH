import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, GOLD_GRADIENT, SPRING} from '../brand';
import {clamp01, hexA, life} from '../lib/anim';
import {chartCam, chartPoint, headX} from '../timeline';

type Tone = 'stocks' | 'gold';

/** Small ticker pill on a stalk (MultiFi BTC/ETH/SOL style). Plain-text tickers only, no logos. */
export const TickerPill: React.FC<{label: string; tone: Tone; x: number; y: number; pop: number; stalk?: number; opacity?: number}> = ({
  label,
  tone,
  x,
  y,
  pop,
  stalk = 64,
  opacity = 1,
}) => {
  const isGold = tone === 'gold';
  const c = isGold ? COLORS.gold2 : COLORS.stocks;
  const sh = stalk * Math.min(1, pop * 1.4);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity}}>
      <div
        style={{
          position: 'absolute',
          left: -1.5,
          top: -sh,
          width: 3,
          height: sh,
          background: `linear-gradient(to top, ${hexA(c, 0.9)}, ${hexA(c, 0.15)})`,
          borderRadius: 2,
        }}
      />
      <div style={{position: 'absolute', left: -7, top: -7, width: 14, height: 14, borderRadius: 7, background: c, boxShadow: `0 0 16px ${c}`, transform: `scale(${pop})`}} />
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          left: 0,
          top: -sh,
          transform: `translate(-50%, -100%) translateY(-6px) scale(${pop})`,
          transformOrigin: '50% 100%',
          padding: '10px 20px 10px 14px',
          borderRadius: 999,
          background: COLORS.glassFill,
          border: `1.5px solid ${hexA(c, 0.55)}`,
          boxShadow: `0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 24px ${hexA(c, 0.25)}`,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{width: 26, height: 26, borderRadius: 13, background: isGold ? GOLD_GRADIENT : `linear-gradient(135deg, #C3CBFF, ${COLORS.stocksDeep})`, display: 'inline-block'}} />
        <span style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 26, color: COLORS.text, letterSpacing: '0.04em'}}>{label}</span>
      </div>
    </div>
  );
};

/** A pill anchored to world time u on the RunningLine: pops when the head reaches u, then scrolls left. */
export const AnchoredPill: React.FC<{u: number; label: string; tone: Tone; until?: number}> = ({u, label, tone, until = 99999}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < u) return null;
  const p = chartPoint(f, u);
  const pop = spring({frame: f - u, fps, config: SPRING.pill});
  const edge = clamp01((p.x - 90) / 120);
  const op = Math.min(edge, life(f, u, until, 1, 14)) * chartCam(f).opacity;
  if (op <= 0.001) return null;
  return <TickerPill label={label} tone={tone} x={p.x} y={p.y} pop={pop} opacity={op} />;
};

/** Two pills riding the head of the line together (S6): one stalk, stacked pills. */
export const RidingPills: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f > to) return null;
  const p = chartPoint(f, f);
  const op = life(f, from, to, 1, 14);
  const pop1 = spring({frame: f - from, fps, config: SPRING.pill});
  const pop2 = spring({frame: f - from - 8, fps, config: SPRING.pill});
  const stalk = 64 * Math.min(1, pop1 * 1.4);
  return (
    <div style={{position: 'absolute', left: p.x, top: p.y, opacity: op}}>
      <div style={{position: 'absolute', left: -1.5, top: -stalk, width: 3, height: stalk, background: 'linear-gradient(to top, rgba(243,240,232,0.8), rgba(243,240,232,0.1))'}} />
      <div style={{position: 'absolute', left: 0, top: -stalk - 6, transform: 'translate(-50%, -100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
        <MiniPill label="NASDAQ" tone="stocks" pop={pop1} />
        <MiniPill label="XAU/USD" tone="gold" pop={pop2} />
      </div>
    </div>
  );
};

const MiniPill: React.FC<{label: string; tone: Tone; pop: number}> = ({label, tone, pop}) => {
  const isGold = tone === 'gold';
  const c = isGold ? COLORS.gold2 : COLORS.stocks;
  return (
    <div
      dir="ltr"
      style={{
        transform: `scale(${pop})`,
        transformOrigin: '50% 100%',
        padding: '10px 20px 10px 14px',
        borderRadius: 999,
        background: COLORS.glassFill,
        border: `1.5px solid ${hexA(c, 0.55)}`,
        boxShadow: `0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 24px ${hexA(c, 0.25)}`,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{width: 26, height: 26, borderRadius: 13, background: isGold ? GOLD_GRADIENT : `linear-gradient(135deg, #C3CBFF, ${COLORS.stocksDeep})`, display: 'inline-block'}} />
      <span style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 26, color: COLORS.text, letterSpacing: '0.04em'}}>{label}</span>
    </div>
  );
};

/** News pin: drops from above onto the line at world time u, then scrolls with it. */
export const NewsPin: React.FC<{u: number; until: number}> = ({u, until}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < u - 14) return null;
  const p = chartPoint(f, u);
  const drop = spring({frame: f - (u - 14), fps, config: {damping: 11, stiffness: 160, mass: 0.8}});
  const yOff = (1 - drop) * -320;
  const ripple = Math.max(0, f - u) / 26;
  const op = Math.min(life(f, u - 14, until, 4, 14), clamp01((p.x - 90) / 120));
  const stalk = 150;
  return (
    <div style={{position: 'absolute', left: p.x, top: p.y, opacity: op}}>
      {ripple < 1 && (
        <div
          style={{
            position: 'absolute',
            left: -60 * ripple - 10,
            top: -60 * ripple - 10,
            width: 120 * ripple + 20,
            height: 120 * ripple + 20,
            borderRadius: '50%',
            border: `3px solid ${hexA(COLORS.text, 0.7 * (1 - ripple))}`,
          }}
        />
      )}
      <div style={{position: 'absolute', left: -1.5, top: -stalk + yOff, width: 3, height: stalk, background: 'linear-gradient(to top, rgba(243,240,232,0.9), rgba(243,240,232,0.1))'}} />
      <div
        dir="rtl"
        style={{
          position: 'absolute',
          left: 0,
          top: -stalk + yOff,
          transform: 'translate(-50%, -100%)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 20px',
          borderRadius: 999,
          background: COLORS.text,
          color: '#0B1838',
          fontFamily: FONTS.ar,
          fontWeight: 700,
          fontSize: 30,
          boxShadow: '0 12px 34px rgba(0,0,0,0.45), 0 0 30px rgba(243,240,232,0.35)',
          whiteSpace: 'nowrap',
        }}
      >
        <svg width={26} height={30} viewBox="0 0 26 30">
          <path d="M15 1 L3 17 H12 L10 29 L23 12 H14 Z" fill="#0B1838" />
        </svg>
        <span>خبر</span>
      </div>
      <div style={{position: 'absolute', left: -8, top: -8, width: 16, height: 16, borderRadius: 8, background: COLORS.text, boxShadow: '0 0 18px #fff'}} />
    </div>
  );
};

export {headX};
