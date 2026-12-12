import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';
import {LiquidUniforms, MAT, makeLiquidGold} from '../design/materials';
import {LAYOUT, PLINTH, Vec3} from '../timeline';
import {integrate, track} from '../design/motion';
import {roundedBox, sweep} from '../design/geometry';
import {ACCENT, PALETTE} from '../design/palette';
import {useT} from './Stage';

/* ------------------------------------------------------------- metaballs */

export type Ball = {p: Vec3; r: number};

/**
 * Molten gold metaballs (three.js MarchingCubes). The parent computes the
 * balls for the current frame; the surface is re-polygonised every frame.
 */
export const GoldBlob: React.FC<{
  center: Vec3;
  half: number;
  balls: Ball[];
  resolution?: number;
  material?: THREE.Material;
  glow?: number;
}> = ({center, half, balls, resolution = 44, material, glow = 0}) => {
  const mat = useMemo(() => (material ?? (MAT.gold() as THREE.MeshPhysicalMaterial).clone()) as THREE.MeshPhysicalMaterial, [material]);
  const mc = useMemo(() => {
    const m = new MarchingCubes(resolution, mat, false, false, 60000);
    m.isolation = 80;
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, [resolution, mat]);
  if (!material) {
    mat.emissive.set(PALETTE.goldHot);
    mat.emissiveIntensity = glow;
  }
  mc.reset();
  const span = 2 * half;
  const subtract = 12;
  let any = false;
  for (const b of balls) {
    if (b.r <= 0.01) continue;
    const fr = b.r / span;
    const strength = fr * fr * (mc.isolation + subtract);
    mc.addBall((b.p[0] - center[0]) / span + 0.5, (b.p[1] - center[1]) / span + 0.5, (b.p[2] - center[2]) / span + 0.5, strength, subtract);
    any = true;
  }
  if (any) mc.update();
  return <primitive object={mc} position={center} scale={[half, half, half]} visible={any} />;
};

/* ---------------------------------------------------------- liquid helper */

const useLiquid = () => useMemo(() => makeLiquidGold(), []);

const setLiquid = (u: LiquidUniforms, o: Partial<{phase: number; bump: number; tint: string; tintAmt: number; tintFront: number; glow: number; band: number; bandPhase: number; hot: number}>) => {
  if (o.phase !== undefined) u.uPhase.value = o.phase;
  if (o.bump !== undefined) u.uBump.value = o.bump;
  if (o.tint !== undefined) u.uTint.value.set(o.tint);
  if (o.tintAmt !== undefined) u.uTintAmt.value = o.tintAmt;
  if (o.tintFront !== undefined) u.uTintFront.value = o.tintFront;
  if (o.glow !== undefined) u.uGlow.value = o.glow;
  if (o.band !== undefined) u.uBand.value = o.band;
  if (o.bandPhase !== undefined) u.uBandPhase.value = o.bandPhase;
  if (o.hot !== undefined) u.uHot.value = o.hot;
};

/* ------------------------------------------------------------------ rivers */

export type RiverId = 0 | 1 | 2 | 3;
const ORDER = ['rates', 'cpi', 'jobs', 'crypto'] as const;

/** Curve of river i (from plinth i to plinth i+1 around the loop). */
export const riverCurve = (i: RiverId) => {
  const A = new THREE.Vector3(...LAYOUT[ORDER[i]]);
  const B = new THREE.Vector3(...LAYOUT[ORDER[(i + 1) % 4]]);
  const dir = B.clone().sub(A).setY(0).normalize();
  const start = A.clone().addScaledVector(dir, 2.9).setY(-0.5);
  const end = B.clone().addScaledVector(dir, -2.9).setY(-0.5);
  const midP = A.clone().add(B).multiplyScalar(0.5);
  const out = midP.clone().setY(0).normalize();
  const c1 = start.clone().lerp(end, 0.33).addScaledVector(out, 1.6).setY(-0.95);
  const c2 = start.clone().lerp(end, 0.66).addScaledVector(out, 1.6).setY(-0.95);
  return new THREE.CatmullRomCurve3([start, c1, c2, end], false, 'centripetal');
};

const SEG = 150;

const riverTracks = (i: RiverId, t: number) => {
  const fill = i === 0 ? track('r0Fill', t) : 1;
  const ownSpeed = i === 0 ? track('r0Speed', t) : 1;
  const tint = i === 0 ? track('r0Tint', t) : i === 1 ? track('r1Tint', t) : i === 2 ? track('r2Tint', t) : 0;
  const front = i === 0 ? track('r0Front', t) : i === 1 ? track('r1Front', t) : i === 2 ? track('r2Front', t) : 0;
  return {fill, ownSpeed, tint, front};
};

const speedAt = (i: RiverId) => (s: number) => (i === 0 ? track('r0Speed', s) : 1) * track('riverSpeed', s);

/** A gold river in a floating brushed-metal channel. */
export const GoldRiver: React.FC<{index: RiverId}> = ({index}) => {
  const t = useT();
  const curve = useMemo(() => riverCurve(index), [index]);
  const len = useMemo(() => curve.getLength(), [curve]);
  const {material, uniforms} = useLiquid();
  const goldGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const trough = useMemo(() => {
    const prof: Array<[number, number]> = [
      [-0.5, 0.12],
      [-0.6, 0.1],
      [-0.66, -0.05],
      [-0.55, -0.3],
      [0, -0.4],
      [0.55, -0.3],
      [0.66, -0.05],
      [0.6, 0.1],
      [0.5, 0.12],
      [0.42, -0.05],
      [0, -0.16],
      [-0.42, -0.05],
    ];
    return sweep(curve, 90, () => prof, true);
  }, [curve]);
  const rimGeo = useMemo(() => {
    const prof: Array<[number, number]> = [
      [-0.62, 0.115],
      [-0.56, 0.125],
    ];
    const prof2: Array<[number, number]> = [
      [0.56, 0.125],
      [0.62, 0.115],
    ];
    const a = sweep(curve, 90, () => prof);
    const b = sweep(curve, 90, () => prof2);
    return [a, b];
  }, [curve]);
  const rimMat = useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false, side: THREE.DoubleSide}), []);
  const troughMat = useMemo(() => {
    const m = (MAT.darkMetal() as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);

  const {fill, tint, front} = riverTracks(index, t);
  const phase = integrate(speedAt(index), t) * 1.4;
  const glow = track('riverGlow', t);
  const world = track('world', t);
  const nextId = ORDER[(index + 1) % 4];

  // Gold surface: dome profile whose width/height follow the fill level, plus a travelling swell.
  const w = 0.44 * (0.3 + 0.7 * fill);
  const h = 0.05 + 0.09 * fill;
  const base = -0.12 - 0.12 * (1 - fill);
  const M = 12;
  sweep(
    curve,
    SEG,
    (u) => {
      const swell = 0.06 * Math.max(0, Math.sin((u * len - phase * 0.8) * 0.9)) ** 6;
      const endTaper = Math.min(1, u * 12, (1 - u) * 12);
      const pts: Array<[number, number]> = [];
      for (let j = 0; j < M; j++) {
        const s = -1 + (2 * j) / (M - 1);
        pts.push([s * w * (0.7 + 0.3 * endTaper), base + (h + swell) * Math.sqrt(Math.max(0, 1 - s * s)) * endTaper]);
      }
      return pts;
    },
    false,
    goldGeo,
  );
  rimMat.color.set(PALETTE.goldHot).multiplyScalar((0.18 + glow * 0.9) * world);
  setLiquid(uniforms, {
    phase,
    bump: 0.7 + 0.6 * fill,
    tint: ACCENT[nextId],
    tintAmt: tint,
    tintFront: front * len,
    glow: glow * world,
    band: glow * 1.6 * world,
    bandPhase: phase * 2.2,
    hot: 0.02,
  });
  return (
    <group>
      <mesh geometry={trough} material={troughMat} receiveShadow castShadow />
      {rimGeo.map((g, k) => (
        <mesh key={k} geometry={g} material={rimMat} />
      ))}
      <mesh geometry={goldGeo} material={material} />
    </group>
  );
};

/* --------------------------------------------------------------------- hub */

/** The central floating basin with a pool of molten gold. */
export const Hub: React.FC<{swell?: number; ripple?: number; hot?: number; band?: number}> = ({swell = 0, ripple = 0, hot = 0, band = 0}) => {
  const t = useT();
  const {material, uniforms} = useLiquid();
  const basin = useMemo(() => {
    const pts = [
      [0.01, -0.85],
      [2.1, -0.85],
      [2.55, -0.7],
      [2.7, -0.35],
      [2.7, -0.02],
      [2.62, 0.06],
      [2.42, 0.06],
      [2.36, -0.02],
      [2.25, -0.18],
      [0.01, -0.22],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 72);
  }, []);
  const pool = useMemo(() => {
    const g = new THREE.CircleGeometry(2.34, 72, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const f = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const r = Math.hypot(x, z);
      f[i * 2] = r;
      f[i * 2 + 1] = Math.atan2(z, x) * 0.6;
    }
    g.setAttribute('aFlow', new THREE.BufferAttribute(f, 2));
    return g;
  }, []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(2.66, 0.02, 8, 96), []);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false}), []);
  const world = track('world', t);
  const glow = track('riverGlow', t);
  ringMat.color.set(PALETTE.goldHot).multiplyScalar((0.5 + glow * 2.2) * world);
  const phase = -integrate((s) => track('riverSpeed', s), t) * 0.9;
  setLiquid(uniforms, {
    phase: phase + ripple * 0,
    bump: 1 + ripple * 2.5,
    tintAmt: 0,
    glow: glow * world * 0.8,
    band: band,
    bandPhase: -phase * 1.0,
    hot: hot,
  });
  return (
    <group position={LAYOUT.hub}>
      <mesh geometry={basin} material={MAT.plinth()} receiveShadow castShadow />
      <mesh geometry={pool} material={material} position={[0, -0.12 + swell * 0.16, 0]} scale={[1 + swell * 0.02, 1, 1 + swell * 0.02]} receiveShadow />
      <mesh geometry={ringGeo} material={ringMat} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} />
    </group>
  );
};

