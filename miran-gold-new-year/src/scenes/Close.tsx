import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {AR, C} from '../theme';
import {FPS, TL, voAt} from '../timeline';
import {clamp01, drift, pop, prog} from '../motion';
import {NightSky} from '../components/NightSky';
import {PaperBurst} from '../components/Burst';
import {LogoPlaque} from '../components/Logo';
import {PaperGoldText} from '../components/GoldText';
import {Grain, Vignette} from '../components/Paper';

const CUE = TL.cues;
const [S] = TL.scenes.s7;
const BURSTS = [
  {x: 180, y: 330, r: 200},
  {x: 900, y: 400, r: 220},
  {x: 140, y: 800, r: 150},
  {x: 945, y: 780, r: 150},
  {x: 540, y: 215, r: 190},
  {x: 260, y: 560, r: 150},
];

export const Close: React.FC = () => {
  const t = useCurrentFrame() / FPS + S;
  const d = drift(t);
  const logoK = prog(t, S - 0.1, S + 0.7);
  const glow = 0.6 + 0.4 * Math.sin((t - S) * 2.6);
  const textK = pop(t, voAt('l7') - 0.05, 0.6, 1.4);
  const discA = prog(t, S + 0.6, S + 1.1);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${1.05 - 0.05 * prog(t, S, TL.duration)})`}}>
        <NightSky t={t} hillsY={1420} />
        <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
          <g transform={`translate(${d.x * 0.8},${d.y * 0.8})`}>
            {BURSTS.map((b, i) => (
              <PaperBurst key={i} cx={b.x} cy={b.y} r={b.r} n={16} seed={i * 17 + 5} t={t - CUE.s7Bursts[i]} rocketFrom={1450} />
            ))}
          </g>
        </svg>
        <div style={{position: 'absolute', inset: 0, transform: `translate(${d.x * 1.2}px,${d.y * 1.2}px)`}}>
          <LogoPlaque cx={540} cy={650} size={500} scale={0.85 + 0.15 * logoK} opacity={clamp01(logoK * 1.5)} glow={glow} />
          <div style={{position: 'absolute', left: 0, right: 0, top: 985, display: 'flex', justifyContent: 'center'}}>
            <div style={{transform: `scale(${0.7 + 0.3 * textK}) translateY(${(1 - textK) * 60}px)`, opacity: clamp01(textK * 2)}}>
              <PaperGoldText size={104} font={AR} weight={900} dir="rtl">
                كل عام وأنتم بخير
              </PaperGoldText>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <Grain opacity={0.45} />
      <Vignette strength={0.5} />
      <div
        dir="rtl"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1604,
          textAlign: 'center',
          fontFamily: AR,
          fontWeight: 600,
          fontSize: 34,
          color: 'rgba(243,233,210,0.88)',
          opacity: discA,
          textShadow: '0 2px 8px rgba(0,0,0,0.8)',
        }}
      >
        التداول ينطوي على مخاطر
      </div>
    </AbsoluteFill>
  );
};
