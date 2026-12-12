import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MAT} from '../design/materials';
import {arrowGeo, btcGlyphGeo, coinGeo, dollarGeo, goldBarGeo, percentGeo, questionGeo} from '../design/geometry';
import {PALETTE} from '../design/palette';

type Base = 'gold' | 'btc' | 'silver';

/** Per-object clone of a shared material so its emissive glow can pulse. */
export const useGlowMat = (base: Base | THREE.Material, glowColor: string, glow: number) => {
  const mat = useMemo(() => {
    const src = typeof base === 'string' ? MAT[base]() : base;
    return (src as THREE.MeshPhysicalMaterial).clone();
  }, [base]);
  mat.emissive.set(glowColor);
  mat.emissiveIntensity = glow;
  return mat;
};

type SymProps = {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  glow?: number;
  visible?: boolean;
  shadow?: boolean;
};

export const GoldBar: React.FC<SymProps> = ({position, rotation, scale = 1, glow = 0, visible = true, shadow = true}) => {
  const mat = useGlowMat('gold', PALETTE.goldHot, glow);
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001}>
      <mesh geometry={goldBarGeo()} material={mat} castShadow={shadow} />
    </group>
  );
};

export const BtcCoin: React.FC<SymProps & {radius?: number}> = ({position, rotation, scale = 1, glow = 0, visible = true, shadow = true, radius = 0.9}) => {
  const mat = useGlowMat('btc', '#FFB45C', glow);
  const glyphMat = useGlowMat('gold', PALETTE.goldHot, glow * 1.2);
  const t = 0.2 * radius;
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001}>
      <mesh geometry={coinGeo(radius, t)} material={mat} castShadow={shadow} />
      <mesh geometry={btcGlyphGeo()} material={glyphMat} position={[0, 0, t / 2 - 0.035]} scale={radius * 1.05} />
      <mesh geometry={btcGlyphGeo()} material={glyphMat} position={[0, 0, -t / 2 + 0.035]} rotation={[0, Math.PI, 0]} scale={radius * 1.05} />
    </group>
  );
};

/** Plain gold coin (purchasing power), engraved ring on the face. */
export const GoldCoin: React.FC<SymProps & {radius?: number}> = ({position, rotation, scale = 1, glow = 0, visible = true, shadow = true, radius = 0.6}) => {
  const mat = useGlowMat('gold', PALETTE.goldHot, glow);
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001}>
      <mesh geometry={coinGeo(radius, 0.18 * radius)} material={mat} castShadow={shadow} />
    </group>
  );
};

export const DollarSign: React.FC<SymProps & {material?: Base}> = ({position, rotation, scale = 1, glow = 0, visible = true, shadow = true, material = 'silver'}) => {
  const mat = useGlowMat(material, '#E9FFF5', glow);
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001}>
      <mesh geometry={dollarGeo()} material={mat} castShadow={shadow} />
    </group>
  );
};

export const GoldArrow: React.FC<SymProps> = ({position, rotation, scale = 1, glow = 0, visible = true, shadow = true}) => {
  const mat = useGlowMat('gold', PALETTE.goldHot, glow);
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001}>
      <mesh geometry={arrowGeo()} material={mat} castShadow={shadow} />
    </group>
  );
};

/** Glowing glass glyph (percent sign / question mark) in an accent colour. */
export const GlassGlyph: React.FC<SymProps & {glyph: '%' | '?'; color: string; opacity?: number}> = ({
  position,
  rotation,
  scale = 1,
  glow = 1,
  visible = true,
  glyph,
  color,
  opacity = 0.85,
}) => {
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        roughness: 0.15,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        transparent: true,
        envMapIntensity: 1.4,
      }),
    [],
  );
  mat.color.set(color).lerp(new THREE.Color('#ffffff'), 0.45);
  mat.emissive.set(color);
  mat.emissiveIntensity = glow;
  mat.opacity = opacity;
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible && scale > 0.001 && opacity > 0.01}>
      <mesh geometry={glyph === '%' ? percentGeo() : questionGeo()} material={mat} />
    </group>
  );
};
