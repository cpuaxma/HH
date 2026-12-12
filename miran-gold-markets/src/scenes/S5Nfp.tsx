/**
 * 5) NFP / jobs — emerald-to-navy. A glossy briefcase opens; people icons and a rising bar
 * chart pour out and form a city skyline. Split moment: strong report → the dollar lights up
 * and rises; weak report → the bars dip and the gold bar glows warmly.
 */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {DollarSign, GoldBar} from '../three/objects/icons';
import {Briefcase, Person, Skyline} from '../three/objects/props';
import {Glow, Particles, Sparkle} from '../three/fx';
import {makeMaterial, neon} from '../three/materials';
import {PALETTES} from '../design/theme';
import {EASE, bob, ease, keys, lerp, rand, sp} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

const HEIGHTS = [1.25, 1.9, 1.45, 2.45, 1.7, 2.75, 2.05, 1.5, 2.25];
const SKY_Y = -1.05;
const SKY_Z = -1.6;
const N_PEOPLE = 14;

export const S5Nfp: React.FC = () => {
  const f = useCurrentFrame();
  const S = scene('nfp');
  const B = S.beatFrames;
  const P = PALETTES.nfp;
  const t = sceneTransition('nfp', f);
  const personMat = useMemo(() => makeMaterial('white', {color: '#f4fffb', emissive: '#9fffe0', emissiveIntensity: 0.45}), []);
  const divider = useMemo(() => neon('#bfffe9', 2), []);

  const caseIn = sp(f, B.caseIn - 9, 'pop'); // already there as the camera emerges
  const open = sp(f, B.open, 'soft');
  const caseAway = ease(f, [B.skyline + sec(0.6), B.skyline + sec(1.4)], [0, 1], EASE.inOut);
  const caseY = -0.45 - caseAway * 0.8;

  // strong vs weak report
  const strong = sp(f, B.strong, 'pop') * (1 - ease(f, [B.weak, B.weak + sec(0.8)]));
  const weak = ease(f, [B.weak, B.weak + sec(0.9)], [0, 1], EASE.inOut);
  const goldGlow = ease(f, [B.weak + sec(0.4), B.goldGlow + sec(0.4)], [0, 1], EASE.inOut);

  const grow = HEIGHTS.map((_, i) => {
    const g = sp(f, B.pour + 6 + i * 5, 'soft');
    return g * (1 + strong * 0.14 * (0.6 + rand(i, 3) * 0.8)) * (1 - weak * (0.32 + rand(i, 5) * 0.22));
  });

  const n = HEIGHTS.length;
  const towerX = (i: number) => (i - (n - 1) / 2) * 0.62;
  const towerZ = (i: number) => SKY_Z + (rand(i, 7) - 0.5) * 0.4;
  const sideIn = sp(f, B.strong - sec(0.45), 'pop');

  const base = {
    pos: [keys(f, [0, S.durationInFrames], [-0.8, 0.8], EASE.soft), keys(f, [0, sec(5), S.durationInFrames], [0.4, 1.1, 0.8]), keys(f, [0, sec(5), S.durationInFrames], [14.2, 15.8, 14.8], EASE.soft)] as V3,
    target: [0, 0.3, 0] as V3,
    fov: 30,
  };
  const hero: V3 = t.out > 0 ? [1.15, -0.25, 1.5] : [0, -0.4, 0];
  useStageCamera(withTransition(base, hero, t));

  return (
    <>
      <Backdrop palette={P} glow={0.5 + open * 0.15 + strong * 0.2} rays={0.18 + strong * 0.15} center={[0.5, 0.6]} raySpin={f * 0.0012} />
      <Lights palette={P} env={0.95} rim={5} />
      <Particles kind="bokeh" color="#8affd0" count={24} seed={51} center={[0, 1, -10]} area={[18, 22, 4]} opacity={0.3} />
      <Particles kind="motes" color="#bfffe9" count={60} seed={52} center={[0, 0.4, -1]} area={[7, 8, 4]} opacity={0.35} />

      <Skyline position={[0, SKY_Y, SKY_Z]} heights={HEIGHTS} grow={grow} windows={0.4 + strong * 1.4 - weak * 0.25} capColor="#7dffd0" capBoost={0.6 + strong - weak * 0.4} />

      {/* people stream out of the case in arcs and land on the rooftops */}
      {Array.from({length: N_PEOPLE}, (_, i) => {
        const start = B.pour + i * 3;
        const p = ease(f, [start, start + sec(0.9)], [0, 1], EASE.soft);
        if (p <= 0) return null;
        const onRoof = i < n;
        const ti = onRoof ? (i * 4) % n : 0;
        const tx = onRoof ? towerX(ti) : (rand(i, 9) - 0.5) * 4.6;
        const ty = onRoof ? SKY_Y + HEIGHTS[ti] * grow[ti] + 0.04 : SKY_Y - 0.05;
        const tz = onRoof ? towerZ(ti) : SKY_Z + 0.9 + rand(i, 11) * 0.5;
        const sx = 0;
        const sy = caseY + 0.8;
        const sz = 0.2;
        const arc = Math.sin(p * Math.PI) * (1.6 + rand(i, 13) * 0.8);
        const fade = 1 - caseAway * 0; // people stay
        return (
          <Person
            key={i}
            material={personMat}
            position={[lerp(sx, tx, p), lerp(sy, ty, p) + arc, lerp(sz, tz, p)]}
            rotation={[0, (1 - p) * 3, 0]}
            scale={0.6 * Math.min(1, p * 4) * fade}
          />
        );
      })}

      <Briefcase position={[0, caseY, 0.2]} rotation={[0.28, -0.3 + Math.sin(f / 40) * 0.12, 0]} scale={0.72 * caseIn * (1 - caseAway)} open={open} innerGlow={open * (1 - caseAway)} />
      <Glow position={[0, caseY + 0.6, 0]} size={3.4} color="#7dffd0" opacity={open * (1 - caseAway) * 0.6} />
      <Sparkle position={[0, caseY + 0.9, 0.9]} at={B.open + 4} size={1.4} life={20} color="#d6fff0" />
      <Sparkle position={[1.1, 0.95, -0.6]} at={B.skyline} size={1.2} life={22} color="#d6fff0" />

      {/* split moment */}
      <mesh position={[0, -0.15, 0.9]} material={divider} scale={[1, sideIn * (1 - caseAway * 0) * Math.max(0.001, ease(f, [B.strong - 10, B.strong + 8])), 1]}>
        <boxGeometry args={[0.025, 2.0, 0.02]} />
      </mesh>
      <DollarSign
        position={[-1.15, -0.55 + strong * 0.75 + bob(f, 1, 0.05), 1.5]}
        rotation={[0, Math.sin(f / 30) * 0.4, 0]}
        scale={0.5 * sideIn * (1 + strong * 0.28)}
        glow={strong * 1.8}
        dim={weak * 0.45}
      />
      <Glow position={[-1.15, 0.1, 1.0]} size={2.8} color="#6dffb8" opacity={strong * 0.6} />
      <Sparkle position={[-1.1, 0.55, 2]} at={B.strong + 6} size={1.3} life={22} color="#d6ffe9" />

      <GoldBar
        position={[1.15, -0.45 + goldGlow * 0.2 + bob(f, 2, 0.04), 1.5]}
        rotation={[0.48, -0.55 + Math.sin(f / 45) * 0.25, 0.04]}
        scale={0.5 * sideIn * (1 + goldGlow * 0.12)}
        glow={goldGlow * 1.5}
        dim={strong * 0.35}
      />
      <Glow position={[1.15, -0.3, 0.9]} size={3.2 + goldGlow} color="#ffb347" opacity={goldGlow * 0.75} />
      <Sparkle position={[1.6, 0.05, 2.1]} at={B.goldGlow} size={1.3} life={22} color="#ffe6a8" />
      <Sparkle position={[0.95, -0.2, 2.1]} at={B.goldGlow + 8} size={0.8} life={20} color="#ffe6a8" />
    </>
  );
};
