import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {Coin, driftCam, LogoReveal, NightBackdrop, pop} from '../components/Kit';
import {END_CARD} from '../config';
import {COLORS, EASE, FONT, GOLD_GRADIENT} from '../theme';
import {beat, ramp, sec, scene} from '../timing';

const ID = 'cta';
const BOX = {cx: 540, top: 880, w: 360, h: 280};
const BUTTON = {x: 140, y: 900, w: 800, h: 124};
const ICON = {x: BUTTON.x + BUTTON.w - 70, y: BUTTON.y + BUTTON.h / 2};

/** Paper plane (generic, drawn in code), pointing right, centred on 0,0. */
const Plane: React.FC<{color?: string; fold?: string}> = ({color = '#fff', fold = '#cfe9fb'}) => (
  <g>
    <polygon points="-34,2 36,-28 8,30" fill={color} />
    <polygon points="-34,2 36,-28 -4,12" fill={fold} />
    <polygon points="-4,12 36,-28 0,26" fill={color} opacity={0.85} />
  </g>
);

// ---------------------------------------------------------------- gift
const Gift: React.FC<{t: number; out: number}> = ({t, out}) => {
  const open = beat(ID, 'giftOpen');
  const shake = t < open && t > open - 12 ? Math.sin(t * 2.4) * 5 * ramp(t, open - 12, open) : 0;
  const lid = pop(t, open, {damping: 14, stiffness: 90});
  const beam = ramp(t, open, open + 10);
  const {cx, top, w, h} = BOX;
  const iconRise = pop(t, open + 6, {damping: 12, stiffness: 100});
  return (
    <Svg style={{opacity: 1 - out, transform: `scale(${1 - out * 0.35})`, transformOrigin: `540px 900px`}}>
      <defs>
        <linearGradient id={`${ID}-box`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0c1530" />
          <stop offset="0.5" stopColor="#1d2c55" />
          <stop offset="1" stopColor="#0a1128" />
        </linearGradient>
        <linearGradient id={`${ID}-rib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={COLORS.goldDeep} />
          <stop offset="0.5" stopColor={COLORS.goldLight} />
          <stop offset="1" stopColor={COLORS.goldDeep} />
        </linearGradient>
        <linearGradient id={`${ID}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={COLORS.goldPale} stopOpacity={0.95} />
          <stop offset="1" stopColor={COLORS.goldLight} stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* light beam out of the box */}
      <polygon points={`${cx - w / 2 + 20},${top} ${cx + w / 2 - 20},${top} ${cx + 320},${top - 900} ${cx - 320},${top - 900}`} fill={`url(#${ID}-beam)`} opacity={beam * 0.75} />
      <g transform={`rotate(${shake} ${cx} ${top + h})`}>
        {/* body */}
        <ellipse cx={cx} cy={top + h + 10} rx={w * 0.6} ry={26} fill="#000" opacity={0.5} />
        <rect x={cx - w / 2} y={top} width={w} height={h} rx={14} fill={`url(#${ID}-box)`} stroke={COLORS.goldDeep} strokeWidth={3} />
        <rect x={cx - 30} y={top} width={60} height={h} fill={`url(#${ID}-rib)`} />
        <rect x={cx - w / 2} y={top} width={w} height={14} fill="#060a18" opacity={0.6} />
        {/* lid */}
        <g transform={`translate(${lid * 140} ${-lid * 560}) rotate(${lid * 32} ${cx} ${top - 40})`} opacity={1 - ramp(lid, 0.6, 1)}>
          <rect x={cx - w / 2 - 22} y={top - 84} width={w + 44} height={88} rx={14} fill={`url(#${ID}-box)`} stroke={COLORS.goldDeep} strokeWidth={3} />
          <rect x={cx - 30} y={top - 84} width={60} height={88} fill={`url(#${ID}-rib)`} />
          <path d={`M ${cx} ${top - 84} C ${cx - 110} ${top - 190} ${cx - 150} ${top - 70} ${cx} ${top - 84}`} fill="none" stroke={COLORS.goldLight} strokeWidth={22} />
          <path d={`M ${cx} ${top - 84} C ${cx + 110} ${top - 190} ${cx + 150} ${top - 70} ${cx} ${top - 84}`} fill="none" stroke={COLORS.gold} strokeWidth={22} />
          <circle cx={cx} cy={top - 86} r={20} fill={COLORS.goldLight} />
        </g>
      </g>
      {/* copy-trades icon rising out of the box */}
      {iconRise > 0 ? (
        <g transform={`translate(${cx} ${top - 30 - iconRise * 300}) scale(${0.4 + iconRise * 0.6 + Math.sin(t / 6) * 0.02})`}>
          <circle r={120} fill={COLORS.gold} opacity={0.22} />
          <rect x={-44} y={-62} width={92} height={110} rx={18} fill="none" stroke={COLORS.goldPale} strokeWidth={10} />
          <rect x={-66} y={-34} width={92} height={110} rx={18} fill={COLORS.gold} stroke={COLORS.goldPale} strokeWidth={8} />
          <path d="M -46 22 L -26 42 L 8 4" stroke={COLORS.ink} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
    </Svg>
  );
};

/** Coins and confetti bursting out of the box. */
const Burst: React.FC<{t: number; out: number}> = ({t, out}) => {
  const open = beat(ID, 'giftOpen');
  if (t < open) return null;
  return (
    <Svg style={{opacity: 1 - out}}>
      {new Array(22).fill(0).map((_, i) => {
        const tau = t - open - (i % 6);
        if (tau < 0) return null;
        const vx = (random(`cx${i}`) - 0.5) * 26;
        const vy = -20 - random(`cy${i}`) * 16;
        const x = BOX.cx + vx * tau;
        const y = BOX.top + vy * tau + 0.55 * tau * tau;
        if (y > 1500) return null;
        return i % 3 === 0 ? (
          <rect key={i} x={x} y={y} width={14} height={26} fill={i % 2 ? COLORS.goldPale : COLORS.gold} transform={`rotate(${tau * 14 + i * 40} ${x + 7} ${y + 13})`} />
        ) : (
          <Coin key={i} x={x} y={y} r={18 + random(`cr${i}`) * 16} spin={tau * 0.4 + i} />
        );
      })}
    </Svg>
  );
};

// ---------------------------------------------------------------- end card
const EndCard: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'endCard');
  const logoP = pop(t, at, {damping: 13, stiffness: 110});
  const sweep = ramp(t, at + 10, at + 34, [0, 1], EASE.inOut);
  const word = pop(t, at + 8, {damping: 14, stiffness: 140});
  const btn = pop(t, at + 14, {damping: 11, stiffness: 160});
  const bio = pop(t, at + 24, {damping: 14, stiffness: 160});
  const pulse = 1 + Math.sin(Math.max(0, t - at - 30) / 5) * 0.025;
  if (t < at - 2) return null;
  return (
    <AbsoluteFill>
      <LightRays x={540} y={480} angle={0} spread={360} length={900} count={18} opacity={0.2 * logoP} seed={`${ID}-logo`} />
      <LogoReveal size={400} x={540} y={470} p={Math.max(0, logoP)} sweep={sweep} t={t} />
      <div
        style={{
          position: 'absolute',
          top: 710,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: FONT.family,
          fontWeight: FONT.black,
          fontSize: 96,
          lineHeight: 1.1,
          letterSpacing: 2,
          direction: 'ltr',
          opacity: Math.min(1, word * 1.5),
          transform: `translateY(${(1 - word) * 40}px)`,
        }}
      >
        <span
          style={{
            backgroundImage: GOLD_GRADIENT,
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 0 18px rgba(212,175,55,0.5)) drop-shadow(0 6px 10px rgba(0,0,0,0.8))',
          }}
        >
          {END_CARD.brand}
        </span>
      </div>
      {/* Telegram button with ripples */}
      {[0, 1].map((k) => {
        const r = ((t - at - 20 + k * 22) / 44) % 1;
        if (t < at + 20 || r < 0) return null;
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: BUTTON.x - r * 50,
              top: BUTTON.y - r * 50,
              width: BUTTON.w + r * 100,
              height: BUTTON.h + r * 100,
              borderRadius: (BUTTON.h + r * 100) / 2,
              border: `4px solid ${COLORS.telegram}`,
              opacity: (1 - r) * 0.6,
            }}
          />
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: BUTTON.x,
          top: BUTTON.y,
          width: BUTTON.w,
          height: BUTTON.h,
          borderRadius: BUTTON.h / 2,
          background: `linear-gradient(180deg, #4cc3f7, ${COLORS.telegram} 55%, #1b8ccc)`,
          boxShadow: `0 20px 40px rgba(0,0,0,0.5), 0 0 50px rgba(42,171,238,0.55), inset 0 2px 0 rgba(255,255,255,0.35)`,
          border: `3px solid ${COLORS.goldLight}`,
          transform: `scale(${btn * pulse})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingRight: 110,
          boxSizing: 'border-box',
          direction: 'ltr',
        }}
      >
        <bdi dir="ltr" style={{fontFamily: FONT.family, fontWeight: FONT.black, fontSize: 58, color: '#fff', textShadow: '0 3px 8px rgba(0,0,0,0.35)'}}>
          {END_CARD.displayUrl}
        </bdi>
      </div>
      <div
        style={{
          position: 'absolute',
          top: 1060,
          left: 0,
          right: 0,
          textAlign: 'center',
          direction: 'rtl',
          fontFamily: FONT.family,
          fontWeight: FONT.bold,
          fontSize: 48,
          color: COLORS.white,
          opacity: Math.min(1, bio * 1.5),
          transform: `translateY(${(1 - bio) * 30}px)`,
          textShadow: '0 4px 12px rgba(0,0,0,0.8)',
        }}
      >
        <span style={{borderBottom: `4px solid ${COLORS.gold}`, paddingBottom: 2}}>{END_CARD.bioLine}</span>
      </div>
    </AbsoluteFill>
  );
};

/** The paper plane flies in along a curve and lands in the button's icon circle, then pulses there. */
const PlaneFlight: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'planeIn');
  const endAt = beat(ID, 'endCard');
  if (t < at) return null;
  const k = ramp(t, at, endAt + 18, [0, 1], EASE.inOut);
  const P0 = [-120, 1350];
  const P1 = [200, 380];
  const P2 = [ICON.x, ICON.y];
  const bez = (u: number) => [
    (1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0],
    (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1],
  ];
  const [x, y] = bez(k);
  const [nx, ny] = bez(Math.min(1, k + 0.02));
  const ang = k < 1 ? (Math.atan2(ny - y, nx - x) * 180) / Math.PI + 20 : 0;
  const landed = t >= endAt + 18;
  const circle = pop(t, endAt + 12, {damping: 10, stiffness: 200});
  const pulse = landed ? 1 + Math.sin((t - endAt - 18) / 4) * 0.08 : 1;
  const trail = new Array(14).fill(0).map((_, i) => bez(Math.max(0, k - i * 0.025)));
  return (
    <Svg>
      {k < 1 ? (
        <polyline points={trail.map((p) => p.join(',')).join(' ')} fill="none" stroke={COLORS.white} strokeWidth={5} strokeDasharray="10 14" strokeLinecap="round" opacity={0.6} />
      ) : null}
      <g transform={`translate(${ICON.x} ${ICON.y}) scale(${circle * pulse})`}>
        <circle r={62} fill="#fff" opacity={0.25} />
        <circle r={50} fill="#fff" />
      </g>
      <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${(landed ? 0.95 : 1.6 - k * 0.65) * pulse})`}>
        <Plane color={landed ? COLORS.telegram : '#fff'} fold={landed ? '#1b8ccc' : '#cfe9fb'} />
      </g>
    </Svg>
  );
};

