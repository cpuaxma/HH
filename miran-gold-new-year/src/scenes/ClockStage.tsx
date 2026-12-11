import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, AR, SERIF} from '../theme';
import {FPS, TL} from '../timeline';
import {clamp01, inOut, out, pop, prog, rng, shake} from '../motion';
import {GOLD_GRAD} from '../components/GoldText';

const CUE = TL.cues;
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

/** Second-hand angle: trembling "stuck" tick-tock at :55 in scene 1, then one step per count. */
const secondAngle = (t: number) => {
  if (t < CUE.countdown[0]) {
    let a = 330;
    CUE.ticks.forEach((tk, i) => {
      const k = out(clamp01((t - tk) / 0.09));
      const target = i % 2 === 0 ? 1.6 : 0; // tick forward, tock back: time refuses to move
      const prev = i % 2 === 0 ? 0 : 1.6;
      if (t >= tk) a = 330 + prev + (target - prev) * k;
    });
    return a;
  }
  let a = 330;
  const steps = [...CUE.countdown.slice(1), CUE.zero];
  steps.forEach((tk, i) => {
    const k = pop(t, tk, 0.16, 2.2);
    if (t >= tk) a = 330 + 6 * i + 6 * k;
  });
  return a;
};

const readout = (t: number) => {
  if (t >= CUE.zero) return '00:00:00';
  const n = CUE.countdown.filter((c) => t >= c).length; // 0..5
  return `11:59:${55 + Math.max(0, n - 1)}`;
};

const Clock: React.FC<{t: number}> = ({t}) => {
  const sec = secondAngle(t);
  const minA = (59 + sec / 360) * 6;
  const hourA = (11 + (59 + sec / 360) / 60) * 30;
  const ticks = Array.from({length: 60}, (_, i) => i);
  return (
    <svg viewBox="0 0 1000 1000" width={720} height={720} style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF0B5" />
          <stop offset="0.22" stopColor={C.gold} />
          <stop offset="0.45" stopColor="#6E5413" />
          <stop offset="0.62" stopColor={C.goldLight} />
          <stop offset="0.8" stopColor={C.goldDeep} />
          <stop offset="1" stopColor="#FCE7A0" />
        </linearGradient>
        <radialGradient id="face" cx="0.45" cy="0.4" r="0.65">
          <stop offset="0" stopColor="#1E1D24" />
          <stop offset="0.7" stopColor="#0E0E13" />
          <stop offset="1" stopColor="#060608" />
        </radialGradient>
        <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF1B8" />
          <stop offset="0.5" stopColor={C.gold} />
          <stop offset="1" stopColor="#9C7A1E" />
        </linearGradient>
        <radialGradient id="glass" cx="0.3" cy="0.2" r="0.6">
          <stop offset="0" stopColor="rgba(255,255,255,0.14)" />
          <stop offset="1" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx={500} cy={500} r={500} fill="rgba(0,0,0,0.6)" transform="translate(0,22)" style={{filter: 'blur(14px)'}} />
      <circle cx={500} cy={500} r={490} fill="url(#bezel)" />
      <circle cx={500} cy={500} r={462} fill="#0A0A0D" />
      <circle cx={500} cy={500} r={454} fill="url(#face)" />
      {[140, 180, 220, 260].map((r) => (
        <circle key={r} cx={500} cy={500} r={r} fill="none" stroke="rgba(212,175,55,0.07)" strokeWidth={1.5} />
      ))}
      <circle cx={500} cy={500} r={440} fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth={1.5} />
      {ticks.map((i) => {
        const big = i % 5 === 0;
        const a = (i * 6 * Math.PI) / 180;
        const r1 = 432;
        const r2 = big ? 388 : 414;
        return (
          <line
            key={i}
            x1={500 + Math.sin(a) * r1}
            y1={500 - Math.cos(a) * r1}
            x2={500 + Math.sin(a) * r2}
            y2={500 - Math.cos(a) * r2}
            stroke={big ? C.goldLight : C.gold}
            strokeWidth={big ? 7 : 2.2}
            strokeLinecap="round"
          />
        );
      })}
      {ROMAN.map((r, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <text
            key={r}
            x={500 + Math.sin(a) * 320}
            y={500 - Math.cos(a) * 320}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={SERIF}
            fontWeight={700}
            fontSize={i === 0 ? 76 : 60}
            fill="url(#goldFill)"
          >
            {r}
          </text>
        );
      })}
      <text x={500} y={642} textAnchor="middle" fontFamily={AR} fontWeight={700} fontSize={34} letterSpacing={2} fill={C.gold} opacity={0.9}>
        Miran Gold
      </text>
      {/* hour */}
      <g transform={`rotate(${hourA} 500 500)`} style={{filter: 'drop-shadow(0 8px 6px rgba(0,0,0,0.6))'}}>
        <path d="M500,250 L516,470 L500,560 L484,470 Z" fill="url(#goldFill)" />
      </g>
      {/* minute */}
      <g transform={`rotate(${minA} 500 500)`} style={{filter: 'drop-shadow(0 10px 7px rgba(0,0,0,0.6))'}}>
        <path d="M500,108 L511,470 L500,575 L489,470 Z" fill="url(#goldFill)" />
      </g>
      {/* glowing second hand */}
      <g transform={`rotate(${sec} 500 500)`} filter="url(#glow)">
        <rect x={497.5} y={80} width={5} height={520} rx={2.5} fill="#FFE08A" />
        <circle cx={500} cy={585} r={16} fill="#FFE08A" />
        <circle cx={500} cy={140} r={9} fill="none" stroke="#FFE08A" strokeWidth={4} />
      </g>
      <circle cx={500} cy={500} r={22} fill="url(#goldFill)" />
      <circle cx={500} cy={500} r={8} fill="#0A0A0D" />
      <circle cx={500} cy={500} r={454} fill="url(#glass)" />
    </svg>
  );
};

