import * as THREE from 'three';
import {EASE, lerp} from '../design/motion';
import {CAMERA, DURATION_S, HEIGHT, WIDTH} from '../timeline';
import type {V3} from './layout';

export type CamState = {position: V3; target: V3; fov: number; focus: V3; dof: number};

const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** Slow periodic drift (whole cycles over the video) so the frame is never static and the loop still closes. */
const drift = (t: number) => {
  const w = (2 * Math.PI) / DURATION_S;
  return {az: 1.6 * Math.sin(w * 7 * t), el: 0.7 * Math.sin(w * 5 * t), y: 0.04 * Math.sin(w * 9 * t)};
};

/** Camera at time t: orbit parameters interpolated between keys, eased per segment. */
export const cameraAt = (t: number): CamState => {
  let i = 1;
  while (i < CAMERA.length - 1 && t > CAMERA[i].t) i++;
  const a = CAMERA[i - 1];
  const b = CAMERA[i];
  const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  const k = EASE[b.ease ?? 'inOut'](raw);
  const d = drift(t);
  const target = lerp3(a.target, b.target, k);
  target[1] += d.y;
  const dist = lerp(a.dist, b.dist, k);
  const az = ((lerp(a.az, b.az, k) + d.az) * Math.PI) / 180;
  const el = ((lerp(a.el, b.el, k) + d.el) * Math.PI) / 180;
  const position: V3 = [
    target[0] + dist * Math.cos(el) * Math.sin(az),
    target[1] + dist * Math.sin(el),
    target[2] + dist * Math.cos(el) * Math.cos(az),
  ];
  const focus = lerp3(a.focus ?? a.target, b.focus ?? b.target, k);
  return {position, target, fov: lerp(a.fov, b.fov, k), focus, dof: lerp(a.dof ?? 0.5, b.dof ?? 0.5, k)};
};

const scratch = new THREE.PerspectiveCamera(30, WIDTH / HEIGHT, 0.1, 400);
const v = new THREE.Vector3();

/** Configure any perspective camera from a camera state. */
export const applyCamera = (cam: THREE.PerspectiveCamera, s: CamState) => {
  cam.fov = s.fov;
  cam.aspect = WIDTH / HEIGHT;
  cam.near = 0.1;
  cam.far = 400;
  cam.position.set(...s.position);
  cam.up.set(0, 1, 0);
  cam.lookAt(s.target[0], s.target[1], s.target[2]);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};

/** Project a world point to composition pixels (for the HUD callouts). */
export const project = (p: V3, s: CamState) => {
  applyCamera(scratch, s);
  v.set(p[0], p[1], p[2]).project(scratch);
  return {x: (v.x * 0.5 + 0.5) * WIDTH, y: (-v.y * 0.5 + 0.5) * HEIGHT, inFront: v.z < 1};
};
