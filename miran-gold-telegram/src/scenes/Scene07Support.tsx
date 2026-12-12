import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {driftCam, NightBackdrop, pop} from '../components/Kit';
import {COLORS, EASE, FONT, GOLD_GRADIENT} from '../theme';
import {beat, ramp, sec, scene} from '../timing';

const ID = 'support';

// ---------------------------------------------------------------- 24-hour clock
const Clock24: React.FC<{t: number; dur: number}> = ({t, dur}) => {
  const cx = 540;
  const cy = 560;
  const R = 240;
  const start = beat(ID, 'clockSpin');
  const turns = ramp(t, start, dur, [0, 2.25], EASE.inOut);
  const angle = turns * 360;
  const speed = 2.25 * 360 / dur * 2.2;
  const enter = pop(t, 0, {damping: 14, stiffness: 140});
  const hand = (a: number, op: number, key: number) => (
    <g key={key} transform={`rotate(${a} ${cx} ${cy})`} opacity={op}>
      <line x1={cx} y1={cy + 30} x2={cx} y2={cy - R + 46} stroke={COLORS.goldPale} strokeWidth={10} strokeLinecap="round" />
      <circle cx={cx} cy={cy - R + 46} r={12} fill={COLORS.goldPale} />
    </g>
  );
  return (
    <Svg>
      <defs>
        <radialGradient id={`${ID}-face`}>
          <stop offset="0" stopColor="#1f2c50" />
          <stop offset="1" stopColor="#0a1124" />
        </radialGradient>
        <linearGradient id={`${ID}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={COLORS.goldPale} />
          <stop offset="0.5" stopColor={COLORS.gold} />
          <stop offset="1" stopColor={COLORS.goldDeep} />
        </linearGradient>
      </defs>
      <g transform={`translate(${cx} ${cy}) scale(${enter}) translate(${-cx} ${-cy})`}>
        <circle cx={cx} cy={cy} r={R + 34} fill={COLORS.gold} opacity={0.1} />
        <circle cx={cx} cy={cy} r={R} fill={`url(#${ID}-face)`} stroke={`url(#${ID}-ring)`} strokeWidth={16} />
        {/* progress arc sweeping with the hand */}
        <circle
          cx={cx}
          cy={cy}
          r={R - 22}
          fill="none"
          stroke={COLORS.gold}
          strokeWidth={10}
          strokeOpacity={0.45}
          pathLength={1}
          strokeDasharray={`${turns % 1} 1`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        {new Array(24).fill(0).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const major = i % 6 === 0;
          const r1 = R - (major ? 52 : 40);
          return (
            <line
              key={i}
              x1={cx + Math.sin(a) * r1}
              y1={cy - Math.cos(a) * r1}
              x2={cx + Math.sin(a) * (R - 26)}
              y2={cy - Math.cos(a) * (R - 26)}
              stroke={COLORS.goldLight}
              strokeWidth={major ? 7 : 3}
              strokeLinecap="round"
            />
          );
        })}
        {[24].map((n, i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <text
              key={n}
              x={cx + Math.sin(a) * (R - 92)}
              y={cy - Math.cos(a) * (R - 92) + 14}
              textAnchor="middle"
              fontFamily={FONT.family}
              fontWeight={800}
              fontSize={38}
              fill={COLORS.mute}
              direction="ltr"
            >
              {n}
            </text>
          );
        })}
        {[3, 2, 1].map((k) => hand(angle - k * speed * 0.35, 0.12 * (4 - k), k))}
        {hand(angle, 1, 0)}
        <circle cx={cx} cy={cy} r={18} fill={COLORS.gold} />
      </g>
    </Svg>
  );
};

/** "24/7" in the middle of the clock, as HTML so it uses the same font as the captions. */
const Badge247: React.FC<{t: number}> = ({t}) => {
  const p = pop(t, 10, {damping: 10, stiffness: 180});
  return (
    <div
      style={{
        position: 'absolute',
        left: 540 - 160,
        top: 560 + 48,
        width: 320,
        textAlign: 'center',
        fontFamily: FONT.family,
        fontWeight: FONT.black,
        fontSize: 92,
        lineHeight: 1,
        direction: 'ltr',
        backgroundImage: GOLD_GRADIENT,
        WebkitBackgroundClip: 'text',
        color: 'transparent',
        filter: 'drop-shadow(0 0 16px rgba(212,175,55,0.55)) drop-shadow(0 6px 10px rgba(0,0,0,0.8))',
        transform: `scale(${p})`,
      }}
    >
      24/7
    </div>
  );
};

// ---------------------------------------------------------------- chat
type Msg = {at: number; me: boolean; time: string; lines: number[]};
const MSGS: Msg[] = [
  {at: 0, me: true, time: '03:12', lines: [62, 40]},
  {at: 18, me: false, time: '03:12', lines: [78, 66, 34]},
  {at: 44, me: true, time: '23:58', lines: [55]},
  {at: 62, me: false, time: '23:58', lines: [70, 48]},
];
const BUBBLE_GAP = 18;
const bubbleH = (m: Msg) => 70 + m.lines.length * 30;

