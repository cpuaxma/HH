import * as THREE from 'three';
import {CAMERA, CamKey, DURATION_S, FPS, HEIGHT, WIDTH} from '../timeline';
import {EASE, lerp} from '../design/motion';

export type CamPose = {
  position: THREE.Vector3;
  target: THREE.Vector3;
  up: THREE.Vector3;
  viewH: number;
};

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

/** Gentle always-on drift, periodic over the whole film so the loop is seamless. */
const drift = (t: number) => {
  const w = (n: number) => Math.sin((TAU * n * t) / DURATION_S);
  return {az: 0.9 * w(7), el: 0.35 * w(5), y: 0.04 * w(9)};
};

const keyAt = (t: number): {a: CamKey; b: CamKey; k: number} => {
  if (t <= CAMERA[0].t) return {a: CAMERA[0], b: CAMERA[0], k: 0};
  for (let i = 1; i < CAMERA.length; i++) {
    const b = CAMERA[i];
    if (t <= b.t) {
      const a = CAMERA[i - 1];
      const raw = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const ease = EASE[b.ease ?? 'glide'];
      return {a, b, k: ease(Math.min(1, Math.max(0, raw)))};
    }
  }
  const last = CAMERA[CAMERA.length - 1];
  return {a: last, b: last, k: 0};
};

/** Pure function: camera pose at time t (seconds). */
export const cameraAt = (t: number): CamPose => {
  const {a, b, k} = keyAt(t);
  const d = drift(t);
  const viewH = Math.exp(lerp(Math.log(a.viewH), Math.log(b.viewH), k));
  const az = (lerp(a.az, b.az, k) + d.az) * DEG;
  const el = (lerp(a.el, b.el, k) + d.el) * DEG;
  const sy = lerp(a.sy ?? 0.1, b.sy ?? 0.1, k);
  const target = new THREE.Vector3(
    lerp(a.target[0], b.target[0], k),
    lerp(a.target[1], b.target[1], k) + d.y,
    lerp(a.target[2], b.target[2], k),
  );
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  const fwd = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const centre = target.clone().addScaledVector(up, -sy * viewH);
  const position = centre.clone().addScaledVector(dir, 80);
  return {position, target: centre, up, viewH};
};

export const applyPose = (camera: THREE.OrthographicCamera, pose: CamPose) => {
  const halfH = pose.viewH / 2;
  const halfW = (halfH * WIDTH) / HEIGHT;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.zoom = 1;
  camera.near = 0.5;
  camera.far = 260;
  camera.position.copy(pose.position);
  camera.up.copy(pose.up);
  camera.lookAt(pose.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
};

/**
 * Sub-frame sample times for camera motion blur (frame blending). Only fast moves
 * (whips, swift pushes) get extra samples; calm frames render once.
 */
export const blurSamples = (t: number, shutter = 0.55): number[] => {
  const dt = shutter / FPS;
  const p0 = cameraAt(t - dt / 2);
  const p1 = cameraAt(t + dt / 2);
  const vh = (p0.viewH + p1.viewH) / 2;
  const move = p0.target.distanceTo(p1.target) / vh;
  const d0 = p0.position.clone().sub(p0.target).normalize();
  const d1 = p1.position.clone().sub(p1.target).normalize();
  const rot = Math.acos(Math.min(1, d0.dot(d1))) * 0.5;
  const zoom = Math.abs(Math.log(p1.viewH / p0.viewH)) * 0.5;
  const px = (move + rot + zoom) * HEIGHT;
  // only genuinely fast moves (whips, swift pushes) get blended sub-frames
  if (px < 14) return [t];
  const n = Math.min(5, Math.max(3, Math.ceil(px / 10)));
  return Array.from({length: n}, (_, i) => t - dt / 2 + (dt * (i + 0.5)) / n);
};

/** Shared mutable clock, set by <CameraRig/> before each render. */
export const clock = {t: 0};