/* ------------------------------------------------------------ gold streams */

/**
 * A rope of liquid gold along a path (lifting into the air, pouring between
 * plinths). `head`/`tail` in 0..1 reveal the stream as it flows.
 */
export const GoldStream: React.FC<{points: Vec3[]; head: number; tail?: number; radius?: number; glow?: number; tint?: string; tintAmt?: number}> = ({
  points,
  head,
  tail = 0,
  radius = 0.12,
  glow = 0,
  tint = PALETTE.gold,
  tintAmt = 0,
}) => {
  const t = useT();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), [points]);
  const SEGS = 120;
  const RAD = 14;
  const len = useMemo(() => curve.getLength(), [curve]);
  const geo = useMemo(() => {
    const g = new THREE.TubeGeometry(curve, SEGS, radius, RAD, false);
    const uv = g.attributes.uv;
    const f = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      f[i * 2] = uv.getX(i) * len;
      f[i * 2 + 1] = (uv.getY(i) - 0.5) * radius * 6.28;
    }
    g.setAttribute('aFlow', new THREE.BufferAttribute(f, 2));
    return g;
  }, [curve, radius, len]);
  const {material, uniforms} = useLiquid();
  const h = Math.max(0, Math.min(1, head));
  const tl = Math.max(0, Math.min(h, tail));
  const i0 = Math.floor(tl * SEGS);
  const i1 = Math.ceil(h * SEGS);
  geo.setDrawRange(i0 * RAD * 6, Math.max(0, i1 - i0) * RAD * 6);
  setLiquid(uniforms, {phase: t * 3.2, bump: 1.4, tint, tintAmt, tintFront: 1e4, glow, band: 0, hot: glow * 0.12});
  const headP = curve.getPointAt(h);
  const tailP = curve.getPointAt(tl);
  const visible = h - tl > 0.002;
  return (
    <group visible={visible}>
      <mesh geometry={geo} material={material} castShadow />
      <mesh position={headP} scale={radius * 1.25} material={material}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      {tl > 0.001 && (
        <mesh position={tailP} scale={radius * 1.0} material={material}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      )}
    </group>
  );
};

export {PLINTH, roundedBox};
