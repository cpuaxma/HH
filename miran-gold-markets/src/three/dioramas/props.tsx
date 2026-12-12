import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MAT, glow} from '../../design/materials';
import {box, capsule, cone, cylinder, roundedBox, sphere} from '../../design/geometry';

/** Shared miniature props: trees, cars, faceless figures, shockwave rings. */

export type XZ = [number, number];

/** Instanced stylised trees (trunk + two stacked cones). */
export const Trees: React.FC<{spots: Array<[number, number, number]>}> = ({spots}) => {
  const {trunks, crowns, tops} = useMemo(() => {
    const n = spots.length;
    const trunks = new THREE.InstancedMesh(cylinder(8), MAT.ceramicDark(), n);
    const crowns = new THREE.InstancedMesh(cone(12), MAT.foliage(), n);
    const tops = new THREE.InstancedMesh(cone(12), MAT.foliage(), n);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z, s], i) => {
      m.makeScale(0.035 * s, 0.22 * s, 0.035 * s).setPosition(x, 0.11 * s, z);
      trunks.setMatrixAt(i, m);
      m.makeScale(0.2 * s, 0.34 * s, 0.2 * s).setPosition(x, 0.36 * s, z);
      crowns.setMatrixAt(i, m);
      m.makeScale(0.14 * s, 0.26 * s, 0.14 * s).setPosition(x, 0.56 * s, z);
      tops.setMatrixAt(i, m);
    });
    [trunks, crowns, tops].forEach((x) => {
      x.castShadow = true;
      x.receiveShadow = true;
    });
    return {trunks, crowns, tops};
  }, [spots]);
  return (
    <>
      <primitive object={trunks} />
      <primitive object={crowns} />
      <primitive object={tops} />
    </>
  );
};

/** A tiny rounded car. */
export const Car: React.FC<{position: [number, number, number]; rotationY?: number; tone?: 'light' | 'dark'}> = ({position, rotationY = 0, tone = 'light'}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh geometry={roundedBox(0.34, 0.09, 0.17, 0.04)} material={tone === 'light' ? MAT.ceramic() : MAT.ceramicDark()} position={[0, 0.065, 0]} castShadow />
    <mesh geometry={roundedBox(0.18, 0.07, 0.15, 0.03)} material={MAT.darkMetal()} position={[-0.02, 0.135, 0]} castShadow />
    <mesh geometry={box()} material={glow('#FFE7B0', 2.5)} position={[0.172, 0.07, 0.05]} scale={[0.01, 0.02, 0.03]} />
    <mesh geometry={box()} material={glow('#FFE7B0', 2.5)} position={[0.172, 0.07, -0.05]} scale={[0.01, 0.02, 0.03]} />
  </group>
);

export type FigureState = {p: [number, number, number]; yaw?: number; s?: number; bob?: number};

/** Instanced faceless figures (rounded body + head), optional accent hard hats. */
export const Figures: React.FC<{states: FigureState[]; max: number; hat?: string; height?: number}> = ({states, max, hat, height = 0.24}) => {
  const {bodies, heads, hats} = useMemo(() => {
    const bodies = new THREE.InstancedMesh(capsule(), MAT.ceramic(), max);
    const heads = new THREE.InstancedMesh(sphere(16), MAT.ceramic(), max);
    const hats = new THREE.InstancedMesh(sphere(12), hat ? new THREE.MeshStandardMaterial({color: hat, roughness: 0.4, emissive: hat, emissiveIntensity: 0.35}) : MAT.ceramic(), max);
    [bodies, heads, hats].forEach((x) => {
      x.castShadow = true;
      x.frustumCulled = false;
    });
    return {bodies, heads, hats};
  }, [max, hat]);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const sc = new THREE.Vector3();
  const v = new THREE.Vector3();
  let n = 0;
  for (const st of states) {
    if (n >= max) break;
    const s = (st.s ?? 1) * height;
    if (s <= 0.001) continue;
    const bob = st.bob ?? 0;
    e.set(0, st.yaw ?? 0, 0);
    q.setFromEuler(e);
    // body: capsule total height 2 * 0.5 radius + 1 length => scale to ~0.62 h
    sc.set(0.36 * s, 0.38 * s, 0.3 * s);
    v.set(st.p[0], st.p[1] + 0.36 * s + bob, st.p[2]);
    m.compose(v, q, sc);
    bodies.setMatrixAt(n, m);
    sc.setScalar(0.17 * s);
    v.set(st.p[0], st.p[1] + 0.82 * s + bob, st.p[2]);
    m.compose(v, q, sc);
    heads.setMatrixAt(n, m);
    sc.set(0.19 * s, 0.09 * s, 0.19 * s);
    v.set(st.p[0], st.p[1] + 0.9 * s + bob, st.p[2]);
    m.compose(v, q, sc);
    hats.setMatrixAt(n, m);
    n++;
  }
  bodies.count = heads.count = hats.count = n;
  bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = hats.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={bodies} />
      <primitive object={heads} />
      {hat && <primitive object={hats} />}
    </>
  );
};

/** Expanding glowing ring (impact shockwave). k in 0..1. */
export const Shockwave: React.FC<{position: [number, number, number]; k: number; color: string; radius?: number; intensity?: number}> = ({
  position,
  k,
  color,
  radius = 1.6,
  intensity = 3,
}) => {
  const geo = useMemo(() => new THREE.RingGeometry(0.92, 1, 72), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}), []);
  const vis = k > 0 && k < 1;
  mat.color.set(color).multiplyScalar(intensity * (1 - k) * (1 - k));
  const r = 0.1 + radius * (1 - (1 - k) ** 3);
  return <mesh geometry={geo} material={mat} position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r, 1]} visible={vis} />;
};
