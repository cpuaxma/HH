import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, SERIF, SHADOW, SHADOW_LG} from '../theme';
import {FPS, TL, wordTime} from '../timeline';
import {clamp01, drift, inOut, pop, prog, rng} from '../motion';
import {Grain, Vignette, starPath, wavyTop} from '../components/Paper';
import {Coin, IngotTower} from '../components/Gold';

const [S, E] = TL.scenes.s5;
const WORLD_H = 3300;
const DINGS = TL.cues.goalWords.map((w) => wordTime('l5', w));
const GROW_A = S + 0.25;
const GROW_B = E - 1.0;

// Stair-step chart: big rises, small pullbacks.
const PTS: [number, number][] = [[90, 3060]];
for (let i = 1; i < 14; i++) {
  const [x, y] = PTS[i - 1];
  PTS.push(i % 2 ? [x + 88, y - 470] : [x + 22, y + 150]);
}
const SEG = PTS.slice(1).map((p, i) => Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1]));
const TOTAL = SEG.reduce((a, b) => a + b, 0);
const at = (len: number): {x: number; y: number; ang: number} => {
  let l = len;
  for (let i = 0; i < SEG.length; i++) {
    if (l <= SEG[i] || i === SEG.length - 1) {
      const k = Math.min(1, l / SEG[i]);
      const [x0, y0] = PTS[i];
      const [x1, y1] = PTS[i + 1];
      return {x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, ang: Math.atan2(y1 - y0, x1 - x0)};
    }
    l -= SEG[i];
  }
  return {x: PTS[13][0], y: PTS[13][1], ang: 0};
};
const growth = (t: number) => inOut(clamp01((t - GROW_A) / (GROW_B - GROW_A)));
const camOff = (t: number) => -(WORLD_H - 1920) * (1 - inOut(clamp01((t - GROW_A - 0.15) / (GROW_B - GROW_A))));

const BANDS = ['#0B0B0F', '#111017', '#18161E', '#221F25', '#332B25', '#54432A', '#8C6E30', '#C29E3C'];

