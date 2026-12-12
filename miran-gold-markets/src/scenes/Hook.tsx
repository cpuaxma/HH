// 1 + 2 · 0–8 s. Dark trading floor: gold, dollar and Bitcoin jolt at the same instant (shockwave),
// then the camera pulls back to reveal flashing economic screens all around them.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {BgImage, ChartScreen, LightRays, Particles, Spot, TradingFloorArt} from '../components/Env';
import {EASE, keys, shake, tw, wave} from '../motion';
import {ev} from '../timeline';

const jolt = (t: number, ts: number) => (t < ts ? 0 : Math.exp(-(t - ts) * 4.5) * Math.cos((t - ts) * 13));
const hop = (t: number, ts: number) => (t < ts || t > ts + 0.5 ? 0 : Math.sin(((t - ts) / 0.5) * Math.PI));

const SCREENS = [
  {x: -150, y: 150, w: 330, h: 230, c: '#3ddc84', k: 'line' as const},
  {x: 380, y: 60, w: 320, h: 220, c: '#d9b25a', k: 'candles' as const},
  {x: 900, y: 150, w: 330, h: 230, c: '#e2483b', k: 'line' as const},
  {x: -170, y: 520, w: 300, h: 210, c: '#d9b25a', k: 'bars' as const},
  {x: 950, y: 520, w: 300, h: 210, c: '#3ddc84', k: 'candles' as const},
  {x: -150, y: 1330, w: 320, h: 220, c: '#e2483b', k: 'candles' as const},
  {x: 910, y: 1330, w: 320, h: 220, c: '#d9b25a', k: 'line' as const},
  {x: 380, y: 1480, w: 320, h: 200, c: '#3ddc84', k: 'bars' as const},
];

export const Hook: React.FC<{t: number}> = ({t}) => {
  const ts = ev('shock');
  const pb = ev('pullback');
  const sh = shake(t, [ts], 28, 5);
  const zoom = keys(t, [0, ts, 4.9, pb + 1.3, 8.2], [1.0, 1.05, 1.1, 0.8, 0.78], EASE);
  const cam = {zoom, x: sh.x, y: sh.y - tw(t, pb, pb + 1.3, 0, 60), rot: sh.r};
  const ring = t >= ts ? (t - ts) / 0.9 : -1;
  const flicker = t >= ts ? Math.exp(-(t - ts) * 3) : 0;
  const j = jolt(t, ts);
  const hp = hop(t, ts);
  const glow = 1 + 1.6 * (t >= ts ? Math.exp(-(t - ts) * 2.2) : 0);
  const startled = t >= ts ? Math.exp(-(t - ts) * 1.6) : 0;
  const nervousLook = t > 1.8 ? 0.8 * Math.sin((t - 1.8) * 1.6) : 0;
  const reveal = tw(t, pb, pb + 1.3);

  const common = (side: number, phase: number) => ({
    t,
    phase,
    squash: 1 - 0.11 * j,
    tilt: side * 6 * j,
    dy: -55 * hp,
    glow,
    smile: 0.15 - 0.55 * startled,
    talk: 0.5 * startled * (t > ts + 0.05 ? 1 : 0),
    anger: -0.6 * startled,
    handL: 0.9 * startled,
    handR: 0.9 * startled,
  });

  return (
    <Camera cam={cam}>
      <Layer depth={0.35} blur={7}>
        <BgImage name="trading-floor" fallback={<TradingFloorArt t={t} flicker={flicker} />} />
        <AbsoluteFill style={{background: 'rgba(3,5,10,0.35)'}} />
      </Layer>
      <Layer depth={0.6}>
        <LightRays t={t} x={540} y={-120} color="#9fc4ff" opacity={0.28 + 0.25 * flicker} spread={46} />
        <Spot x={540} y={1080} w={1100} h={360} color="rgba(217,178,90,0.35)" />
      </Layer>
      <Layer depth={0.85}>
        {SCREENS.map((s, i) => {
          const at = pb + 0.25 + i * 0.12;
          const o = tw(t, at, at + 0.4);
          const fl = t > at ? Math.exp(-(t - at) * 4) + 0.25 * Math.max(0, Math.sin((t - at) * 5 + i)) * tw(t, at + 0.5, at + 1) : 0;
          return (
            <div key={i} style={{opacity: o, transform: `scale(${0.85 + 0.15 * o})`, transformOrigin: `${s.x + s.w / 2}px ${s.y + s.h / 2}px`, position: 'absolute', inset: 0}}>
              <ChartScreen x={s.x} y={s.y} w={s.w} h={s.h} seed={`hook-${i}`} color={s.c} progress={tw(t, at, at + 0.9)} flash={fl} kind={s.k} drift={i % 2 ? -0.5 : 0.7} />
            </div>
          );
        })}
      </Layer>
      <Layer depth={1}>
        {ring >= 0 && ring <= 1 ? (
          <div
            style={{
              position: 'absolute',
              left: 540 - 700,
              top: 1000 - 700,
              width: 1400,
              height: 1400,
              borderRadius: '50%',
              border: `${10 * (1 - ring) + 2}px solid rgba(255,231,163,${0.7 * (1 - ring)})`,
              boxShadow: `0 0 60px rgba(255,231,163,${0.5 * (1 - ring)})`,
              transform: `scale(${0.05 + ring * 1.1})`,
            }}
          />
        ) : null}
        <Character id="dollar" x={190} y={1185} h={360} {...common(-1, 0.1)} look={0.6 + nervousLook} aura="rgba(61,220,132,0.55)" auraK={0.35 + 0.5 * startled} />
        <Character id="gold" x={545} y={1190} h={300} {...common(1, 0.45)} look={nervousLook} aura="rgba(255,200,90,0.6)" auraK={0.45 + 0.5 * startled} />
        <Character id="bitcoin" x={890} y={1185} h={290} {...common(1, 0.8)} look={-0.6 + nervousLook} aura="rgba(247,147,26,0.55)" auraK={0.35 + 0.5 * startled} />
        <Particles t={t} seed="hook-dust" count={26} kind="dust" />
      </Layer>
      <AbsoluteFill style={{background: '#fff8e0', opacity: t >= ts ? 0.35 * Math.exp(-(t - ts) * 9) : 0, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: 'rgba(0,0,0,1)', opacity: 0.25 * (1 - reveal) * (0.6 + 0.4 * wave(t, 6))}} />
    </Camera>
  );
};
