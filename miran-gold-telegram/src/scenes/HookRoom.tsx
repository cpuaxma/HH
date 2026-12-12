import React from 'react';
import {AbsoluteFill, random, spring} from 'remotion';
import {Glow, Dust, LightRays} from '../components/Atmosphere';
import {Layer, Svg} from '../components/Camera';
import {COLORS, EASE, FONT} from '../theme';
import {beat, FPS, ramp, wobble} from '../timing';

/**
 * The trader's night office: six red screens, desk, lamp, coffee, flying papers and a
 * wall clock. Everything is driven by `t` (frames of "chaos time"), so scene 2 can keep
 * the same room and simply stop the clock (freeze) and switch the screens off.
 */
export type HookRoomProps = {
  t: number;
  screensOff?: number; // 0..1, screens shut down one by one
  freeze?: number; // 0..1, cold frozen tint after the snap
  dark?: number; // 0..1, room light fades out
  uid?: string;
};

const SCREEN_W = 310;
const SCREEN_H = 195;
const COLS = [40, 385, 730];
const ROWS = [330, 560];
const SCREENS = ROWS.flatMap((y, r) => COLS.map((x, c) => ({x, y, i: r * 3 + c})));
const SKEW = [5, 0, -5];

// ---------------------------------------------------------------- back wall + window
const Skyline: React.FC<{uid: string}> = ({uid}) => {
  const buildings: React.ReactNode[] = [];
  let x = 10;
  let b = 0;
  while (x < 1070) {
    const w = 55 + random(`${uid}bw${b}`) * 85;
    const h = 120 + random(`${uid}bh${b}`) * 260;
    const top = 930 - h;
    const wins: React.ReactNode[] = [];
    for (let wy = top + 14; wy < 920; wy += 22) {
      for (let wx = x + 9; wx < x + w - 12; wx += 16) {
        const r = random(`${uid}w${b}-${wx}-${wy}`);
        if (r > 0.72) {
          wins.push(
            <rect
              key={`${wx}-${wy}`}
              x={wx}
              y={wy}
              width={7}
              height={10}
              fill={r > 0.93 ? '#9DB8FF' : COLORS.goldLight}
              opacity={0.25 + r * 0.45}
            />,
          );
        }
      }
    }
    buildings.push(
      <g key={b}>
        <rect x={x} y={top} width={w} height={h + 20} fill={b % 2 ? '#070c1a' : '#09101f'} />
        {wins}
      </g>,
    );
    x += w + 4 + random(`${uid}gap${b}`) * 14;
    b++;
  }
  return <>{buildings}</>;
};

const BackWall: React.FC<{uid: string}> = ({uid}) => (
  <Svg>
    <defs>
      <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#080d1b" />
        <stop offset="1" stopColor="#05070e" />
      </linearGradient>
      <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a1431" />
        <stop offset="0.75" stopColor="#16264b" />
        <stop offset="1" stopColor="#2a2a48" />
      </linearGradient>
      <radialGradient id={`${uid}-moon`}>
        <stop offset="0" stopColor="#E8EEFF" stopOpacity="0.9" />
        <stop offset="0.12" stopColor="#B9C8F0" stopOpacity="0.5" />
        <stop offset="1" stopColor="#B9C8F0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x={-300} y={-400} width={1680} height={2720} fill={`url(#${uid}-wall)`} />
    {/* window */}
    <rect x={20} y={265} width={1040} height={680} fill={`url(#${uid}-sky)`} />
    <circle cx={850} cy={380} r={260} fill={`url(#${uid}-moon)`} />
    <circle cx={850} cy={380} r={26} fill="#EEF2FF" opacity={0.85} />
    {new Array(28).fill(0).map((_, i) => (
      <circle
        key={i}
        cx={30 + random(`${uid}sx${i}`) * 1020}
        cy={275 + random(`${uid}sy${i}`) * 300}
        r={1 + random(`${uid}sr${i}`) * 1.6}
        fill="#fff"
        opacity={0.3 + random(`${uid}so${i}`) * 0.5}
      />
    ))}
    <Skyline uid={uid} />
    {/* frame + mullions */}
    <rect x={20} y={265} width={1040} height={680} fill="none" stroke="#0b1120" strokeWidth={26} />
    <rect x={358} y={265} width={18} height={680} fill="#0b1120" />
    <rect x={704} y={265} width={18} height={680} fill="#0b1120" />
    <rect x={20} y={600} width={1040} height={12} fill="#0b1120" />
    {/* wall panels above the window */}
    <rect x={-300} y={0} width={1680} height={252} fill="#070b17" />
    <rect x={-300} y={248} width={1680} height={6} fill="#141c31" />
  </Svg>
);

