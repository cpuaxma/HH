import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT} from '../../timeline';
import {MAT, glow} from '../../design/materials';
import {box, cylinder, roundedBox} from '../../design/geometry';
import {bump, clamp, EASE, jolt, ramp, springAt, track} from '../../design/motion';
import {ACCENT, PALETTE} from '../../design/palette';
import {useT} from '../Stage';
import {Car, Figures, Shockwave, Trees} from './props';
import {DollarSign, GlassGlyph, GoldArrow} from '../Symbols';
import {Glints, glintBurst} from '../parts';

const VIOLET = ACCENT.rates;

/** Classical columned building: stepped base, colonnade, entablature, pediment. */
const Temple: React.FC = () => {
  const pediment = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.68, 0);
    s.lineTo(1.68, 0);
    s.lineTo(0, 0.56);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 2.0, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2});
    g.translate(0, 0, -1.0);
    return g;
  }, []);
  const colsX = [-1.3, -0.78, -0.26, 0.26, 0.78, 1.3];
  return (
    <group position={[0, 0, -0.55]}>
      <mesh geometry={roundedBox(3.9, 0.12, 2.6, 0.03)} material={MAT.marble()} position={[0, 0.06, 0]} castShadow receiveShadow />
      <mesh geometry={roundedBox(3.65, 0.12, 2.38, 0.03)} material={MAT.marble()} position={[0, 0.18, 0]} castShadow receiveShadow />
      <mesh geometry={roundedBox(3.4, 0.12, 2.16, 0.03)} material={MAT.marble()} position={[0, 0.3, 0]} castShadow receiveShadow />
      <mesh geometry={roundedBox(2.7, 1.28, 1.3, 0.04)} material={MAT.ceramic()} position={[0, 1.0, -0.15]} castShadow receiveShadow />
      <mesh geometry={box()} material={MAT.ceramicDark()} position={[0, 0.75, 0.51]} scale={[0.46, 0.78, 0.02]} />
      {colsX.map((x) => (
        <group key={x}>
          {[0.86, -0.86].map((z) => (
            <group key={z} position={[x, 0, z]}>
              <mesh geometry={cylinder(18)} material={MAT.marble()} position={[0, 1.0, 0]} scale={[0.095, 1.28, 0.095]} castShadow receiveShadow />
              <mesh geometry={roundedBox(0.26, 0.07, 0.26, 0.015)} material={MAT.marble()} position={[0, 1.66, 0]} castShadow />
              <mesh geometry={roundedBox(0.24, 0.05, 0.24, 0.015)} material={MAT.marble()} position={[0, 0.385, 0]} />
            </group>
          ))}
        </group>
      ))}
      <mesh geometry={roundedBox(3.42, 0.22, 2.12, 0.03)} material={MAT.marble()} position={[0, 1.8, 0]} castShadow receiveShadow />
      <mesh geometry={box()} material={glow(VIOLET, 1.6)} position={[0, 1.8, 1.065]} scale={[3.0, 0.03, 0.01]} />
      <mesh geometry={pediment} material={MAT.marble()} position={[0, 1.91, 0]} castShadow receiveShadow />
    </group>
  );
};

/** Flag with a gentle cloth wave (vertex displacement driven by time). */
const Flag: React.FC<{t: number}> = ({t}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(0.62, 0.38, 14, 6), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#EDE9FF', roughness: 0.6, side: THREE.DoubleSide, emissive: VIOLET, emissiveIntensity: 0.12}), []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3] + 0.31;
    const y = base[i * 3 + 1];
    const z = Math.sin(x * 9 - t * 4.2) * 0.045 * x + Math.sin(x * 5 + y * 4 - t * 2.6) * 0.02 * x;
    p.setXYZ(i, base[i * 3], y - x * x * 0.05, z);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={[1.75, 0, 1.25]}>
      <mesh geometry={cylinder(8)} material={MAT.brushed()} position={[0, 0.85, 0]} scale={[0.018, 1.7, 0.018]} castShadow />
      <mesh geometry={geo} material={mat} position={[0.32, 1.48, 0]} castShadow />
      <mesh geometry={box()} material={glow(VIOLET, 2)} position={[0.32, 1.38, 0.002]} scale={[0.6, 0.05, 0.004]} />
    </group>
  );
};

