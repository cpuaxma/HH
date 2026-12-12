/**
 * 1) HOOK — gold bar, Bitcoin coin and dollar sign hover side by side on deep navy.
 * A white sparkle flashes, a shockwave ring passes through and all three jolt and spin at once.
 * 2) GRID — continuous from the hook: the camera pulls back and the trio shrinks into a
 * glowing wall of chart screens that pulse in sync.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, useStageCamera, withTransition, V3} from '../three/core';
import {BitcoinCoin, DollarSign, GoldBar} from '../three/objects/icons';
import {ChartPanel} from '../three/objects/props';
import {Glow, Particles, Shockwave, Sparkle} from '../three/fx';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, lerp, sp, wobble} from '../design/motion';
import {beat, scene, sceneTransition, sec} from '../timeline';

const HOOK_LEN = scene('hook').durationInFrames;

/** Trio state as a function of frames since the hook started (continues into the grid scene). */
const Trio: React.FC<{f: number; shrink?: number; spread?: number}> = ({f, shrink = 0, spread = 0}) => {
  const B = scene('hook').beatFrames;
  const items = [
    {key: 'gold', x: -1.62, seed: 0, delay: 0},
    {key: 'btc', x: 0, seed: 1, delay: 4},
    {key: 'usd', x: 1.62, seed: 2, delay: 8},
  ];
  // the three nodes they shrink into on the central chart panel
  const nodes: V3[] = [
    [-0.55, -0.05, 0.1],
    [0.05, 0.28, 0.1],
    [0.6, 0.12, 0.1],
  ];
  return (
    <>
      {items.map((it, i) => {
        const inS = sp(f, B.objectsIn + it.delay, 'pop');
        const jolt = wobble(f, B.shock, 3.2, 4.2);
        const spin = ease(f, [B.shock, B.shock + sec(1.1)], [0, Math.PI * 2], EASE.out);
        const idle = (f / 30) * 0.35;
        const baseScale = it.key === 'btc' ? 0.7 : it.key === 'usd' ? 0.66 : 0.68;
        const s = baseScale * inS * lerp(1, 0.07, shrink);
        const x = lerp(it.x * (1 + spread), nodes[i][0], shrink);
        const y = lerp(bob(f, it.seed, 0.1) + jolt * 0.28, nodes[i][1], shrink);
        const z = lerp(jolt * -0.35, nodes[i][2], shrink);
        const glow = ease(f, [B.shock, B.shock + 3], [0, 1.2]) * ease(f, [B.shock + 6, B.shock + 24], [1, 0]) + shrink * 2.5;
        const rot: V3 =
          it.key === 'gold'
            ? [0.45 + jolt * 0.3, -0.5 + spin + idle * 0.6, 0.05]
            : [0.1 + jolt * 0.25, spin + Math.sin(idle) * 0.5, jolt * 0.2];
        const Comp = it.key === 'gold' ? GoldBar : it.key === 'btc' ? BitcoinCoin : DollarSign;
        return <Comp key={it.key} position={[x, y, z]} rotation={rot} scale={s} glow={glow} />;
      })}
    </>
  );
};

export const S1Hook: React.FC = () => {
  const f = useCurrentFrame();
  const B = scene('hook').beatFrames;
  const P = PALETTES.hook;
  const shake = wobble(f, B.shock, 5, 7) * 0.08;
  useStageCamera({
    pos: [shake, 0.35 + shake * 0.5, keys(f, [0, HOOK_LEN], [17.2, 15.4], EASE.soft)],
    target: [0, 0, 0],
    fov: 30,
  });
  const flash = ease(f, [B.shock - 2, B.shock + 2], [0, 1]) * ease(f, [B.shock + 2, B.shock + 16], [1, 0]);
  return (
    <>
      <Backdrop palette={P} glow={0.5 + flash * 0.35} rays={0.18 + flash * 0.25} raySpin={f * 0.0015} />
      <Lights palette={P} />
      <Particles kind="bokeh" color={P.rays} count={26} seed={3} center={[0, 0, -9]} area={[16, 22, 4]} opacity={0.35} />
      <Particles kind="motes" color={P.accent} count={70} seed={4} center={[0, 0, -2]} area={[9, 12, 5]} opacity={0.6} />
      <Trio f={f} />
      <Glow position={[0, 0, -0.5]} size={3 + flash * 3} color="#cfe0ff" opacity={flash * 0.45} />
      <Sparkle position={[0, 0.15, 1.2]} at={B.sparkle} size={2.6} life={22} intensity={3} />
      <Shockwave position={[0, 0, 0.2]} at={B.shock} maxSize={12} life={24} />
      <Sparkle position={[-1.6, 0.45, 0.8]} at={B.glint} size={0.9} life={20} color="#ffe9a8" />
      <Sparkle position={[0.35, 0.75, 0.8]} at={B.glint + 5} size={0.8} life={20} color="#ffd9a0" />
      <Sparkle position={[1.95, -0.4, 0.8]} at={B.glint + 10} size={0.8} life={20} color="#c9ffe6" />
    </>
  );
};

