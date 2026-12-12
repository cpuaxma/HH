import * as THREE from 'three';
import {PALETTE} from './palette';

/**
 * Shared materials. Created lazily once per page and reused (keeps shader
 * compilation and render times sane). Materials that animate per object
 * (emissive pulses) are cloned by the component that needs them.
 */

const cache = new Map<string, THREE.Material>();
const memo = <T extends THREE.Material>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

const col = (c: string) => new THREE.Color(c);

export const MAT = {
  /** Polished solid gold (bars, coins, arrows). */
  gold: () =>
    memo('gold', () =>
      new THREE.MeshPhysicalMaterial({
        color: col(PALETTE.gold),
        metalness: 1,
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.55,
      }),
    ),
  /** Bitcoin coin: warmer, more orange gold. */
  btc: () =>
    memo('btc', () =>
      new THREE.MeshPhysicalMaterial({
        color: col(PALETTE.btc),
        metalness: 1,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.5,
      }),
    ),
  /** Dollar sign: polished platinum with a faint green cast. */
  silver: () =>
    memo('silver', () =>
      new THREE.MeshPhysicalMaterial({
        color: col(PALETTE.silver),
        metalness: 1,
        roughness: 0.14,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.5,
      }),
    ),
  /** Brushed metal (crane, conveyor, racks trim). */
  brushed: () =>
    memo('brushed', () =>
      new THREE.MeshStandardMaterial({color: col('#9AA3B2'), metalness: 0.9, roughness: 0.38, envMapIntensity: 1.1}),
    ),
  darkMetal: () =>
    memo('darkMetal', () =>
      new THREE.MeshStandardMaterial({color: col('#2A2F3A'), metalness: 0.8, roughness: 0.35, envMapIntensity: 1}),
    ),
  /** Matte ceramic, the "architect's model" white. */
  ceramic: () =>
    memo('ceramic', () => new THREE.MeshStandardMaterial({color: col(PALETTE.ceramic), roughness: 0.62, metalness: 0, envMapIntensity: 0.6})),
  marble: () =>
    memo('marble', () =>
      new THREE.MeshPhysicalMaterial({color: col(PALETTE.marble), roughness: 0.35, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.7}),
    ),
  ceramicDark: () =>
    memo('ceramicDark', () => new THREE.MeshStandardMaterial({color: col('#3A3F4C'), roughness: 0.6, metalness: 0.05, envMapIntensity: 0.6})),
  /** Plinth body: deep matte ceramic. */
  plinth: () =>
    memo('plinth', () =>
      new THREE.MeshPhysicalMaterial({color: col(PALETTE.plinth), roughness: 0.55, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.7}),
    ),
  plinthTop: () =>
    memo('plinthTop', () => new THREE.MeshStandardMaterial({color: col(PALETTE.plinthTop), roughness: 0.7, metalness: 0.05, envMapIntensity: 0.5})),
  leather: () =>
    memo('leather', () => new THREE.MeshStandardMaterial({color: col('#6A4128'), roughness: 0.5, metalness: 0.05, envMapIntensity: 0.7})),
  asphalt: () =>
    memo('asphalt', () => new THREE.MeshStandardMaterial({color: col('#262A33'), roughness: 0.85, metalness: 0})),
  foliage: () =>
    memo('foliage', () => new THREE.MeshStandardMaterial({color: col('#5E7F6A'), roughness: 0.75, metalness: 0})),
  shadow: () =>
    memo('shadow', () =>
      new THREE.MeshBasicMaterial({map: softDiscTexture(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false}),
    ),
};

/** Frosted glass, tinted with an accent (cheap: no transmission pass). */
export const frosted = (accent: string, opacity = 0.42) =>
  memo(`frosted-${accent}-${opacity}`, () =>
    new THREE.MeshPhysicalMaterial({
      color: col(accent).lerp(col('#FFFFFF'), 0.55),
      emissive: col(accent),
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      transparent: true,
      opacity,
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
  );

/** Unlit glowing colour for edge lines and LEDs (bloom picks these up). */
export const glow = (c: string, intensity = 2) =>
  memo(`glow-${c}-${intensity}`, () => {
    const m = new THREE.MeshBasicMaterial({color: col(c).multiplyScalar(intensity), toneMapped: false});
    return m;
  });

/* ------------------------------------------------------------ textures */

let disc: THREE.Texture | null = null;
/** Soft radial falloff (contact shadows, glows, sparkles). */
export const softDiscTexture = () => {
  if (disc) return disc;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grd.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  disc = new THREE.CanvasTexture(c);
  disc.colorSpace = THREE.SRGBColorSpace;
  return disc;
};

let star: THREE.Texture | null = null;
/** Four-point glassy star for sparkles. */
export const starTexture = () => {
  if (star) return star;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const img = g.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const dx = (x - s / 2 + 0.5) / (s / 2);
      const dy = (y - s / 2 + 0.5) / (s / 2);
      const r = Math.sqrt(dx * dx + dy * dy);
      const core = Math.exp(-r * r * 60);
      const rays = Math.exp(-Math.abs(dx) * 38) * Math.exp(-Math.abs(dy) * 3.2) + Math.exp(-Math.abs(dy) * 38) * Math.exp(-Math.abs(dx) * 3.2);
      const halo = Math.exp(-r * r * 9) * 0.25;
      const v = Math.min(1, core + rays * 0.85 + halo);
      const i = (y * s + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(v * 255);
    }
  }
  g.putImageData(img, 0, 0);
  star = new THREE.CanvasTexture(c);
  star.colorSpace = THREE.SRGBColorSpace;
  return star;
};

/* ------------------------------------------------------ liquid gold shader */

export type LiquidUniforms = {
  uPhase: {value: number};
  uBump: {value: number};
  uTint: {value: THREE.Color};
  uTintAmt: {value: number};
  uTintFront: {value: number};
  uGlow: {value: number};
  uGlowColor: {value: THREE.Color};
  uBand: {value: number};
  uBandPhase: {value: number};
  uHot: {value: number};
};

/**
 * Molten gold: physical metal + procedural flowing ripples (analytic bump from
 * an `aFlow` attribute = [distance along flow, distance across]) + travelling
 * emissive pulses + an accent tint that sweeps along the flow front.
 * Every uniform is driven by the timeline, so it never animates on its own.
 */
export const makeLiquidGold = (): {material: THREE.MeshPhysicalMaterial; uniforms: LiquidUniforms} => {
  const uniforms: LiquidUniforms = {
    uPhase: {value: 0},
    uBump: {value: 1},
    uTint: {value: new THREE.Color(PALETTE.crimson)},
    uTintAmt: {value: 0},
    uTintFront: {value: 0},
    uGlow: {value: 0},
    uGlowColor: {value: new THREE.Color(PALETTE.goldHot)},
    uBand: {value: 0},
    uBandPhase: {value: 0},
    uHot: {value: 0},
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: col(PALETTE.gold),
    metalness: 1,
    roughness: 0.14,
    clearcoat: 0.45,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.6,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlow;\nvarying vec2 vFlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = aFlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vFlow;
uniform float uPhase, uBump, uTintAmt, uTintFront, uGlow, uBand, uBandPhase, uHot;
uniform vec3 uTint, uGlowColor;
float flowHeight(vec2 f) {
  float a = f.x - uPhase;
  return 0.030 * sin(a * 3.6 + f.y * 2.2)
       + 0.020 * sin(a * 6.9 - f.y * 3.4 + 1.3)
       + 0.012 * sin(a * 12.1 + 2.0 * sin(f.x * 1.3 + f.y * 3.0))
       + 0.008 * sin((f.x - uPhase * 1.6) * 19.0 - f.y * 6.0);
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  float H = flowHeight(vFlow) * uBump;
  vec3 sx = dFdx(-vViewPosition);
  vec3 sy = dFdy(-vViewPosition);
  vec2 dH = vec2(dFdx(H), dFdy(H));
  vec3 r1 = cross(sy, normal);
  vec3 r2 = cross(normal, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dH.x * r1 + dH.y * r2);
  normal = normalize(abs(det) * normal - grad);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float k = uTintAmt * smoothstep(uTintFront + 0.9, uTintFront - 0.9, vFlow.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, uTint * 1.1, k * 0.8);
  float band = pow(max(0.0, sin((vFlow.x - uBandPhase) * 0.85)), 14.0);
  vec3 glowC = mix(uGlowColor, uTint, k);
  totalEmissiveRadiance += glowC * (uGlow * 0.22 + band * uBand) + uTint * k * 0.35 + uGlowColor * uHot;
}`,
      );
  };
  material.customProgramCacheKey = () => 'liquid-gold-v1';
  return {material, uniforms};
};
