import React from 'react';
import {Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS, GOLD_GRADIENT, LAYOUT, SPRING} from '../brand';
import {LOCAL_CITY, fmtClock, localTimeFor} from '../data';
import {clamp01, hexA, ramp} from '../lib/anim';
import {HeroNumber} from './Text';

/* ---------------- Glass card (2.5D tilt that settles with a spring) ---------------- */
export const GlassCard: React.FC<{start: number; children: React.ReactNode; style?: React.CSSProperties; radius?: number}> = ({start, children, style, radius = 24}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: SPRING.card});
  return (
    <div
      style={{
        transform: `perspective(1200px) rotateX(${(1 - s) * 28}deg) rotateY(${Math.sin(f / 90) * 2}deg) scale(${0.85 + 0.15 * s})`,
        opacity: clamp01(s * 1.6),
        background: COLORS.glassFill,
        border: `1px solid ${COLORS.glassBorder}`,
        borderRadius: radius,
        boxShadow: '0 24px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(0,0,0,0.3)',
        backdropFilter: 'blur(8px)',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ---------------- Top bar ---------------- */
export const TopBar: React.FC<{outAt: number}> = ({outAt}) => {
  const f = useCurrentFrame();
  const o = 1 - ramp(f, outAt, outAt + 16);
  const pulse = 0.5 + 0.5 * Math.sin((f / 30) * Math.PI * 2);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', top: LAYOUT.topBarY, left: 64, right: 64, height: 64, opacity: o}}>
      {/* left: category pill */}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          left: 0,
          top: 6,
          height: 52,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '0 22px 0 18px',
          borderRadius: 999,
          background: 'rgba(11,24,56,0.6)',
          border: `1px solid ${COLORS.glassBorder}`,
          fontFamily: FONTS.en,
          fontWeight: 600,
          fontSize: 20,
          letterSpacing: '0.14em',
          color: COLORS.text,
        }}
      >
        <span style={{width: 10, height: 10, borderRadius: 5, background: COLORS.green, boxShadow: `0 0 ${6 + 10 * pulse}px ${COLORS.green}`}} />
        <bdi>STOCKS · GOLD · 23/5</bdi>
      </div>
      {/* right: brand */}
      <div dir="rtl" style={{position: 'absolute', right: 0, top: 0, height: 64, display: 'flex', alignItems: 'center', gap: 14}}>
        <LogoDisc size={60} />
        <bdi dir="ltr" style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 24, letterSpacing: '0.16em', backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent'}}>MIRAN GOLD</bdi>
      </div>
    </div>
  );
};

