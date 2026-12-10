import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {driftCam, NightBackdrop, pop} from '../components/Kit';
import {COLORS, EASE, FONT, GOLD_GRADIENT} from '../theme';
import {beat, ramp, sec, scene} from '../timing';

const ID = 'reports';
const DAYS = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const FLIP_EVERY = 7;

// ---------------------------------------------------------------- flip calendar
const Page: React.FC<{day: number; done?: boolean}> = ({day, done}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      borderRadius: 26,
      background: 'linear-gradient(180deg, #fbf7ea, #e3dbc5)',
      overflow: 'hidden',
      direction: 'rtl',
      fontFamily: FONT.family,
      textAlign: 'center',
      boxShadow: 'inset 0 -6px 0 rgba(0,0,0,0.08)',
    }}
  >
    <div style={{height: 78, background: GOLD_GRADIENT, color: COLORS.ink, fontWeight: FONT.black, fontSize: 38, lineHeight: '78px'}}>
      {DAYS[day % 7]}
    </div>
    <div style={{fontWeight: FONT.black, fontSize: 170, lineHeight: '230px', color: COLORS.ink, direction: 'ltr'}}>{day + 1}</div>
    {done ? (
      <svg width={120} height={120} viewBox="0 0 120 120" style={{position: 'absolute', right: 18, bottom: 14}}>
        <circle cx={60} cy={60} r={50} fill="none" stroke={COLORS.green} strokeWidth={8} />
        <path d="M 36 62 L 54 80 L 86 42" stroke={COLORS.green} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ) : null}
  </div>
);

