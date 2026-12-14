import React from 'react';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeOut, lerp, pop, prog, qbez, tween, backOut} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Tag} from '../components/Tag';
import {GoldChar} from '../components/GoldChar';
import {Dust, Glow, starPath} from '../components/Fx';
import {GoldCoin} from '../components/Coins';
import {Wash} from '../components/Paper';
import {Hill, wavyHill, Cue} from './common';

const LEN = sceneLen('s2');
const GX = 560;
const GROUND = 1470;

export const T = {
  gold: wordAt('s2', 'الذهب'),
  rare: wordAt('s2', 'نادر'),
  rust: wordAt('s2', 'يصدأ'),
  print: wordAt('s2', 'يطبعه'),
  trades: [18, 62, 108, 150],
};

/** Merchant A tosses a shiny piece to merchant B: 14-frame arcs, caught with a clink. */
const TOSS = 14;

const Camel: React.FC<{f: number; x: number; y: number; s?: number; ph?: number}> = ({f, x, y, s = 1, ph = 0}) => {
  const step = Math.sin(f / 4 + ph);
  const bob = Math.abs(Math.sin(f / 4 + ph)) * 3;
  const leg = (lx: number, k: number) => <line x1={lx} y1={-40} x2={lx + step * 9 * k} y2={0} />;
  return (
    <g transform={`translate(${x} ${y - bob}) scale(${s})`} fill={S.indigoDark}>
      <g stroke={S.indigoDark} strokeWidth={8} strokeLinecap="round">
        {leg(-30, 1)}
        {leg(-18, -1)}
        {leg(22, -1)}
        {leg(34, 1)}
        <path d="M-40 -58 Q-58 -76 -64 -98" fill="none" strokeWidth={15} />
      </g>
      <ellipse cx={0} cy={-55} rx={48} ry={22} />
      <circle cx={-10} cy={-72} r={20} />
      <circle cx={20} cy={-70} r={16} />
      <ellipse cx={-72} cy={-100} rx={15} ry={9} />
      {/* rider */}
      <path d="M-22 -88 L-2 -88 L-6 -124 L-18 -124 Z" fill={C.coral} />
      <circle cx={-12} cy={-132} r={9} fill={S.indigoDark} />
      <path d="M-24 -136 Q-12 -150 0 -136 Z" fill={C.cream} />
    </g>
  );
};

const Merchant: React.FC<{x: number; y: number; flip?: boolean; robe: string; arm: number}> = ({x, y, flip, robe, arm}) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M-34 0 L34 0 L20 -120 L-20 -120 Z" fill={robe} stroke={S.indigoDeep} strokeWidth={3} />
    <path d="M-20 -120 L20 -120 L14 -60 L-14 -60 Z" fill={C.cream} opacity={0.25} />
    <circle cx={0} cy={-138} r={20} fill={S.creamShade} />
    <path d="M-24 -146 Q0 -176 24 -146 Q0 -154 -24 -146 Z" fill={C.cream} />
    <g transform={`translate(12 -104) rotate(${-30 - arm * 50})`}>
      <rect x={-7} y={0} width={14} height={58} rx={7} fill={robe} stroke={S.indigoDeep} strokeWidth={3} />
      <circle cx={0} cy={60} r={9} fill={S.creamShade} />
    </g>
  </g>
);

const Palm: React.FC<{x: number; y: number; s?: number; f: number; ph?: number}> = ({x, y, s = 1, f, ph = 0}) => {
  const sway = Math.sin(f / 30 + ph) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={S.indigoDark}>
      <path d="M-8 0 Q-2 -110 14 -220 L24 -218 Q8 -110 8 0 Z" />
      <g transform={`translate(19 -220) rotate(${sway})`}>
        {[-150, -110, -60, -20, 20].map((a, i) => (
          <path key={i} d="M0 0 Q40 -30 90 6 Q44 -12 0 6 Z" transform={`rotate(${a + 60})`} />
        ))}
      </g>
    </g>
  );
};

const Pyramid: React.FC<{x: number; base: number; w: number; h: number}> = ({x, base, w, h}) => (
  <g>
    <path d={`M${x - w / 2} ${base} L${x} ${base - h} L${x + w * 0.12} ${base} Z`} fill={S.creamDark} />
    <path d={`M${x + w * 0.12} ${base} L${x} ${base - h} L${x + w / 2} ${base} Z`} fill={S.goldDark} />
    <path d={`M${x - w / 2} ${base} L${x} ${base - h} L${x + w / 2} ${base}`} fill="none" stroke={C.gold} strokeWidth={4} strokeLinejoin="round" />
    {/* block courses */}
    {Array.from({length: 5}, (_, i) => {
      const yy = base - (h * (i + 1)) / 6;
      const half = (w / 2) * (1 - (i + 1) / 6);
      return <line key={i} x1={x - half} y1={yy} x2={x + half * 0.24} y2={yy} stroke={S.creamShade} strokeWidth={2} />;
    })}
  </g>
);

