/**
 * Light effects: 4-point sparkle glints, soft glow halos, shockwave rings, volumetric
 * light beams and GPU particle fields (bokeh dust, embers, rising motes).
 * All driven by useCurrentFrame() — nothing animates on its own.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {FPS} from '../timeline';
import {rand} from '../design/motion';
import type {V3} from './core';

const texCache = new Map<string, THREE.Texture>();
const canvasTexture = (key: string, size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) => {
  let t = texCache.get(key);
  if (!t) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d')!;
    draw(ctx, size);
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
};

/** Four-point star: soft core + two long tapered spikes + two short diagonal ones. */
const starTexture = () =>
  canvasTexture('star', 256, (c, s) => {
    const h = s / 2;
    const core = c.createRadialGradient(h, h, 0, h, h, h * 0.35);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = core;
    c.fillRect(0, 0, s, s);
    const spike = (angle: number, len: number, width: number, alpha: number) => {
      c.save();
      c.translate(h, h);
      c.rotate(angle);
      const g = c.createLinearGradient(0, -len, 0, len);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -len);
      c.quadraticCurveTo(width, 0, 0, len);
      c.quadraticCurveTo(-width, 0, 0, -len);
      c.fill();
      c.restore();
    };
    spike(0, h * 0.98, h * 0.07, 1);
    spike(Math.PI / 2, h * 0.98, h * 0.07, 1);
    spike(Math.PI / 4, h * 0.42, h * 0.04, 0.55);
    spike(-Math.PI / 4, h * 0.42, h * 0.04, 0.55);
  });

const glowTexture = () =>
  canvasTexture('glow', 256, (c, s) => {
    const h = s / 2;
    const g = c.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });

const ringTexture = () =>
  canvasTexture('ring', 512, (c, s) => {
    const h = s / 2;
    const g = c.createRadialGradient(h, h, h * 0.62, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.15)');
    g.addColorStop(0.8, 'rgba(255,255,255,1)');
    g.addColorStop(0.9, 'rgba(255,255,255,0.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });

const additive = (map: THREE.Texture) =>
  new THREE.SpriteMaterial({map, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true});

/**
 * A 4-point sparkle that pulses once at local frame `at` (or repeatedly every `every` frames).
 */
export const Sparkle: React.FC<{
  position: V3;
  at: number;
  size?: number;
  color?: string;
  life?: number;
  every?: number;
  intensity?: number;
}> = ({position, at, size = 1, color = '#ffffff', life = 26, every, intensity = 3}) => {
  const frame = useCurrentFrame();
  const mat = useMemo(() => additive(starTexture()), []);
  let f = frame - at;
  if (every && f >= 0) f = f % every;
  const p = f / life;
  if (p < 0 || p > 1) return null;
  const pulse = Math.pow(Math.sin(Math.PI * p), 0.8) * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, p * 2)));
  mat.color.set(color).multiplyScalar(intensity);
  mat.rotation = p * 0.9;
  mat.opacity = Math.min(1, pulse * 1.2);
  const s = size * pulse;
  return <sprite position={position} scale={[s, s, s]} material={mat} />;
};

/** Soft additive halo. */
export const Glow: React.FC<{position: V3; size: number; color: string; opacity?: number; intensity?: number}> = ({
  position,
  size,
  color,
  opacity = 1,
  intensity = 1.6,
}) => {
  const mat = useMemo(() => additive(glowTexture()), []);
  mat.color.set(color).multiplyScalar(intensity);
  mat.opacity = opacity;
  if (opacity <= 0.001) return null;
  return <sprite position={position} scale={[size, size, size]} material={mat} />;
};