const PANELS: {pos: V3; kind: 'line' | 'candles'; seed: number}[] = [
  {pos: [0, 0, 0], kind: 'line', seed: 11},
  {pos: [-2.55, 1.75, -0.6], kind: 'candles', seed: 12},
  {pos: [2.55, 1.75, -0.6], kind: 'line', seed: 13},
  {pos: [-2.55, -1.75, -0.6], kind: 'line', seed: 14},
  {pos: [2.55, -1.75, -0.6], kind: 'candles', seed: 15},
  {pos: [0, 3.5, -1.2], kind: 'candles', seed: 16},
  {pos: [0, -3.5, -1.2], kind: 'candles', seed: 17},
  {pos: [-2.55, 5.25, -1.8], kind: 'line', seed: 18},
  {pos: [2.55, 5.25, -1.8], kind: 'candles', seed: 19},
  {pos: [-2.55, -5.25, -1.8], kind: 'candles', seed: 20},
  {pos: [2.55, -5.25, -1.8], kind: 'line', seed: 21},
  {pos: [-5.1, 0, -1.5], kind: 'candles', seed: 22},
  {pos: [5.1, 0, -1.5], kind: 'line', seed: 23},
];

export const S2Grid: React.FC = () => {
  const f = useCurrentFrame();
  const B = scene('grid').beatFrames;
  const P = PALETTES.grid;
  const t = sceneTransition('grid', f);
  const fh = f + HOOK_LEN; // frames since the hook started, for continuity
  const pull = ease(f, [0, sec(1.6)], [0, 1], EASE.inOut);
  const base = {
    pos: [0, lerp(0.35, 0.6, pull), lerp(15.4, 21, pull) + ease(f, [sec(1.6), sec(3)], [0, -1.6], EASE.soft)] as V3,
    target: [0, lerp(0, 0.15, pull), 0] as V3,
    fov: 30,
    roll: ease(f, [0, sec(3)], [0, -0.04]),
  };
  useStageCamera(withTransition(base, [0, 0, 0], t));
  const shrink = ease(f, [sec(0.2), sec(1.3)], [0, 1], EASE.inOut);
  // all screens pulse together on a steady beat
  const period = sec(0.6);
  const phase = Math.max(0, f - B.pulse);
  const pulse = f < B.pulse ? 0 : Math.pow(Math.max(0, Math.cos(((phase % period) / period) * Math.PI)), 6) * ease(f, [B.pulse, B.pulse + 2], [0, 1]);
  return (
    <>
      <Backdrop palette={P} glow={0.5 + pulse * 0.25} rays={0.18 + pulse * 0.1} raySpin={fh * 0.0015} timeOffset={HOOK_LEN / 30} />
      <Lights palette={P} />
      <Particles kind="bokeh" color={P.rays} count={26} seed={3} center={[0, 0, -9]} area={[16, 22, 4]} opacity={0.35} timeOffset={HOOK_LEN / 30} />
      <Particles kind="motes" color={PALETTES.hook.accent} count={70} seed={4} center={[0, 0, -2]} area={[9, 12, 5]} opacity={0.6 * (1 - pull)} timeOffset={HOOK_LEN / 30} />
      {PANELS.map((p, i) => {
        const d = Math.hypot(p.pos[0], p.pos[1]);
        const appear = sp(f, B.gridIn + d * 2.2, 'soft');
        const reveal = ease(f, [B.gridIn + d * 2, B.gridIn + d * 2 + sec(0.9)], [0, 1], EASE.out);
        return (
          <ChartPanel
            key={i}
            position={[p.pos[0], p.pos[1] + bob(f, i, 0.05), p.pos[2] - (1 - appear) * 3]}
            rotation={[0, -p.pos[0] * 0.04, 0]}
            scale={appear}
            seed={p.seed}
            kind={p.kind}
            pulse={pulse}
            reveal={reveal}
            tint={i % 2 ? '#5ff2c8' : '#5aa9ff'}
          />
        );
      })}
      <Trio f={fh} shrink={shrink} />
      <Sparkle position={[0, 0.2, 0.6]} at={sec(1.25)} size={1.6} life={20} color="#bfffe9" />
    </>
  );
};