/** Gavel on a sound block; strikes on the timeline beats. */
const Gavel: React.FC<{t: number}> = ({t}) => {
  const strike = (b: number) => {
    // raise before the hit, fast drop, small rebound
    const up = ramp(t, b - 0.42, b - 0.12, EASE.out) * (1 - ramp(t, b - 0.12, b, EASE.in));
    const rebound = t > b ? 0.18 * Math.exp(-(t - b) * 9) * Math.abs(Math.sin((t - b) * 18)) : 0;
    return up + rebound;
  };
  const lift = Math.max(strike(BEATS.gavel1), strike(BEATS.gavel2)) + 0.12;
  return (
    <group position={[-1.75, 0, 1.25]}>
      <mesh geometry={cylinder(28)} material={MAT.leather()} position={[0, 0.05, 0]} scale={[0.3, 0.1, 0.3]} castShadow receiveShadow />
      <mesh geometry={cylinder(28)} material={glow(VIOLET, 1.2)} position={[0, 0.1, 0]} scale={[0.31, 0.012, 0.31]} />
      {/* pivot at the end of the handle */}
      <group position={[0.62, 0.24, 0]} rotation={[0, 0, lift * 0.95]}>
        <mesh geometry={cylinder(12)} material={MAT.leather()} position={[-0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.035, 0.68, 0.035]} castShadow />
        <group position={[-0.62, 0, 0]}>
          <mesh geometry={cylinder(24)} material={MAT.leather()} rotation={[Math.PI / 2, 0, 0]} scale={[0.11, 0.42, 0.11]} castShadow />
          <mesh geometry={cylinder(24)} material={MAT.gold()} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]} scale={[0.115, 0.04, 0.115]} />
          <mesh geometry={cylinder(24)} material={MAT.gold()} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.12]} scale={[0.115, 0.04, 0.115]} />
        </group>
      </group>
    </group>
  );
};

