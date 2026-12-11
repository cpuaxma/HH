import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, SHADOW, SHADOW_LG} from '../theme';
import {FPS, TL} from '../timeline';
import {clamp01, drift, out, pop, prog} from '../motion';
import {Grain, Vignette, wavyTop} from '../components/Paper';
import {IngotTower} from '../components/Gold';
import {Candle, Trader} from '../components/Trader';
import {Confetti, Emitter} from '../components/Confetti';

const CUE = TL.cues;
const [S, E] = TL.scenes.s4;

const Cloud: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{filter: 'drop-shadow(0 8px 8px rgba(120,90,20,0.25))'}}>
    <path d="M-120,30 Q-125,-10 -80,-12 Q-70,-55 -20,-50 Q10,-85 55,-55 Q105,-60 105,-15 Q135,-5 125,30 Z" fill={C.paperWhite} />
  </g>
);

const TRADERS = [
  {x: 175, s: 0.95, suit: C.ink2, hair: C.ink, style: 0 as const, ph: 0.0, glasses: false},
  {x: 360, s: 1.05, suit: C.goldDeep, hair: C.ink, style: 1 as const, ph: 0.35, glasses: true},
  {x: 545, s: 1.1, suit: C.ink2, hair: C.goldDark, style: 2 as const, ph: 0.15, glasses: false},
  {x: 730, s: 1.0, suit: C.goldDeep, hair: C.ink, style: 0 as const, ph: 0.5, glasses: false},
  {x: 905, s: 0.95, suit: C.ink2, hair: C.ink, style: 1 as const, ph: 0.25, glasses: true},
];
const GROUND = 1395;
const JUMP_PERIOD = 0.78;

const jumpOf = (t: number, ph: number) => {
  const k = ((t - S + ph * JUMP_PERIOD) / JUMP_PERIOD) % 1;
  const air = k < 0.62 ? Math.sin((k / 0.62) * Math.PI) : 0;
  const squash = k >= 0.62 && k < 0.8 ? 1 - 0.1 * Math.sin(((k - 0.62) / 0.18) * Math.PI) : 1;
  return {lift: air * 95, squash, air};
};