export const Scene08Cta: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  const out = ramp(t, beat(ID, 'planeIn') - 4, beat(ID, 'endCard') + 6, [0, 1], EASE.in);
  return (
    <AbsoluteFill>
      <Stage cam={driftCam(t, dur, {from: 1.06, to: 1.0, fy: 820, seed: 12, drift: 10})}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} horizon={1250} />
        </Layer>
        <Layer depth={0.25}>
          <AbsoluteFill
            style={{
              background: `repeating-conic-gradient(from ${t * 0.4}deg at 50% 46%, rgba(246,220,133,0.12) 0deg 6deg, rgba(246,220,133,0) 6deg 20deg)`,
              WebkitMaskImage: 'radial-gradient(circle at 50% 46%, #000 10%, transparent 60%)',
              maskImage: 'radial-gradient(circle at 50% 46%, #000 10%, transparent 60%)',
            }}
          />
          <Glow x={540} y={880} r={650} color={COLORS.gold} opacity={0.45} />
        </Layer>
        <Layer depth={0.6}>
          <Gift t={t} out={out} />
          <Burst t={t} out={out} />
        </Layer>
        <Layer depth={0.7}>
          <EndCard t={t} />
          <PlaneFlight t={t} />
        </Layer>
        <Layer depth={1}>
          <Dust seed={`${ID}-dust`} count={55} />
        </Layer>
      </Stage>
    </AbsoluteFill>
  );
};

/** "Trading involves risk" footer. Rendered by Reel above the vignette so it stays legible. */
export const RiskFooter: React.FC = () => {
  const t = useCurrentFrame();
  const at = beat(ID, 'endCard');
  return (
    <div
      style={{
        position: 'absolute',
        top: 1800,
        left: 0,
        right: 0,
        textAlign: 'center',
        direction: 'rtl',
        fontFamily: FONT.family,
        fontWeight: FONT.bold,
        fontSize: 32,
        color: '#B9BFCE',
        opacity: ramp(t, at + 30, at + 42),
        textShadow: '0 2px 8px rgba(0,0,0,0.9)',
      }}
    >
      {END_CARD.riskNote}
    </div>
  );
};
