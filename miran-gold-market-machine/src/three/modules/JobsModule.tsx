import {useMemo} from 'react';
import * as THREE from 'three';
import {PALETTE} from '../../design/palette';
import {PART} from '../../machine/layout';
import {caseOpen, driveAngle, jobsLevel} from '../../machine/state';
import {capsule, cylinder, gear, roundedBox, sphere, torus} from '../parts/geometry';
import {MAT, glassMaterial} from '../parts/materials';
import {useGlossGlow, useGlow} from '../parts/ModuleFrame';

const emeraldCase = new THREE.MeshPhysicalMaterial({
  color: '#0E7A57',
  metalness: 0.45,
  roughness: 0.22,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
  envMapIntensity: 1.3,
});
const TOWER_BASE = [0.45, 0.7, 0.58, 0.9];
const WORKERS = 6;
const helmetGeo = new THREE.SphereGeometry(0.072, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);

/** Jobs module: the briefcase gearbox that opens onto interlocking gears, workers on a belt, the bar-tower gauge. */
export const JobsModule: React.FC<{t: number; at: number; level: number}> = ({t, at, level}) => {
  const P = PART.jobs;
  const open = caseOpen(t);
  const jobs = jobsLevel(t);
  const drive = driveAngle(t) * 1.4;
  const gearGlow = useGlossGlow(MAT.chrome, PALETTE.emerald, 0.1 + level * 0.9);
  const strip = useGlow(PALETTE.emerald, 0.5 + level * 2.8);
  const towerMat = useGlossGlow(emeraldCase, PALETTE.emerald, 0.15 + 0.6 * level);
  const cap = useGlow('#7dffd0', 1.2 + 2.2 * level);
  const fluid = useGlow(PALETTE.emerald, 1.0 + 2.0 * level);
  const tube = useMemo(() => glassMaterial('#c8ffe9'), []);
  tube.opacity = 0.22;
  const belt = at * 0.38;
  const rise = Math.min(1, Math.max(0, open)) * 0.85;

  return (
    <group>
      {/* Briefcase gearbox */}
      <group position={P.briefcase}>
        <mesh geometry={roundedBox(1.62, 0.55, 0.92, 0.08, 4)} material={emeraldCase} position={[0, -0.3, 0]} />
        <mesh geometry={roundedBox(1.64, 0.035, 0.94, 0.015)} material={strip} position={[0, -0.03, 0]} />
        {[-0.5, 0.5].map((x) => (
          <mesh key={x} geometry={roundedBox(0.14, 0.12, 0.05, 0.02)} material={MAT.gold} position={[x, -0.08, 0.47]} />
        ))}
        <mesh geometry={torus(0.17, 0.035, 12, 32, Math.PI)} material={MAT.gold} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.3, 0.46]} />
        {[-0.81, 0.81].map((x) => (
          <mesh key={x} geometry={roundedBox(0.06, 0.56, 0.94, 0.03)} material={MAT.gold} position={[x, -0.3, 0]} />
        ))}
        {/* support */}
        <mesh geometry={roundedBox(1.2, 0.5, 0.7, 0.04)} material={MAT.darkSteel} position={[0, -0.83, 0]} />
        {/* lid, hinged along the back edge */}
        <group position={[0, 0.0, -0.46]} rotation={[-1.75 * Math.max(-0.05, open), 0, 0]}>
          <mesh geometry={roundedBox(1.62, 0.16, 0.92, 0.07, 4)} material={emeraldCase} position={[0, 0.08, 0.46]} />
          <mesh geometry={roundedBox(1.0, 0.02, 0.5, 0.01)} material={MAT.gold} position={[0, 0.165, 0.46]} />
          <mesh geometry={cylinder(0.04, 0.04, 1.5, 16)} material={MAT.chrome} rotation={[0, 0, Math.PI / 2]} />
        </group>
        {/* interlocking gears rise out of the case */}
        <group position={[0, -0.55 + rise, 0.05]}>
          <mesh geometry={gear(14, 0.42, 0.1, 0.18, 4)} material={MAT.gold} position={[-0.32, 0, 0]} rotation={[0, 0, drive]} />
          <mesh geometry={gear(10, 0.3, 0.1, 0.22, 3)} material={gearGlow} position={[0.27, 0, 0.02]} rotation={[0, 0, -drive * 1.4 + 0.16]} />
          <mesh geometry={gear(8, 0.22, 0.1, 0.25)} material={MAT.brass} position={[0.52, 0.33, 0]} rotation={[0, 0, drive * 1.75]} />
          {[-0.32, 0.27, 0.52].map((x, i) => (
            <mesh key={i} geometry={sphere(0.05, 12)} material={MAT.chrome} position={[x, i === 2 ? 0.33 : 0, 0.08]} />
          ))}
        </group>
      </group>

      {/* Worker belt */}
      <group position={P.belt}>
        <mesh geometry={roundedBox(3.0, 0.06, 0.4, 0.025)} material={MAT.rubber} />
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} geometry={cylinder(0.055, 0.055, 0.44, 20)} material={MAT.chrome} rotation={[Math.PI / 2, 0, -belt / 0.055]} position={[x, 0, 0]} />
        ))}
        {[-1.1, 1.1].map((x) => (
          <mesh key={x} geometry={roundedBox(0.07, 0.3, 0.3, 0.02)} material={MAT.darkSteel} position={[x, -0.18, 0]} />
        ))}
        {Array.from({length: WORKERS}, (_, i) => {
          const L = 3.0;
          const x = ((((i * (L / WORKERS) + belt) % L) + L) % L) - L / 2;
          const vis = THREE.MathUtils.smoothstep(1.45 - Math.abs(x), 0, 0.2);
          if (vis < 0.001) return null;
          const bob = Math.abs(Math.sin(at * 5 + i * 1.7)) * 0.02;
          return (
            <group key={i} position={[x, 0.03 + bob, 0]} scale={vis}>
              <mesh geometry={capsule(0.07, 0.12)} material={MAT.worker} position={[0, 0.13, 0]} />
              <mesh geometry={sphere(0.065, 20)} material={MAT.worker} position={[0, 0.33, 0]} />
              <mesh geometry={helmetGeo} material={MAT.workerHelmet} position={[0, 0.34, 0]} />
              <mesh geometry={roundedBox(0.11, 0.08, 0.04, 0.015, 1)} material={MAT.orangeGloss} position={[0.0, 0.16, -0.08]} />
            </group>
          );
        })}
      </group>

      {/* Bar-tower gauge */}
      <group position={[P.towers[0], -1.12, P.towers[2]]}>
        <mesh geometry={roundedBox(0.82, 0.06, 0.3, 0.02)} material={MAT.darkSteel} position={[0, 0.03, 0]} />
        {TOWER_BASE.map((b, i) => {
          const h = 0.12 + 1.35 * b * jobs;
          return (
            <group key={i} position={[-0.29 + i * 0.193, 0.06, 0]}>
              <mesh geometry={roundedBox(0.15, 1, 0.15, 0.03, 2)} material={towerMat} scale={[1, h, 1]} position={[0, h / 2, 0]} />
              <mesh geometry={roundedBox(0.16, 0.035, 0.16, 0.012, 1)} material={cap} position={[0, h + 0.01, 0]} />
            </group>
          );
        })}
      </group>

      {/* Level tube on the right */}
      <group position={[1.32, -0.35, 0.35]}>
        <mesh geometry={cylinder(0.13, 0.13, 1.3, 24, true)} material={tube} renderOrder={4} />
        <mesh geometry={cylinder(0.1, 0.1, 1, 20)} material={fluid} scale={[1, 0.05 + 1.15 * jobs, 1]} position={[0, -0.62 + (0.05 + 1.15 * jobs) / 2, 0]} />
        {[-0.66, 0.66].map((y) => (
          <mesh key={y} geometry={cylinder(0.16, 0.16, 0.06, 24)} material={MAT.chrome} position={[0, y, 0]} />
        ))}
        <mesh geometry={roundedBox(0.12, 0.2, 0.12, 0.03)} material={MAT.darkSteel} position={[0, -0.78, 0]} />
      </group>
    </group>
  );
};
