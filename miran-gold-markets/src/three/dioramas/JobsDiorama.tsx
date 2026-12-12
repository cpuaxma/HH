import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT} from '../../timeline';
import {MAT, glow} from '../../design/materials';
import {box, cylinder, roundedBox} from '../../design/geometry';
import {bump, clamp, EASE, lerp, ramp, rng, springAt, track} from '../../design/motion';
import {ACCENT, PALETTE} from '../../design/palette';
import {useT} from '../Stage';
import {Figures, FigureState, Trees} from './props';
import {DollarSign} from '../Symbols';
import {GlowDisc, Glints, glintBurst} from '../parts';
import {LiquidPool} from './LiquidPool';
import {rot45} from './FedDiorama';

const EMERALD = ACCENT.jobs;

/** Tower sites: x, z, target height. Index 2 is the dollar tower. */
const TOWERS: Array<[number, number, number]> = [
  [-2.2, -1.45, 1.35],
  [-1.2, -2.25, 1.85],
  [-0.05, -2.45, 2.5],
  [1.15, -2.25, 1.65],
  [2.25, -1.45, 1.15],
  [2.5, -0.25, 0.85],
  [-2.5, -0.25, 0.95],
];
const DOLLAR = 2;
const WORKERS = 21;

const Tower: React.FC<{x: number; z: number; h: number; lit: number; dollar?: boolean}> = ({x, z, h, lit, dollar}) => {
  const hh = Math.max(0.001, h);
  const floors = Math.max(1, Math.floor(hh / 0.32));
  return (
    <group position={[x, 0, z]} visible={h > 0.01}>
      <mesh geometry={roundedBox(0.5, 1, 0.5, 0.04)} material={dollar ? MAT.marble() : MAT.ceramic()} position={[0, hh / 2, 0]} scale={[1, hh, 1]} castShadow receiveShadow />
      {Array.from({length: floors}, (_, i) => (
        <mesh key={i} geometry={box()} material={glow(EMERALD, 0.25 + lit * 0.8)} position={[0, ((i + 0.7) * hh) / (floors + 0.4), 0]} scale={[0.515, 0.018, 0.515]} />
      ))}
      <mesh geometry={box()} material={glow(dollar ? '#EFFFF8' : EMERALD, 0.6 + lit * 1.2)} position={[0, hh + 0.012, 0]} scale={[0.46, 0.02, 0.46]} />
    </group>
  );
};

/** Tower crane: mast, rotating jib, counter-weight and a hook block on a cable. */
const Crane: React.FC<{position: [number, number, number]; h: number; yaw: number; hook: number; rise: number}> = ({position, h, yaw, hook, rise}) => (
  <group position={position} scale={[1, Math.max(0.001, rise), 1]} visible={rise > 0.01}>
    <mesh geometry={box()} material={MAT.brushed()} position={[0, h / 2, 0]} scale={[0.07, h, 0.07]} castShadow />
    <mesh geometry={box()} material={glow(EMERALD, 1)} position={[0, h * 0.5, 0.036]} scale={[0.012, h * 0.9, 0.002]} />
    <group position={[0, h, 0]} rotation={[0, yaw, 0]}>
      <mesh geometry={box()} material={MAT.brushed()} position={[0.55, 0, 0]} scale={[1.5, 0.06, 0.06]} castShadow />
      <mesh geometry={box()} material={MAT.ceramicDark()} position={[-0.35, -0.03, 0]} scale={[0.22, 0.12, 0.14]} castShadow />
      <mesh geometry={box()} material={MAT.ceramic()} position={[0.02, 0.08, 0]} scale={[0.14, 0.12, 0.12]} />
      <mesh geometry={cylinder(6)} material={MAT.darkMetal()} position={[1.05, -hook / 2, 0]} scale={[0.006, hook, 0.006]} />
      <mesh geometry={box()} material={MAT.gold()} position={[1.05, -hook - 0.04, 0]} scale={[0.32, 0.05, 0.08]} castShadow />
      <mesh geometry={box()} material={glow('#FF4A3A', 3)} position={[1.28, 0.05, 0]} scale={[0.03, 0.03, 0.03]} />
    </group>
  </group>
);