export const Celebration: React.FC = () => {
  const t = useCurrentFrame() / FPS + S;
  const d = drift(t);
  const cam = prog(t, S, E); // slow push-in across the scene
  const zoom = 1.02 + 0.05 * cam;
  const emitters: Emitter[] = [];
  TRADERS.forEach((tr, i) => {
    // throw confetti at each jump peak
    for (let j = 0; j < 9; j++) {
      const at = S + j * JUMP_PERIOD - tr.ph * JUMP_PERIOD + 0.31 * JUMP_PERIOD;
      if (at > S + 0.2 && at < E - 0.8 && (j + i) % 2 === 0) emitters.push({x: tr.x, y: GROUND - 240 * tr.s - 95, at, n: 10, power: 760, spread: 1.4});
    }
  });
  CUE.s4Poppers.forEach((at, i) => emitters.push({x: i === 1 ? 980 : 100, y: 1250, at, n: 34, power: 1250, spread: 0.9}));
  const sun = 0.5 + 0.5 * Math.sin(t * 0.8);

  // the paper chart board
  const candleBase = [560, 540, 500, 470, 420, 380, 320];
  const candleH = [60, 70, 90, 80, 110, 100, 140];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.cream}}>
      <AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 60%'}}>
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 30%, #FFF8E6 0%, ${C.cream} 45%, #E9D7AE 100%)`}} />
        <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
          {/* sun */}
          <g transform={`translate(${d.x * 0.2},${d.y * 0.2})`}>
            <circle cx={540} cy={560} r={330 + sun * 8} fill="rgba(242,217,130,0.35)" />
            <circle cx={540} cy={560} r={250} fill="rgba(242,217,130,0.45)" />
          </g>
          {/* clouds */}
          <g transform={`translate(${d.x * 0.35 + (t - S) * 14},${d.y * 0.35})`}>
            <Cloud x={130} y={230} s={0.9} />
            <Cloud x={930} y={300} s={0.75} />
            <Cloud x={-60} y={820} s={0.7} />
          </g>
          {/* chart board */}
          <g transform={`translate(${d.x * 0.5},${d.y * 0.5 + (1 - out(clamp01((t - S) / 0.7))) * -500})`}>
            <g style={{filter: SHADOW_LG}}>
              <path d="M300,150 L300,250 M780,150 L780,250" stroke={C.goldDeep} strokeWidth={5} />
              <rect x={170} y={240} width={740} height={470} rx={22} fill={C.goldDeep} />
              <rect x={180} y={248} width={720} height={452} rx={18} fill={C.paperWhite} />
            </g>
            {[340, 420, 500, 580, 660].map((yy) => (
              <line key={yy} x1={205} x2={875} y1={yy} y2={yy} stroke="rgba(176,141,39,0.25)" strokeWidth={2} strokeDasharray="8 8" />
            ))}
            <g style={{filter: SHADOW}}>
              {CUE.s4Candles.map((at, i) => {
                const g = pop(t, at, 0.5, 1.5);
                if (g <= 0) return null;
                return <Candle key={i} x={250 + i * 97} y={candleBase[i] + candleH[i] * 0.25 + 30} w={46} h={candleH[i]} color={C.green} grow={g} />;
              })}
            </g>
            {(() => {
              const shown = CUE.s4Candles.filter((c) => t > c + 0.2).length;
              if (shown < 2) return null;
              const pts = candleBase.slice(0, shown).map((b, i) => `${250 + i * 97},${b - candleH[i] * 0.75 + 30}`);
              return <polyline points={pts.join(' ')} fill="none" stroke={C.gold} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />;
            })()}
          </g>
          {/* far city */}
          <g transform={`translate(${d.x * 0.6},${d.y * 0.6})`} style={{filter: 'drop-shadow(0 8px 10px rgba(120,90,20,0.25))'}}>
            {[
              [-20, 10],
              [100, 14],
              [250, 9],
              [370, 16],
              [520, 11],
              [640, 15],
              [790, 10],
              [910, 13],
            ].map(([x, rows], i) => (
              <IngotTower key={i} x={x} y={1215} w={120} rows={rows} rowH={30} tone={0.5} />
            ))}
            <path d={wavyTop(1080, 1200, 6, 2, 1)} fill="#E4CF95" />
          </g>
          {/* near city */}
          <g transform={`translate(${d.x * 1.0},${d.y * 1.0})`} style={{filter: SHADOW_LG}}>
            {[
              [-40, 9, false],
              [130, 12, true],
              [330, 7, false],
              [600, 10, false],
              [790, 13, true],
              [960, 8, false],
            ].map(([x, rows, cap], i) => (
              <IngotTower key={i} x={x as number} y={1310} w={160} rows={rows as number} rowH={38} cap={cap as boolean} />
            ))}
            <path d={wavyTop(1080, 1300, 5, 1.5, 3)} fill={C.goldDeep} />
          </g>
          {/* ground: dark paper so the subtitles sit on calm contrast */}
          <g transform={`translate(${d.x * 1.3},${d.y * 1.3})`} style={{filter: SHADOW_LG}}>
            <path d={wavyTop(1080, GROUND - 20, 8, 1.2, 0.5)} fill={C.ink2} />
            <path d={wavyTop(1080, GROUND + 120, 10, 1.6, 2.5)} fill={C.ink} />
          </g>
          {/* jumping traders */}
          <g transform={`translate(${d.x * 1.3},${d.y * 1.3})`}>
            {TRADERS.map((tr, i) => {
              const j = jumpOf(t, tr.ph);
              const arms = 150 + 25 * j.air;
              return (
                <Trader
                  key={i}
                  x={tr.x}
                  y={GROUND}
                  s={tr.s}
                  lift={j.lift}
                  squash={j.squash}
                  armL={arms}
                  armR={arms - 10}
                  mouth={j.air > 0.3 ? 'open' : 'smile'}
                  suit={tr.suit}
                  hair={tr.hair}
                  hairStyle={tr.style}
                  glasses={tr.glasses}
                  tie={i % 2 ? C.cream : C.gold}
                />
              );
            })}
            <Confetti t={t} emitters={emitters} seed={21} />
          </g>
        </svg>
      </AbsoluteFill>
      <Grain opacity={0.5} />
      <Vignette strength={0.28} />
    </AbsoluteFill>
  );
};
