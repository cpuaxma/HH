/**
 * 4) CPI / inflation — crimson-to-black. A glossy red shopping basket and price tag inflate
 * and float up like a balloon while the tag's number ticks upward, with heat glow and embers.
 * A green arrow shoots up; the dollar and gold shake once and shift position.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {Arrow, DollarSign, GoldBar} from '../three/objects/icons';
import {Basket, PriceTag} from '../three/objects/props';
import {Glow, Particles, Sparkle} from '../three/fx';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, sp, wobble} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

/** The tag's reading ticks upward (English digits). */
const READINGS = ['2.9%', '3.0%', '3.1%', '3.3%', '3.4%', '3.6%'];
const TICKS = [0, 2.2, 2.8, 3.4, 4.0, 4.5].map(sec);

export const S4Cpi: React.FC = () => {
  const f = useCurrentFrame();
  const S = scene('cpi');
  const B = S.beatFrames;
  const P = PALETTES.cpi;
  const t = sceneTransition('cpi', f);

  const tagIn = sp(f, B.tagIn - 9, 'pop'); // already there as the camera emerges
  const inflate = ease(f, [B.inflate, B.arrow], [0, 1], EASE.inOut);
  // balloon breathing: squash & stretch that settles as it inflates
  const breathe = Math.sin(((f - B.inflate) / 30) * Math.PI * 2 * 0.9) * 0.045 * ease(f, [B.inflate, B.inflate + 10]);
  const s = 0.62 + inflate * 0.36;
  const lift = inflate * 0.75 + bob(f, 1, 0.07);
  let tick = 0;
  TICKS.forEach((tk, i) => {
    if (f >= tk) tick = i;
  });
  const tickF = f - TICKS[tick];
  const tickPop = tick > 0 ? Math.exp(-tickF / 4) * Math.min(1, tickF / 1.5) : 0;
  const heat = 0.25 + inflate * 0.75;

  const arrowP = ease(f, [B.arrow, B.arrow + 13], [0, 1], EASE.out);
  const arrowY = -5 + arrowP * 6.3 + bob(f, 2, 0.05) * arrowP;

  const sideIn = sp(f, B.arrow + sec(0.6), 'pop');
  const shake = wobble(f, B.shake, 6, 5);
  const shift = ease(f, [B.shift, B.shift + sec(1.0)], [0, 1], EASE.inOut);
  const shift2 = ease(f, [sec(7.9), sec(8.8)], [0, 1], EASE.inOut);

  const base = {
    pos: [keys(f, [0, S.durationInFrames], [0.7, -0.6], EASE.soft) + shake * 0.06, 0.3, keys(f, [0, S.durationInFrames], [15.6, 14.4], EASE.soft)] as V3,
    target: [0, 0.4, 0] as V3,
    fov: 30,
  };
  const hero: V3 = [0, 0.3 + lift, 0.4];
  useStageCamera(withTransition(base, hero, t));

  return (
    <>
      <Backdrop palette={P} glow={0.45 + heat * 0.45 + tickPop * 0.1} rays={0.14 + heat * 0.2} center={[0.5, 0.62]} raySpin={-f * 0.0012} />
      <Lights palette={P} env={0.8} rim={5.5} />
      <Particles kind="bokeh" color="#ff6a4a" count={24} seed={41} center={[0, 0, -10]} area={[18, 22, 4]} opacity={0.32} />
      <Particles kind="embers" color="#ff8a3d" count={110} seed={42} center={[0, 0.6, -0.5]} area={[6.5, 8, 4]} opacity={ease(f, [B.tagIn, B.inflate + 20]) * (0.5 + heat * 0.6)} speed={0.7 + heat * 0.9} />

      <Glow position={[0, 0.35 + lift, -1.2]} size={4.5 + inflate * 3} color="#ff4a2a" opacity={heat * 0.75} />
      <group position={[0, 0.0 + lift, 0]} scale={[s * (1 - breathe), s * (1 + breathe), s * (1 - breathe)]}>
        <Basket position={[0, -0.45, 0]} rotation={[0.42, -0.35 + Math.sin(f / 40) * 0.2, 0]} scale={tagIn} glow={heat * 0.4} />
        <PriceTag
          position={[0.95, 0.75, 0.9]}
          rotation={[0.05, -0.25 + Math.sin(f / 33) * 0.18, 0.32 + wobble(f, TICKS[tick], 3, 5) * 0.08]}
          scale={tagIn * 0.82 * (1 + tickPop * 0.08)}
          label={READINGS[tick]}
          glow={tickPop * 0.8 + inflate * 0.25}
        />
      </group>
      {TICKS.slice(1).map((tk, i) => (
        <Sparkle key={i} position={[1.3, 1.25 + lift, 1.4]} at={tk} size={0.7} life={14} color="#ffd2b8" />
      ))}

      <Arrow position={[-1.45, arrowY, 0.6]} rotation={[0, Math.sin(f / 30) * 0.3, -0.05]} scale={0.55 * (arrowP > 0 ? 1 : 0)} glow={0.6 + arrowP * 1.4} />
      <Sparkle position={[-1.45, arrowY + 0.75, 1.0]} at={B.arrow + 11} size={1.6} life={22} color="#c9ffd9" />

      <DollarSign
        position={[-1.35 + shake * 0.12, -0.75 + shift * 0.5 + shift2 * 0.15, 1.4]}
        rotation={[0, Math.sin(f / 28) * 0.4, shake * 0.12]}
        scale={0.44 * sideIn * (1 + shift * 0.15)}
        glow={shift * 1.2 + Math.abs(shake) * 0.8}
      />
      <GoldBar
        position={[1.1 + shake * 0.12 + shift * 0.2, -0.8 - shift * 0.25 - shift2 * 0.08, 1.6]}
        rotation={[0.5, -0.5 + shake * 0.15, 0.04]}
        scale={0.42 * sideIn}
        dim={shift * 0.45}
        glow={Math.abs(shake) * 0.6}
      />
    </>
  );
};
