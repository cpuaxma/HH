import React, {useMemo} from 'react';
import * as THREE from 'three';
import {makeLiquidGold} from '../../design/materials';
import {MAT} from '../../design/materials';
import {useT} from '../Stage';

/** Small round basin of molten gold on a plinth; `swell` raises and widens it. */
export const LiquidPool: React.FC<{position: [number, number, number]; radius: number; swell?: number; hot?: number}> = ({position, radius, swell = 0, hot = 0}) => {
  const t = useT();
  const {material, uniforms} = useMemo(() => makeLiquidGold(), []);
  const disc = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 48);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const f = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      f[i * 2] = Math.hypot(p.getX(i), p.getZ(i)) * 2;
      f[i * 2 + 1] = Math.atan2(p.getZ(i), p.getX(i)) * 0.5;
    }
    g.setAttribute('aFlow', new THREE.BufferAttribute(f, 2));
    return g;
  }, []);
  const rim = useMemo(() => new THREE.TorusGeometry(1, 0.08, 10, 48), []);
  uniforms.uPhase.value = -t * 0.9;
  uniforms.uBump.value = 0.8 + swell * 1.2;
  uniforms.uHot.value = hot;
  uniforms.uGlow.value = 0.2 + swell;
  const r = radius * (1 + 0.45 * swell);
  return (
    <group position={position}>
      <mesh geometry={rim} material={MAT.ceramic()} rotation={[Math.PI / 2, 0, 0]} scale={[radius * 1.04, radius * 1.04, 1]} position={[0, 0.06, 0]} castShadow receiveShadow />
      <mesh geometry={disc} material={material} scale={[r, 1, r]} position={[0, 0.07 + swell * 0.07, 0]} />
    </group>
  );
};