const Icon: React.FC<{kind: number}> = ({kind}) => {
  const g = C.goldDeep;
  if (kind === 0)
    // stacked coins (profits)
    return (
      <g>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <ellipse cx={0} cy={18 - i * 15} rx={30} ry={10} fill={g} />
            <ellipse cx={0} cy={13 - i * 15} rx={30} ry={10} fill={C.gold} />
          </g>
        ))}
        <path d="M18,-40 L30,-52 L42,-40 M30,-52 L30,-22" stroke={C.green} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  if (kind === 1)
    // key (opportunities)
    return (
      <g fill="none" stroke={g} strokeWidth={9} strokeLinecap="round">
        <circle cx={-14} cy={-10} r={17} />
        <path d="M0,4 L30,34 M18,22 L28,12 M26,30 L34,22" />
      </g>
    );
  if (kind === 2)
    // light bulb (smart decisions)
    return (
      <g>
        <path d="M0,-40 Q30,-40 30,-10 Q30,6 14,18 L14,28 L-14,28 L-14,18 Q-30,6 -30,-10 Q-30,-40 0,-40 Z" fill={C.gold} />
        <rect x={-13} y={30} width={26} height={8} rx={3} fill={g} />
        <rect x={-9} y={40} width={18} height={6} rx={3} fill={g} />
        <path d="M-8,-8 L0,6 L8,-8" stroke={C.paperWhite} strokeWidth={4} fill="none" />
      </g>
    );
  // target (goals)
  return (
    <g>
      <circle r={34} fill={g} />
      <circle r={24} fill={C.paperWhite} />
      <circle r={14} fill={C.gold} />
      <circle r={5} fill={C.paperWhite} />
      <path d="M4,-4 L34,-34 M26,-38 L36,-36 L34,-26" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Badge: React.FC<{x: number; y: number; k: number; kind: number; t: number}> = ({x, y, k, kind, t}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 2 + kind) * 6}) scale(${k})`}>
    <g style={{filter: SHADOW_LG}}>
      <circle r={78} fill={C.goldDeep} transform="translate(0,7)" />
      <circle r={78} fill={C.gold} />
      <circle r={66} fill={C.paperWhite} />
    </g>
    <Icon kind={kind} />
    <g transform="translate(56,-56)" style={{filter: SHADOW}}>
      <circle r={24} fill={C.green} />
      <path d="M-11,1 L-3,9 L12,-8" stroke={C.paperWhite} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </g>
);

export const Wishes: React.FC = () => {
  const t = useCurrentFrame() / FPS + S;
  const d = drift(t);
  const g = growth(t);
  const drawn = TOTAL * g;
  const tip = at(drawn);
  const off = camOff(t);
  const R = rng(77);
  const stars = Array.from({length: 18}, (_, i) => ({x: 70 + R() * 940, y: 140 + R() * 1250, r: 16 + R() * 12, i}));
  const sorted = [...stars].sort((a, b) => b.y - a.y);
  const flipAt = (s: (typeof stars)[0]) => 26.2 + (sorted.indexOf(s) / stars.length) * 4.0;
  const badgePos = DINGS.map((dt, i) => {
    const p = at(TOTAL * growth(dt));
    return {x: Math.min(880, Math.max(200, p.x + (i % 2 ? 190 : -190))), y: p.y - 40, at: dt};
  });
  const flagK = pop(t, GROW_B + 0.05, 0.5, 1.8);
  const dash = `${drawn} ${TOTAL + 10}`;
  const pathD = `M${PTS.map((p) => p.join(',')).join(' L')}`;

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.black}}>
      <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
        <g transform={`translate(${d.x * 0.6},${off + d.y * 0.6})`}>
          {/* sky bands, night at the top to gold dusk at the horizon */}
          {BANDS.map((col, i) => (
            <path key={i} d={wavyTop(1080, i === 0 ? -200 : 370 * i + 150, 22, 1.2 + (i % 3) * 0.3, i * 1.7, WORLD_H + 200)} fill={col} style={{filter: i ? SHADOW : undefined}} />
          ))}
          {/* stars that turn into gold coins */}
          {stars.map((s) => {
            const k = clamp01((t - flipAt(s)) / 0.4);
            const tw = 0.8 + 0.2 * Math.sin(t * 3 + s.i);
            if (k < 0.5)
              return (
                <path
                  key={s.i}
                  d={starPath(s.r * tw)}
                  transform={`translate(${s.x},${s.y}) scale(${Math.cos(k * Math.PI)},1)`}
                  fill={C.cream}
                  style={{filter: SHADOW}}
                />
              );
            return <Coin key={s.i} x={s.x} y={s.y + Math.sin(t * 2 + s.i) * 5} r={s.r * 1.05} flip={-Math.cos(k * Math.PI)} />;
          })}
        </g>
        {/* clouds a little closer: faster parallax */}
        <g transform={`translate(${d.x},${off * 1.25 + 300 + d.y})`} style={{filter: SHADOW_LG}}>
          {[
            [120, 2150, 1],
            [860, 2420, 0.8],
            [260, 2780, 0.9],
            [960, 1900, 0.7],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x},${y}) scale(${s})`}>
              <path d="M-150,40 Q-156,-12 -100,-15 Q-88,-68 -25,-62 Q12,-105 70,-68 Q130,-75 130,-18 Q168,-6 156,40 Z" fill={C.paperWhite} opacity={0.96} />
            </g>
          ))}
        </g>
        <g transform={`translate(${d.x * 1.1},${off + d.y * 1.1})`}>
          {/* horizon city */}
          <g style={{filter: SHADOW_LG}}>
            {[
              [-30, 8],
              [120, 11],
              [300, 6],
              [470, 9],
              [650, 12],
              [830, 7],
              [960, 10],
            ].map(([x, rows], i) => (
              <IngotTower key={i} x={x} y={3140} w={150} rows={rows} rowH={36} />
            ))}
            <path d={wavyTop(1080, 3130, 6, 1.3, 2)} fill={C.ink2} />
            <path d={wavyTop(1080, 3220, 8, 1.7, 4)} fill={C.ink} />
          </g>
          {/* the gold chart */}
          <path d={pathD} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} transform="translate(0,12)" style={{filter: 'blur(4px)'}} />
          <path d={pathD} fill="none" stroke={C.goldDeep} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} transform="translate(0,6)" />
          <path d={pathD} fill="none" stroke={C.gold} strokeWidth={24} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} />
          <path d={pathD} fill="none" stroke={C.goldLight} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} transform="translate(0,-5)" />
          {g > 0.01 ? (
            <g transform={`translate(${tip.x},${tip.y}) rotate(${(tip.ang * 180) / Math.PI})`} style={{filter: SHADOW}}>
              <path d="M-6,-34 L48,0 L-6,34 L6,0 Z" fill={C.gold} />
              <path d="M-6,-34 L48,0 L6,0 Z" fill={C.goldLight} />
            </g>
          ) : null}
          <circle cx={tip.x} cy={tip.y} r={60} fill="rgba(255,226,140,0.25)" opacity={g > 0.01 && g < 0.999 ? 1 : 0} />
          {/* 2027 flag planted at the top */}
          {flagK > 0 ? (
            <g transform={`translate(${PTS[13][0] + 10},${PTS[13][1] - 20}) scale(${flagK})`} style={{filter: SHADOW_LG}}>
              <rect x={-4} y={-190} width={8} height={190} rx={3} fill={C.cream} />
              <path d={`M-4,-188 L-150,-188 Q-130,-150 -150,-112 L-4,-112 Z`} fill={C.gold} />
              <text x={-76} y={-138} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={44} fill={C.ink}>
                2027
              </text>
            </g>
          ) : null}
          {badgePos.map((b, i) => {
            const k = pop(t, b.at, 0.5, 1.8);
            return k > 0 ? <Badge key={i} x={b.x} y={b.y} k={k} kind={i} t={t} /> : null;
          })}
        </g>
      </svg>
      <Grain opacity={0.45} />
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};
