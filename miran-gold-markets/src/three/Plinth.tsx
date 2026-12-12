import React, {useMemo} from 'react';
import * as THREE from 'three';
import {PLINTH, Vec3} from '../timeline';
import {MAT} from '../design/materials';
import {roundedBox} from '../design/geometry';
import {GlowDisc, LightBeam} from './parts';

/** Rounded-rect ring (flat), extruded: the plinth's thin glowing edge line. */
const edgeRing = (half: number, width: number, radius: number, height: number) => {
  const rr = (s: THREE.Shape | THREE.Path, h: number, r: number, cw: boolean) => {
    const pts: Array<[number, number]> = [];
    const n = 10;
    const corners: Array<[number, number, number]> = [
      [h - r, h - r, 0],
      [-h + r, h - r, Math.PI / 2],
      [-h + r, -h + r, Math.PI],
      [h - r, -h + r, (3 * Math.PI) / 2],
    ];
    for (const [cx, cy, a0] of corners) for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    if (cw) pts.reverse();
    s.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
    s.closePath?.();
  };
  const shape = new THREE.Shape();
  rr(shape, half + width / 2, radius + width / 2, false);
  const hole = new THREE.Path();
  rr(hole, half - width / 2, Math.max(0.01, radius - width / 2), true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, {depth: height, bevelEnabled: false, curveSegments: 4});
  g.rotateX(-Math.PI / 2);
  return g;
};

/**
 * Floating rounded-square plinth with a thin glowing edge, an accent beam from
 * above and an underglow. Children are placed on the top surface (y = 0).
 */
export const Plinth: React.FC<{
  position: Vec3;
  accent: string;
  glow: number;
  world: number;
  children?: React.ReactNode;
}> = ({position, accent, glow, world, children}) => {
  const {size, height, radius} = PLINTH;
  const ring = useMemo(() => edgeRing(size / 2, 0.05, radius, 0.05), [size, radius]);
  const ringLow = useMemo(() => edgeRing(size / 2 - 0.62, 0.035, 0.25, 0.03), [size]);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false}), []);
  const ringMatLow = useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false}), []);
  ringMat.color.set(accent).multiplyScalar(0.6 + 3.2 * glow * world);
  ringMatLow.color.set(accent).multiplyScalar(0.2 + 1.4 * glow * world);
  return (
    <group position={position}>
      <mesh geometry={roundedBox(size, height, size, radius, 4)} material={MAT.plinth()} position={[0, -height / 2, 0]} receiveShadow castShadow />
      <mesh geometry={roundedBox(size - 0.5, 0.04, size - 0.5, 0.2, 2)} material={MAT.plinthTop()} position={[0, 0.0, 0]} receiveShadow />
      <mesh geometry={ring} material={ringMat} position={[0, -0.5, 0]} />
      <mesh geometry={ringLow} material={ringMatLow} position={[0, 0.012, 0]} />
      <GlowDisc position={[0, -height - 0.6, 0]} size={size * 1.9} color={accent} opacity={0.28 * glow * world} />
      <LightBeam position={[0, 0, 0]} color={accent} intensity={0.16 * glow * world} height={11} top={0.9} bottom={4.2} />
      {children}
    </group>
  );
};
