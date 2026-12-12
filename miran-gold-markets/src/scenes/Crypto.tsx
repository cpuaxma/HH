// 6 · 39–46 s. The Fed lowers its podium (lower rates); a calm, glowing Bitcoin is lifted by a soft rising light.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {LightRays, Particles, Spot} from '../components/Env';
import {Arrow, Podium} from '../components/Props';
import {EASE, EASE_OUT, keys, tw, win} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';
import {speech} from './Fomc';

export const Crypto: React.FC<{t: number}> = ({t}) => {
  const s = scene('crypto');
  const down = ev('podium-down');
  const lift = ev('btc-rise');
  const clink = ev('btc-clink');
  const zoom = tw(t, s.start, s.end, 1.0, 1.09, EASE);
  const cam = {zoom, x: tw(t, s.start, s.end, 25, -25), y: tw(t, s.start, s.end, 0, -40), rot: 0};

  const pd = tw(t, down - 0.2, down + 0.9, 0, 1, EASE);
  const up = tw(t, lift - 0.3, s.end - 0.4, 0, 1, EASE);
  const light = tw(t, lift - 0.6, lift + 1.0, 0, 1, EASE_OUT);
  const glint = t >= clink ? Math.exp(-(t - clink) * 3) : 0;
  const glintX = tw(t, clink - 0.15, clink + 0.5, -1, 1, EASE);

  return (
    <Camera cam={cam}>
      <Layer depth={0.25}>
        <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 70% at 60% 75%, #1c1640 0%, #0b0d22 45%, #04050b 100%)'}} />
        <Spot x={700} y={1500} w={1300} h={900} color={`rgba(255,170,70,${0.18 + 0.3 * light})`} />
        <Spot x={260} y={600} w={800} h={900} color="rgba(120,160,255,0.22)" />
      </Layer>
      <Layer depth={0.55} blur={2.5}>
        <Character id="fomc" t={t} x={250} y={930} h={430} phase={0.3} brightness={0.75} talk={speech(t, 39.3, 40.6)} smile={0.35} glow={1.1} look={0.7} handR={0.4 * win(t, 39.3, 41)} shadow={false} />
        <Podium x={250} y={830 + 150 * pd} s={0.55} t={t} />
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 46%, rgba(5,6,12,1) 58%)'}} />
        <Arrow x={470} y={520 + 60 * pd} s={0.45} dir={-1} color={C.cool} opacity={win(t, down - 0.1, s.end, 0.4, 0.4)} />
      </Layer>
      <Layer depth={0.8}>
        <LightRays t={t} x={700} y={1650} color="#ffc27a" opacity={0.55 * light} spread={30} angle={0} length={1700} count={8} />
        <div
          style={{
            position: 'absolute',
            left: 700 - 210,
            top: 300,
            width: 420,
            height: 1400,
            background: 'linear-gradient(0deg, rgba(255,190,110,0.55), rgba(255,190,110,0))',
            filter: 'blur(40px)',
            opacity: light,
            mixBlendMode: 'screen',
          }}
        />
        <Particles t={t} seed="btc-spark" count={36} kind="spark" color="#ffc77a" area={{x: 480, y: 300, w: 440, h: 1200}} intensity={0.3 + 0.7 * light} />
      </Layer>
      <Layer depth={1}>
        <Character
          id="bitcoin"
          t={t}
          x={700}
          y={1190 - 210 * up}
          h={360}
          phase={0.8}
          float
          scale={1 + 0.05 * up}
          smile={0.55}
          glow={1.2 + 0.6 * light + 0.8 * glint}
          look={keys(t, [s.start, down, down + 1.2], [0, -0.7, 0])}
          handL={0.3 + 0.3 * up}
          handR={0.3 + 0.3 * up}
          aura="rgba(255,170,60,0.9)"
          auraK={0.35 + 0.55 * light}
          shadow={false}
        />
        {glint > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: 700 + glintX * 150 - 60,
              top: 1190 - 210 * up - 260,
              width: 120,
              height: 120,
              background: 'radial-gradient(closest-side, rgba(255,255,255,0.95), rgba(255,255,255,0))',
              opacity: glint,
              mixBlendMode: 'screen',
            }}
          />
        ) : null}
      </Layer>
    </Camera>
  );
};
