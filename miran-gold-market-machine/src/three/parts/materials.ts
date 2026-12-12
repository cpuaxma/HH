import * as THREE from 'three';
import {PALETTE} from '../../design/palette';

/**
 * Shared static materials (created once). Animated materials (glows, glass opacity) are
 * created per component with useMemo and updated each frame.
 */
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({envMapIntensity: 1.2, ...p});

export const MAT = {
  steel: phys({color: PALETTE.steel, metalness: 1, roughness: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.2}),
  chrome: phys({color: '#dfe6f5', metalness: 1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05}),
  darkSteel: phys({color: '#3a4566', metalness: 0.9, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.25}),
  gunmetal: phys({color: '#1c2342', metalness: 0.85, roughness: 0.4, clearcoat: 0.5}),
  gold: phys({color: '#FFC447', metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08}),
  brass: phys({color: '#E0A43A', metalness: 1, roughness: 0.28, clearcoat: 0.7}),
  orangeGloss: phys({color: '#FF8A1F', metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05}),
  yellowGloss: phys({color: '#FFC83D', metalness: 0.15, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05}),
  marble: phys({color: PALETTE.marble, metalness: 0, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12, sheen: 0.2}),
  marbleShade: phys({color: '#c9cde0', metalness: 0, roughness: 0.38, clearcoat: 0.8}),
  blueGloss: phys({color: PALETTE.usd, metalness: 0.35, roughness: 0.2, clearcoat: 1}),
  redGloss: phys({color: PALETTE.red, metalness: 0.2, roughness: 0.24, clearcoat: 1}),
  creamTag: phys({color: '#FFF3D6', metalness: 0, roughness: 0.4, clearcoat: 0.6}),
  rubber: phys({color: '#151a2e', metalness: 0, roughness: 0.7, clearcoat: 0.2}),
  worker: phys({color: '#F2F4FA', metalness: 0.05, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08}),
  workerHelmet: phys({color: '#FFC83D', metalness: 0.3, roughness: 0.2, clearcoat: 1}),
  btcOrange: phys({color: PALETTE.btc, metalness: 0.9, roughness: 0.2, clearcoat: 1}),
};

/** Additive fresnel rim: makes the glass shells read as glass without costly transmission. */
export const fresnelMaterial = (color: string, intensity = 1, power = 2.6) =>
  new THREE.ShaderMaterial({
    uniforms: {uColor: {value: new THREE.Color(color)}, uIntensity: {value: intensity}, uPower: {value: power}},
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; uniform float uPower;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
        gl_FragColor = vec4(uColor * f * uIntensity, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

export const glassMaterial = (tint = '#2a3d78') =>
  new THREE.MeshPhysicalMaterial({
    color: tint,
    metalness: 0.1,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.FrontSide,
    envMapIntensity: 2.2,
  });

/** Emissive glow material (bloom source). */
export const glowMaterial = (color: string) =>
  new THREE.MeshStandardMaterial({color: '#000000', emissive: color, emissiveIntensity: 1, toneMapped: false, roughness: 0.4});

/** Soft round sprite texture for dust, sparks and embers. */
let dotTex: THREE.Texture | null = null;
export const dotTexture = () => {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
};

/** Radial soft shadow texture for fake contact shadows. */
let shadowTex: THREE.Texture | null = null;
export const shadowTexture = () => {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)');
  grd.addColorStop(0.5, 'rgba(0,0,0,0.45)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
};

/** Studio environment for reflections, built from glowing panels (no HDR download). */
export const buildEnvironment = (renderer: THREE.WebGLRenderer) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070b1c');
  const panel = (w: number, h: number, color: string, intensity: number, pos: [number, number, number], look: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide}),
    );
    m.position.set(...pos);
    m.lookAt(...look);
    scene.add(m);
  };
  panel(9, 5, '#fff1d6', 5.5, [-5, 7, 5]); // warm key softbox
  panel(3, 12, '#7fb2ff', 3.2, [8, 1, -4]); // cool rim strip
  panel(3, 12, '#ffb070', 2.6, [-8, 0, -5]); // warm rim strip
  panel(14, 3, '#ffffff', 1.6, [0, 9, 0]); // top light
  panel(20, 20, '#1a2550', 0.9, [0, -6, 0]); // floor bounce
  panel(6, 3, '#ffffff', 2.4, [4, 3, 8]); // front fill
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  return rt.texture;
};
