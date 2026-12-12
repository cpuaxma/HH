import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MAT, softDiscTexture, starTexture} from '../design/materials';
import {plane} from '../design/geometry';
import {rng} from '../design/motion';
import {cameraAt} from './camera';
import {useT} from './Stage';

/** Soft contact shadow blob (fake AO) lying on a surface. */
export const SoftShadow: React.FC<{position?: [number, number, number]; size?: [number, number]; opacity?: number}> = ({
  position = [0, 0.012, 0],
  size = [1, 1],
  opacity = 0.5,
}) => {
  const mat = useMemo(() => (MAT.shadow() as THREE.MeshBasicMaterial).clone(), []);
  mat.opacity = opacity;
  return <mesh geometry={plane()} material={mat} position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[size[0], size[1], 1]} renderOrder={1} />;
};

/** Additive glow card (always faces up unless rotated). */
export const GlowDisc: React.FC<{position?: [number, number, number]; size?: number; color: string; opacity: number; rotation?: [number, number, number]}> = ({
  position = [0, 0, 0],
  size = 1,
  color,
  opacity,
  rotation = [-Math.PI / 2, 0, 0],
}) => {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({map: softDiscTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}),
    [],
  );
  mat.color.set(color);
  mat.opacity = Math.max(0, opacity);
  return <mesh geometry={plane()} material={mat} position={position} rotation={rotation} scale={[size, size, 1]} visible={opacity > 0.002} />;
};

const beamVert = /* glsl */ `
varying vec3 vN;
varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const beamFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying vec3 vN;
varying vec2 vUv;
void main() {
  float facing = pow(abs(vN.z), 1.6);
  float v = vUv.y;
  float fade = smoothstep(0.0, 0.12, v) * pow(1.0 - v, 1.3);
  float a = facing * fade * uIntensity;
  gl_FragColor = vec4(uColor * a, a);
}`;

/** Volumetric-looking light beam (open cone, additive, view-angle falloff). */
export const LightBeam: React.FC<{position: [number, number, number]; color: string; intensity: number; height?: number; top?: number; bottom?: number}> = ({
  position,
  color,
  intensity,
  height = 10,
  top = 0.6,
  bottom = 3.4,
}) => {
  const geo = useMemo(() => new THREE.CylinderGeometry(top, bottom, height, 40, 1, true), [top, bottom, height]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {uColor: {value: new THREE.Color()}, uIntensity: {value: 0}},
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uIntensity.value = intensity;
  // uv.y of CylinderGeometry: 1 at top, 0 at bottom -> flip so the beam is brightest at the base
  return (
    <mesh geometry={geo} material={mat} position={[position[0], position[1] + height / 2, position[2]]} rotation={[Math.PI, 0, 0]} visible={intensity > 0.01} renderOrder={5} />
  );
};

/* ------------------------------------------------------------------- glints */

export type Glint = {t0: number; dur: number; pos: [number, number, number]; size: number; color?: string};

const glintVert = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize;
}`;
const glintFrag = /* glsl */ `
uniform sampler2D uMap;
varying vec3 vColor;
void main() {
  vec4 s = texture2D(uMap, gl_PointCoord);
  gl_FragColor = vec4(vColor * s.a, s.a);
}`;

/** Glassy star glints, fully timeline driven. Size is in pixels. */
export const Glints: React.FC<{glints: Glint[]; max?: number}> = ({glints, max = 64}) => {
  const t = useT();
  const {geo, mat} = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(max), 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: {uMap: {value: starTexture()}},
      vertexShader: glintVert,
      fragmentShader: glintFrag,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    return {geo, mat};
  }, [max]);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const size = geo.getAttribute('aSize') as THREE.BufferAttribute;
  const colA = geo.getAttribute('aColor') as THREE.BufferAttribute;
  const c = new THREE.Color();
  let n = 0;
  for (const g of glints) {
    if (n >= max) break;
    const k = (t - g.t0) / g.dur;
    if (k <= 0 || k >= 1) continue;
    const env = Math.sin(Math.PI * k) ** 2;
    pos.setXYZ(n, ...g.pos);
    size.setX(n, g.size * env);
    c.set(g.color ?? '#FFF4D6').multiplyScalar(1.6);
    colA.setXYZ(n, c.r, c.g, c.b);
    n++;
  }
  geo.setDrawRange(0, n);
  pos.needsUpdate = size.needsUpdate = colA.needsUpdate = true;
  geo.computeBoundingSphere();
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={20} visible={n > 0} />;
};

/** Deterministic glint burst around a point. */
export const glintBurst = (
  seed: number,
  t0: number,
  center: [number, number, number],
  count: number,
  spread: number,
  size = 70,
  window = 0.9,
  color?: string,
): Glint[] => {
  const r = rng(seed);
  return Array.from({length: count}, () => ({
    t0: t0 + r() * window,
    dur: 0.45 + r() * 0.5,
    pos: [center[0] + (r() - 0.5) * spread * 2, center[1] + (r() - 0.3) * spread * 1.5, center[2] + (r() - 0.5) * spread * 2] as [number, number, number],
    size: size * (0.5 + r() * 0.7),
    color,
  }));
};

/* --------------------------------------------------------------------- dust */

const dustVert = /* glsl */ `
uniform float uTime;
uniform vec3 uCenter;
uniform float uBox;
uniform float uScale;
attribute vec4 aSeed;
varying float vAlpha;
void main() {
  vec3 drift = vec3(sin(aSeed.x * 6.28 + uTime * 0.21), 0.35 + 0.25 * aSeed.y, cos(aSeed.z * 6.28 + uTime * 0.17)) * 0.22;
  vec3 p = position * uBox + drift * uTime;
  vec3 rel = mod(p - uCenter + 0.5 * uBox, uBox) - 0.5 * uBox;
  vec3 world = uCenter + rel;
  vec4 mv = modelViewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.55 + 0.45 * sin(uTime * (1.3 + aSeed.w * 2.0) + aSeed.x * 40.0);
  float edge = 1.0 - smoothstep(0.32, 0.5, max(abs(rel.x), max(abs(rel.y), abs(rel.z))) / uBox);
  vAlpha = tw * edge;
  gl_PointSize = (1.4 + 3.2 * aSeed.w * aSeed.w) * uScale;
}`;
const dustFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(d)) * vAlpha * uOpacity;
  gl_FragColor = vec4(uColor * a, a);
}`;

/** Floating dust motes that catch the light; follow the camera's point of interest. */
export const Dust: React.FC<{count?: number; opacity?: number}> = ({count = 700, opacity = 0.75}) => {
  const t = useT();
  const {geo, mat} = useMemo(() => {
    const r = rng(77);
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      p[i * 3] = r();
      p[i * 3 + 1] = r();
      p[i * 3 + 2] = r();
      s[i * 4] = r();
      s[i * 4 + 1] = r();
      s[i * 4 + 2] = r();
      s[i * 4 + 3] = r();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(s, 4));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: {value: 0},
        uCenter: {value: new THREE.Vector3()},
        uBox: {value: 20},
        uScale: {value: 1},
        uColor: {value: new THREE.Color('#FFE2A8')},
        uOpacity: {value: opacity},
      },
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return {geo, mat};
  }, [count, opacity]);
  const pose = cameraAt(t);
  mat.uniforms.uTime.value = t;
  mat.uniforms.uCenter.value.copy(pose.target);
  mat.uniforms.uBox.value = Math.max(9, pose.viewH * 0.95);
  mat.uniforms.uScale.value = 1.0 + Math.max(0, (14 - pose.viewH) / 14) * 1.4;
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={15} />;
};
