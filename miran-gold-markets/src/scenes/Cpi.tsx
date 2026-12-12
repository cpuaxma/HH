// 4 · 18–28 s. Angry flaming CPI calendar, embers + heat shimmer, a page tears off, a green arrow
// rises (hotter than expected), dollar and gold react instantly.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {ChamberArt, ChartScreen, Particles, Spot} from '../components/Env';
import {Arrow} from '../components/Props';
import {EASE, EASE_OUT, shake, spr, tw, wave, win} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';
import {speech} from './Fomc';

const jolt = (t: number, ts: number) => (t < ts ? 0 : Math.exp(-(t - ts) * 5) * Math.cos((t - ts) * 15));

export const Cpi: React.FC<{t: number}> = ({t}) => {
  const s = scene('cpi');
  const flare = ev('cpi-flare');
  const tear = ev('page-tear');
  const up = ev('arrow-up');
  const react = ev('react');
  const sh = shake(t, [flare, react], 14, 6);
  const sh2 = shake(t, [up], 6, 7);
  const zoom = tw(t, s.start, s.end, 1.02, 1.12, EASE);
  const cam = {zoom, x: sh.x + sh2.x, y: sh.y + sh2.y - tw(t, s.start, s.end, 0, 30), rot: sh.r};

  const rise = spr(t, s.start + 0.05, {damping: 15, stiffness: 80});
  const flareK = t >= flare ? Math.exp(-(t - flare) * 2.5) : 0;
  const heat = 0.6 + 0.4 * flareK;
  const bf = 0.012 + 0.003 * Math.sin(t * 1.7);
  const bfy = 0.045 + 0.01 * Math.sin(t * 2.3 + 1);

  // page tear: a sheet lifts off and flies up-right
  const tp = tw(t, tear, tear + 1.1, 0, 1, EASE_OUT);
  const tearOn = t >= tear - 0.05 && tp < 1;

  const arrowK = spr(t, up - 0.15, {damping: 14, stiffness: 70});
  const reactJ = jolt(t, react);
  const reactShake = shake(t, [react], 12, 6);
  const reactGlow = t >= react ? Math.exp(-(t - react) * 1.8) : 0;
  const glare = (k: number) => 1 + 1.2 * k;

  return (
    <Camera cam={cam}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="heat" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={`${bf} ${bfy}`} numOctaves={2} seed={11} />
          <feDisplacementMap in="SourceGraphic" scale={10 * heat} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <Layer depth={0.3} blur={5} style={{filter: 'url(#heat) blur(5px)'}}>
        <ChamberArt tint="rgba(255,110,40,0.45)" />
        <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 45% at 50% 40%, rgba(255,90,30,0.28), rgba(0,0,0,0) 70%)'}} />
        <ChartScreen x={80} y={260} w={330} h={220} seed="cpi-a" color={C.red} progress={1} kind="line" drift={0.9} opacity={0.55} />
        <ChartScreen x={680} y={300} w={330} h={220} seed="cpi-b" color={C.ember} progress={1} kind="bars" drift={0.8} opacity={0.55} />
      </Layer>
      <Layer depth={0.6}>
        <Spot x={540} y={520} w={900 + 300 * flareK} h={800 + 300 * flareK} color={`rgba(255,120,40,${0.4 + 0.35 * flareK})`} />
        <Particles t={t} seed="cpi-embers" count={46} kind="ember" area={{x: 120, y: 120, w: 840, h: 1200}} intensity={0.8 + 0.4 * flareK} />
      </Layer>
      <Layer depth={0.9}>
        <div style={{position: 'absolute', inset: 0, filter: 'url(#heat)'}}>
          <Character
            id="cpi"
            t={t}
            x={540}
            y={1080}
            h={700}
            phase={0.5}
            dy={(1 - rise) * 500}
            scale={1 + 0.06 * flareK + 0.015 * wave(t, 0.9)}
            anger={0.95}
            smile={-0.55}
            talk={Math.max(speech(t, 20.1, 22.4, 1.15), speech(t, 24.3, 25.7, 1.2))}
            glow={1.3 + 1.2 * flareK}
            handL={0.35 + 0.35 * win(t, 22.6, 24.2)}
            handR={0.6}
            look={0.2 * Math.sin(t * 0.9)}
            aura="rgba(255,100,30,0.75)"
            auraK={0.5 + 0.4 * flareK}
          />
        </div>
        {tearOn ? (
          <div
            style={{
              position: 'absolute',
              left: 300,
              top: 620,
              width: 470,
              height: 520,
              borderRadius: 18,
              background: 'linear-gradient(180deg, #c62a22 0 22%, #fbf6ea 22% 100%)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.45)',
              transformOrigin: '50% 0%',
              transform: `translate(${tp * 520}px, ${-tp * 760}px) rotate(${tp * 38}deg) rotateX(${tp * 50}deg) scale(${1 - 0.45 * tp})`,
              opacity: (1 - tp) * tw(t, tear - 0.05, tear + 0.08),
            }}
          />
        ) : null}
        <div style={{position: 'absolute', inset: 0, opacity: tw(t, up - 0.2, up + 0.2)}}>
          <Arrow x={900} y={1020 - 430 * arrowK} s={0.75} dir={1} color={C.green} glow={1.6} />
          <div
            style={{
              position: 'absolute',
              left: 893,
              top: 1020 - 430 * arrowK + 100,
              width: 14,
              height: 430 * arrowK,
              background: 'linear-gradient(180deg, rgba(61,220,132,0.65), rgba(61,220,132,0))',
              filter: 'blur(4px)',
            }}
          />
        </div>
      </Layer>
      <Layer depth={1.08}>
        <Character
          id="dollar"
          t={t}
          x={160}
          y={1300}
          h={270}
          phase={0.15}
          dx={reactShake.x}
          dy={-26 * Math.max(0, reactJ)}
          squash={1 - 0.08 * reactJ}
          glow={glare(reactGlow)}
          smile={0.1 + 0.3 * reactGlow}
          look={0.6}
          handL={0.7 * reactGlow}
          handR={0.7 * reactGlow}
          aura="rgba(61,220,132,0.7)"
          auraK={0.2 + 0.5 * reactGlow}
        />
        <Character
          id="gold"
          t={t}
          x={920}
          y={1300}
          h={205}
          phase={0.7}
          dx={-reactShake.x}
          dy={-18 * Math.max(0, reactJ)}
          squash={1 - 0.08 * reactJ}
          glow={glare(reactGlow)}
          smile={0.05 - 0.4 * reactGlow}
          anger={-0.5 * reactGlow}
          look={-0.6}
          handL={0.7 * reactGlow}
          handR={0.7 * reactGlow}
          aura="rgba(255,200,90,0.6)"
          auraK={0.25 + 0.5 * reactGlow}
        />
      </Layer>
      <AbsoluteFill style={{background: '#ff9a50', opacity: flareK * 0.16, mixBlendMode: 'screen'}} />
    </Camera>
  );
};
