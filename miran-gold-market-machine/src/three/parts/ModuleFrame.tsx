import {useMemo} from 'react';
import * as THREE from 'three';
import {MODULE_H, MODULE_R} from '../../machine/layout';
import {cylinder, gear, lathe, roundedBox, torus} from './geometry';
import {MAT, fresnelMaterial, glassMaterial, glowMaterial} from './materials';

type Props = {
  accent: string;
  /** Accent light level (0 = dark, 1 = active). */
  level: number;
  shellOpacity: number;
  /** Scan ring height 0..1 and strength. */
  scan: {k: number; on: number};
  drive: number;
  children: React.ReactNode;
};

const H = MODULE_H;
const R = MODULE_R;

/**
 * Housing shared by the four modules: steel collars with an accent light strip,
 * struts, a floor plate, the glass cutaway shell and a gear on the back drive shaft.
 */
export const ModuleFrame: React.FC<Props> = ({accent, level, shellOpacity, scan, drive, children}) => {
  const glass = useMemo(() => glassMaterial(), []);
  const rim = useMemo(() => fresnelMaterial('#9cc2ff', 0.5), []);
  const strip = useMemo(() => glowMaterial(accent), [accent]);
  const scanMat = useMemo(() => glowMaterial('#cfe3ff'), []);
  glass.opacity = shellOpacity;
  rim.uniforms.uIntensity.value = 0.25 + shellOpacity * 1.2;
  strip.emissiveIntensity = 0.15 + level * 3.2;
  scanMat.emissiveIntensity = scan.on * 3;

  const plate = lathe('modplate', [
    [0.05, 0],
    [R + 0.05, 0],
    [R + 0.1, 0.03],
    [R + 0.1, 0.09],
    [R + 0.05, 0.12],
    [0.05, 0.12],
  ]);

  return (
    <group>
      {/* floor and roof plates */}
      <mesh geometry={plate} material={MAT.darkSteel} position={[0, -H / 2 - 0.06, 0]} />
      <mesh geometry={plate} material={MAT.darkSteel} position={[0, H / 2 - 0.06, 0]} />
      {/* chrome collar rings + accent strip */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, (s * H) / 2, 0]}>
          <mesh geometry={torus(R + 0.1, 0.05, 12, 96)} material={MAT.chrome} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={torus(R + 0.11, 0.018, 8, 96)} material={strip} rotation={[Math.PI / 2, 0, 0]} position={[0, -s * 0.07, 0]} />
        </group>
      ))}
      {/* struts */}
      {[45, 135, 225, 315].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <mesh
            key={deg}
            geometry={roundedBox(0.1, H, 0.1, 0.03, 2)}
            material={MAT.steel}
            position={[Math.sin(a) * (R + 0.02), 0, Math.cos(a) * (R + 0.02)]}
          />
        );
      })}
      {/* back drive shaft gear */}
      <mesh geometry={gear(12, 0.26, 0.08, 0.2)} material={MAT.brass} position={[0, H / 2 + 0.1, -1.7]} rotation={[Math.PI / 2, 0, drive]} />
      {/* cutaway glass shell */}
      <mesh geometry={cylinder(R - 0.02, R - 0.02, H - 0.02, 64, true)} material={glass} renderOrder={5} />
      <mesh geometry={cylinder(R - 0.02, R - 0.02, H - 0.02, 64, true)} material={rim} renderOrder={6} />
      {scan.on > 0.01 ? (
        <mesh
          geometry={torus(R + 0.02, 0.02, 6, 96)}
          material={scanMat}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -H / 2 + scan.k * H, 0]}
        />
      ) : null}
      <pointLight color={accent} intensity={level * 9} distance={5.5} decay={1.6} position={[0, 0.3, 0.6]} />
      {children}
    </group>
  );
};

/** Small helper: a glowing accent material whose intensity follows a value. */
export const useGlow = (color: string, intensity: number) => {
  const m = useMemo(() => glowMaterial(color), [color]);
  m.emissiveIntensity = intensity;
  return m;
};

/** A physical material with an animated emissive (glossy part that also glows). */
export const useGlossGlow = (base: THREE.MeshPhysicalMaterial, emissive: string, intensity: number) => {
  const m = useMemo(() => {
    const c = base.clone();
    c.emissive = new THREE.Color(emissive);
    return c;
  }, [base, emissive]);
  m.emissiveIntensity = intensity;
  return m;
};
