/**
 * 6) Crypto — deep teal to black. A Bitcoin coin floats, lifted by a soft rising light while
 * the % below it shrinks (lower rates); then the coin multiplies into glowing orbiting copies.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {BitcoinCoin, PercentSign} from '../three/objects/icons';
import {Glow, LightBeam, Particles, Sparkle} from '../three/fx';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, sp} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

const COPIES = 6;

export const S6Crypto: React.FC = () => {
  const f = useCurrentFrame();
  const S = scene('crypto');
  const B = S.beatFrames;
  const P = PALETTES.crypto;
  const t = sceneTransition('crypto', f);

  const coinIn = sp(f, B.coinIn - 9, 'pop'); // already there as the camera emerges
  const shrink = ease(f, [B.shrink, B.shrink + sec(1.1)], [0, 1], EASE.inOut);
  const lift = shrink * 0.55;
  const multiply = ease(f, [B.multiply, B.multiply + sec(1.1)], [0, 1], EASE.out);
  const glow = ease(f, [B.glow, B.glow + sec(0.8)], [0, 1], EASE.inOut);
  const coinY = 0.75 + lift + bob(f, 0, 0.08);
  const spinY = (f / 30) * 0.9;

  const base = {
    pos: [Math.sin(f / 70) * 0.8, 0.6 + multiply * 0.6, keys(f, [0, sec(3), S.durationInFrames], [13.2, 13.8, 15.5], EASE.soft)] as V3,
    target: [0, 0.35 + lift * 0.5, 0] as V3,
    fov: 30,
  };
  useStageCamera(withTransition(base, [0, coinY, 0], t));

  return (
    <>
      <Backdrop palette={P} glow={0.38 + lift * 0.3 + glow * 0.2} rays={0.16 + multiply * 0.12 + glow * 0.12} center={[0.5, 0.63]} raySpin={f * 0.0016} />
      <Lights palette={P} env={0.95} rim={5} />
      <Particles kind="bokeh" color="#8ff6ff" count={24} seed={61} center={[0, 1, -10]} area={[18, 22, 4]} opacity={0.3} />
      <Particles kind="motes" color="#c8fbff" count={90} seed={62} center={[0, 0, -0.5]} area={[4.5, 8, 3]} opacity={0.4 + shrink * 0.5} speed={0.4 + shrink * 0.8} />
      <LightBeam position={[0, -2.2, -0.5]} height={6.5} radiusBottom={0.9} radiusTop={2} color="#bff9ff" opacity={0.18 + shrink * 0.45} />
      <Glow position={[0, coinY, -0.8]} size={3.2 + glow * 2} color="#6ff2ff" opacity={0.35 + shrink * 0.25 + glow * 0.4} />

      <BitcoinCoin position={[0, coinY, 0]} rotation={[0.12, spinY, 0.05]} scale={0.95 * coinIn} glow={0.05 + glow * 0.4} />

      {/* orbiting copies on a tilted ring */}
      <group position={[0, coinY, 0]} rotation={[0.38, 0, 0.18]}>
        {Array.from({length: COPIES}, (_, i) => {
          const a = (i / COPIES) * Math.PI * 2 + (f / 30) * 0.75;
          const r = 0.2 + multiply * 1.85;
          return (
            <BitcoinCoin
              key={i}
              position={[Math.cos(a) * r, 0, Math.sin(a) * r]}
              rotation={[-0.38, spinY * 1.3 + i, 0]}
              scale={0.4 * multiply}
              glow={0.15 + glow * 0.6}
            />
          );
        })}
      </group>
      <Sparkle position={[0.3, coinY + 0.5, 1.2]} at={B.coinIn + 8} size={1.3} life={20} color="#e6fdff" />
      <Sparkle position={[-1.6, coinY + 0.3, 1]} at={B.multiply + 12} size={0.9} life={18} color="#fff2d6" />
      <Sparkle position={[1.7, coinY - 0.3, 1]} at={B.multiply + 18} size={0.9} life={18} color="#fff2d6" />
      <Sparkle position={[0, coinY + 0.2, 1.4]} at={B.glow} size={2} life={22} color="#e6fdff" />

      <PercentSign
        position={[0, -0.85, 0.3]}
        rotation={[0.1, Math.sin(f / 35) * 0.4, 0]}
        scale={0.56 * sp(f, B.coinIn + 6, 'pop') * (1 - shrink * 0.5) * (1 - multiply * 0.2)}
        glow={0.3 - shrink * 0.15}
        dim={shrink * 0.3}
        kind="teal"
      />
    </>
  );
};