// ---------------------------------------------------------------- clock
const Clock: React.FC<{t: number; uid: string}> = ({t, uid}) => {
  const f0 = beat('hook', 'clockFrenzy');
  const extra = Math.max(0, t - f0);
  const minute = 8 * t + extra * extra * 0.75;
  const speed = 8 + 1.5 * extra;
  const hour = minute / 6;
  const rattle = extra > 0 ? wobble(t * 2.3, 4) * Math.min(6, extra * 0.3) : 0;
  const cx = 540;
  const cy = 128;
  const hand = (angle: number, len: number, w: number, color: string, op = 1, key?: string | number) => (
    <line
      key={key}
      x1={cx}
      y1={cy}
      x2={cx + Math.sin((angle * Math.PI) / 180) * len}
      y2={cy - Math.cos((angle * Math.PI) / 180) * len}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      opacity={op}
    />
  );
  return (
    <Svg>
      <defs>
        <radialGradient id={`${uid}-face`}>
          <stop offset="0" stopColor="#1a2440" />
          <stop offset="1" stopColor="#0b1122" />
        </radialGradient>
      </defs>
      <g transform={`rotate(${rattle} ${cx} ${cy - 70})`}>
        <circle cx={cx} cy={cy} r={92} fill={COLORS.gold} opacity={0.12} />
        <circle cx={cx} cy={cy} r={80} fill={`url(#${uid}-face)`} stroke={COLORS.gold} strokeWidth={7} />
        <circle cx={cx} cy={cy} r={70} fill="none" stroke={COLORS.goldDeep} strokeWidth={1.5} />
        {new Array(12).fill(0).map((_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const r1 = i % 3 === 0 ? 54 : 60;
          return (
            <line
              key={i}
              x1={cx + Math.sin(a) * r1}
              y1={cy - Math.cos(a) * r1}
              x2={cx + Math.sin(a) * 66}
              y2={cy - Math.cos(a) * 66}
              stroke={COLORS.goldLight}
              strokeWidth={i % 3 === 0 ? 5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
        {/* fake motion blur: ghost hands trailing behind */}
        {[4, 3, 2, 1].map((k) => hand(minute - k * speed * 0.22, 58, 5, COLORS.white, 0.1 * (5 - k), `g${k}`))}
        {hand(hour, 38, 8, COLORS.goldLight)}
        {hand(minute, 58, 5, COLORS.white)}
        <circle cx={cx} cy={cy} r={7} fill={COLORS.gold} />
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------- monitors
const series = (i: number) => {
  // a falling price path, 15 candles, in 0..1 (0 = top of the screen)
  const out: {o: number; c: number; h: number; l: number}[] = [];
  let p = 0.18 + random(`ser${i}`) * 0.1;
  for (let k = 0; k < 15; k++) {
    const drop = 0.035 + random(`d${i}-${k}`) * 0.06;
    const up = random(`u${i}-${k}`) > 0.8;
    const o = p;
    const c = up ? p - drop * 0.5 : p + drop;
    out.push({o, c, h: Math.min(o, c) - 0.02 - random(`h${i}-${k}`) * 0.03, l: Math.max(o, c) + 0.02 + random(`l${i}-${k}`) * 0.03});
    p = c;
  }
  const max = Math.max(...out.map((x) => x.l));
  return out.map((x) => ({o: x.o / max, c: x.c / max, h: x.h / max, l: x.l / max}));
};
const SERIES = SCREENS.map((s) => series(s.i));

const Screen: React.FC<{x: number; y: number; i: number; t: number; off: number; uid: string}> = ({
  x,
  y,
  i,
  t,
  off,
  uid,
}) => {
  const data = SERIES[i];
  const padT = 30;
  const padB = 14;
  const innerH = SCREEN_H - padT - padB;
  const shown = Math.min(data.length, 4 + Math.floor((t + i * 7) / 6));
  const step = (SCREEN_W - 30) / data.length;
  const alertT = beat('hook', 'alertsStart') + i * 11;
  const alertPop = spring({frame: t - alertT, fps: FPS, config: {damping: 9, stiffness: 220}});
  const blink = Math.floor((t + i * 3) / 5) % 2 === 0 ? 1 : 0.35;
  const flick = random(`fl${i}-${Math.floor(t / 2)}`) > 0.86 ? 0.18 : 0;
  const pct = (1 + random(`pc${i}-${Math.floor(t / 4)}`) * 8.9).toFixed(2);
  // CRT shut-down: collapse to a line, then to a dot
  const collapseY = 1 - ramp(off, 0, 0.55, [0, 1], EASE.in) * 0.985;
  const collapseX = 1 - ramp(off, 0.55, 0.9, [0, 1], EASE.in) * 0.99;
  const lineGlow = off > 0 && off < 1 ? Math.sin(off * Math.PI) : 0;
  const clip = `${uid}-clip${i}`;
  const cx = x + SCREEN_W / 2;
  const cy = y + SCREEN_H / 2;
  const linePts = data
    .slice(0, shown)
    .map((d, k) => `${x + 15 + k * step + step / 2},${y + padT + d.c * innerH}`)
    .join(' ');
  return (
    <g transform={`skewY(${SKEW[i % 3]})`} style={{transformBox: 'fill-box', transformOrigin: 'center'}}>
      <rect x={x - 9} y={y - 9} width={SCREEN_W + 18} height={SCREEN_H + 18} rx={12} fill="#090c13" stroke="#283250" strokeWidth={2} />
      <clipPath id={clip}>
        <rect x={x} y={y} width={SCREEN_W} height={SCREEN_H} rx={4} />
      </clipPath>
      <rect x={x} y={y} width={SCREEN_W} height={SCREEN_H} rx={4} fill="#030407" />
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${cx} ${cy}) scale(${collapseX} ${collapseY}) translate(${-cx} ${-cy})`} opacity={off >= 0.98 ? 0 : 1}>
          <rect x={x} y={y} width={SCREEN_W} height={SCREEN_H} fill={`url(#${uid}-scr)`} />
          {[1, 2, 3, 4].map((k) => (
            <line key={k} x1={x} x2={x + SCREEN_W} y1={y + padT + (innerH / 5) * k} y2={y + padT + (innerH / 5) * k} stroke="#ff5060" strokeOpacity={0.09} />
          ))}
          {/* header bar */}
          <rect x={x} y={y} width={SCREEN_W} height={22} fill="#160307" />
          <rect x={x + 10} y={y + 8} width={40} height={6} rx={3} fill="#5a2a30" />
          <rect x={x + 58} y={y + 8} width={26} height={6} rx={3} fill="#5a2a30" />
          <text
            x={x + SCREEN_W - 12}
            y={y + 17}
            textAnchor="end"
            fill={COLORS.red}
            fontFamily={FONT.family}
            fontWeight={800}
            fontSize={16}
            direction="ltr"
          >
            {`▼ -${pct}%`}
          </text>
          {/* candles */}
          {data.slice(0, shown).map((d, k) => {
            const cxk = x + 15 + k * step + step / 2;
            const up = d.c < d.o;
            const col = up ? COLORS.green : COLORS.red;
            const top = y + padT + Math.min(d.o, d.c) * innerH;
            const hgt = Math.max(3, Math.abs(d.c - d.o) * innerH);
            const fresh = k === shown - 1 ? 0.6 + 0.4 * Math.sin(t * 0.9) : 1;
            return (
              <g key={k} opacity={fresh}>
                <line x1={cxk} x2={cxk} y1={y + padT + d.h * innerH} y2={y + padT + d.l * innerH} stroke={col} strokeWidth={2} />
                <rect x={cxk - step * 0.32} y={top} width={step * 0.64} height={hgt} fill={col} rx={1.5} />
              </g>
            );
          })}
          <polyline points={linePts} fill="none" stroke="#ff8a8f" strokeWidth={2.5} opacity={0.7} />
          {/* alert badge */}
          <g
            transform={`translate(${x + SCREEN_W - 46} ${y + 62}) scale(${Math.max(0, alertPop)})`}
            opacity={(t >= alertT ? 1 : 0) * blink}
          >
            <polygon points="0,-24 24,18 -24,18" fill={COLORS.red} stroke="#ffd0d2" strokeWidth={2} strokeLinejoin="round" />
            <rect x={-3} y={-10} width={6} height={16} rx={2} fill="#fff" />
            <circle cx={0} cy={12} r={3.4} fill="#fff" />
          </g>
          {/* glare + flicker */}
          <polygon points={`${x},${y} ${x + 120},${y} ${x + 40},${y + SCREEN_H} ${x - 80},${y + SCREEN_H}`} fill="#fff" opacity={0.045} />
          <rect x={x} y={y} width={SCREEN_W} height={SCREEN_H} fill="#ffdada" opacity={flick} />
        </g>
        {/* the bright line of a CRT switching off */}
        <rect x={cx - (SCREEN_W / 2) * collapseX} y={cy - 2} width={SCREEN_W * collapseX} height={4} fill="#fff" opacity={lineGlow * 0.9} />
      </g>
    </g>
  );
};

const Monitors: React.FC<{t: number; screensOff: number; uid: string}> = ({t, screensOff, uid}) => {
  const pulse = 0.65 + 0.35 * Math.sin(t / 3.2);
  const lit = 1 - screensOff;
  return (
    <>
      <Glow x={540} y={590} r={640} color={COLORS.redGlow} opacity={0.42 * pulse * lit} squash={0.75} />
      <Svg style={{filter: lit > 0.05 ? `drop-shadow(0 0 ${14 * lit}px rgba(255,59,66,${0.55 * lit}))` : undefined}}>
        <defs>
          <linearGradient id={`${uid}-scr`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a070c" />
            <stop offset="1" stopColor="#0e0205" />
          </linearGradient>
        </defs>
        {/* stands */}
        {COLS.map((cx) => (
          <rect key={cx} x={cx + SCREEN_W / 2 - 8} y={760} width={16} height={250} fill="#0a0e17" />
        ))}
        <rect x={60} y={995} width={960} height={10} rx={5} fill="#0a0e17" />
        {SCREENS.map((s) => {
          const order = [1, 4, 0, 5, 2, 3].indexOf(s.i);
          const off = ramp(screensOff, order * 0.1, order * 0.1 + 0.42);
          return <Screen key={s.i} {...s} t={t} off={off} uid={uid} />;
        })}
      </Svg>
    </>
  );
};

// ---------------------------------------------------------------- alert toasts
const TOASTS = [
  {x: 92, y: 262, at: 0.15, pct: '-4.81%'},
  {x: 690, y: 468, at: 0.75, pct: '-7.20%'},
  {x: 60, y: 720, at: 1.45, pct: '-2.95%'},
  {x: 720, y: 236, at: 2.15, pct: '-9.64%'},
  {x: 400, y: 806, at: 2.7, pct: '-5.13%'},
];

const Toasts: React.FC<{t: number; dim: number}> = ({t, dim}) => (
  <Svg style={{opacity: 1 - dim}}>
    {TOASTS.map((o, i) => {
      const at = beat('hook', 'alertsStart') + Math.round(o.at * FPS);
      const pop = spring({frame: t - at, fps: FPS, config: {damping: 10, stiffness: 200}});
      if (t < at) return null;
      const shake = Math.sin((t - at) * 2.2) * 4 * Math.exp(-(t - at) / 10);
      const blink = Math.floor((t - at) / 6) % 2 === 0 ? 1 : 0.8;
      return (
        <g key={i} transform={`translate(${o.x + shake} ${o.y}) scale(${pop})`} opacity={blink}>
          <rect x={0} y={0} width={262} height={78} rx={20} fill="#7a1219" opacity={0.95} />
          <rect x={0} y={0} width={262} height={78} rx={20} fill="none" stroke="#ff7b80" strokeWidth={2.5} />
          <circle cx={42} cy={39} r={22} fill={COLORS.red} />
          <rect x={39} y={25} width={6} height={18} rx={2} fill="#fff" />
          <circle cx={42} cy={50} r={3.5} fill="#fff" />
          <polygon points="86,30 106,30 96,46" fill="#ffd0d2" />
          <text x={118} y={51} fill="#fff" fontFamily={FONT.family} fontWeight={900} fontSize={34} direction="ltr">
            {o.pct}
          </text>
        </g>
      );
    })}
  </Svg>
);

// ---------------------------------------------------------------- desk, lamp, coffee
const Desk: React.FC<{uid: string; dark: number}> = ({uid, dark}) => (
  <>
    <Svg>
      <defs>
        <linearGradient id={`${uid}-desk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1a22" />
          <stop offset="0.25" stopColor="#1a1d2a" />
          <stop offset="1" stopColor="#10141f" />
        </linearGradient>
        <linearGradient id={`${uid}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={COLORS.goldLight} stopOpacity={0.55} />
          <stop offset="1" stopColor={COLORS.gold} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141826" />
          <stop offset="0.5" stopColor="#0b0e18" />
          <stop offset="1" stopColor="#05070c" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={8} />
        </filter>
      </defs>
      <polygon points="-140,1000 1220,1000 1340,1232 -260,1232" fill={`url(#${uid}-desk)`} />
      <line x1={-140} y1={1001} x2={1220} y2={1001} stroke="#ff5a60" strokeOpacity={0.35 * (1 - dark)} strokeWidth={3} />
      {/* screen reflection on the desk */}
      <ellipse cx={540} cy={1040} rx={420} ry={34} fill="#ff3b42" opacity={0.16 * (1 - dark)} filter={`url(#${uid}-soft)`} />
      {/* floor */}
      <rect x={-400} y={1300} width={1880} height={1000} fill={`url(#${uid}-floor)`} />
      <ellipse cx={540} cy={1420} rx={620} ry={120} fill="#ff3b42" opacity={0.13 * (1 - dark)} filter={`url(#${uid}-soft)`} />
      <ellipse cx={230} cy={1360} rx={260} ry={60} fill={COLORS.gold} opacity={0.12 * (1 - dark)} filter={`url(#${uid}-soft)`} />
      <rect x={-260} y={1232} width={1600} height={90} fill="#07090f" />
      <line x1={-260} y1={1233} x2={1340} y2={1233} stroke={COLORS.gold} strokeWidth={3.5} opacity={0.9} />
      <line x1={-260} y1={1233} x2={1340} y2={1233} stroke={COLORS.goldLight} strokeWidth={10} opacity={0.35} filter={`url(#${uid}-soft)`} />
      {/* keyboard */}
      <polygon points="410,1070 670,1070 686,1112 394,1112" fill="#0b0e16" stroke="#262f45" strokeWidth={2} />
      {/* desk lamp (left) */}
      <polygon points="182,935 236,935 470,1200 40,1200" fill={`url(#${uid}-cone)`} opacity={0.5 * (1 - dark)} />
      <ellipse cx={130} cy={1112} rx={58} ry={14} fill="#0c0f17" stroke={COLORS.goldDeep} strokeWidth={2} />
      <polyline points="130,1108 100,980 196,918" fill="none" stroke="#151a27" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={100} cy={980} r={9} fill={COLORS.goldDeep} />
      <polygon points="168,892 250,912 238,946 176,930" fill="#141a28" stroke={COLORS.gold} strokeWidth={2.5} />
      <ellipse cx={208} cy={936} rx={30} ry={8} fill={COLORS.goldPale} opacity={0.95 * (1 - dark)} />
      {/* paper stack */}
      <polygon points="250,1105 370,1105 380,1150 240,1150" fill="#cfc8b6" />
      <polygon points="254,1098 374,1096 382,1140 246,1143" fill={COLORS.paper} />
    </Svg>
    <Glow x={208} y={940} r={190} color={COLORS.gold} opacity={0.55 * (1 - dark)} />
  </>
);

const Coffee: React.FC<{t: number; uid: string}> = ({t, uid}) => {
  const tip = beat('hook', 'coffeeTip');
  const pre = t > tip - 14 && t < tip ? Math.sin(t * 1.9) * 4 * ramp(t, tip - 14, tip) : 0;
  const fall = spring({frame: t - tip, fps: FPS, config: {damping: 9, stiffness: 120, mass: 0.8}});
  const angle = pre + fall * 96;
  const bx = 872;
  const by = 1160;
  const spill = ramp(t, tip + 6, tip + 26, [0, 1], EASE.out);
  const drops = new Array(9).fill(0).map((_, i) => {
    const t0 = tip + 6 + i * 1.2;
    const tau = t - t0;
    if (tau < 0 || tau > 26) return null;
    const vx = 5 + random(`cvx${i}`) * 7;
    const vy = -7 - random(`cvy${i}`) * 6;
    const dx = 940 + vx * tau;
    const dy = 1120 + vy * tau + 0.55 * tau * tau;
    if (dy > 1170) return null;
    return <circle key={i} cx={dx} cy={dy} r={4 + random(`cr${i}`) * 5} fill="#4a2810" />;
  });
  return (
    <Svg>
      <defs>
        <linearGradient id={`${uid}-mug`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bdb5a3" />
          <stop offset="0.45" stopColor="#f4efe2" />
          <stop offset="1" stopColor="#9a927f" />
        </linearGradient>
      </defs>
      {/* puddle */}
      <ellipse cx={980} cy={1170} rx={30 + spill * 150} ry={6 + spill * 22} fill="#3a1d0b" opacity={spill > 0 ? 0.95 : 0} />
      <ellipse cx={960} cy={1164} rx={10 + spill * 70} ry={3 + spill * 7} fill="#7a4a24" opacity={spill * 0.6} />
      <g transform={`rotate(${angle} ${bx + 32} ${by})`}>
        <ellipse cx={bx} cy={by} rx={34} ry={8} fill="#000" opacity={0.4 * (1 - fall)} />
        <path d={`M ${bx + 34} ${by - 62} q 34 4 26 30 q -6 20 -30 16`} fill="none" stroke="#d9d1bf" strokeWidth={9} />
        <path d={`M ${bx - 37} ${by - 84} L ${bx + 37} ${by - 84} L ${bx + 32} ${by} L ${bx - 32} ${by} Z`} fill={`url(#${uid}-mug)`} />
        <rect x={bx - 36} y={by - 70} width={72} height={9} fill={COLORS.gold} />
        <ellipse cx={bx} cy={by - 84} rx={37} ry={9} fill="#e6dfcd" />
        <ellipse cx={bx} cy={by - 83} rx={31} ry={6.5} fill="#3c1f0b" />
      </g>
      {drops}
    </Svg>
  );
};

// ---------------------------------------------------------------- trader (faceless, seen from behind)
const Trader: React.FC<{t: number; dark: number}> = ({t, dark}) => {
  const panic = 1 + ramp(t, 20, 60) * 0.6;
  const head = Math.sin(t / 2.6) * 5 * panic;
  const armL = Math.sin(t / 3.1) * 8 * panic;
  const armR = Math.sin(t / 2.8 + 1) * 8 * panic;
  const bob = Math.sin(t / 1.7) * 2.5 * panic;
  const rim = 1 - dark;
  const body = '#0f131d';
  return (
    <Svg
      style={{
        filter: `drop-shadow(0 0 5px rgba(255,80,86,${0.85 * rim})) drop-shadow(0 0 22px rgba(255,50,56,${0.45 * rim}))`,
      }}
    >
      <g transform={`translate(0 ${bob})`}>
        {/* torso */}
        <path d="M 372 1160 Q 370 1018 468 1000 L 612 1000 Q 710 1018 708 1160 L 700 1330 L 380 1330 Z" fill={body} />
        {/* arms, hands clutching the head */}
        <g transform={`rotate(${armL} 420 1025)`}>
          <polyline points="420,1025 330,895 482,872" fill="none" stroke={body} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={486} cy={872} r={26} fill={body} />
        </g>
        <g transform={`rotate(${armR} 660 1025)`}>
          <polyline points="660,1025 750,895 598,872" fill="none" stroke={body} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={594} cy={872} r={26} fill={body} />
        </g>
        {/* head */}
        <g transform={`rotate(${head} 540 990)`}>
          <rect x={514} y={950} width={52} height={60} rx={14} fill={body} />
          <ellipse cx={540} cy={910} rx={60} ry={70} fill={body} />
        </g>
      </g>
      {/* chair back */}
      <path d="M 398 1150 Q 398 1090 460 1086 L 620 1086 Q 682 1090 682 1150 L 672 1500 L 408 1500 Z" fill="#090c13" />
      <path d="M 420 1110 L 660 1110" stroke="#1e2638" strokeWidth={3} />
      <ellipse cx={540} cy={1760} rx={250} ry={34} fill="#000" opacity={0.5} />
      <rect x={522} y={1500} width={36} height={190} fill="#07090e" />
      <path d="M 540 1690 L 330 1745 M 540 1690 L 750 1745 M 540 1690 L 430 1790 M 540 1690 L 650 1790" stroke="#07090e" strokeWidth={22} strokeLinecap="round" />
      {[330, 750, 430, 650].map((x, k) => (
        <circle key={x} cx={x} cy={k < 2 ? 1752 : 1798} r={14} fill="#0b0e16" />
      ))}
    </Svg>
  );
};

// ---------------------------------------------------------------- flying papers
type Paper = {x0: number; y0: number; vx: number; vy: number; spin: number; flip: number; r0: number; delay: number; size: number; blur: number};
const makePapers = (n: number, seed: string, size: [number, number], blur: [number, number]): Paper[] =>
  new Array(n).fill(0).map((_, i) => ({
    x0: 180 + random(`${seed}x${i}`) * 720,
    y0: 1060 + random(`${seed}y${i}`) * 70,
    vx: (random(`${seed}vx${i}`) - 0.5) * 30,
    vy: -15 - random(`${seed}vy${i}`) * 14,
    spin: (random(`${seed}sp${i}`) - 0.5) * 16,
    flip: 0.12 + random(`${seed}fl${i}`) * 0.2,
    r0: random(`${seed}r${i}`) * 360,
    delay: i * 4 + random(`${seed}d${i}`) * 4,
    size: size[0] + random(`${seed}s${i}`) * (size[1] - size[0]),
    blur: blur[0] + random(`${seed}b${i}`) * (blur[1] - blur[0]),
  }));
const PAPERS_BACK = makePapers(6, 'pb', [0.8, 1.0], [0, 0]);
const PAPERS_MID = makePapers(5, 'pm', [1.2, 1.5], [0, 1]);
const PAPERS_FRONT = makePapers(3, 'pf', [2.6, 3.4], [5, 8]);

const Papers: React.FC<{t: number; list: Paper[]; dark: number}> = ({t, list, dark}) => {
  const burst = beat('hook', 'papersBurst');
  return (
    <Svg>
      {list.map((p, i) => {
        const tau = t - burst - p.delay;
        if (tau < 0) return null;
        // rise, then float down with drag; side-to-side flutter
        const x = p.x0 + p.vx * tau * (1 - Math.min(tau, 60) / 160) + Math.sin(tau / 7 + i) * 30;
        const y = p.y0 + p.vy * tau + 0.32 * tau * tau;
        const rot = p.r0 + p.spin * tau;
        const sx = Math.cos(tau * p.flip + i);
        const shade = 0.75 + 0.25 * Math.abs(sx);
        return (
          <g
            key={i}
            transform={`translate(${x} ${y}) rotate(${rot}) scale(${p.size * sx} ${p.size})`}
            style={{filter: p.blur > 0 ? `blur(${p.blur}px)` : undefined}}
            opacity={1 - dark * 0.6}
          >
            <rect x={-45} y={-58} width={90} height={116} rx={3} fill={COLORS.paper} opacity={shade} />
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={-32} y={-42 + k * 14} width={k === 3 ? 40 : 64} height={5} rx={2} fill="#a49c8a" />
            ))}
            <polyline points="-32,40 -16,22 0,32 14,8 32,44" fill="none" stroke={COLORS.red} strokeWidth={4} />
          </g>
        );
      })}
    </Svg>
  );
};

// ---------------------------------------------------------------- room
export const HookRoom: React.FC<HookRoomProps> = ({t, screensOff = 0, freeze = 0, dark = 0, uid = 'hook'}) => {
  const redPulse = Math.pow(Math.max(0, Math.sin(t / 4.2)), 6) * (1 - screensOff);
  return (
    <AbsoluteFill
      style={{
        filter: freeze > 0 ? `saturate(${1 - freeze * 0.75}) brightness(${1 - dark * 0.75})` : dark > 0 ? `brightness(${1 - dark * 0.75})` : undefined,
      }}
    >
      <Layer depth={0.12}>
        <BackWall uid={uid} />
        <LightRays x={980} y={180} angle={128} spread={36} length={1300} count={7} color="#9DB8FF" opacity={0.16} seed={`${uid}-moon`} />
      </Layer>
      <Layer depth={0.2}>
        <Clock t={t} uid={uid} />
      </Layer>
      <Layer depth={0.4}>
        <Monitors t={t} screensOff={screensOff} uid={uid} />
      </Layer>
      <Layer depth={0.5}>
        <Toasts t={t} dim={screensOff} />
        <Papers t={t} list={PAPERS_BACK} dark={dark} />
      </Layer>
      <Layer depth={0.6}>
        <Desk uid={uid} dark={dark} />
        <Coffee t={t} uid={uid} />
      </Layer>
      <Layer depth={0.78}>
        <Trader t={t} dark={screensOff} />
      </Layer>
      <Layer depth={0.9}>
        <Papers t={t} list={PAPERS_MID} dark={dark} />
        <Dust seed={`${uid}-dust`} count={45} color={COLORS.goldLight} speed={0.8} opacity={0.6} frameOverride={t} />
      </Layer>
      <Layer depth={1.3}>
        <Papers t={t} list={PAPERS_FRONT} dark={dark} />
      </Layer>
      {/* alarm pulse */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(255,40,48,0.0) 30%, rgba(255,30,40,0.55) 100%)',
          opacity: redPulse * 0.8,
          mixBlendMode: 'screen',
        }}
      />
      {freeze > 0 ? (
        <AbsoluteFill style={{background: '#4a6fb5', opacity: freeze * 0.18, mixBlendMode: 'color'}} />
      ) : null}
    </AbsoluteFill>
  );
};
