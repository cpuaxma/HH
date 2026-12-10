import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Dust, Glow, LightRays} from '../components/Atmosphere';
import {Layer, Stage, Svg} from '../components/Camera';
import {driftCam, NightBackdrop, pop} from '../components/Kit';
import {COLORS, EASE} from '../theme';
import {beat, ramp, sec, scene} from '../timing';

const ID = 'community';
const TABLE = {cx: 540, cy: 1090, rx: 400, ry: 115};

/** Faceless head-and-shoulders silhouette. `facing` back = seen from behind (no rim on the face side). */
const Person: React.FC<{x: number; y: number; s: number; t: number; seed: number; rim: number; back?: boolean}> = ({
  x,
  y,
  s,
  t,
  seed,
  rim,
  back,
}) => {
  const nod = Math.sin(t / (9 + seed) + seed) * 3;
  const bob = Math.sin(t / (14 + seed * 2) + seed) * 3;
  const body = back ? '#06080f' : '#0d1220';
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      <path d="M -120 170 Q -118 40 -40 28 L 40 28 Q 118 40 120 170 Z" fill={body} stroke={back ? 'none' : COLORS.goldLight} strokeOpacity={rim} strokeWidth={3} />
      <g transform={`rotate(${nod} 0 20)`}>
        <rect x={-20} y={-8} width={40} height={40} rx={12} fill={body} />
        <ellipse cx={0} cy={-46} rx={46} ry={54} fill={body} stroke={back ? COLORS.gold : COLORS.goldLight} strokeOpacity={rim * (back ? 0.5 : 1)} strokeWidth={3} />
      </g>
    </g>
  );
};

const Table: React.FC<{t: number}> = ({t}) => {
  const glow = ramp(t, beat(ID, 'tableGlow'), beat(ID, 'tableGlow') + 20, [0.25, 1]);
  const {cx, cy, rx, ry} = TABLE;
  return (
    <Svg>
      <defs>
        <radialGradient id={`${ID}-top`}>
          <stop offset="0" stopColor={COLORS.goldPale} stopOpacity={0.95} />
          <stop offset="0.35" stopColor={COLORS.gold} stopOpacity={0.7} />
          <stop offset="1" stopColor={COLORS.goldDeep} stopOpacity={0.35} />
        </radialGradient>
        <linearGradient id={`${ID}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={COLORS.goldLight} stopOpacity={0.45} />
          <stop offset="1" stopColor={COLORS.goldLight} stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* hologram beam rising from the table */}
      <polygon points={`${cx - 250},${cy} ${cx + 250},${cy} ${cx + 140},${cy - 620} ${cx - 140},${cy - 620}`} fill={`url(#${ID}-beam)`} opacity={glow * 0.6} />
      {/* table body */}
      <path d={`M ${cx - rx} ${cy} L ${cx - rx + 20} ${cy + 70} Q ${cx} ${cy + ry + 90} ${cx + rx - 20} ${cy + 70} L ${cx + rx} ${cy} Z`} fill="#0b0f1a" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#141b2e" />
      <ellipse cx={cx} cy={cy} rx={rx - 12} ry={ry - 8} fill={`url(#${ID}-top)`} opacity={glow} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={COLORS.goldLight} strokeWidth={4} opacity={0.5 + glow * 0.5} />
      {/* rings rippling across the tabletop */}
      {[0, 1, 2].map((k) => {
        const r = ((t / 50 + k / 3) % 1);
        return <ellipse key={k} cx={cx} cy={cy} rx={rx * r} ry={ry * r} fill="none" stroke={COLORS.goldPale} strokeWidth={3} opacity={(1 - r) * 0.6 * glow} />;
      })}
      {/* hologram chart above the table */}
      <polyline
        points={`${cx - 200},${cy - 160} ${cx - 120},${cy - 210} ${cx - 50},${cy - 190} ${cx + 30},${cy - 280} ${cx + 110},${cy - 250} ${cx + 200},${cy - 360}`}
        fill="none"
        stroke={COLORS.goldPale}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - ramp(t, 8, 50, [0, 1], EASE.inOut)}
        opacity={0.85 * glow}
      />
    </Svg>
  );
};

/** Gold links between members, with pulses travelling along them. */
const Network: React.FC<{t: number; pts: [number, number][]}> = ({t, pts}) => {
  const show = ramp(t, 20, 45);
  const links: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [0, 4],
    [1, 3],
  ];
  return (
    <Svg style={{mixBlendMode: 'screen'}}>
      {links.map(([a, b], i) => {
        const [x1, y1] = pts[a];
        const [x2, y2] = pts[b];
        const k = (t / 26 + i * 0.37) % 1;
        return (
          <g key={i} opacity={show}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.gold} strokeWidth={2} strokeDasharray="4 10" opacity={0.6} />
            <circle cx={x1 + (x2 - x1) * k} cy={y1 + (y2 - y1) * k} r={7} fill={COLORS.goldPale} />
          </g>
        );
      })}
    </Svg>
  );
};