/** Expanding shockwave ring (faces the camera's default axis). */
export const Shockwave: React.FC<{position: V3; at: number; life?: number; maxSize?: number; color?: string}> = ({
  position,
  at,
  life = 22,
  maxSize = 9,
  color = '#cfe3ff',
}) => {
  const frame = useCurrentFrame();
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({map: ringTexture(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false}),
    [],
  );
  const p = (frame - at) / life;
  if (p < 0 || p > 1) return null;
  const e = 1 - Math.pow(1 - p, 3);
  mat.color.set(color).multiplyScalar(2.2);
  mat.opacity = Math.pow(1 - p, 1.4);
  const s = 0.3 + e * maxSize;
  return (
    <mesh position={position} scale={[s, s, s]} material={mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
};

const beamVert = /* glsl */ `
varying vec2 vUv; varying float vFres;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vFres = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const beamFrag = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
varying vec2 vUv; varying float vFres;
void main() {
  float along = pow(vUv.y, 1.3);
  float flicker = 0.85 + 0.15 * sin(vUv.x * 40.0 + uTime * 1.5) * sin(vUv.x * 17.0 - uTime);
  float a = along * pow(vFres, 2.2) * uOpacity * flicker;
  gl_FragColor = vec4(uColor * a, a);
}`;

/** Volumetric-looking light cone. `position` is the bright (bottom) end; it widens upward. */
export const LightBeam: React.FC<{
  position: V3;
  height?: number;
  radiusTop?: number;
  radiusBottom?: number;
  color?: string;
  opacity: number;
  flip?: boolean;
}> = ({position, height = 8, radiusTop = 2.4, radiusBottom = 0.6, color = '#ffffff', opacity, flip}) => {
  const frame = useCurrentFrame();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
        uniforms: {uColor: {value: new THREE.Color()}, uOpacity: {value: 0}, uTime: {value: 0}},
      }),
    [],
  );
  mat.uniforms.uColor.value.set(color).multiplyScalar(1.6);
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uTime.value = frame / FPS;
  if (opacity <= 0.001) return null;
  // UV y = 1 at the top of a cylinder; we want brightness at the source end.
  return (
    <mesh position={[position[0], position[1] + (flip ? -height / 2 : height / 2), position[2]]} rotation={[flip ? 0 : Math.PI, 0, 0]} material={mat}>
      <cylinderGeometry args={[radiusBottom, radiusTop, height, 48, 1, true]} />
    </mesh>
  );
};

const partVert = /* glsl */ `
attribute vec4 aRand;
uniform float uTime; uniform float uSpeed; uniform vec3 uArea; uniform float uSize; uniform float uSway;
varying float vAlpha; varying float vTw;
void main() {
  vec3 p = position;
  float h = uArea.y;
  float y = mod(p.y + h * 0.5 + uTime * uSpeed * (0.5 + aRand.x), h) - h * 0.5;
  p.y = y;
  p.x += sin(uTime * (0.6 + aRand.y) + aRand.z * 6.28) * uSway;
  p.z += cos(uTime * (0.5 + aRand.x) + aRand.w * 6.28) * uSway * 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float edge = smoothstep(h * 0.5, h * 0.3, abs(y));
  vAlpha = edge;
  vTw = 0.6 + 0.4 * sin(uTime * (2.0 + aRand.z * 3.0) + aRand.w * 20.0);
  gl_PointSize = uSize * (0.4 + aRand.w) * (300.0 / -mv.z);
}`;
const partFrag = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; uniform float uSoft;
varying float vAlpha; varying float vTw;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = smoothstep(1.0, uSoft, d) * vAlpha * vTw * uOpacity;
  gl_FragColor = vec4(uColor * a, a);
}`;

/**
 * GPU particle field. `kind`:
 *  - 'bokeh': large, very soft out-of-focus discs far behind (depth-of-field feel)
 *  - 'embers': small hot sparks rising fast
 *  - 'motes': fine glowing dust drifting up
 */
export const Particles: React.FC<{
  count?: number;
  seed?: number;
  center?: V3;
  area?: V3;
  color: string;
  kind?: 'bokeh' | 'embers' | 'motes';
  opacity?: number;
  speed?: number;
  timeOffset?: number;
}> = ({count = 60, seed = 1, center = [0, 0, -6], area = [14, 18, 6], color, kind = 'motes', opacity = 1, speed, timeOffset = 0}) => {
  const frame = useCurrentFrame();
  const {geo, mat} = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand(i, seed) - 0.5) * area[0];
      pos[i * 3 + 1] = (rand(i, seed + 1) - 0.5) * area[1];
      pos[i * 3 + 2] = (rand(i, seed + 2) - 0.5) * area[2];
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = rand(i, seed + 3 + k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    const preset = {
      bokeh: {size: 1.4, soft: 0.15, speed: 0.12, sway: 0.4, boost: 0.55},
      embers: {size: 0.11, soft: 0.0, speed: 1.1, sway: 0.35, boost: 3.2},
      motes: {size: 0.07, soft: 0.0, speed: 0.35, sway: 0.25, boost: 2.2},
    }[kind];
    const m = new THREE.ShaderMaterial({
      vertexShader: partVert,
      fragmentShader: partFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: {value: 0},
        uSpeed: {value: preset.speed},
        uArea: {value: new THREE.Vector3(...area)},
        uSize: {value: preset.size},
        uSway: {value: preset.sway},
        uColor: {value: new THREE.Color(color).multiplyScalar(preset.boost)},
        uOpacity: {value: 1},
        uSoft: {value: preset.soft},
      },
    });
    return {geo: g, mat: m};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  mat.uniforms.uTime.value = frame / FPS + timeOffset;
  mat.uniforms.uOpacity.value = opacity;
  if (speed !== undefined) mat.uniforms.uSpeed.value = speed;
  if (opacity <= 0.001) return null;
  return <points position={center} geometry={geo} material={mat} frustumCulled={false} />;
};