/** Profile papercut trader at his desk: flat chart, one red candle, coffee, tapping foot. */
const WaitingTrader: React.FC<{t: number}> = ({t}) => {
  const tap = Math.max(0, Math.sin(t * Math.PI * 2 * 2.6)) * 22; // foot taps ~2.6 per second
  const bob = Math.sin(t * Math.PI * 2 * 2.6) * 1.2;
  const blink = (t % 2.6) > 2.45;
  const steam = (i: number) => {
    const k = ((t * 0.6 + i * 0.33) % 1);
    return (
      <path
        key={i}
        d={`M${612 + i * 10},${1282 - k * 50} q 8,-12 0,-24 q -8,-12 0,-24`}
        stroke={C.cream}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
        opacity={Math.sin(k * Math.PI) * 0.55}
      />
    );
  };
  const pulse = 0.75 + 0.25 * Math.sin(t * 5);
  const sh = 'drop-shadow(0 8px 8px rgba(0,0,0,0.65))';
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
      <ellipse cx={540} cy={1418} rx={330} ry={16} fill="rgba(212,175,55,0.08)" />
      <g style={{filter: sh}}>
        {/* desk */}
        <rect x={250} y={1326} width={470} height={18} rx={4} fill={C.goldDeep} />
        <rect x={250} y={1326} width={470} height={6} rx={3} fill={C.goldLight} />
        <rect x={272} y={1344} width={14} height={72} fill={C.goldDark} />
        <rect x={684} y={1344} width={14} height={72} fill={C.goldDark} />
        {/* monitor */}
        <rect x={405} y={1296} width={60} height={30} rx={4} fill={C.ink2} />
        <rect x={292} y={1150} width={286} height={156} rx={12} fill={C.ink2} />
        <rect x={304} y={1162} width={262} height={132} rx={6} fill="#101015" />
        <path d="M316,1252 L556,1252" stroke="rgba(212,175,55,0.55)" strokeWidth={3} strokeDasharray="10 7" />
        <g opacity={pulse}>
          <rect x={448} y={1220} width={6} height={62} rx={3} fill={C.red} />
          <rect x={438} y={1232} width={26} height={36} rx={3} fill={C.red} />
        </g>
        {/* coffee */}
        <rect x={596} y={1288} width={40} height={38} rx={8} fill={C.cream} />
        <rect x={596} y={1300} width={40} height={7} fill={C.gold} />
        <path d="M636,1296 q 16,0 16,12 q 0,12 -16,12" stroke={C.cream} strokeWidth={6} fill="none" />
        {/* chair */}
        <rect x={732} y={1358} width={78} height={12} rx={5} fill={C.ink2} />
        <rect x={765} y={1370} width={10} height={44} fill={C.ink2} />
        <rect x={742} y={1410} width={58} height={8} rx={4} fill={C.ink2} />
        {/* trader, facing left */}
        <g transform={`translate(0,${bob})`}>
          <path d="M748,1360 L700,1360 Q690,1360 690,1350 L690,1346 Q690,1338 700,1338 L756,1338 Z" fill={C.ink} />
          <rect x={694} y={1350} width={14} height={58} rx={6} fill={C.ink} />
          <path d="M752,1362 Q742,1300 752,1258 Q760,1240 782,1244 Q800,1250 798,1280 L792,1362 Z" fill={C.gold} />
          <path d="M756,1258 L770,1300 L778,1250 Z" fill={C.paperWhite} />
          <path d="M768,1262 L766,1294 L772,1302 L775,1262 Z" fill={C.ink} />
          <rect x={762} y={1232} width={12} height={14} fill={C.cream} />
          <circle cx={768} cy={1214} r={26} fill={C.cream} />
          <path d="M744,1206 Q746,1184 772,1186 Q796,1188 794,1212 Q786,1200 770,1200 Q754,1200 744,1206 Z" fill={C.ink} />
          <circle cx={751} cy={1214} r={3.4} fill={C.ink} transform={blink ? 'scale(1,0.2)' : undefined} style={{transformOrigin: '751px 1214px'}} />
          <path d="M742,1220 l -6,4 l 6,2" stroke={C.ink} strokeWidth={2} fill="none" strokeLinejoin="round" />
          <path d="M748,1230 L758,1230" stroke={C.ink} strokeWidth={2.6} strokeLinecap="round" />
          {/* arm resting on desk, chin propped */}
          <path d="M770,1262 Q748,1300 712,1318" stroke={C.goldDeep} strokeWidth={15} strokeLinecap="round" fill="none" />
          <circle cx={708} cy={1320} r={9} fill={C.cream} />
        </g>
        {/* tapping foot */}
        <g transform={`rotate(${-tap} 690 1414)`}>
          <ellipse cx={688} cy={1410} rx={18} ry={7} fill="#121117" />
        </g>
      </g>
      {steam(0)}
      {steam(1)}
    </svg>
  );
};

