/**
 * Material presets: glossy plastic, polished metal, marble. All MeshPhysicalMaterial with
 * clearcoat for the "glossy icon" look; emissive is driven per frame for glow beats.
 */
import * as THREE from 'three';
import {useMemo} from 'react';

export type MatKind = 'gold' | 'bitcoin' | 'dollar' | 'marble' | 'red' | 'violetGlass' | 'emeraldGloss' | 'ink' | 'white' | 'wood' | 'silver' | 'green' | 'teal';

const PRESETS: Record<MatKind, THREE.MeshPhysicalMaterialParameters> = {
  gold: {color: '#ffcc55', metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12, emissive: '#7a4a00', emissiveIntensity: 0.15},
  bitcoin: {color: '#f7931a', metalness: 0.85, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#7a3600', emissiveIntensity: 0.2},
  dollar: {color: '#1ed98a', metalness: 0.15, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#06a35e', emissiveIntensity: 0.35},
  green: {color: '#2bff9a', metalness: 0.1, roughness: 0.15, clearcoat: 1, emissive: '#11d877', emissiveIntensity: 0.9},
  marble: {color: '#eee8e2', metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, emissive: '#000000', emissiveIntensity: 0},
  red: {color: '#ff2a3d', metalness: 0.1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#a3000f', emissiveIntensity: 0.35},
  violetGlass: {color: '#b691ff', metalness: 0.1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#7b45ff', emissiveIntensity: 0.5, iridescence: 0.5, iridescenceIOR: 1.5},
  emeraldGloss: {color: '#16202e', metalness: 0.3, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, emissive: '#000000'},
  ink: {color: '#0d1422', metalness: 0.2, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2},
  white: {color: '#ffffff', metalness: 0, roughness: 0.18, clearcoat: 1, emissive: '#bff7e3', emissiveIntensity: 0.35},
  wood: {color: '#5a2414', metalness: 0.05, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06},
  silver: {color: '#e8edf5', metalness: 1, roughness: 0.16, clearcoat: 0.5},
  teal: {color: '#7ff3ff', metalness: 0.1, roughness: 0.1, clearcoat: 1, emissive: '#21d4e8', emissiveIntensity: 0.6},
};

export const makeMaterial = (kind: MatKind, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({envMapIntensity: 1, ...PRESETS[kind], ...extra});

/** One material instance per component instance (so emissive/opacity can be animated independently). */
export const useMaterial = (kind: MatKind, extra?: THREE.MeshPhysicalMaterialParameters) =>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => makeMaterial(kind, extra), [kind]);

/** Unlit, HDR-bright material for neon lines (values > 1 feed the bloom). */
export const neon = (color: string, boost = 2.5, opacity = 1) => {
  const c = new THREE.Color(color).multiplyScalar(boost);
  return new THREE.MeshBasicMaterial({color: c, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1});
};

/** Set emissive intensity + optional dimming (0 = normal, 1 = dark) on a physical material. */
export const drive = (m: THREE.MeshPhysicalMaterial, glow: number, base: THREE.Color, dim = 0) => {
  m.emissiveIntensity = glow;
  m.color.copy(base).multiplyScalar(1 - dim * 0.65);
};
