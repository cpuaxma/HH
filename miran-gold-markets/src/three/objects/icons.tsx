/** The recurring hero icons: gold bar, Bitcoin coin, dollar sign, percent sign, arrow. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {arrowGeo, coinGeo, goldBarGeo, roundedBox, textGeo} from '../geometry';
import {MatKind, makeMaterial, useMaterial} from '../materials';
import type {V3} from '../core';

export interface IconProps {
  position?: V3;
  rotation?: V3;
  scale?: number | V3;
  /** Extra emissive glow (0 = resting). */
  glow?: number;
  /** 0 = normal, 1 = strongly dimmed. */
  dim?: number;
  visible?: boolean;
}

const useDriven = (kind: MatKind, glow: number, dim: number, baseGlow: number) => {
  const m = useMaterial(kind);
  const base = useMemo(() => m.color.clone(), [m]);
  m.emissiveIntensity = baseGlow + glow;
  m.color.copy(base).multiplyScalar(1 - dim * 0.6);
  return m;
};

const Wrap: React.FC<IconProps & {children: React.ReactNode}> = ({position, rotation, scale = 1, visible = true, children}) => {
  const s = typeof scale === 'number' ? ([scale, scale, scale] as V3) : scale;
  if (!visible || Math.abs(s[0]) < 1e-4) return null;
  return (
    <group position={position} rotation={rotation} scale={s}>
      {children}
    </group>
  );
};

export const GoldBar: React.FC<IconProps> = ({glow = 0, dim = 0, ...p}) => {
  const m = useDriven('gold', glow, dim, 0.12);
  const stamp = useMemo(() => makeMaterial('gold', {roughness: 0.32, emissiveIntensity: 0.1}), []);
  return (
    <Wrap {...p}>
      <mesh geometry={goldBarGeo()} material={m} rotation={[0, Math.PI / 2, 0]} />
      <mesh geometry={textGeo('999.9', 0.17, 0.025, 0.006)} material={stamp} position={[0, 0.262, 0]} rotation={[-Math.PI / 2, 0, 0]} />
    </Wrap>
  );
};

/** Bitcoin symbol: bold B with the two short strokes top and bottom, tilted like the logo. */
const BitcoinSymbol: React.FC<{material: THREE.Material; z: number; flip?: boolean}> = ({material, z, flip}) => {
  const bar = roundedBox(0.075, 0.2, 0.07, 0.02, 2);
  return (
    <group position={[0, 0, z]} rotation={[0, flip ? Math.PI : 0, -0.24]}>
      <mesh geometry={textGeo('B', 0.95, 0.06, 0.016)} material={material} position={[0.03, 0, 0]} />
      {[-0.17, 0.0].map((x) => (
        <React.Fragment key={x}>
          <mesh geometry={bar} material={material} position={[x, 0.56, 0]} />
          <mesh geometry={bar} material={material} position={[x, -0.56, 0]} />
        </React.Fragment>
      ))}
    </group>
  );
};

export const BitcoinCoin: React.FC<IconProps> = ({glow = 0, dim = 0, ...p}) => {
  const m = useDriven('bitcoin', glow, dim, 0.2);
  const sym = useDriven('white', glow * 0.35, dim, 0.04);
  return (
    <Wrap {...p}>
      <mesh geometry={coinGeo()} material={m} />
      <BitcoinSymbol material={sym} z={0.11} />
      <BitcoinSymbol material={sym} z={-0.11} flip />
    </Wrap>
  );
};

export const DollarSign: React.FC<IconProps> = ({glow = 0, dim = 0, ...p}) => {
  const m = useDriven('dollar', glow, dim, 0.35);
  return (
    <Wrap {...p}>
      <mesh geometry={textGeo('$', 1.75, 0.42, 0.06)} material={m} />
    </Wrap>
  );
};

export const PercentSign: React.FC<IconProps & {kind?: MatKind}> = ({glow = 0, dim = 0, kind = 'violetGlass', ...p}) => {
  const m = useDriven(kind, glow, dim, 0.5);
  return (
    <Wrap {...p}>
      <mesh geometry={textGeo('%', 1.5, 0.4, 0.05)} material={m} />
    </Wrap>
  );
};

export const Arrow: React.FC<IconProps & {kind?: MatKind}> = ({glow = 0, dim = 0, kind = 'green', ...p}) => {
  const m = useDriven(kind, glow, dim, 0.8);
  return (
    <Wrap {...p}>
      <mesh geometry={arrowGeo()} material={m} />
    </Wrap>
  );
};

/** Extruded text (numbers on tags and comparison cards). English digits only. */
export const Text3D: React.FC<IconProps & {text: string; size?: number; depth?: number; kind?: MatKind; opacity?: number}> = ({
  text,
  size = 0.6,
  depth = 0.12,
  kind = 'white',
  glow = 0,
  dim = 0,
  opacity = 1,
  ...p
}) => {
  const m = useDriven(kind, glow, dim, 0.4);
  m.transparent = opacity < 1;
  m.opacity = opacity;
  m.depthWrite = opacity >= 1;
  return (
    <Wrap {...p}>
      <mesh geometry={textGeo(text, size, depth, Math.min(0.02, depth * 0.2))} material={m} />
    </Wrap>
  );
};