const Bokeh: React.FC<{t: number; blurBoost: number}> = ({t, blurBoost}) => {
  const R = rng(7);
  const dots = Array.from({length: 16}, () => ({x: R() * 1080, y: R() * 1920, r: 30 + R() * 90, a: 0.05 + R() * 0.12, sp: 0.2 + R() * 0.5, fg: R() > 0.7}));
  return (
    <>
      {dots.map((d, i) => {
        const y = d.y - t * d.sp * 25;
        const x = d.x + Math.sin(t * 0.4 + i) * 20;
        const r = d.r * (d.fg ? 1.6 : 1);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - r,
              top: y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(242,217,130,${d.a * (d.fg ? 0.8 : 1) * (1 + blurBoost)}) 0%, rgba(212,175,55,${d.a * 0.5}) 45%, rgba(212,175,55,0) 70%)`,
            }}
          />
        );
      })}
    </>
  );
};

export const ClockStage: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const s2 = TL.scenes.s2[0];
  const k2 = prog(t, s2, s2 + 0.6); // into countdown
  const push = 1 + 0.06 * prog(t, 0, s2, inOut) + 0.22 * k2;
  let sx = 0;
  let sy = 0;
  let sr = 0;
  [...CUE.countdown, CUE.zero].forEach((c, i) => {
    const s = shake(t, c, i === 5 ? 26 : 12, i === 5 ? 0.6 : 0.35);
    sx += s.x;
    sy += s.y;
    sr += s.r;
  });
  const titleA = Math.min(prog(t, 0.25, 0.85), 1 - prog(t, s2 - 0.1, s2 + 0.3));
  const traderA = 1 - prog(t, s2 - 0.1, s2 + 0.35);
  const flash = t >= CUE.zero ? 1 - clamp01((t - CUE.zero) / 0.35) : prog(t, CUE.zero - 0.15, CUE.zero);
  const time = readout(t);
  const ticked = CUE.countdown.filter((c) => t >= c).pop();
  const readGlow = ticked !== undefined ? 1 - clamp01((t - ticked) / 0.5) : 0;

  return (
    <AbsoluteFill style={{background: C.black, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sx}px,${sy}px) rotate(${sr}deg)`}}>
        <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 40% at 50% 36%, rgba(212,175,55,0.16) 0%, rgba(11,11,15,0) 70%)'}} />
        <Bokeh t={t} blurBoost={k2} />
        {/* clock: sharp in scene 1, pushed out of focus behind the numerals in scene 2 */}
        <div
          style={{
            position: 'absolute',
            left: 540 - 360,
            top: 690 - 360,
            width: 720,
            height: 720,
            transform: `perspective(1400px) rotateX(${8 - 6 * prog(t, 0, s2)}deg) scale(${push})`,
            filter: k2 > 0 ? `blur(${k2 * 9}px) brightness(${1 - 0.45 * k2})` : undefined,
          }}
        >
          <Clock t={t} />
        </div>
        {/* digital readout */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 1068 + 150 * k2,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              padding: '6px 34px 10px',
              borderRadius: 999,
              border: `2px solid rgba(212,175,55,${0.55 + 0.45 * readGlow})`,
              background: 'rgba(11,11,15,0.75)',
              boxShadow: `0 0 ${20 + 40 * readGlow}px rgba(212,175,55,${0.25 + 0.4 * readGlow})`,
              display: 'flex',
              direction: 'ltr',
            }}
          >
            {time.split('').map((ch, i) => (
              <span
                key={i}
                style={{
                  width: ch === ':' ? 22 : 40,
                  textAlign: 'center',
                  fontFamily: SERIF,
                  fontWeight: 700,
                  fontSize: 56,
                  color: '#FFE08A',
                  textShadow: '0 0 14px rgba(255,214,102,0.7)',
                }}
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
        <div style={{opacity: traderA, transform: `translateY(${(1 - traderA) * 40}px)`}}>
          <WaitingTrader t={t} />
        </div>
        {/* on-screen title */}
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            top: 196,
            left: 60,
            right: 60,
            textAlign: 'center',
            fontFamily: AR,
            fontWeight: 800,
            fontSize: 80,
            lineHeight: 1.3,
            opacity: titleA,
            transform: `translateY(${(1 - titleA) * 24}px)`,
            backgroundImage: GOLD_GRAD,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.8))',
          }}
        >
          عام جديد على الأبواب...
        </div>
        {/* countdown numerals */}
        {CUE.countdown.map((c, i) => {
          const end = i < 4 ? CUE.countdown[i + 1] : CUE.zero;
          if (t < c - 0.02 || t > end + 0.05) return null;
          const inK = pop(t, c, 0.32, 1.2);
          const exitK = prog(t, end - 0.22, end + 0.04);
          const scale = (1.5 - 0.5 * inK) * (1 - 0.25 * exitK);
          const op = clamp01((t - c) / 0.08) * (1 - exitK);
          const glow = 1 - clamp01((t - c) / 0.7);
          const ring = clamp01((t - c) / 0.6);
          return (
            <React.Fragment key={c}>
              <div
                style={{
                  position: 'absolute',
                  left: 540 - 300,
                  top: 720 - 300,
                  width: 600,
                  height: 600,
                  borderRadius: '50%',
                  border: `${10 * (1 - ring)}px solid rgba(242,217,130,${0.7 * (1 - ring)})`,
                  transform: `scale(${0.4 + ring * 1.1})`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 720 - 380,
                  height: 760,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: SERIF,
                  fontWeight: 900,
                  fontSize: 640,
                  lineHeight: 1,
                  opacity: op,
                  transform: `scale(${scale})`,
                  filter: `drop-shadow(0 0 ${30 + 60 * glow}px rgba(255,210,90,${0.45 + 0.4 * glow})) drop-shadow(0 20px 30px rgba(0,0,0,0.8))`,
                }}
              >
                <span style={{backgroundImage: GOLD_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingTop: 40}}>
                  {5 - i}
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.65) 100%)',
        }}
      />
      {flash > 0 ? <AbsoluteFill style={{background: `rgba(255,240,200,${flash})`}} /> : null}
    </AbsoluteFill>
  );
};
