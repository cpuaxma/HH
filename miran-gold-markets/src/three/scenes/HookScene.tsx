import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, DURATION_S, HOOK_AZ, HOOK_ICONS, Vec3} from '../../timeline';
import {MAT} from '../../design/materials';
import {sphere} from '../../design/geometry';
import {bump, clamp, EASE, jolt, lerp, ramp, rng, smooth, springAt, track} from '../../design/motion';
import {useT} from '../Stage';
import {Ball, GoldBlob} from '../Fluid';
import {BtcCoin, DollarSign, GoldBar} from '../Symbols';
import {Glints, glintBurst} from '../parts';
import {Shockwave} from '../dioramas/props';
import {cameraAt} from '../camera';

/**
 * Scene 1 (and the loop seam): a molten-gold wave surges out of the hub pool and
 * splashes through a gold bar, a Bitcoin and a dollar sign at the same instant.
 * `tau` is hook-local time; the last ~0.85 s of the film replays tau in [-0.85, 0)
 * so the final frame flows straight into frame 1.
 */
export const hookTau = (t: number) => (t > DURATION_S - 1 ? t - DURATION_S : t);

const TAU = Math.PI * 2;
const AZ = (HOOK_AZ * Math.PI) / 180;
const R = new THREE.Vector3(Math.cos(AZ), 0, -Math.sin(AZ)); // screen right on the ground (hook camera)
const F = new THREE.Vector3(-Math.sin(AZ), 0, -Math.cos(AZ)); // away from the hook camera
const at = (u: number, y: number, v: number): Vec3 => [R.x * u + F.x * v, y, R.z * u + F.z * v];

/** Wave crest height across u at hook time tau. */
const waveBalls = (tau: number): Ball[] => {
  if (tau < -0.86 || tau > 2.0) return [];
  const balls: Ball[] = [];
  // A: travelling swell from the left
  const swellK = smooth((tau + 0.86) / 1.3);
  const xw = lerp(-3.7, -0.9, EASE.inOut(clamp((tau + 0.86) / 1.45)));
  const swellH = (0.25 + 1.0 * swellK) * (1 - smooth((tau - 0.45) / 0.3));
  // B: the surge (rises under all three icons at once), C: collapse
  const surge = smooth((tau - 0.3) / 0.36) * (1 - EASE.in(clamp((tau - 0.82) / 0.95)));
  for (let k = 0; k < 24; k++) {
    const u = -3.4 + k * 0.3;
    const dS = (u - xw) / 0.85;
    const hSwell = swellH * Math.exp(-dS * dS) * (u < xw + 0.6 ? 1 : Math.exp(-((u - xw - 0.6) ** 2) * 4));
    const prof = 0.78 + 0.22 * Math.cos(u * 1.35) + 0.08 * Math.sin(u * 3.1 + 1);
    const edge = smooth((2.9 - Math.abs(u)) / 0.8);
    const hSurge = 3.55 * surge * prof * edge;
    const H = Math.max(hSwell, hSurge);
    if (H < 0.08) continue;
    const n = Math.ceil(H / 0.22);
    for (const v of [-0.3, 0.32]) {
      for (let j = 0; j <= n; j++) {
        const f = j / n;
        const y = -0.25 + f * H;
        const curl = (0.55 * surge + 0.35 * swellK * (1 - surge)) * f ** 3;
        const r = lerp(0.42, 0.25, f) * (v > 0 ? 1 : 0.92);
        balls.push({p: at(u + curl, y, v - 0.25 * f * f * surge), r});
      }
    }
  }
  return balls;
};

/** Ballistic droplets thrown off the crest. */
const useDroplets = () =>
  useMemo(() => {
    const r = rng(1234);
    return Array.from({length: 30}, () => ({
      u0: (r() - 0.5) * 4.8,
      y0: 1.6 + r() * 1.8,
      v0: (r() - 0.5) * 0.6,
      vu: (r() - 0.35) * 2.6,
      vy: 1.2 + r() * 2.6,
      vv: (r() - 0.2) * 1.6,
      t0: 0.6 + r() * 0.22,
      size: 0.05 + r() * 0.09,
    }));
  }, []);

const Droplets: React.FC<{tau: number}> = ({tau}) => {
  const drops = useDroplets();
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(sphere(14), MAT.gold(), drops.length);
    m.frustumCulled = false;
    return m;
  }, [drops.length]);
  const mtx = new THREE.Matrix4();
  let n = 0;
  for (const d of drops) {
    const dt = tau - d.t0;
    if (dt < 0 || dt > 1.6) continue;
    const u = d.u0 + d.vu * dt;
    const y = d.y0 + d.vy * dt - 0.5 * 7.5 * dt * dt;
    if (y < -0.05) continue;
    const v = d.v0 + d.vv * dt;
    const stretch = 1 + Math.min(1.2, Math.abs(d.vy - 7.5 * dt) * 0.18);
    const p = at(u, y, v);
    mtx.makeScale(d.size, d.size * stretch, d.size).setPosition(p[0], p[1], p[2]);
    mesh.setMatrixAt(n++, mtx);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} visible={n > 0} />;
};

/** Periodic idle float (period divides the film length, so the loop matches). */
const idle = (t: number, k: number) => Math.sin((TAU * 9 * t) / DURATION_S + k);