export const FedDiorama: React.FC = () => {
  const t = useT();
  const world = track('world', t);

  // Percent sign rises above the building, then climbs further when rates go up.
  const rise = springAt(t, BEATS.percentRise, {damping: 15, stiffness: 70});
  const up = springAt(t, BEATS.ratesUp, {damping: 13, stiffness: 80});
  const pctY = 1.4 + 2.0 * rise + 0.6 * up;
  const pctScale = (0.001 + 1.55 * rise) * (1 + 0.28 * up) * (1 + 0.05 * Math.sin(t * 2.2));
  const pctGlow = (0.6 + 1.6 * bump(t, BEATS.percentRise + 0.5, 0.6) + 1.2 * up) * world;

  // Gold arrow climbs; dollar grows and shines.
  const arrowK = ramp(t, BEATS.ratesUp, BEATS.ratesUp + 1.7, EASE.out);
  const arrowVis = springAt(t, BEATS.ratesUp - 0.1, {damping: 16, stiffness: 140});
  const usdGrow = springAt(t, BEATS.ratesUp + 0.15, {damping: 11, stiffness: 90});
  const usdScale = 0.75 + 0.55 * usdGrow + 0.04 * Math.sin(t * 3);
  const usdGlow = (0.05 + 0.9 * usdGrow * (0.75 + 0.25 * Math.sin(t * 5))) * world;
  // Scene props retract while the world dims for the CTA, so the loop restarts clean.
  const keep = 1 - ramp(t, 52.2, 54.2);

  // Gavel shockwaves
  const sw = (b: number) => clamp((t - b) / 0.8, 0, 1);

  const glints = useMemo(
    () => [
      ...glintBurst(11, BEATS.percentRise + 0.3, [0, 3.4, 0], 6, 0.9, 80, 0.8),
      ...glintBurst(12, BEATS.ratesUp + 0.3, [-1.9, 3.2, 0.3], 6, 0.6, 90, 1.0, '#F4FFF8'),
      ...glintBurst(13, BEATS.ratesUp + 0.8, [1.9, 3.3, 0.3], 5, 0.5, 80, 1.0),
    ],
    [],
  );

  // Two tiny cars looping along the front road.
  const carX = (o: number, sp: number) => ((((t * sp + o) % 6.2) + 6.2) % 6.2) - 3.1;

  const figures = useMemo(
    () => [
      {p: [0.0, 0.36, 1.45] as [number, number, number], yaw: 0},
      {p: [-0.6, 0, 2.0] as [number, number, number], yaw: 2.6},
      {p: [-0.4, 0, 2.15] as [number, number, number], yaw: 3.4},
      {p: [0.55, 0, 2.05] as [number, number, number], yaw: 3.0},
      {p: [2.5, 0, -0.4] as [number, number, number], yaw: 1.2},
    ],
    [],
  );

  return (
    <group position={LAYOUT.rates}>
      <group rotation={[0, Math.PI / 4, 0]}>
        <Temple />
        {/* podium */}
        <mesh geometry={roundedBox(0.36, 0.42, 0.24, 0.03)} material={MAT.marble()} position={[0, 0.57, 1.18]} castShadow />
        <mesh geometry={box()} material={glow(VIOLET, 1.8)} position={[0, 0.66, 1.305]} scale={[0.24, 0.03, 0.005]} />
        <Figures states={figures.map((f) => ({...f, bob: 0.004 * Math.sin(t * 3 + f.p[0] * 5)}))} max={6} height={0.26} />
        <Flag t={t} />
        <Gavel t={t} />
        <Shockwave position={[-1.75, 0.03, 1.25]} k={sw(BEATS.gavel1)} color={VIOLET} radius={1.4} />
        <Shockwave position={[-1.75, 0.03, 1.25]} k={sw(BEATS.gavel2)} color={VIOLET} radius={2.0} />
        {/* road + cars */}
        <mesh geometry={roundedBox(6.3, 0.02, 0.5, 0.01)} material={MAT.asphalt()} position={[0, 0.01, 2.75]} receiveShadow />
        <mesh geometry={box()} material={glow('#FFFFFF', 0.6)} position={[0, 0.022, 2.75]} scale={[6.0, 0.003, 0.02]} />
        <Car position={[carX(0, 0.9), 0.02, 2.63]} rotationY={0} />
        <Car position={[-carX(3.1, 0.7), 0.02, 2.87]} rotationY={Math.PI} tone="dark" />
        <Trees
          spots={[
            [-2.6, -1.9, 1.1],
            [-2.75, -0.9, 0.9],
            [-2.6, 0.2, 1.0],
            [2.6, -1.9, 1.0],
            [2.75, -1.0, 1.15],
            [2.65, 0.6, 0.85],
            [-2.8, 2.1, 0.8],
            [2.85, 2.05, 0.8],
          ]}
        />
        {/* rising symbols */}
        <GlassGlyph glyph="%" color={VIOLET} position={[0, pctY, 0]} scale={pctScale * keep} glow={pctGlow} rotation={[0, Math.sin(t * 0.8) * 0.25, 0]} />
        <GoldArrow position={[1.95, 1.0 + 2.6 * arrowK + 0.05 * Math.sin(t * 4), 0.3]} scale={1.05 * arrowVis * keep} glow={0.25 + 0.5 * bump(t, BEATS.ratesUp + 1.7, 0.5)} rotation={[0, -0.2, 0]} />
        <DollarSign position={[-1.95, 2.5 + 0.35 * usdGrow, 0.3]} scale={usdScale * arrowVis * keep} glow={usdGlow} rotation={[0, t * 0.9 + jolt(t, BEATS.ratesUp, 3, 2), 0]} />
      </group>
      <Glints glints={glints.map((g) => ({...g, pos: rot45(g.pos)}))} />
    </group>
  );
};

/** Rotate a local point by the diorama's 45deg turn. */
export const rot45 = (p: [number, number, number]): [number, number, number] => {
  const c = Math.SQRT1_2;
  return [c * (p[0] + p[2]), p[1], c * (-p[0] + p[2])];
};
