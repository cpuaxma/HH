import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {driftCam, GlassRect, NightBackdrop, pop} from '../components/Kit';
import {COLORS, EASE, FONT} from '../theme';
import {beat, ramp, sec, scene, wobble} from '../timing';

const ID = 'news';

// ---------------------------------------------------------------- live chart that reacts to the news
const LiveChart: React.FC<{t: number}> = ({t}) => {
  const react = beat(ID, 'chartReact');
  const n = 60;
  const x0 = 120;
  const x1 = 960;
  const pts: [number, number][] = [];
  const head = Math.min(n - 1, 18 + t * 0.45);
  for (let i = 0; i <= head; i++) {
    const tt = i / 0.45 - 40; // frame at which this point was "printed"
    const jump = ramp(tt, react - 2, react + 12, [0, 1], EASE.out);
    const y = 560 - Math.sin(i * 0.7) * 10 - random(`nc${i}`) * 18 - jump * 230 - Math.max(0, tt - react) * 0.8;
    pts.push([x0 + (i / (n - 1)) * (x1 - x0), y]);
  }
  const last = pts[pts.length - 1];
  const ring = ramp(t, react, react + 22);
  const line = pts.map((p) => p.join(',')).join(' ');
  return (
    <Svg>
      <defs>
        <linearGradient id={`${ID}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={COLORS.gold} stopOpacity={0.4} />
          <stop offset="1" stopColor={COLORS.gold} stopOpacity={0} />
        </linearGradient>
      </defs>
      <GlassRect x={80} y={240} w={920} h={420} uid={`${ID}-chart`} />
      <circle cx={950} cy={282} r={11} fill={COLORS.red} opacity={0.5 + 0.5 * Math.sin(t / 3)} />
      <circle cx={950} cy={282} r={22} fill={COLORS.red} opacity={0.2 * (0.5 + 0.5 * Math.sin(t / 3))} />
      {[1, 2, 3, 4].map((k) => (
        <line key={k} x1={110} x2={970} y1={270 + k * 72} y2={270 + k * 72} stroke="#fff" strokeOpacity={0.06} />
      ))}
      <polygon points={`${line} ${last[0]},630 ${x0},630`} fill={`url(#${ID}-area)`} />
      <polyline points={line} fill="none" stroke={COLORS.goldLight} strokeWidth={5} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={9} fill={COLORS.goldPale} />
      {ring > 0 && ring < 1 ? (
        <>
          <circle cx={last[0]} cy={last[1]} r={20 + ring * 120} fill="none" stroke={COLORS.goldPale} strokeWidth={6 * (1 - ring)} opacity={1 - ring} />
          <circle cx={last[0]} cy={last[1]} r={10 + ring * 70} fill="none" stroke={COLORS.gold} strokeWidth={4 * (1 - ring)} opacity={1 - ring} />
        </>
      ) : null}
    </Svg>
  );
};

// ---------------------------------------------------------------- breaking banner
const Banner: React.FC<{t: number}> = ({t}) => {
  const p = pop(t, 0, {damping: 16, stiffness: 150});
  return (
    <div
      style={{
        position: 'absolute',
        left: -40,
        right: -40,
        top: 148,
        height: 70,
        background: `linear-gradient(90deg, ${COLORS.redDeep}, ${COLORS.red} 60%, ${COLORS.redDeep})`,
        transform: `translateX(${(1 - p) * -1200}px) skewY(-2deg)`,
        boxShadow: '0 0 40px rgba(240,69,75,0.55)',
        overflow: 'hidden',
        direction: 'rtl',
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 0,
          bottom: 0,
          padding: '0 30px',
          background: COLORS.white,
          color: COLORS.redDeep,
          fontFamily: FONT.family,
          fontWeight: FONT.black,
          fontSize: 42,
          display: 'flex',
          alignItems: 'center',
          zIndex: 2,
        }}
      >
        عاجل
      </div>
      {new Array(14).fill(0).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: 26,
            height: 18,
            borderRadius: 9,
            background: 'rgba(255,255,255,0.75)',
            width: 80 + random(`bn${i}`) * 140,
            left: ((i * 190 + t * 9) % 2660) - 400,
          }}
        />
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- spinning newspapers
const PAPERS = [
  {x: 330, y: 930, rot: -9, at: 0},
  {x: 740, y: 1010, rot: 8, at: 11},
  {x: 520, y: 1140, rot: -3, at: 22},
];

const Newspaper: React.FC<{seed: number}> = ({seed}) => (
  <div
    style={{
      width: 440,
      height: 320,
      background: 'linear-gradient(160deg, #f3eedf, #d9d1bc)',
      borderRadius: 6,
      boxShadow: '0 30px 60px rgba(0,0,0,0.6)',
      padding: '16px 22px',
      direction: 'rtl',
      fontFamily: FONT.family,
      boxSizing: 'border-box',
    }}
  >
    <div style={{height: 8, background: COLORS.ink, marginBottom: 6}} />
    <div style={{fontWeight: FONT.black, fontSize: 64, lineHeight: 1.1, color: COLORS.ink, textAlign: 'center'}}>عاجل</div>
    <div style={{height: 3, background: COLORS.ink, margin: '6px 0 12px'}} />
    <div style={{display: 'flex', gap: 14}}>
      <div style={{width: 150, height: 120, background: '#1a2238', borderRadius: 4, position: 'relative', overflow: 'hidden'}}>
        <svg width={150} height={120}>
          <polyline points={seed % 2 ? '10,100 40,80 70,88 100,40 140,20' : '10,30 40,50 70,40 100,85 140,100'} fill="none" stroke={COLORS.goldLight} strokeWidth={5} />
        </svg>
      </div>
      <div style={{flex: 1}}>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <div key={k} style={{height: 10, borderRadius: 5, background: '#8d8572', marginBottom: 10, width: `${70 + random(`np${seed}${k}`) * 30}%`}} />
        ))}
      </div>
    </div>
  </div>
);

