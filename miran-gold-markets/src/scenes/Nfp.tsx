// 5 · 28–39 s. Confident clipboard in a hard hat, jobs charts and a skyline of steel workers.
// Strong report → dollar rises; weak report → gold glows.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {BgImage, ChartScreen, LightRays, Particles, SkylineArt, Spot} from '../components/Env';
import {Arrow} from '../components/Props';
import {EASE, keys, shake, spr, tw, win} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';
import {speech} from './Fomc';

const BASE = [0.35, 0.5, 0.45, 0.62, 0.58];
const STRONG = [0.45, 0.62, 0.7, 0.88, 1.0];
const WEAK = [0.4, 0.3, 0.26, 0.2, 0.14];

const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);

export const Nfp: React.FC<{t: number}> = ({t}) => {
  const s = scene('nfp');
  const report = ev('report');
  const strong = ev('strong');
  const weak = ev('weak');
  const goldGlow = ev('gold-glow');
  const sh = shake(t, [strong], 10, 6);
  const zoom = tw(t, s.start, s.end, 1.0, 1.1, EASE);
  const cam = {zoom, x: sh.x + tw(t, s.start, s.end, 20, -20), y: sh.y, rot: sh.r};

  const regrow = tw(t, report, report + 0.9, 0, 1, EASE);
  const sK = spr(t, strong, {damping: 13, stiffness: 90});
  const wK = tw(t, weak, weak + 0.7, 0, 1, EASE);
  let bars = mix(BASE.map((v) => v * (0.25 + 0.75 * regrow)), STRONG, sK);
  bars = mix(bars, WEAK, wK);
  const panelBars = bars;

  const strongFlash = t >= strong ? Math.exp(-(t - strong) * 3) : 0;
  const weakFlash = t >= weak ? Math.exp(-(t - weak) * 3) : 0;
  const dollarUp = sK * (1 - wK);
  const gK = spr(t, goldGlow - 0.1, {damping: 18, stiffness: 70});

  return (
    <Camera cam={cam}>
      <Layer depth={0.25} blur={4}>
        <BgImage name="skyline" fallback={<SkylineArt t={t} />} />
      </Layer>
      <Layer depth={0.5}>
        <LightRays t={t} x={540} y={-120} color="#ffd9a0" opacity={0.25} spread={40} />
        <div style={{position: 'absolute', inset: 0, opacity: 0.92}}>
          <ChartScreen x={120} y={250} w={840} h={360} seed="nfp-main" color={wK > 0.5 ? C.red : C.green} progress={0} kind="line" flash={strongFlash * 0.6 + weakFlash * 0.4} opacity={0.9} />
          {/* live bars on the big screen follow the report */}
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            {panelBars.map((b, i) => {
              const h = 250 * b;
              const x = 200 + i * 145;
              return <rect key={i} x={x} y={580 - h} width={90} height={h} rx={8} fill={wK > 0.5 ? '#e2483b' : '#3ddc84'} opacity={0.9} />;
            })}
          </svg>
        </div>
        <Spot x={540} y={900} w={1000} h={700} color="rgba(255,200,120,0.25)" />
      </Layer>
      <Layer depth={0.85}>
        <Character
          id="nfp"
          t={t}
          x={540}
          y={1190}
          h={600}
          phase={0.4}
          bars={bars}
          smile={keys(t, [s.start, weak, weak + 0.5], [0.75, 0.75, -0.1])}
          anger={keys(t, [weak, weak + 0.5], [0, -0.4])}
          talk={Math.max(speech(t, 28.4, 29.6), speech(t, 29.9, 34.1, 1.05))}
          handR={keys(t, [s.start, s.start + 0.6, 29.6, strong, strong + 0.4, weak], [0, 0.9, 0.5, 0.5, 1, 0.2])}
          handL={0.3 + 0.4 * win(t, 30, 32.2)}
          glow={1.1 + 0.8 * strongFlash}
          look={keys(t, [33, strong, weak, goldGlow], [0, -0.6, 0, 0.7])}
          aura="rgba(255,210,107,0.5)"
          auraK={0.3}
        />
        <Arrow x={930} y={300} s={0.45} dir={-1} color={C.cool} opacity={win(t, weak + 0.25, s.end, 0.35, 0.3)} />
      </Layer>
      <Layer depth={1.08}>
        <Character
          id="dollar"
          t={t}
          x={170}
          y={1300}
          h={290}
          phase={0.25}
          dy={-80 * dollarUp}
          scale={1 + 0.12 * dollarUp - 0.05 * wK}
          smile={0.2 + 0.6 * dollarUp - 0.4 * wK}
          glow={1 + 1.0 * dollarUp}
          handL={0.8 * dollarUp}
          handR={0.8 * dollarUp}
          look={0.4}
          aura="rgba(61,220,132,0.8)"
          auraK={0.15 + 0.7 * dollarUp}
        />
        <Arrow x={330} y={1060 - 60 * sK} s={0.4} dir={1} color={C.green} opacity={dollarUp} />
        <Character
          id="gold"
          t={t}
          x={905}
          y={1300}
          h={215}
          phase={0.6}
          scale={1 + 0.1 * gK}
          dy={-20 * gK}
          brightness={0.85 + 0.35 * gK}
          smile={0.1 + 0.7 * gK}
          glow={1 + 1.4 * gK}
          handL={0.6 * gK}
          handR={0.6 * gK}
          look={-0.5}
          aura="rgba(255,205,90,0.95)"
          auraK={0.2 + 0.85 * gK}
        />
        {gK > 0.01 ? <Particles t={t} seed="nfp-spark" count={22} kind="spark" area={{x: 760, y: 900, w: 300, h: 420}} intensity={gK} /> : null}
      </Layer>
      <AbsoluteFill style={{background: '#9dffc8', opacity: strongFlash * 0.12, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: '#ffd27a', opacity: (t >= goldGlow ? Math.exp(-(t - goldGlow) * 2.5) : 0) * 0.15, mixBlendMode: 'screen'}} />
    </Camera>
  );
};