/** The three hero icons living above the hub for the whole film. */
export const HubIcons: React.FC = () => {
  const t = useT();
  const tau = hookTau(t);
  const world = track('world', t);
  const imp = BEATS.waveImpact;

  // hook reactions (all three at the same instant)
  const kick = t < 5 ? jolt(t, imp, 3.2, 3.2) : 0;
  const spin = t < 5 ? springAt(t, imp, {damping: 10, stiffness: 38}) * TAU : 0;
  const lockPulse = bump(t, BEATS.iconsLock, 0.25);
  const hookGlow = t < 5 ? 1.8 * Math.exp(-Math.max(0, t - imp) * 2.0) * (t > imp ? 1 : 0) + 0.6 * lockPulse : 0;
  const ripple = jolt(t, BEATS.hubRipple, 3.5, 3.2);

  // payoff: icons rise into an orbit around the scale; CTA: absorbed into the gold
  const orbitIn = ramp(t, 47.3, 48.5, EASE.inOut) * (1 - ramp(t, 52.1, 53.0, EASE.inOut));
  const absorb = ramp(t, 52.3, 53.3, EASE.in) * (1 - ramp(t, 56.1, 56.95, EASE.out));
  const reappear = t > 56 ? EASE.out(ramp(t, 56.12, 56.93)) : 1;
  const allLitGlow = bump(t, BEATS.allLit + 0.4, 0.6) * 0.9 + orbitIn * 0.25;
  // icons always turn their face to the camera
  const pose = cameraAt(t);
  const facing = Math.atan2(pose.position.x - pose.target.x, pose.position.z - pose.target.z);

  const icons = [
    {id: 'bar', base: HOOK_ICONS.bar, rot: [0.18, -0.55, 0.05] as Vec3, phase: 0},
    {id: 'btc', base: HOOK_ICONS.btc, rot: [0.0, -0.1, 0] as Vec3, phase: 2.1},
    {id: 'usd', base: HOOK_ICONS.usd, rot: [0, -0.15, 0] as Vec3, phase: 4.2},
  ].map((ic, i) => {
    const b = ic.base;
    const float = 0.07 * idle(t, ic.phase);
    const home = at(b.u + kick * 0.35 * (i === 1 ? 0.6 : 1), b.y + float + kick * 0.25 + ripple * 0.3, b.v);
    const a = (i / 3) * TAU + t * 0.5;
    const orbit: Vec3 = [Math.cos(a) * 3.1, 5.7 + 0.15 * Math.sin(t * 1.3 + i), Math.sin(a) * 3.1];
    const core: Vec3 = [0, 2.4, 0];
    let p: Vec3 = [lerp(home[0], orbit[0], orbitIn), lerp(home[1], orbit[1], orbitIn), lerp(home[2], orbit[2], orbitIn)];
    p = [lerp(p[0], core[0], absorb), lerp(p[1], core[1], absorb), lerp(p[2], core[2], absorb)];
    const scale = (1 - absorb) * reappear * (1 - 0.25 * orbitIn);
    const rotY = facing + ic.rot[1] + spin * (i === 1 ? 1 : i === 0 ? -1 : 1) + orbitIn * (t - 47.3) * 1.2;
    const glowV = (hookGlow + allLitGlow) * world;
    return {p, scale, rot: [ic.rot[0] + kick * 0.3, rotY, ic.rot[2] + kick * 0.2] as Vec3, glow: glowV};
  });

  const glints = useMemo(
    () => [
      ...glintBurst(71, BEATS.waveImpact, at(-1.6, 1.4, 0.2), 4, 0.6, 110, 0.5),
      ...glintBurst(72, BEATS.waveImpact + 0.05, at(0, 3.1, -0.4), 4, 0.6, 120, 0.5),
      ...glintBurst(73, BEATS.waveImpact + 0.1, at(1.6, 1.6, 0.2), 4, 0.6, 110, 0.5),
      ...glintBurst(74, BEATS.iconsLock - 0.1, at(0, 2.2, 0), 5, 1.8, 80, 0.4),
    ],
    [],
  );

  return (
    <group>
      <GoldBar position={icons[0].p} rotation={icons[0].rot} scale={icons[0].scale} glow={icons[0].glow} />
      <BtcCoin position={icons[1].p} rotation={icons[1].rot} scale={icons[1].scale} radius={0.86} glow={icons[1].glow} />
      <DollarSign position={icons[2].p} rotation={icons[2].rot} scale={1.55 * icons[2].scale} glow={icons[2].glow * 0.7} />
      <Glints glints={glints} />
      {tau > -1 && tau < 3 && <HookWave tau={tau} />}
    </group>
  );
};

const HookWave: React.FC<{tau: number}> = ({tau}) => {
  const balls = waveBalls(tau);
  const splashK = (d: number) => clamp((tau - BEATS.waveImpact - d) / 1.1, 0, 1);
  return (
    <group>
      <GoldBlob center={[0, 1.55, 0]} half={3.9} balls={balls} resolution={52} glow={0.04 + 0.25 * bump(tau, BEATS.waveImpact, 0.25)} />
      <Droplets tau={tau} />
      <Shockwave position={[0, 0.0, 0]} k={splashK(0.25)} color="#FFD27A" radius={2.5} intensity={2} />
      <Shockwave position={[0, 0.0, 0]} k={splashK(0.7)} color="#FFD27A" radius={2.3} intensity={1.4} />
    </group>
  );
};