const Bulb: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'lightbulb');
  const appear = pop(t, at - 14, {damping: 12, stiffness: 160});
  const on = ramp(t, at, at + 4);
  const flash = t >= at ? Math.exp(-(t - at) / 6) : 0;
  const x = 540;
  const y = 520;
  return (
    <>
      {on > 0 ? <LightRays x={x} y={y - 20} angle={0} spread={360} length={700} count={20} opacity={0.35 * on} seed={`${ID}-bulb`} /> : null}
      <Glow x={x} y={y - 20} r={330} color={COLORS.goldLight} opacity={on * (0.6 + flash * 0.4)} />
      <Svg>
        <g transform={`translate(${x} ${y}) scale(${appear * (1 + flash * 0.12)})`}>
          <path
            d="M -70 10 C -110 -30 -100 -150 0 -158 C 100 -150 110 -30 70 10 C 50 32 44 50 42 74 L -42 74 C -44 50 -50 32 -70 10 Z"
            fill={on > 0 ? COLORS.goldPale : '#1a2238'}
            fillOpacity={0.25 + on * 0.75}
            stroke={COLORS.goldLight}
            strokeWidth={6}
          />
          <path d="M -26 70 L -26 20 Q 0 -30 26 20 L 26 70" fill="none" stroke={on > 0 ? '#fff' : COLORS.goldDeep} strokeWidth={5} />
          <rect x={-44} y={78} width={88} height={18} rx={6} fill={COLORS.gold} />
          <rect x={-40} y={100} width={80} height={16} rx={6} fill={COLORS.goldDeep} />
          <path d="M -22 120 L 22 120 L 12 134 L -12 134 Z" fill={COLORS.goldDeep} />
        </g>
      </Svg>
    </>
  );
};

