// 3 · 8–18 s. The Fed building speaks from the podium; gavel; rates up → dollar puffs up, gold slumps.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Camera, Layer} from '../components/Camera';
import {Character} from '../components/Character';
import {BgImage, ChamberArt, LightRays, Particles, Spot} from '../components/Env';
import {Arrow, Flag, Gavel, Podium} from '../components/Props';
import {EASE, EASE_OUT, keys, shake, spr, tw, win} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';

/** Syllable-like mouth motion inside a speaking window. */
export const speech = (t: number, a: number, b: number, rate = 1) => {
  const env = win(t, a, b, 0.15, 0.2);
  const syl = 0.55 * Math.max(0, Math.sin(t * 12.5 * rate)) + 0.45 * Math.max(0, Math.sin(t * 7.3 * rate + 1.1));
  return env * (0.15 + 0.85 * syl);
};

export const Fomc: React.FC<{t: number}> = ({t}) => {
  const s = scene('fomc');
  const g1 = ev('gavel-1');
  const g2 = ev('gavel-2');
  const puff = ev('dollar-puff');
  const slump = ev('gold-slump');
  const sh = shake(t, [g1, g2], 9, 7);
  const zoom = tw(t, s.start, s.end, 1.0, 1.13, EASE);
  const cam = {zoom, x: sh.x, y: sh.y + tw(t, s.start, s.end, 0, 50), rot: sh.r};

  const talk = Math.max(speech(t, 8.4, 9.1), speech(t, 10.0, 14.3), speech(t, 14.5, 15.9, 0.9));
  // gavel: lifted, strike, small lift, strike, rest
  const gAngle = keys(t, [s.start, g1 - 0.35, g1, g1 + 0.12, g2, g2 + 0.25], [10, 48, 0, 30, 0, 6], EASE);
  const imp = (ti: number) => (t >= ti ? Math.exp(-(t - ti) * 8) : 0);
  const impact = Math.max(imp(g1), imp(g2) * 0.8);

  const up1 = win(t, 12.7, 13.45, 0.25, 0.2);
  const down1 = win(t, 13.45, 14.25, 0.25, 0.2);
  const up2 = win(t, 14.45, 17.9, 0.35, 0.3);

  const puffK = spr(t, puff, {damping: 11, stiffness: 120});
  const slumpK = tw(t, slump, slump + 0.7, 0, 1, EASE);

  return (
    <Camera cam={cam}>
      <Layer depth={0.3} blur={5}>
        <BgImage name="fed-chamber" fallback={<ChamberArt />} />
      </Layer>
      <Layer depth={0.55}>
        <LightRays t={t} x={540} y={-150} color="#cfe3ff" opacity={0.42} spread={34} />
        <Spot x={540} y={620} w={900} h={900} color="rgba(190,215,255,0.28)" />
        <Particles t={t} seed="fomc-dust" count={30} kind="dust" area={{x: 120, y: 100, w: 840, h: 1100}} />
      </Layer>
      <Layer depth={0.85}>
        <Flag x={96} y={1230} s={0.78} t={t} />
        <Character id="fomc" t={t} x={540} y={960} h={660} phase={0.3} talk={talk} smile={0.1} anger={0.15} glow={1.15 + 0.6 * impact} look={keys(t, [9, 12, 15, 16.6], [0, 0.4, -0.6, 0.6])} handR={0.55 + 0.25 * impact} handL={0.25 * win(t, 10.2, 13.8, 0.4, 0.4)} shadow={false} />
        <Podium x={540} y={830} s={0.95} t={t} />
        <Gavel x={840} y={778} s={0.8} angle={gAngle} impact={impact} />
        <Arrow x={920} y={560} s={0.55} dir={1} color={C.green} opacity={up1} />
        <Arrow x={920} y={560} s={0.55} dir={-1} color={C.red} opacity={down1} />
        <Arrow x={920} y={540 - 30 * tw(t, 14.45, 15.2, 0, 1, EASE_OUT)} s={0.7} dir={1} color={C.green} opacity={up2} glow={1.5} />
      </Layer>
      <Layer depth={1.08}>
        <Character
          id="dollar"
          t={t}
          x={235}
          y={1300}
          h={300}
          phase={0.2}
          scale={1 + 0.2 * puffK}
          dy={-24 * puffK}
          smile={0.2 + 0.6 * puffK}
          glow={1 + 0.9 * puffK}
          handL={0.8 * puffK}
          handR={0.8 * puffK}
          look={0.5}
          aura="rgba(61,220,132,0.75)"
          auraK={0.2 + 0.7 * puffK}
        />
        <Character
          id="gold"
          t={t}
          x={860}
          y={1300}
          h={225}
          phase={0.65}
          squash={1 - 0.12 * slumpK}
          tilt={-5 * slumpK}
          brightness={1 - 0.28 * slumpK}
          smile={0.2 - 0.85 * slumpK}
          anger={-0.7 * slumpK}
          glow={1 - 0.45 * slumpK}
          look={-0.7 * Math.max(slumpK, puffK)}
          aura="rgba(255,200,90,0.6)"
          auraK={0.45 * (1 - slumpK)}
        />
      </Layer>
      <AbsoluteFill style={{background: '#fff3d0', opacity: impact * 0.12, mixBlendMode: 'screen'}} />
    </Camera>
  );
};