export const JobsDiorama: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  const reset = ramp(t, 52.2, 54.4);
  const keep = 1 - reset;

  // briefcase lid
  const open = springAt(t, BEATS.caseOpen, {damping: 11, stiffness: 85}) * keep;
  const inner = clamp(open * 1.4) * (1 - 0.6 * ramp(t, 31, 33));

  // report reactions
  const strong = springAt(t, BEATS.strong, {damping: 12, stiffness: 80});
  const weak = springAt(t, BEATS.weak, {damping: 14, stiffness: 70});
  const dip = lerp(1, 0.62, weak);

  // workers: pop out of the case, then walk to their tower site
  const workers = useMemo(() => {
    const r = rng(2024);
    return Array.from({length: WORKERS}, (_, i) => {
      const site = i % TOWERS.length;
      const a = r() * Math.PI * 2;
      return {
        emerge: BEATS.workersOut + i * 0.095,
        from: [(r() - 0.5) * 0.6, 0.22, (r() - 0.5) * 0.35] as [number, number, number],
        land: [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.55 - 0.15] as [number, number, number],
        site,
        off: [(r() - 0.5) * 0.5, (r() > 0.5 ? 1 : -1) * (0.36 + r() * 0.12)] as [number, number],
        speed: 0.75 + r() * 0.3,
        ph: r() * 6,
      };
    });
  }, []);
  const states: FigureState[] = [];
  const arrivals = new Array(TOWERS.length).fill(0);
  for (const w of workers) {
    const dt = t - w.emerge;
    if (dt < 0) continue;
    const [sx, sz] = [TOWERS[w.site][0] + w.off[0], TOWERS[w.site][1] + w.off[1] * 0.9];
    const pop = clamp(dt / 0.4);
    let p: [number, number, number];
    let yaw = 0;
    let bob = 0;
    if (pop < 1) {
      const k = EASE.out(pop);
      p = [lerp(w.from[0], w.land[0], k), lerp(w.from[1], 0, k) + Math.sin(Math.PI * k) * 0.35, lerp(w.from[2], w.land[2], k)];
    } else {
      const dx = sx - w.land[0];
      const dz = sz - w.land[2];
      const dist = Math.hypot(dx, dz);
      const walked = (dt - 0.4) * w.speed;
      const k = Math.min(1, walked / dist);
      p = [w.land[0] + dx * k, 0, w.land[2] + dz * k];
      yaw = Math.atan2(dx, dz);
      bob = k < 1 ? 0.012 * Math.abs(Math.sin(walked * 11 + w.ph)) : 0.006 * Math.abs(Math.sin(t * 7 + w.ph));
      if (k >= 1) {
        yaw = Math.atan2(TOWERS[w.site][0] - p[0], TOWERS[w.site][1] - p[2]);
        arrivals[w.site] = Math.max(arrivals[w.site], dt - 0.4 - dist / w.speed);
      }
    }
    // during the CTA reset the crew shrinks away
    states.push({p, yaw, bob, s: keep});
  }

  const heights = TOWERS.map(([, , h], j) => {
    const grow = clamp(arrivals[j] / 2.2);
    const g = EASE.inOut(grow) * (1 + 0.04 * Math.sin(t * 2 + j));
    let hh = h * g;
    if (j === DOLLAR) hh *= 1 + 0.32 * strong * (1 - weak * 0.7);
    return hh * dip * keep;
  });
  const lit = (0.35 + 0.65 * clamp((track('glowJobs', t) - 0.3) / 0.7)) * world;
  const dollarTop = heights[DOLLAR];
  const usdGlow = (0.05 + 1.1 * strong * (1 - weak)) * world;

  const craneRise = springAt(t, BEATS.cityBuild + 0.3, {damping: 16, stiffness: 60}) * keep;
  const swell = weak * (1 - reset);

  const glints = useMemo(
    () => [
      ...glintBurst(51, BEATS.caseOpen + 0.1, [0, 0.45, 0], 5, 0.35, 55, 0.6),
      ...glintBurst(52, BEATS.strong + 0.2, [-0.05, 3.3, -2.45], 6, 0.4, 85, 0.9, '#EFFFF8'),
      ...glintBurst(53, BEATS.weak + 0.3, [1.9, 0.4, 1.45], 7, 0.5, 70, 1.1),
    ],
    [],
  );

  return (
    <group position={LAYOUT.jobs}>
      <group rotation={[0, Math.PI / 4, 0]}>
        {/* briefcase */}
        <group position={[0, 0, 0]}>
          <mesh geometry={roundedBox(1.1, 0.24, 0.76, 0.06)} material={MAT.leather()} position={[0, 0.12, 0]} castShadow receiveShadow />
          <mesh geometry={box()} material={MAT.gold()} position={[0, 0.235, 0.0]} scale={[1.02, 0.015, 0.7]} visible={open > 0.05} />
          <mesh geometry={box()} material={glow(EMERALD, 1.5 + 3 * inner)} position={[0, 0.244, 0]} scale={[0.96, 0.004, 0.64]} visible={open > 0.05} />
          <group position={[0, 0.24, -0.38]} rotation={[-open * 1.95, 0, 0]}>
            <mesh geometry={roundedBox(1.1, 0.16, 0.76, 0.06)} material={MAT.leather()} position={[0, 0.08, 0.38]} castShadow />
            <mesh geometry={box()} material={MAT.gold()} position={[-0.3, 0.06, 0.765]} scale={[0.1, 0.06, 0.02]} />
            <mesh geometry={box()} material={MAT.gold()} position={[0.3, 0.06, 0.765]} scale={[0.1, 0.06, 0.02]} />
          </group>
          <mesh geometry={box()} material={MAT.gold()} position={[-0.3, 0.2, 0.385]} scale={[0.1, 0.06, 0.02]} />
          <mesh geometry={box()} material={MAT.gold()} position={[0.3, 0.2, 0.385]} scale={[0.1, 0.06, 0.02]} />
          <mesh position={[0, 0.2, 0.4]} rotation={[0, 0, 0]} material={MAT.gold()} castShadow>
            <torusGeometry args={[0.14, 0.022, 10, 24, Math.PI]} />
          </mesh>
          <GlowDisc position={[0, 0.3, 0]} size={2.2} color={EMERALD} opacity={0.55 * inner * world} />
        </group>
        {/* city */}
        {TOWERS.map(([x, z], j) => (
          <Tower key={j} x={x} z={z} h={heights[j]} lit={lit * (j === DOLLAR ? 1 + strong * (1 - weak) : 1)} dollar={j === DOLLAR} />
        ))}
        <DollarSign
          position={[TOWERS[DOLLAR][0], dollarTop + 0.45, TOWERS[DOLLAR][1]]}
          scale={0.5 * clamp(dollarTop / 1.2) * (1 + 0.25 * strong * (1 - weak))}
          glow={usdGlow}
          rotation={[0, t * 1.1, 0]}
        />
        <Crane position={[1.25, 0, -1.1]} h={2.1} yaw={-0.6 + Math.sin(t * 0.45) * 0.9} hook={0.6 + 0.35 * Math.sin(t * 0.8)} rise={craneRise} />
        <Crane position={[-1.5, 0, -1.05]} h={1.7} yaw={2.4 + Math.sin(t * 0.38 + 1) * 0.8} hook={0.5 + 0.3 * Math.sin(t * 0.7 + 2)} rise={craneRise} />
        <Figures states={states} max={WORKERS} hat={EMERALD} height={0.22} />
        <LiquidPool position={[1.95, 0, 1.45]} radius={0.62} swell={swell} hot={swell * 0.35} />
        <Trees
          spots={[
            [-2.8, 1.3, 0.8],
            [-2.6, 2.3, 1.0],
            [-1.7, 2.6, 0.75],
            [2.9, 0.75, 0.8],
            [0.9, 2.7, 0.7],
          ]}
        />
      </group>
      <Glints glints={glints.map((g) => ({...g, pos: rot45(g.pos)}))} />
      <GlowDisc position={rot45([1.95, 0.05, 1.45])} size={2.6 + swell * 1.5} color={PALETTE.goldHot} opacity={(0.1 + 0.5 * swell) * world} />
    </group>
  );
};

