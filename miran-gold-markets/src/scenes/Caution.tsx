// 7 · 46–52 s. Everyone together in a split frame; a thin balance scale wavers; "?" pulses over the
// charts; then the gap between the released and the expected number lights up.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {ChartScreen, Particles, Spot} from '../components/Env';
import {BalanceScale} from '../components/Props';
import {ARABIC} from '../fonts';
import {EASE, spr, tw, wave, win} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';

const Question: React.FC<{x: number; y: number; t: number; phase: number; o: number}> = ({x, y, t, phase, o}) => {
  const p = 0.5 + 0.5 * Math.sin((t * 2 + phase) * Math.PI);
  return (
    <div
      dir="ltr"
      style={{
        position: 'absolute',
        left: x - 100,
        top: y - 120,
        width: 200,
        height: 240,
        textAlign: 'center',
        fontFamily: ARABIC,
        fontWeight: 800,
        fontSize: 190,
        lineHeight: '240px',
        color: C.goldHi,
        opacity: o * (0.45 + 0.5 * p),
        transform: `scale(${0.92 + 0.12 * p})`,
        textShadow: `0 0 ${20 + 30 * p}px rgba(255,210,120,0.9)`,
      }}
    >
      ?
    </div>
  );
};

/** Expected (dashed) vs released (solid) lines with the glowing gap between them. */
const Gap: React.FC<{x: number; y: number; w: number; k: number; t: number}> = ({x, y, w, k, t}) => {
  const gap = 70 * k;
  const pulse = 0.6 + 0.4 * wave(t, 0.9);
  return (
    <svg style={{position: 'absolute', left: x, top: y - 100, overflow: 'visible'}} width={w} height={200}>
      <line x1={0} x2={w} y1={100} y2={100} stroke={C.cool} strokeWidth={5} strokeDasharray="18 14" opacity={k} />
      <rect x={w * 0.62} y={100 - gap} width={46} height={gap} fill={C.goldHi} opacity={0.35 * pulse * k} />
      <line x1={0} x2={w} y1={100 - gap} y2={100 - gap} stroke={C.gold} strokeWidth={6} opacity={k} />
      <line x1={w * 0.62 + 23} x2={w * 0.62 + 23} y1={100 - gap} y2={100} stroke="#fff" strokeWidth={3} opacity={k} />
    </svg>
  );
};

export const Caution: React.FC<{t: number}> = ({t}) => {
  const s = scene('caution');
  const lineup = ev('lineup');
  const q = ev('question');
  const gapT = ev('gap');
  const zoom = tw(t, s.start, s.end, 1.04, 1.0, EASE);
  const cam = {zoom, x: 0, y: 0, rot: 0};
  const tilt = 7 * Math.sin((t - s.start) * 1.7) * (1 - 0.6 * tw(t, gapT, gapT + 1));
  const qo = win(t, q - 0.3, gapT + 0.2, 0.4, 0.35);
  const gk = tw(t, gapT - 0.1, gapT + 0.7, 0, 1, EASE);
  const enter = (i: number) => spr(t, lineup - 0.25 + i * 0.07, {damping: 16, stiffness: 95});
  const shrug = win(t, 47.9, 49.4, 0.35, 0.35);
  const look = (base: number) => base * Math.sin((t - s.start) * 1.3);

  return (
    <Camera cam={cam}>
      <Layer depth={0.3}>
        <AbsoluteFill style={{background: 'linear-gradient(90deg, #1a1306 0%, #0c0a06 49.9%, #060b16 50.1%, #0a1322 100%)'}} />
        <Spot x={270} y={700} w={800} h={1200} color="rgba(217,178,90,0.22)" />
        <Spot x={810} y={700} w={800} h={1200} color="rgba(110,160,240,0.22)" />
      </Layer>
      <Layer depth={0.6}>
        <ChartScreen x={50} y={470} w={440} h={300} seed="cau-a" color={C.gold} progress={1} kind="line" drift={0.3} opacity={0.75} />
        <ChartScreen x={590} y={470} w={440} h={300} seed="cau-b" color={C.cool} progress={1} kind="candles" drift={-0.2} opacity={0.75} />
        <Question x={270} y={620} t={t} phase={0} o={qo} />
        <Question x={810} y={620} t={t} phase={0.5} o={qo} />
        <Gap x={80} y={660} w={380} k={gk} t={t} />
        <Gap x={620} y={660} w={380} k={gk} t={t} />
        <BalanceScale x={540} y={250} w={560} tilt={tilt} color="rgba(255,231,163,0.85)" opacity={tw(t, s.start, s.start + 0.6)} />
        <Particles t={t} seed="cau-dust" count={24} kind="dust" />
      </Layer>
      <Layer depth={0.85}>
        {(
          [
            ['fomc', 220, 1080, 300, 0.1],
            ['cpi', 540, 1080, 290, 0.4],
            ['nfp', 860, 1080, 290, 0.7],
          ] as const
        ).map(([id, x, y, h, ph], i) => (
          <Character key={id} id={id} t={t} x={x} y={y + (1 - enter(i)) * 300} opacity={tw(enter(i), 0, 0.3)} h={h} phase={ph} brightness={0.85} smile={0.1 - 0.3 * shrug} anger={-0.4 * shrug} look={look(0.7)} handL={0.6 * shrug} handR={0.6 * shrug} />
        ))}
      </Layer>
      <Layer depth={1.05}>
        {(
          [
            ['dollar', 220, 1305, 240, 0.25],
            ['gold', 540, 1305, 185, 0.55],
            ['bitcoin', 860, 1305, 210, 0.85],
          ] as const
        ).map(([id, x, y, h, ph], i) => (
          <Character
            key={id}
            id={id}
            t={t}
            x={x}
            y={y + (1 - enter(i + 3)) * 300}
            opacity={tw(enter(i + 3), 0, 0.3)}
            h={h}
            phase={ph}
            smile={0.15 - 0.3 * shrug}
            anger={-0.5 * shrug}
            look={look(-0.7)}
            handL={0.7 * shrug}
            handR={0.7 * shrug}
            glow={1 + 0.6 * gk}
          />
        ))}
      </Layer>
      <AbsoluteFill style={{left: 539, width: 2, background: 'linear-gradient(180deg, rgba(255,231,163,0), rgba(255,231,163,0.5) 30%, rgba(255,231,163,0.5) 70%, rgba(255,231,163,0))'}} />
    </Camera>
  );
};