const Typing: React.FC<{t: number}> = ({t}) => (
  <div style={{display: 'flex', gap: 10, padding: '22px 26px', borderRadius: 30, background: 'rgba(212,175,55,0.18)', border: '2px solid rgba(246,220,133,0.4)'}}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{width: 16, height: 16, borderRadius: 8, background: COLORS.goldLight, transform: `translateY(${Math.sin(t / 2.5 - i) * 6}px)`}} />
    ))}
  </div>
);

const Chat: React.FC<{t: number}> = ({t}) => {
  const start = beat(ID, 'bubblesIn');
  const bottom = 1390;
  const shown = MSGS.filter((m) => t >= start + m.at);
  // stack from the bottom; each new message pushes the older ones up (with a spring)
  let y = bottom;
  const items = [...shown].reverse().map((m) => {
    const p = pop(t, start + m.at, {damping: 14, stiffness: 190});
    const h = bubbleH(m) * Math.min(1, p);
    y -= h + BUBBLE_GAP * Math.min(1, p);
    return {m, p, top: y};
  });
  const next = MSGS.find((m) => !m.me && t < start + m.at && t >= start + m.at - 14);
  return (
    <>
      {items.map(({m, p, top}) => (
        <div
          key={m.at}
          style={{
            position: 'absolute',
            top,
            [m.me ? 'right' : 'left']: 70,
            width: 560,
            height: bubbleH(m),
            transformOrigin: m.me ? '100% 100%' : '0% 100%',
            transform: `scale(${p})`,
            borderRadius: 34,
            [m.me ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 8,
            background: m.me ? 'linear-gradient(180deg, #24335c, #151f3c)' : GOLD_GRADIENT,
            border: m.me ? '2px solid rgba(246,220,133,0.35)' : 'none',
            boxShadow: m.me ? '0 16px 30px rgba(0,0,0,0.5)' : '0 16px 30px rgba(0,0,0,0.5), 0 0 34px rgba(212,175,55,0.45)',
            padding: '24px 30px',
            boxSizing: 'border-box',
            direction: 'rtl',
          }}
        >
          {m.lines.map((w, i) => (
            <div key={i} style={{height: 16, width: `${w}%`, borderRadius: 8, background: m.me ? 'rgba(255,255,255,0.6)' : 'rgba(10,14,24,0.55)', marginBottom: 14}} />
          ))}
          <div
            style={{
              position: 'absolute',
              left: 24,
              bottom: 10,
              fontFamily: FONT.family,
              fontWeight: FONT.bold,
              fontSize: 22,
              color: m.me ? COLORS.mute : 'rgba(10,14,24,0.7)',
              direction: 'ltr',
            }}
          >
            {m.time}
          </div>
          {m.me ? (
            <div
              style={{
                position: 'absolute',
                right: -26,
                top: -26,
                width: 56,
                height: 56,
                borderRadius: 28,
                background: COLORS.navyLight,
                border: `3px solid ${COLORS.gold}`,
                color: COLORS.goldLight,
                fontFamily: FONT.family,
                fontWeight: FONT.black,
                fontSize: 36,
                lineHeight: '52px',
                textAlign: 'center',
              }}
            >
              ؟
            </div>
          ) : null}
        </div>
      ))}
      {next ? (
        <div style={{position: 'absolute', left: 70, top: bottom - 70}}>
          <Typing t={t} />
        </div>
      ) : null}
    </>
  );
};

/** Headset badge: support is a person away. */
const Headset: React.FC<{t: number}> = ({t}) => {
  const p = pop(t, 6, {damping: 11, stiffness: 180});
  return (
    <Svg>
      <g transform={`translate(800 330) scale(${p}) rotate(${Math.sin(t / 8) * 6})`}>
        <circle r={70} fill={COLORS.gold} opacity={0.2} />
        <circle r={56} fill={COLORS.navyLight} stroke={COLORS.goldLight} strokeWidth={4} />
        <path d="M -30 8 L -30 -2 Q -30 -34 0 -34 Q 30 -34 30 -2 L 30 8" fill="none" stroke={COLORS.goldLight} strokeWidth={7} />
        <rect x={-38} y={-4} width={16} height={28} rx={6} fill={COLORS.gold} />
        <rect x={22} y={-4} width={16} height={28} rx={6} fill={COLORS.gold} />
        <path d="M 30 22 Q 26 36 6 36" fill="none" stroke={COLORS.goldLight} strokeWidth={5} />
        <circle cx={4} cy={36} r={5} fill={COLORS.goldLight} />
      </g>
    </Svg>
  );
};

export const Scene07Support: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  return (
    <AbsoluteFill>
      <Stage cam={driftCam(t, dur, {from: 1.0, to: 1.08, fy: 820, seed: 10})}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} horizon={1300} />
        </Layer>
        <Layer depth={0.3}>
          <LightRays x={540} y={560} angle={0} spread={360} length={800} count={16} opacity={0.14} seed={`${ID}-rays`} />
          <Glow x={540} y={560} r={430} color={COLORS.gold} opacity={0.3} />
        </Layer>
        <Layer depth={0.45}>
          <Clock24 t={t} dur={dur} />
          <Badge247 t={t} />
          <Headset t={t} />
        </Layer>
        <Layer depth={0.75}>
          <Chat t={t} />
        </Layer>
        <Layer depth={1}>
          <Dust seed={`${ID}-dust`} count={40} />
        </Layer>
      </Stage>
    </AbsoluteFill>
  );
};
