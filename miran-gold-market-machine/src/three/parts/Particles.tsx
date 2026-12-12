import {useThree} from '@react-three/fiber';
import {useMemo} from 'react';
import * as THREE from 'three';

export type ParticleOut = {x: number; y: number; z: number; size: number; alpha: number; r: number; g: number; b: number};

const vert = /* glsl */ `
  attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
  uniform float uScale;
  varying float vAlpha; varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(1.0, aSize * uScale / max(0.05, -mv.z));
    vAlpha = aAlpha; vColor = aColor;
  }`;
const frag = /* glsl */ `
  varying float vAlpha; varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, d);
    a = a * a;
    if (a * vAlpha < 0.003) discard;
    gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
  }`;

/**
 * Additive glowing points with per-point size, alpha and colour, filled every frame by a
 * pure function of time (no internal state, so any frame renders identically).
 */
export const Particles: React.FC<{count: number; fill: (i: number, o: ParticleOut) => void; renderOrder?: number}> = ({count, fill, renderOrder = 10}) => {
  const {size, camera} = useThree();
  const {geo, mat, pos, sz, al, col} = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    const a = new Float32Array(count);
    const c = new Float32Array(count * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(s, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(a, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(c, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: {uScale: {value: 1}},
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return {geo: g, mat: m, pos: p, sz: s, al: a, col: c};
  }, [count]);

  const o: ParticleOut = {x: 0, y: 0, z: 0, size: 0, alpha: 0, r: 1, g: 1, b: 1};
  for (let i = 0; i < count; i++) {
    o.size = 0;
    o.alpha = 0;
    fill(i, o);
    pos[i * 3] = o.x;
    pos[i * 3 + 1] = o.y;
    pos[i * 3 + 2] = o.z;
    sz[i] = o.size;
    al[i] = o.alpha;
    col[i * 3] = o.r;
    col[i * 3 + 1] = o.g;
    col[i * 3 + 2] = o.b;
  }
  for (const k of ['position', 'aSize', 'aAlpha', 'aColor']) geo.getAttribute(k).needsUpdate = true;
  const fov = (camera as THREE.PerspectiveCamera).fov ?? 35;
  mat.uniforms.uScale.value = size.height / 2 / Math.tan((fov * Math.PI) / 360);
  geo.computeBoundingSphere();

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={renderOrder} />;
};

export const rgb = (hex: string) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b] as const;
};
