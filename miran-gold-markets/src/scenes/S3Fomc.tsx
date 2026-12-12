/**
 * 3) FOMC / interest rates — violet-to-peach. A marble central-bank building rises from the
 * floor on a beam of light, a gavel strikes beside it, a glowing % with an arrow appears above.
 * Rates up: the arrow climbs, the dollar swells and brightens, the gold bar dims and sinks.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {Arrow, DollarSign, GoldBar, PercentSign} from '../three/objects/icons';
import {CentralBank, Gavel} from '../three/objects/props';
import {Glow, LightBeam, Particles, Shockwave, Sparkle} from '../three/fx';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, lerp, sp, wobble} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

const FLOOR = -1.55;

export const S3Fomc: React.FC = () => {
  const f = useCurrentFrame();
  const S = scene('fomc');
  const B = S.beatFrames;
  const P = PALETTES.fomc;
  const t = sceneTransition('fomc', f);

  // building rises from below the floor on a heavy spring
  const rise = sp(f, B.rise, 'heavy');
  const bankY = lerp(FLOOR - 3.2, FLOOR, rise);
  const beam = ease(f, [B.rise - 4, B.rise + 8], [0, 1]) * ease(f, [B.land + 6, B.land + sec(1.4)], [1, 0.25]);

  // gavel: pops in, raises, strikes, recoils, then leaves
  const gIn = sp(f, B.gavel - sec(0.75), 'pop');
  const gOut = ease(f, [sec(4.4), sec(4.9)], [0, 1], EASE.in);
  const raise = ease(f, [B.gavel - sec(0.6), B.gavel - 4], [0, -0.75], EASE.inOut);
  const strike = ease(f, [B.gavel - 4, B.gavel], [0, 0.75], EASE.in);
  const swing = raise + strike + wobble(f, B.gavel, 3.5, 6) * -0.12;
  const hit = ease(f, [B.gavel, B.gavel + 2], [0, 1]) * ease(f, [B.gavel + 2, B.gavel + 14], [1, 0]);

  // percent + arrow; between 4.2s and 5.6s the arrow flips down and back up ("raise or cut")
  const pIn = sp(f, B.percent, 'pop');
  const aIn = sp(f, B.percent + 6, 'pop');
  const flip = keys(f, [sec(4.3), sec(4.75), sec(5.2), sec(5.6)], [0, Math.PI, Math.PI, 0]);
  const up = sp(f, B.ratesUp, 'soft');
  const arrowY = 1.95 + up * 0.55 + bob(f, 2, 0.05);
  const pPulse = ease(f, [B.ratesUp, B.ratesUp + 6], [0, 1]) * ease(f, [B.ratesUp + 6, B.ratesUp + 30], [1, 0.35]);

  // dollar and gold enter after the gavel leaves
  const sideIn = sp(f, sec(5.0), 'pop');
  const swell = sp(f, B.dollarSwell, 'pop');
  const sink = ease(f, [B.goldSink, B.goldSink + sec(1.2)], [0, 1], EASE.inOut);

  const camX = keys(f, [0, S.durationInFrames], [-0.9, 0.9], EASE.soft);
  const base = {
    pos: [camX, 0.9, keys(f, [0, S.durationInFrames], [16.5, 14.6], EASE.soft)] as V3,
    target: [0, 0.35, 0] as V3,
    fov: 30,
  };
  const hero: V3 = t.out > 0 ? [0, 1.95, 0.3] : [0, 0.2, 0];
  useStageCamera(withTransition(base, hero, t));

  return (
    <>
      <Backdrop palette={P} glow={0.32 + beam * 0.18 + pPulse * 0.15} rays={0.14 + beam * 0.14} center={[0.5, 0.66]} raySpin={f * 0.001} />
      <Lights palette={P} env={0.9} rim={4.5} />
      <Particles kind="bokeh" color="#ffe0c8" count={22} seed={31} center={[0, 1, -10]} area={[18, 22, 4]} opacity={0.3} />
      <Particles kind="motes" color="#fff0e0" count={60} seed={32} center={[0, 0.5, -1]} area={[7, 9, 4]} opacity={0.35 + beam * 0.5} speed={0.35 + beam * 0.6} />

      {/* floor glow + light beam */}
      <Glow position={[0, FLOOR + 0.05, -0.3]} size={5} color="#ffc9a8" opacity={0.15 + beam * 0.35} />
      <LightBeam position={[0, FLOOR - 0.2, -0.4]} height={7} radiusBottom={1.5} radiusTop={2.6} color="#fff1e4" opacity={beam * 0.4} />

      <CentralBank position={[0, bankY, 0]} scale={0.74} rotation={[0, -0.12 + camX * 0.03, 0]} doorGlow={beam} />

      <Gavel position={[2.05, -0.75 + gOut * -2.2, 1.3]} rotation={[0.15, -0.45, 0]} scale={0.46 * gIn * (1 - gOut)} swing={swing} />
      <Sparkle position={[1.4, -1.0, 1.8]} at={B.gavel} size={1.4} life={18} color="#fff4e0" />
      <Shockwave position={[1.38, -1.02, 1.6]} at={B.gavel} maxSize={3.2} life={16} color="#ffe2c4" />
      <Glow position={[1.38, -1.02, 1.6]} size={1.6} color="#ffe0bd" opacity={hit * 0.8} />

      <group position={[-0.35, 1.95 + bob(f, 1, 0.06), 0.2]} rotation={[0.1, Math.sin(f / 40) * 0.35, 0]}>
        <PercentSign scale={0.62 * pIn * (1 + pPulse * 0.1)} glow={0.4 + pPulse * 1.4} />
      </group>
      <Glow position={[-0.35, 1.95, -0.3]} size={2.6} color="#e2c6ff" opacity={pIn * (0.35 + pPulse * 0.5)} />
      <Arrow position={[0.75, arrowY, 0.3]} rotation={[0, Math.sin(f / 35) * 0.3, flip]} scale={0.42 * aIn * (1 + up * 0.2)} glow={0.3 + up * 1.4} />
      <Sparkle position={[0.75, arrowY + 0.5, 0.8]} at={B.ratesUp + 8} size={1.1} life={20} color="#d9ffe9" />
      <Sparkle position={[-0.2, 2.5, 0.8]} at={B.percent + 4} size={1.2} life={20} color="#f1e3ff" />

      <DollarSign
        position={[-1.45, -0.55 + swell * 0.45 + bob(f, 3, 0.05), 1.2]}
        rotation={[0, Math.sin(f / 30) * 0.4, 0]}
        scale={0.46 * sideIn * (1 + swell * 0.32)}
        glow={swell * 1.6}
      />
      <Glow position={[-1.45, -0.1, 0.6]} size={2.4} color="#7dffc0" opacity={swell * 0.55} />
      <Sparkle position={[-1.55, 0.25, 1.6]} at={B.dollarSwell + 6} size={1} life={20} color="#d4ffe8" />

      <GoldBar
        position={[1.45, -0.6 - sink * 0.5 + bob(f, 4, 0.04) * (1 - sink), 1.2]}
        rotation={[0.45, -0.6 + Math.sin(f / 45) * 0.25, 0.05]}
        scale={0.46 * sideIn}
        dim={sink}
      />
    </>
  );
};