export const LogoDisc: React.FC<{size: number; sheen?: number}> = ({size, sheen = -1}) => (
  <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', position: 'relative', boxShadow: `0 0 ${size * 0.25}px rgba(212,175,55,0.35)`}}>
    <Img src={staticFile('logo.png')} style={{width: size, height: size, display: 'block', transform: 'scale(1.035)'}} />
    {sheen >= 0 && (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(115deg, rgba(255,255,255,0) ${sheen * 160 - 40}%, rgba(255,248,220,0.55) ${sheen * 160 - 25}%, rgba(255,255,255,0) ${sheen * 160 - 10}%)`,
          mixBlendMode: 'screen',
        }}
      />
    )}
  </div>
);

/* ---------------- Split-flap date ---------------- */
const FlapTile: React.FC<{seq: string[]; at: number; every: number; dur: number; w: number; h: number; size: number; font: string}> = ({seq, at, every, dur, w, h, size, font}) => {
  const f = useCurrentFrame();
  const n = seq.length;
  const k = f < at ? 0 : Math.min(n - 1, Math.floor((f - at) / every) + 1);
  const flipStart = at + (k - 1) * every;
  const p = k === 0 ? 1 : clamp01((f - flipStart) / dur);
  const prev = seq[Math.max(0, k - 1)];
  const next = seq[k];
  const face = (txt: string, half: 'top' | 'bottom', extra?: React.CSSProperties) => (
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: w,
        height: h / 2,
        top: half === 'top' ? 0 : h / 2,
        overflow: 'hidden',
        background: half === 'top' ? 'linear-gradient(#14234A, #101D3D)' : 'linear-gradient(#0E1A37, #0B1630)',
        borderRadius: half === 'top' ? '14px 14px 0 0' : '0 0 14px 14px',
        backfaceVisibility: 'hidden',
        ...extra,
      }}
    >
      <div
        dir="rtl"
        style={{
          position: 'absolute',
          left: 0,
          width: w,
          height: h,
          top: half === 'top' ? 0 : -h / 2,
          lineHeight: `${h}px`,
          textAlign: 'center',
          fontFamily: font,
          fontWeight: 700,
          fontSize: size,
          color: COLORS.text,
        }}
      >
        {txt}
      </div>
    </div>
  );
  return (
    <div style={{position: 'relative', width: w, height: h, perspective: 700}}>
      {face(next, 'top')}
      {face(p < 1 ? prev : next, 'bottom')}
      {p < 0.5 && face(prev, 'top', {transformOrigin: '50% 100%', transform: `rotateX(${-180 * p}deg)`, filter: `brightness(${1 - p})`})}
      {p >= 0.5 && p < 1 && face(next, 'bottom', {transformOrigin: '50% 0%', transform: `rotateX(${180 * (1 - p)}deg)`, filter: `brightness(${0.5 + p / 2})`})}
      <div style={{position: 'absolute', left: 0, right: 0, top: h / 2 - 1, height: 2, background: 'rgba(0,0,0,0.55)'}} />
    </div>
  );
};

export const SplitFlapDate: React.FC<{start: number}> = ({start}) => (
  <GlassCard start={start} style={{padding: 18, display: 'flex', flexDirection: 'row-reverse', gap: 14, alignItems: 'center'}}>
    <FlapTile seq={['١', '٢', '٣', '٤', '٥', '٦']} at={start + 8} every={6} dur={6} w={110} h={130} size={92} font={FONTS.ar} />
    <FlapTile seq={['أكتوبر', 'نوفمبر', 'ديسمبر']} at={start + 10} every={12} dur={10} w={300} h={130} size={78} font={FONTS.ar} />
  </GlassCard>
);

/* ---------------- Live clock pill (ET + local) ---------------- */
export const LiveClockPill: React.FC<{start: number; etFrom: number; etTo: number; tickFrom: number; tickTo: number}> = ({start, etFrom, etTo, tickFrom, tickTo}) => {
  const f = useCurrentFrame();
  const t = clamp01((f - tickFrom) / (tickTo - tickFrom)); // linear: it's a clock
  const mins = Math.round(etFrom + (etTo - etFrom) * t);
  const pulse = 0.5 + 0.5 * Math.sin((f / 30) * Math.PI * 2);
  const live = COLORS.red;
  return (
    <GlassCard start={start} radius={36} style={{padding: '22px 34px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
      <div dir="ltr" style={{display: 'flex', alignItems: 'center', gap: 16}}>
        <span style={{width: 16, height: 16, borderRadius: 8, background: live, boxShadow: `0 0 ${8 + 14 * pulse}px ${live}`, opacity: 0.6 + 0.4 * pulse}} />
        <span style={{fontFamily: FONTS.en, fontWeight: 600, fontSize: 24, color: COLORS.slate, letterSpacing: '0.16em'}}>ET</span>
        <HeroNumber value={fmtClock(mins)} size={84} tone="white" />
      </div>
      <div style={{width: '100%', height: 1, background: 'rgba(243,240,232,0.12)'}} />
      <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 14}}>
        <span style={{fontFamily: FONTS.ar, fontWeight: 500, fontSize: 30, color: COLORS.slate}}>{LOCAL_CITY}</span>
        <HeroNumber value={localTimeFor(mins)} size={52} tone="gold" />
      </div>
    </GlassCard>
  );
};

/* ---------------- Day pills (5 lit, weekend dim) ---------------- */
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
export const DayPills: React.FC<{start: number; every?: number}> = ({start, every = 15}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div dir="ltr" style={{display: 'flex', gap: 10, justifyContent: 'center'}}>
      {DAYS.map((d, i) => {
        const weekday = i < 5;
        const at = start + (weekday ? i * every : 5 * every + 6);
        const s = spring({frame: f - at, fps, config: SPRING.pill});
        const appear = spring({frame: f - (start - 20 + i * 3), fps, config: {damping: 200}});
        return (
          <div
            key={d}
            style={{
              width: 104,
              height: 56,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONTS.en,
              fontWeight: 600,
              fontSize: 22,
              letterSpacing: '0.1em',
              opacity: appear * (weekday ? 1 : 0.55),
              transform: `translateY(${(1 - appear) * 16}px) scale(${weekday ? 1 + 0.12 * Math.sin(Math.PI * clamp01(s)) * (s < 1 ? 1 : 0) : 1})`,
              background: weekday && s > 0.02 ? GOLD_GRADIENT : 'rgba(11,24,56,0.5)',
              backgroundSize: '100% 100%',
              border: weekday ? `1.5px solid ${hexA(COLORS.gold2, 0.4 + 0.6 * clamp01(s))}` : `1.5px dashed ${hexA(COLORS.slate, 0.6)}`,
              color: weekday && s > 0.5 ? '#1A1405' : COLORS.slate,
              boxShadow: weekday && s > 0.02 ? `0 0 ${24 * clamp01(s)}px rgba(212,175,55,0.45)` : 'none',
            }}
          >
            <span style={{opacity: weekday ? 1 : 0.8, textDecoration: weekday ? undefined : 'line-through', textDecorationColor: hexA(COLORS.slate, 0.7)}}>{d}</span>
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- Diagonal brand stroke (outro) ---------------- */
/** A giant gold light-stroke sweeping diagonally behind the end card (MultiFi end-card move). */
const Stroke: React.FC<{top: number; thick: number; reveal: number; fromRight?: boolean; strength: number}> = ({top, thick, reveal, fromRight, strength}) => (
  <div
    style={{
      position: 'absolute',
      left: -900,
      top,
      width: 2900,
      height: thick,
      transform: 'rotate(-28deg)',
      clipPath: fromRight ? `inset(0 0 0 ${(1 - reveal) * 100}%)` : `inset(0 ${(1 - reveal) * 100}% 0 0)`,
      WebkitMaskImage: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, #000 30%, #000 70%, rgba(0,0,0,0) 100%)',
      maskImage: 'linear-gradient(90deg, rgba(0,0,0,0) 0%, #000 30%, #000 70%, rgba(0,0,0,0) 100%)',
      background: `linear-gradient(180deg, rgba(168,128,31,0) 0%, rgba(168,128,31,${0.35 * strength}) 22%, rgba(212,175,55,${0.75 * strength}) 44%, rgba(247,222,140,${0.95 * strength}) 50%, rgba(212,175,55,${0.75 * strength}) 56%, rgba(168,128,31,${0.35 * strength}) 78%, rgba(168,128,31,0) 100%)`,
    }}
  />
);

export const DiagonalStroke: React.FC<{start: number}> = ({start}) => {
  const f = useCurrentFrame();
  const w = ramp(f, start, start + 36);
  const w2 = ramp(f, start + 10, start + 50);
  const drift = (f - start) * 0.25;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <Stroke top={700 - drift} thick={240} reveal={w} strength={0.55} />
      <Stroke top={1010 - drift} thick={46} reveal={w2} fromRight strength={0.7} />
    </div>
  );
};