const Gem = () => (
  <g>
    <path d="M-30 -10 L-16 -28 L16 -28 L30 -10 L0 30 Z" fill={C.teal} stroke={C.cream} strokeWidth={3} strokeLinejoin="round" />
    <path d="M-30 -10 H30 M-16 -28 L-8 -10 L0 30 L8 -10 L16 -28" fill="none" stroke={C.cream} strokeWidth={2} opacity={0.8} />
    <path d={starPath(9)} transform="translate(26 -30)" fill={C.cream} />
  </g>
);
const Shield = () => (
  <g>
    <path d="M0 -32 L28 -20 Q28 16 0 32 Q-28 16 -28 -20 Z" fill={C.gold} stroke={S.goldPale} strokeWidth={3} />
    <path d="M-12 0 L-3 10 L14 -10" fill="none" stroke={C.indigo} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const NoPrint = () => (
  <g>
    <rect x={-32} y={-18} width={64} height={36} rx={5} fill={C.cream} stroke={S.creamShade} strokeWidth={3} />
    <circle r={10} fill="none" stroke={S.creamShade} strokeWidth={3} />
    <line x1={-34} y1={26} x2={34} y2={-26} stroke={C.coral} strokeWidth={8} strokeLinecap="round" />
  </g>
);

/** Wind ripples drawn in the sand. */
const Ripples: React.FC<{y0: number; n: number; seed: number}> = ({y0, n, seed}) => (
  <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    {Array.from({length: n}, (_, i) => {
      const y = y0 + i * 34;
      const x = ((i * 233 + seed * 97) % 600) - 40;
      return <path key={i} d={`M${x} ${y} q90 -16 180 0 t180 0`} fill="none" stroke={S.goldDeep} strokeWidth={3} strokeLinecap="round" opacity={0.35} />;
    })}
  </svg>
);

const LABELS = [
  {at: T.rare, x: PW * 0.8, y: 400, text: 'نادر', icon: <Gem />},
  {at: T.rust, x: PW * 0.5, y: 330, text: 'لا يصدأ', icon: <Shield />},
  {at: T.print, x: PW * 0.2, y: 400, text: 'لا يُطبع', icon: <NoPrint />},
];

export const S2Gold: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN + 15], [130, -130], (t) => t), y: 0, z: 0.05 * prog(f, 0, LEN)};
  const goldGlow = 0.45 + 0.35 * clamp((f - T.gold) / 8) + 0.1 * Math.sin(f / 9);
  // the piece being traded
  const trade = T.trades.find((t) => f >= t && f < t + TOSS + 8);
  const A = [140, 1150];
  const B = [330, 1150];
  return (
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${S.indigoDeep} 0%, ${C.indigo} 38%, ${S.indigoMid} 70%)`}}>
      <Wash x={PW * 0.5} y={1000} w={1400} h={700} color={C.coral} opacity={0.22} n={1} blend="screen" />
      <Wash x={660} y={700} w={900} color={C.gold} opacity={0.3} n={2} blend="screen" />
      <Layer cam={cam} depth={0.12} f={f} shadow={0}>
        <Glow x={660} y={660} r={320} color={C.gold} o={0.55} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <circle cx={660} cy={660} r={118} fill={C.gold} stroke={S.goldPale} strokeWidth={5} />
          <circle cx={640} cy={640} r={80} fill={S.goldLight} opacity={0.5} />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.4} f={f} bob={1.5}>
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <Pyramid x={250} base={1080} w={560} h={360} />
          <Pyramid x={720} base={1090} w={420} h={260} />
          <Pyramid x={1020} base={1095} w={260} h={160} />
          <Pyramid x={-160} base={1095} w={300} h={180} />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.7} f={f} bob={2} phase={1}>
        <Hill d={wavyHill([1110, 1080, 1120, 1090, 1110, 1085, 1100], PH + 40)} fill={S.creamDark} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {[0, 1, 2].map((i) => (
            <Camel key={i} f={f} x={1080 - f * 1.1 - i * 150} y={1104 - i * 2} s={0.82} ph={i * 1.3} />
          ))}
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.95} f={f} bob={1.5} phase={2}>
        <Hill d={wavyHill([1210, 1190, 1230, 1200, 1225, 1195], PH + 40)} fill={S.goldLight} />
        <Ripples y0={1250} n={4} seed={2} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <Palm x={-40} y={1215} f={f} s={1.1} />
          <Palm x={960} y={1210} f={f} s={1.2} ph={2} />
          {/* market stall */}
          <rect x={60} y={1010} width={12} height={150} fill={S.goldDeep} />
          <rect x={400} y={1010} width={12} height={150} fill={S.goldDeep} />
          <path d="M40 1010 L432 1010 L410 960 L62 960 Z" fill={C.coral} stroke={S.coralDark} strokeWidth={3} />
          {Array.from({length: 7}, (_, i) => (
            <path key={i} d={`M${62 + i * 50} 1010 Q${87 + i * 50} 1036 ${112 + i * 50} 1010`} fill={i % 2 ? C.cream : C.coral} />
          ))}
          <rect x={150} y={1120} width={170} height={40} rx={6} fill={S.goldDeep} />
          {[175, 205, 235, 265, 295].map((x, i) => (
            <g key={i} transform={`translate(${x} ${1112 - (i % 2) * 6})`}>
              <GoldCoin r={11} shine={0.5 + 0.5 * Math.sin(f / 7 + i)} />
            </g>
          ))}
          <Merchant x={A[0]} y={1225} robe={S.indigoLight} arm={trade !== undefined && f < trade + 4 ? prog(f, trade - 4, 6) : 0} />
          <Merchant x={B[0]} y={1225} flip robe={C.coral} arm={trade !== undefined && f >= trade + TOSS - 3 ? 1 - prog(f, trade + TOSS, 8) : 0.2} />
          {trade !== undefined && f < trade + TOSS && (() => {
            const u = (f - trade) / TOSS;
            const [x, y] = qbez([A[0] + 30, A[1] - 40], [(A[0] + B[0]) / 2, A[1] - 190], [B[0] - 30, B[1] - 40], u);
            return (
              <g transform={`translate(${x} ${y})`}>
                <GoldCoin r={14} tilt={Math.cos(u * 12)} shine={1} />
                <path d={starPath(12)} fill="#fff" opacity={0.8} transform={`rotate(${f * 10})`} />
              </g>
            );
          })()}
        </svg>
      </Layer>
      <Layer cam={cam} depth={1.25} f={f}>
        <Hill d={wavyHill([1470, 1450, 1480, 1460, 1475], PH + 40)} fill={C.gold} />
        <Wash x={300} y={1580} w={700} h={300} color={S.goldDark} opacity={0.35} n={3} />
        <Ripples y0={1500} n={4} seed={1} />
        <Glow x={GX} y={GROUND - 190} r={360} color={C.gold} o={goldGlow} />
        <Fold f={f} at={4} ox={GX} oy={GROUND}>
          <At x={GX} y={GROUND} s={1.18}>
            <GoldChar f={f} look={f < 60 ? -0.6 : tween(f, [T.rare - 6, T.rare + 2, T.print, T.print + 6], [-0.6, 0.6, 0.6, -0.8])} lookY={f > T.rare - 6 ? -1 : 0} mood="smile" glow={goldGlow} />
          </At>
        </Fold>
      </Layer>
      <Layer cam={cam} depth={1.6} f={f} shadow={1.2}>
        <Hill d={wavyHill([1600, 1640, 1590, 1630, 1580], PH + 40)} fill={S.goldDark} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {/* amphora and a little heap of coins half buried in the sand */}
          <g transform="translate(90 1610)" fill={S.indigoDark}>
            <path d="M-22 0 Q-46 -50 -18 -96 L-14 -122 L14 -122 L18 -96 Q46 -50 22 0 Z" />
            <path d="M-14 -112 Q-36 -110 -30 -80" fill="none" stroke={S.indigoDark} strokeWidth={6} />
            <path d="M14 -112 Q36 -110 30 -80" fill="none" stroke={S.indigoDark} strokeWidth={6} />
            <path d="M-30 -50 H30" stroke={C.gold} strokeWidth={3} />
          </g>
          {[[840, 1625], [870, 1612], [900, 1628], [855, 1600], [885, 1596]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <GoldCoin r={17} tilt={0.9} shine={0.5 + 0.5 * Math.sin(f / 6 + i * 1.7)} />
            </g>
          ))}
          <path d={starPath(18)} transform={`translate(880 1590) rotate(${f * 3})`} fill="#fff" opacity={Math.max(0, Math.sin(f / 9))} />
        </svg>
      </Layer>
      <Dust f={f} n={40} seed="s2d" color={S.goldPale} speed={0.4} />
      {LABELS.map((l, i) => {
        const p = pop(f, l.at);
        if (p.opacity <= 0) return null;
        // floats up out of Gold to its place
        const u = easeOut(clamp((f - l.at) / 16));
        const x = lerp(GX - cam.x * 1.25, l.x, u);
        const y = lerp(GROUND - 250, l.y, backOut(clamp((f - l.at) / 16)));
        const bob = Math.sin(f / 14 + i * 2) * 6 * u;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y + bob, opacity: p.opacity, transform: `scale(${p.scale})`}}>
            <Tag icon={l.icon} text={l.text} />
          </div>
        );
      })}
    </div>
  );
};

export const s2Cues: Cue[] = [
  {at: 0, src: 'wind-long', vol: 0.55},
  {at: 4, src: 'paper-pop-1', vol: 0.4},
  ...T.trades.map((t, i) => ({at: t + TOSS, src: `clink-${i % 3}`, vol: 0.5})),
  {at: T.gold, src: 'sparkle-soft', vol: 0.3},
  {at: T.rare, src: 'chime-0', vol: 0.55},
  {at: T.rust, src: 'chime-1', vol: 0.55},
  {at: T.print, src: 'chime-2', vol: 0.55},
];