const Calendar: React.FC<{t: number}> = ({t}) => {
  const start = beat(ID, 'calendarFlip');
  const raw = Math.max(0, (t - start) / FLIP_EVERY);
  const day = Math.min(6, Math.floor(raw));
  const flipK = day >= 6 ? 1 : raw - Math.floor(raw);
  const enter = pop(t, 0, {damping: 15, stiffness: 140});
  const doneP = pop(t, start + 6 * FLIP_EVERY + 4, {damping: 9, stiffness: 200});
  return (
    <div
      style={{
        position: 'absolute',
        left: 80,
        top: 250,
        width: 360,
        height: 330,
        transform: `translateY(${(1 - enter) * -500}px) rotate(-6deg)`,
        perspective: 900,
        filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))',
      }}
    >
      {/* page underneath (next day) */}
      <Page day={Math.min(6, day + 1)} done={day + 1 >= 6 && doneP > 0} />
      {/* current page flipping up and over the binding */}
      {day < 6 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '50% 0%',
            transform: `rotateX(${ramp(flipK, 0.15, 1, [0, 175], EASE.in)}deg)`,
            backfaceVisibility: 'hidden',
            filter: `brightness(${1 - ramp(flipK, 0.15, 1) * 0.5})`,
          }}
        >
          <Page day={day} />
        </div>
      ) : (
        <div style={{position: 'absolute', inset: 0, transform: `scale(${1 + Math.sin(doneP * Math.PI) * 0.04})`}}>
          <Page day={6} done={doneP > 0} />
        </div>
      )}
      {/* binder rings */}
      {[70, 180, 290].map((x) => (
        <div key={x} style={{position: 'absolute', left: x - 12, top: -22, width: 24, height: 48, borderRadius: 12, border: `5px solid ${COLORS.goldLight}`, background: COLORS.night1}} />
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- weekly report
const Report: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'reportIn');
  const p = pop(t, at, {damping: 15, stiffness: 120});
  const lineK = ramp(t, at + 10, at + 40, [0, 1], EASE.inOut);
  return (
    <div
      style={{
        position: 'absolute',
        left: 440,
        top: 430,
        width: 560,
        height: 760,
        borderRadius: 24,
        background: 'linear-gradient(170deg, #fbf7ea, #ddd4bd)',
        boxShadow: '0 40px 80px rgba(0,0,0,0.65), 0 0 60px rgba(212,175,55,0.2)',
        transform: `translateX(${(1 - p) * 800}px) rotate(${4 - (1 - p) * 20}deg)`,
        direction: 'rtl',
        fontFamily: FONT.family,
        overflow: 'hidden',
      }}
    >
      <div style={{height: 120, background: `linear-gradient(135deg, ${COLORS.navy}, ${COLORS.night1})`, display: 'flex', alignItems: 'center', padding: '0 34px', gap: 18}}>
        <div style={{width: 60, height: 60, borderRadius: 30, background: GOLD_GRADIENT}} />
        <div style={{fontWeight: FONT.black, fontSize: 46, backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent'}}>تقرير أسبوعي</div>
      </div>
      <div style={{padding: '30px 34px'}}>
        <svg width={492} height={200} viewBox="0 0 492 200">
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={0} x2={492} y1={30 + k * 50} y2={30 + k * 50} stroke="#b9b09a" strokeDasharray="6 8" />
          ))}
          <polyline
            points="0,170 60,150 120,158 180,118 240,126 300,84 360,92 420,50 492,24"
            fill="none"
            stroke={COLORS.goldDeep}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - lineK}
          />
        </svg>
        {[0, 1, 2].map((k) => {
          const c = pop(t, at + 30 + k * 8, {damping: 10, stiffness: 220});
          return (
            <div key={k} style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 26}}>
              <div style={{width: 46, height: 46, borderRadius: 23, background: GOLD_GRADIENT, transform: `scale(${c})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <svg width={28} height={28} viewBox="0 0 28 28">
                  <path d="M 6 15 L 12 21 L 23 8" stroke={COLORS.ink} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div style={{flex: 1}}>
                <div style={{height: 14, borderRadius: 7, background: '#7d7562', width: `${[78, 64, 70][k]}%`, marginBottom: 10}} />
                <div style={{height: 10, borderRadius: 5, background: '#b9b09a', width: `${[52, 60, 44][k]}%`}} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 3D gold bars (no figures)
const Bars: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'barsRise');
  const heights = [150, 210, 190, 280, 340];
  const baseY = 1340;
  const w = 62;
  const gap = 26;
  const x0 = 110;
  const d = 18; // depth offset for the 3D look
  const arrowK = ramp(t, at + 26, at + 44, [0, 1], EASE.out);
  const tops = heights.map((h, i) => {
    const k = pop(t, at + i * 5, {damping: 11, stiffness: 120});
    return {x: x0 + i * (w + gap), h: h * k};
  });
  return (
    <Svg>
      <defs>
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={COLORS.goldDeep} />
          <stop offset="0.45" stopColor={COLORS.goldLight} />
          <stop offset="1" stopColor={COLORS.gold} />
        </linearGradient>
      </defs>
      <ellipse cx={330} cy={baseY + 20} rx={300} ry={36} fill={COLORS.gold} opacity={0.18} />
      <rect x={80} y={baseY} width={470} height={14} rx={7} fill="#1c2847" stroke={COLORS.goldDeep} strokeWidth={2} />
      {tops.map((b, i) => (
        <g key={i}>
          <polygon points={`${b.x + w},${baseY - b.h} ${b.x + w + d},${baseY - b.h - d} ${b.x + w + d},${baseY - d} ${b.x + w},${baseY}`} fill={COLORS.goldShadow} />
          <polygon points={`${b.x},${baseY - b.h} ${b.x + d},${baseY - b.h - d} ${b.x + w + d},${baseY - b.h - d} ${b.x + w},${baseY - b.h}`} fill={COLORS.goldPale} />
          <rect x={b.x} y={baseY - b.h} width={w} height={b.h} fill={`url(#${ID}-bar)`} />
        </g>
      ))}
      {arrowK > 0 ? (
        <g opacity={arrowK}>
          <polyline
            points={tops.map((b) => `${b.x + w / 2},${baseY - b.h - 60}`).join(' ')}
            fill="none"
            stroke={COLORS.white}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - arrowK}
          />
          <polygon
            points={(() => {
              const b = tops[tops.length - 1];
              const x = b.x + w / 2;
              const y = baseY - b.h - 60;
              return `${x + 26},${y - 22} ${x - 8},${y - 18} ${x + 16},${y + 8}`;
            })()}
            fill={COLORS.white}
            opacity={arrowK >= 0.95 ? 1 : 0}
          />
        </g>
      ) : null}
    </Svg>
  );
};

export const Scene05Reports: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  return (
    <AbsoluteFill>
      <Stage cam={driftCam(t, dur, {from: 1.0, to: 1.1, fy: 820, seed: 6})}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} horizon={1300} />
        </Layer>
        <Layer depth={0.2}>
          <LightRays x={900} y={-60} angle={115} spread={40} length={1600} count={7} opacity={0.2} seed={`${ID}-rays`} />
          <Glow x={700} y={760} r={560} color={COLORS.gold} opacity={0.25} />
        </Layer>
        <Layer depth={0.4}>
          <Calendar t={t} />
        </Layer>
        <Layer depth={0.6}>
          <Report t={t} />
        </Layer>
        <Layer depth={0.85}>
          <Bars t={t} />
        </Layer>
        <Layer depth={1.1}>
          <Dust seed={`${ID}-dust`} count={40} />
        </Layer>
      </Stage>
    </AbsoluteFill>
  );
};