/** Book, chart and target icons popping around the bulb. */
const ICONS = [
  {x: 250, y: 470, kind: 'book'},
  {x: 830, y: 470, kind: 'chart'},
  {x: 330, y: 260, kind: 'cap'},
  {x: 750, y: 260, kind: 'target'},
];
const Icon: React.FC<{kind: string}> = ({kind}) => {
  const c = COLORS.ink;
  switch (kind) {
    case 'book':
      return (
        <g fill="none" stroke={c} strokeWidth={6} strokeLinejoin="round">
          <path d="M 0 -26 Q -22 -36 -44 -28 L -44 26 Q -22 18 0 28 Z" />
          <path d="M 0 -26 Q 22 -36 44 -28 L 44 26 Q 22 18 0 28 Z" />
        </g>
      );
    case 'chart':
      return (
        <g fill={c}>
          <rect x={-36} y={4} width={16} height={26} rx={3} />
          <rect x={-10} y={-10} width={16} height={40} rx={3} />
          <rect x={16} y={-28} width={16} height={58} rx={3} />
          <path d="M -40 -12 L -14 -32 L 4 -22 L 34 -44" stroke={c} strokeWidth={5} fill="none" />
        </g>
      );
    case 'cap':
      return (
        <g fill={c}>
          <polygon points="0,-30 48,-10 0,10 -48,-10" />
          <path d="M -28 0 L -28 22 Q 0 38 28 22 L 28 0 L 0 12 Z" />
          <rect x={38} y={-10} width={5} height={30} />
        </g>
      );
    default:
      return (
        <g fill="none" stroke={c} strokeWidth={6}>
          <circle r={34} />
          <circle r={18} />
          <circle r={4} fill={c} />
        </g>
      );
  }
};
const Icons: React.FC<{t: number}> = ({t}) => {
  const at = beat(ID, 'icons');
  return (
    <Svg>
      {ICONS.map((ic, i) => {
        const p = pop(t, at + i * 5, {damping: 10, stiffness: 200});
        if (p <= 0) return null;
        const fl = Math.sin(t / 12 + i) * 8;
        return (
          <g key={i} transform={`translate(${ic.x} ${ic.y + fl}) scale(${p})`}>
            <circle r={78} fill={COLORS.gold} opacity={0.18} />
            <circle r={62} fill={`url(#${ID}-badge)`} stroke={COLORS.goldPale} strokeWidth={3} />
            <Icon kind={ic.kind} />
          </g>
        );
      })}
      <defs>
        <linearGradient id={`${ID}-badge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={COLORS.goldPale} />
          <stop offset="0.5" stopColor={COLORS.gold} />
          <stop offset="1" stopColor={COLORS.goldDeep} />
        </linearGradient>
      </defs>
    </Svg>
  );
};

export const Scene06Community: React.FC = () => {
  const t = useCurrentFrame();
  const dur = sec(scene(ID).end - scene(ID).start);
  const lit = ramp(t, beat(ID, 'tableGlow'), beat(ID, 'tableGlow') + 20, [0.3, 1]);
  const at = beat(ID, 'lightbulb');
  const punch = t >= at ? Math.exp(-(t - at) / 10) * 0.05 : 0;
  const cam = driftCam(t, dur, {from: 1.0, to: 1.12, fy: 900, seed: 8});
  const heads: [number, number][] = [
    [250, 880],
    [420, 830],
    [660, 830],
    [830, 880],
    [540, 1380],
  ];
  return (
    <AbsoluteFill>
      <Stage cam={{...cam, zoom: (cam.zoom ?? 1) + punch}}>
        <Layer depth={0.1}>
          <NightBackdrop uid={ID} t={t} grid={false} horizon={1000} />
        </Layer>
        <Layer depth={0.35}>
          <Glow x={540} y={1060} r={620} color={COLORS.gold} opacity={0.4 * lit} squash={0.55} />
          <Svg>
            <Person x={250} y={960} s={0.85} t={t} seed={1} rim={lit} />
            <Person x={420} y={910} s={0.78} t={t} seed={2} rim={lit} />
            <Person x={660} y={910} s={0.78} t={t} seed={3} rim={lit} />
            <Person x={830} y={960} s={0.85} t={t} seed={4} rim={lit} />
          </Svg>
        </Layer>
        <Layer depth={0.5}>
          <Table t={t} />
          <Network t={t} pts={heads} />
        </Layer>
        <Layer depth={0.6}>
          <Bulb t={t} />
        </Layer>
        <Layer depth={0.75}>
          <Icons t={t} />
        </Layer>
        <Layer depth={0.95}>
          <Svg>
            <Person x={110} y={1240} s={1.5} t={t} seed={5} rim={lit} back />
            <Person x={970} y={1240} s={1.5} t={t} seed={6} rim={lit} back />
            <Person x={540} y={1440} s={1.35} t={t} seed={7} rim={lit} back />
          </Svg>
          <Dust seed={`${ID}-dust`} count={45} />
        </Layer>
      </Stage>
    </AbsoluteFill>
  );
};
