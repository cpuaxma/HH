/**
 * 7) Caution — charcoal to warm amber. A glossy balance scale with the dollar on one pan and
 * gold + Bitcoin on the other keeps re-balancing; a question-mark glint pulses over a chart
 * line; two numbers (actual vs expected) slide in and compare.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {BitcoinCoin, DollarSign, GoldBar, Text3D} from '../three/objects/icons';
import {BalanceScale, NeonLine} from '../three/objects/props';
import {Glow, Particles, Sparkle} from '../three/fx';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, sp, wobble} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

const CHART: [number, number][] = [
  [-3.2, -0.3], [-2.4, 0.15], [-1.7, -0.1], [-1.0, 0.45], [-0.3, 0.1], [0.3, 0.75], [0.9, 0.2], [1.6, 0.55], [2.3, -0.05], [3.2, 0.35],
];

export const S7Caution: React.FC = () => {
  const f = useCurrentFrame();
  const S = scene('caution');
  const B = S.beatFrames;
  const P = PALETTES.caution;
  const t = sceneTransition('caution', f);
  const collapse = Math.pow(t.out, 1.6); // implode toward the centre before the CTA

  const scaleIn = sp(f, B.scaleIn - 9, 'heavy'); // already there as the camera emerges
  // the beam never settles: relationships shift with expectations
  const tilt =
    keys(f, [B.tiltA - 6, B.tiltA + 8, B.tiltB - 4, B.tiltB + 10, sec(4.2), sec(5.4)], [0, 0.2, 0.2, -0.17, -0.17, 0.06]) +
    wobble(f, B.tiltA + 8, 1.6, 3) * 0.04 +
    wobble(f, B.tiltB + 10, 1.6, 3) * 0.04;
  const hopA = Math.max(0, wobble(f, B.tiltA + 6, 2.5, 6)) * 0.12;
  const hopB = Math.max(0, wobble(f, B.tiltB + 8, 2.5, 6)) * 0.12;

  const chart = ease(f, [sec(0.4), sec(1.9)], [0, 1], EASE.inOut);
  const q = sp(f, B.question, 'pop');
  const qPulse = 0.5 + 0.5 * Math.sin(((f - B.question) / 30) * Math.PI * 2 * 1.1);

  const numIn = ease(f, [B.numbers, B.numbers + sec(0.7)], [0, 1], EASE.out);
  const cmp = sp(f, B.compare, 'snap');

  const base = {
    pos: [keys(f, [0, S.durationInFrames], [0.9, -0.7], EASE.soft), 1.0, keys(f, [0, S.durationInFrames], [15.2, 14.2], EASE.soft)] as V3,
    target: [0, 0.55, 0] as V3,
    fov: 30,
  };
  useStageCamera(withTransition(base, [0, 0.4, 0], t));
  const k = 1 - collapse;

  return (
    <>
      <Backdrop palette={P} glow={0.42 + cmp * 0.15} rays={0.15 + qPulse * q * 0.06} center={[0.5, 0.66]} raySpin={-f * 0.001} />
      <Lights palette={P} env={0.9} rim={4.5} />
      <Particles kind="bokeh" color="#ffd28a" count={24} seed={71} center={[0, 1, -10]} area={[18, 22, 4]} opacity={0.3 * k} />
      <Particles kind="motes" color="#ffe2b0" count={50} seed={72} center={[0, 0.5, -1]} area={[7, 8, 4]} opacity={0.3 * k} />

      <group scale={[k, k, k]} position={[0, collapse * 0.5, 0]}>
        <NeonLine id="caution" points={CHART} color="#ffc266" reveal={chart} position={[0, 1.55, -2.6]} width={0.07} boost={2.2} />
        <Text3D text="?" size={0.75} depth={0.16} kind="gold" position={[0.3, 2.75 + bob(f, 1, 0.06), -2.4]} rotation={[0, Math.sin(f / 30) * 0.4, 0]} scale={q * (1 - numIn)} glow={0.5 + qPulse * 1.6} />
        <Glow position={[0.3, 2.75, -2.8]} size={2.2} color="#ffbf5e" opacity={q * (1 - numIn) * (0.3 + qPulse * 0.45)} />
        {numIn < 0.3 && <Sparkle position={[0.62, 3.1, -2.0]} at={B.question + 4} every={26} size={0.9} life={20} color="#fff1cf" />}

        <BalanceScale
          position={[0, -1.65, 0.4]}
          rotation={[0, Math.sin(f / 60) * 0.15, 0]}
          scale={0.78 * scaleIn}
          tilt={tilt}
          left={<DollarSign position={[0, 0.48 + hopA, 0]} rotation={[0, Math.sin(f / 25) * 0.5, 0]} scale={0.42} glow={Math.max(0, -tilt) * 3} />}
          right={
            <>
              <GoldBar position={[-0.18, 0.2 + hopB, 0.05]} rotation={[0, 0.35, 0]} scale={0.42} glow={Math.max(0, tilt) * 2} />
              <BitcoinCoin position={[0.32, 0.62 + hopB, -0.1]} rotation={[0, Math.sin(f / 30) * 0.6, 0.15]} scale={0.3} />
            </>
          }
        />

        {/* actual vs expected: solid gold reading vs ghosted reading, then the gap */}
        <Text3D text="3.4%" size={0.42} depth={0.1} kind="white" position={[0.95 + (1 - numIn) * 3, 2.05 + bob(f, 2, 0.03), 0.6]} rotation={[0, -0.12, 0]} scale={numIn > 0 ? 1 + cmp * 0.08 : 0} glow={0.9 + cmp * 1.0} />
        <Text3D text="3.1%" size={0.42} depth={0.1} kind="white" opacity={0.55} position={[-0.95 - (1 - numIn) * 3, 2.05 + bob(f, 3, 0.03), 0.6]} rotation={[0, 0.12, 0]} scale={numIn > 0 ? 1 : 0} glow={0.1} />
        <Text3D text="+0.3" size={0.3} depth={0.06} kind="green" position={[0, 2.72, 0.9]} scale={cmp} glow={0.8} />
        <Sparkle position={[1.5, 2.35, 1.1]} at={B.compare} size={1.1} life={20} color="#fff1cf" />
      </group>
      <Glow position={[0, 0.4, 0]} size={2 + collapse * 6} color="#ffd98a" opacity={collapse * 0.9} />
    </>
  );
};
