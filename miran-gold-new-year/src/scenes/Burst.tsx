import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, SERIF} from '../theme';
import {FPS, TL} from '../timeline';
import {clamp01, drift, out, pop, prog, rng} from '../motion';
import {NightSky} from '../components/NightSky';
import {PaperBurst} from '../components/Burst';
import {LogoPlaque} from '../components/Logo';
import {PaperGoldText} from '../components/GoldText';
import {Grain, Vignette, sparklePath} from '../components/Paper';

const CUE = TL.cues;
const BURSTS = [
  {x: 540, y: 760, r: 470, n: 26},
  {x: 210, y: 420, r: 210, n: 16},
  {x: 870, y: 360, r: 230, n: 18},
  {x: 180, y: 1080, r: 200, n: 16},
  {x: 900, y: 1010, r: 220, n: 16},
  {x: 300, y: 300, r: 190, n: 14},
  {x: 820, y: 560, r: 200, n: 16},
  {x: 520, y: 260, r: 210, n: 16},
];

const Sparks: React.FC<{t: number; cx: number; cy: number; a: number}> = ({t, cx, cy, a}) => {
  const R = rng(99);
  const sp = Array.from({length: 26}, () => ({ang: R() * Math.PI * 2, d: 330 + R() * 170, s: 8 + R() * 14, ph: R() * 6, v: 0.15 + R() * 0.3}));
  return (
    <g opacity={a}>
      {sp.map((p, i) => {
        const ang = p.ang + t * p.v;
        const tw = 0.5 + 0.5 * Math.sin(t * 6 + p.ph);
        return (
          <path
            key={i}
            d={sparklePath(p.s * (0.6 + 0.6 * tw))}
            transform={`translate(${cx + Math.cos(ang) * p.d},${cy + Math.sin(ang) * p.d * 0.92}) rotate(${t * 40 + i * 10})`}
            fill={i % 3 ? C.goldLight : C.paperWhite}
            opacity={0.5 + 0.5 * tw}
          />
        );
      })}
    </g>
  );
};

export const Burst: React.FC = () => {
  const t = useCurrentFrame() / FPS + TL.scenes.s3[0];
  const d = drift(t);
  const logoK = pop(t, CUE.logoIn, 0.7, 1.4);
  const yearT = CUE.year;
  const up = prog(t, yearT - 0.35, yearT + 0.35);
  const logoY = 760 - 170 * up;
  const logoS = logoK * (1 - 0.22 * up);
  const sheen = clamp01((t - CUE.logoIn - 0.5) / 0.9);
  const zoom = 1.04 - 0.04 * prog(t, TL.scenes.s3[0], TL.scenes.s3[1]);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${zoom})`}}>
        <NightSky t={t} />
        <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
          <g transform={`translate(${d.x * 0.8},${d.y * 0.8})`}>
            {BURSTS.map((b, i) => (
              <PaperBurst key={i} cx={b.x} cy={b.y} r={b.r} n={b.n} seed={i * 11 + 3} t={t - CUE.s3Bursts[i]} rocketFrom={i === 0 ? undefined : 1500} />
            ))}
          </g>
          <g transform={`translate(${d.x * 1.2},${d.y * 1.2})`}>
            <Sparks t={t} cx={540} cy={logoY} a={clamp01((t - CUE.logoIn) / 0.4)} />
          </g>
        </svg>
        <div style={{position: 'absolute', inset: 0, transform: `translate(${d.x * 1.2}px,${d.y * 1.2}px)`}}>
          {logoK > 0 ? (
            <LogoPlaque cx={540} cy={logoY} size={520} scale={logoS} glow={0.55 + 0.45 * Math.sin(clamp01((t - CUE.logoIn) / 1.2) * Math.PI)} rotate={(1 - clamp01((t - CUE.logoIn) / 0.7)) * -8} />
          ) : null}
          {/* sheen sweeping across the gold frame only (masked to the border ring) */}
          {logoK > 0 && sheen > 0 && sheen < 1 ? (
            <div
              style={{
                position: 'absolute',
                left: 540 - 286 * logoS,
                top: logoY - 286 * logoS,
                width: 572 * logoS,
                height: 572 * logoS,
                WebkitMaskImage: 'linear-gradient(#000,#000), linear-gradient(#000,#000)',
                WebkitMaskClip: 'border-box, content-box',
                WebkitMaskComposite: 'xor',
                padding: 26 * logoS,
                boxSizing: 'border-box',
                background: `linear-gradient(115deg, rgba(255,255,255,0) ${sheen * 140 - 30}%, rgba(255,250,225,0.95) ${sheen * 140 - 15}%, rgba(255,255,255,0) ${sheen * 140}%)`,
              } as React.CSSProperties}
            />
          ) : null}
          {/* 2027 */}
          <div style={{position: 'absolute', left: 0, right: 0, top: 1000, display: 'flex', justifyContent: 'center', direction: 'ltr'}}>
            {'2027'.split('').map((ch, i) => {
              const k = pop(t, yearT + i * 0.09, 0.5, 1.8);
              if (k <= 0) return null;
              return (
                <div key={i} style={{transform: `translateY(${(1 - k) * 160}px) rotate(${(1 - k) * (i % 2 ? 14 : -14)}deg) scale(${0.6 + 0.4 * k})`, opacity: clamp01(k * 3)}}>
                  <PaperGoldText size={270} font={SERIF} weight={900}>
                    {ch}
                  </PaperGoldText>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
      <Grain opacity={0.45} />
      <Vignette strength={0.5} />
      <AbsoluteFill style={{background: `rgba(255,240,200,${1 - out(clamp01((t - CUE.zero) / 0.45))})`, opacity: t < CUE.zero + 0.5 ? 1 : 0}} />
    </AbsoluteFill>
  );
};
