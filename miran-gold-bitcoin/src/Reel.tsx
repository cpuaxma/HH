// The reel: scenes, the transitions between them (glitch cuts and light-streak wipes, never fades),
// the global rain, screen overlays and the sound.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Rain} from './components/Rain';
import {GlitchBars, ScreenOverlay, Flash} from './components/Fx';
import {Hook} from './scenes/Hook';
import {GoldRare} from './scenes/GoldRare';
import {BtcRare} from './scenes/BtcRare';
import {Difference} from './scenes/Difference';
import {TimeTest} from './scenes/TimeTest';
import {Cta} from './scenes/Cta';
import {Sound} from './sound';
import {BEATS, C, SCENES, TRANSITIONS, VIDEO} from './theme';
import {easeInOut, hash, prog, useTime} from './motion';

type SceneFn = React.FC<{t: number}>;

const ORDER: {fn: SceneFn; range: readonly [number, number]}[] = [
  {fn: Hook, range: SCENES.hook},
  {fn: GoldRare, range: SCENES.goldRare},
  {fn: BtcRare, range: SCENES.btcRare},
  {fn: Difference, range: SCENES.difference},
  {fn: TimeTest, range: SCENES.timeTest},
  {fn: Cta, range: SCENES.cta},
];

export const GLITCH_PRE = 0.12;
export const GLITCH_POST = 0.18;
export const STREAK_PRE = 0.22;
export const STREAK_POST = 0.24;

/** Render a scene cut into horizontal slices that jump sideways (digital glitch). */
const Sliced: React.FC<{t: number; Fn: SceneFn; k: number; seed: number}> = ({t, Fn, k, seed}) => {
  const step = Math.floor(t * 45);
  const bands = 6;
  return (
    <AbsoluteFill>
      {Array.from({length: bands}, (_, i) => {
        const a = (hash(step * 3.7 + i * 1.3 + seed) * 100) | 0;
        const top = (i / bands) * 100;
        const bottom = 100 - ((i + 1) / bands) * 100;
        const dx = (hash(step * 9.1 + i * 4.4 + seed) - 0.5) * 260 * k * (a > 40 ? 1 : 0.2);
        return (
          <AbsoluteFill key={i} style={{clipPath: `inset(${top}% 0 ${bottom}% 0)`, transform: `translateX(${dx}px)`}}>
            <Fn t={t} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export const Reel: React.FC = () => {
  const t = useTime();
  const layers: React.ReactNode[] = [];

  ORDER.forEach(({fn: Fn, range}, i) => {
    const tin = TRANSITIONS[i - 1];
    const tout = TRANSITIONS[i];
    const start = tin ? tin.at - (tin.kind === 'glitch' ? 0 : STREAK_PRE) : range[0];
    const end = tout ? tout.at + (tout.kind === 'glitch' ? 0 : STREAK_POST) : range[1];
    if (t < start || t >= end) return;
    // Glitch-cut slicing just before (outgoing) and just after (incoming) the cut.
    if (tout && tout.kind === 'glitch' && t >= tout.at - GLITCH_PRE) {
      layers.push(<Sliced key={i} t={t} Fn={Fn} k={prog(t, tout.at - GLITCH_PRE, tout.at)} seed={i} />);
      return;
    }
    if (tin && tin.kind === 'glitch' && t < tin.at + GLITCH_POST) {
      layers.push(<Sliced key={i} t={t} Fn={Fn} k={1 - prog(t, tin.at, tin.at + GLITCH_POST)} seed={i + 7} />);
      return;
    }
    if (tin && tin.kind === 'streak' && t < tin.at + STREAK_POST) {
      // Diagonal reveal sweeping right → left, led by a hot light streak.
      const k = easeInOut(prog(t, tin.at - STREAK_PRE, tin.at + STREAK_POST));
      const edge = 1500 - 2400 * k; // x of the edge at the top of frame
      const slope = 520; // the edge leans
      layers.push(
        <AbsoluteFill key={i} style={{clipPath: `polygon(${edge}px 0, 1400px 0, 1400px 1920px, ${edge - slope}px 1920px)`}}>
          <Fn t={t} />
        </AbsoluteFill>,
      );
      layers.push(<StreakEdge key={`edge${i}`} edge={edge} slope={slope} />);
      return;
    }
    layers.push(<Fn key={i} t={t} />);
  });

  // Rain: starts with the slam, softer inside the vault and the grid.
  const rainK =
    t < BEATS.slam
      ? 0
      : Math.min(1, (t - BEATS.slam) / 0.5) *
        (t < SCENES.goldRare[0] ? 1 : t < SCENES.difference[0] ? 0.55 : t < SCENES.cta[0] ? 0.7 : 1);
  const floor = t < SCENES.goldRare[0] || t >= SCENES.cta[0] ? 1500 : 1600;

  // Tiny random micro-glitches between transitions keep the screen alive.
  const micro = Math.floor(t * 3);
  const microOn = hash(micro * 5.3) > 0.86 && t > 1.2;

  return (
    <AbsoluteFill style={{background: C.night}}>
      {layers}
      <Rain t={t} intensity={rainK} floorY={floor} splashes={t < SCENES.goldRare[0] || t >= SCENES.cta[0]} />
      {TRANSITIONS.filter((x) => x.kind === 'glitch').map((x, i) => (
        <React.Fragment key={i}>
          <GlitchBars t={t} at={x.at - GLITCH_PRE} dur={GLITCH_PRE + GLITCH_POST} seed={i * 3 + 1} />
          <Flash t={t} at={x.at} dur={0.12} color={i % 2 ? C.magenta : C.cyan} peak={0.35} />
        </React.Fragment>
      ))}
      {microOn && <GlitchBars t={t} at={micro / 3} dur={0.08} seed={micro} strength={0.5} />}
      <ScreenOverlay t={t} />
      <Sound />
    </AbsoluteFill>
  );
};

const StreakEdge: React.FC<{edge: number; slope: number}> = ({edge, slope}) => {
  const ang = (Math.atan2(slope, VIDEO.height) * 180) / Math.PI;
  const midX = edge - slope / 2;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: midX - 60,
          top: -200,
          width: 120,
          height: VIDEO.height + 400,
          transform: `rotate(${ang}deg)`,
          background: `linear-gradient(90deg, rgba(0,240,255,0) 0%, ${C.cyan} 38%, #ffffff 50%, ${C.magenta} 62%, rgba(255,43,214,0) 100%)`,
          filter: 'blur(4px)',
          boxShadow: `0 0 80px 30px rgba(0,240,255,0.45)`,
          mixBlendMode: 'screen',
        }}
      />
      {/* thin trailing light lines */}
      {[60, 140, 260].map((off, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: midX + off,
            top: -200,
            width: 4 - i,
            height: VIDEO.height + 400,
            transform: `rotate(${ang}deg)`,
            background: i % 2 ? C.magenta : C.cyan,
            opacity: 0.6 - i * 0.15,
            boxShadow: `0 0 18px ${i % 2 ? C.magenta : C.cyan}`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};