const Papers: React.FC<{t: number}> = ({t}) => {
  const start = beat(ID, 'papersIn');
  return (
    <>
      {PAPERS.map((p, i) => {
        const at = start + p.at;
        const k = ramp(t, at, at + 16, [0, 1], EASE.out);
        if (t < at) return null;
        const land = Math.sin(ramp(t, at + 14, at + 22) * Math.PI) * 0.04;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x - 220,
              top: p.y - 160,
              transform: `rotate(${p.rot + (1 - k) * 720}deg) scale(${0.05 + k * 0.95 + land})`,
              filter: k < 1 ? `blur(${(1 - k) * 6}px)` : undefined,
            }}
          >
            <Newspaper seed={i} />
          </div>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- alert pop-ups
const ALERTS = [
  {y: 640, fromRight: true, at: 0},
  {y: 770, fromRight: false, at: 9},
  {y: 1240, fromRight: true, at: 22},
  {y: 330, fromRight: false, at: 44},
];

const Bell: React.FC<{swing: number}> = ({swing}) => (
  <svg width={64} height={64} viewBox="-32 -32 64 64">
    <circle r={30} fill={COLORS.gold} />
    <g transform={`rotate(${swing})`} fill={COLORS.ink}>
      <path d="M -13 8 Q -13 -14 0 -15 Q 13 -14 13 8 L 17 12 L -17 12 Z" />
      <circle cy={16} r={4} />
      <rect x={-2} y={-20} width={4} height={6} rx={2} />
    </g>
  </svg>
);

const Alerts: React.FC<{t: number}> = ({t}) => {
  const start = beat(ID, 'alertsIn');
  return (
    <>
      {ALERTS.map((a, i) => {
        const at = start + a.at;
        const p = pop(t, at, {damping: 13, stiffness: 190});
        if (t < at) return null;
        const swing = Math.sin((t - at) * 1.3) * 22 * Math.exp(-(t - at) / 14);
        const w = 520;
        const x = a.fromRight ? 1080 - w - 40 + (1 - p) * 700 : 40 - (1 - p) * 700;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: a.y,
              width: w,
              height: 104,
              borderRadius: 26,
              background: 'linear-gradient(180deg, rgba(31,44,79,0.96), rgba(14,20,40,0.96))',
              border: `2px solid rgba(246,220,133,0.55)`,
              boxShadow: '0 20px 40px rgba(0,0,0,0.55), 0 0 30px rgba(212,175,55,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '0 20px',
              direction: 'rtl',
              fontFamily: FONT.family,
            }}
          >
            <Bell swing={swing} />
            <div style={{flex: 1}}>
              <div style={{display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8}}>
                <div style={{padding: '0 14px', borderRadius: 10, background: COLORS.red, color: '#fff', fontWeight: FONT.black, fontSize: 24, lineHeight: 1.5}}>عاجل</div>
                <div style={{height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.7)', width: 170}} />
              </div>
              <div style={{height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.3)', width: '85%'}} />
            </div>
          </div>
        );
      })}
    </>
  );
};

export const Scene04News: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  const start = beat(ID, 'papersIn');
  const impact = PAPERS.reduce((acc, p) => {
    const d = t - (start + p.at + 15);
    return acc + (d >= 0 ? Math.exp(-d / 5) * 8 : 0);
  }, 0);
  const react = beat(ID, 'chartReact');
  const reactPunch = t >= react ? Math.exp(-(t - react) / 9) * 0.05 : 0;
  const cam = driftCam(t, dur, {from: 1.02, to: 1.1, fy: 800, seed: 4});
  return (
    <AbsoluteFill>
      <Stage cam={{...cam, zoom: (cam.zoom ?? 1) + reactPunch, x: (cam.x ?? 0) + wobble(t * 2, 9) * impact, y: (cam.y ?? 0) + wobble(t * 2.2, 8) * impact}}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} horizon={1280} tint={COLORS.red} />
          <Glow x={540} y={1300} r={700} color={COLORS.gold} opacity={0.2} squash={0.4} />
        </Layer>
        <Layer depth={0.25}>
          <LiveChart t={t} />
          <LightRays x={540} y={-100} angle={90} spread={60} length={1500} count={8} opacity={0.14} seed={`${ID}-rays`} />
        </Layer>
        <Layer depth={0.4}>
          <Banner t={t} />
        </Layer>
        <Layer depth={0.6}>
          <Papers t={t} />
        </Layer>
        <Layer depth={0.9}>
          <Alerts t={t} />
          <Dust seed={`${ID}-dust`} count={40} speed={1.4} />
        </Layer>
      </Stage>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 30%, ${COLORS.goldPale}, transparent 60%)`,
          opacity: t >= react ? Math.exp(-(t - react) / 5) * 0.45 : 0,
          mixBlendMode: 'screen',
        }}
      />
    </AbsoluteFill>
  );
};

