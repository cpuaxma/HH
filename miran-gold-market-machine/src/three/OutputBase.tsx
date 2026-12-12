import {useMemo} from 'react';
import {kick, ramp} from '../design/motion';
import {PALETTE} from '../design/palette';
import {BASE_TOP, FLOOR_Y, OUT} from '../machine/layout';
import {
  btcGlow,
  btcOutAngle,
  coreSpin,
  dimAt,
  goldGlow,
  goldPistonLift,
  goldSpin,
  ignition,
  jolt,
  scanRing,
  shellOpacity,
  turbineAngle,
  usdGlow,
} from '../machine/state';
import {MACHINE} from '../timeline';
import {BtcCoin} from './parts/Coin';
import {bladeGeometry, cylinder, glyph, goldBarGeometry, lathe, roundedBox, sphere, torus} from './parts/geometry';
import {MAT, fresnelMaterial, glassMaterial, shadowTexture} from './parts/materials';
import {useGlossGlow, useGlow} from './parts/ModuleFrame';
import * as THREE from 'three';

const SHELL_R = 2.62;
const SHELL_H = BASE_TOP - -0.95;
const shadowGeo = new THREE.PlaneGeometry(1, 1);

/** Expanding shockwave ring (hook ignition and the finale snap). */
const Shockwave: React.FC<{t: number; t0: number; y: number; strength?: number}> = ({t, t0, y, strength = 1}) => {
  const mat = useGlow(PALETTE.goldHot, 0);
  const shell = useMemo(() => fresnelMaterial(PALETTE.goldHot, 0, 1.5), []);
  const x = (t - t0) / 0.95;
  if (x < 0 || x > 1) return null;
  const fadeIn = ramp(t, t0, t0 + 0.05);
  const a = (1 - x) ** 1.6 * fadeIn * strength;
  mat.emissiveIntensity = 6 * a;
  shell.uniforms.uIntensity.value = 2.2 * a;
  const r = 0.35 + 5.5 * (1 - (1 - x) ** 2.4);
  return (
    <group position={[0, y, OUT.core[2]]}>
      <mesh geometry={torus(1, 0.012, 6, 128)} material={mat} rotation={[Math.PI / 2, 0, 0]} scale={[r, r, 1 + 2 * (1 - x)]} />
      <mesh geometry={sphere(1, 32)} material={shell} scale={r * 0.55} renderOrder={9} />
    </group>
  );
};

/** The base: pedestal, glass dome shell, the glowing core and the three output dials. */
export const OutputBase: React.FC<{t: number; at: number}> = ({t, at}) => {
  const ign = ignition(t);
  const dim = dimAt(t);
  const j = jolt(t);
  const gGlow = goldGlow(t);
  const uGlow = usdGlow(t);
  const bGlow = btcGlow(t);
  const glass = useMemo(() => glassMaterial(), []);
  glass.opacity = shellOpacity(t);
  const rim = useMemo(() => fresnelMaterial('#9cc2ff', 0.6), []);
  rim.uniforms.uIntensity.value = 0.3 + shellOpacity(t) * 1.2;
  const scan = scanRing(t);
  const scanMat = useGlow('#cfe3ff', scan.on * 3);
  const coreMat = useGlow(PALETTE.goldHot, (1.1 + 2.6 * ign) * (1 - 0.6 * dim));
  const goldStrip = useGlow(PALETTE.gold, (0.5 + 0.6 * gGlow) * (1 - 0.5 * dim));
  const barMat = useGlossGlow(MAT.gold, '#ffae2a', 0.04 + 0.22 * gGlow);
  const halo = useMemo(() => fresnelMaterial(PALETTE.gold, 0, 1.4), []);
  halo.uniforms.uIntensity.value = 0.25 * gGlow;
  const usdRing = useGlow(PALETTE.usd, 0.4 + 2.4 * uGlow);
  const dollar = useGlow('#cfe0ff', 0.6 + 2 * uGlow);
  const btcRing = useGlow(PALETTE.btc, 0.4 + 2.2 * bGlow);
  const btcMark = useGlow('#FFE7A0', 0.5 + 1.6 * bGlow);
  const shadowMat = useMemo(
    () => new THREE.MeshBasicMaterial({map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9}),
    [],
  );
  const lift = goldPistonLift(t);
  const pedestal = lathe('pedestal', [
    [0.01, FLOOR_Y],
    [3.05, FLOOR_Y],
    [3.1, FLOOR_Y + 0.06],
    [3.0, FLOOR_Y + 0.2],
    [2.85, -1.05],
    [2.8, -0.95],
    [0.01, -0.95],
  ]);
  const lid = lathe('baselid', [
    [1.7, BASE_TOP - 0.06],
    [SHELL_R + 0.08, BASE_TOP - 0.06],
    [SHELL_R + 0.12, BASE_TOP],
    [SHELL_R + 0.08, BASE_TOP + 0.06],
    [1.7, BASE_TOP + 0.06],
  ]);
  const jy = 0.07 * j;

  return (
    <group>
      <mesh geometry={shadowGeo} material={shadowMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.005, 0]} scale={8.5} />
      <mesh geometry={pedestal} material={MAT.darkSteel} />
      <mesh geometry={torus(2.83, 0.025, 8, 128)} material={goldStrip} rotation={[Math.PI / 2, 0, 0]} position={[0, -1.0, 0]} />
      <mesh geometry={lid} material={MAT.darkSteel} />
      <mesh geometry={torus(SHELL_R + 0.1, 0.06, 12, 128)} material={MAT.chrome} rotation={[Math.PI / 2, 0, 0]} position={[0, BASE_TOP, 0]} />
      <mesh geometry={torus(SHELL_R + 0.13, 0.02, 8, 128)} material={goldStrip} rotation={[Math.PI / 2, 0, 0]} position={[0, BASE_TOP - 0.08, 0]} />
      {/* dome shell */}
      <group position={[0, -0.95 + SHELL_H / 2, 0]}>
        <mesh geometry={cylinder(SHELL_R, SHELL_R, SHELL_H, 72, true)} material={glass} renderOrder={5} />
        <mesh geometry={cylinder(SHELL_R, SHELL_R, SHELL_H, 72, true)} material={rim} renderOrder={6} />
      </group>
      {scan.on > 0.01 ? (
        <mesh geometry={torus(SHELL_R + 0.02, 0.025, 6, 128)} material={scanMat} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.95 + scan.k * SHELL_H, 0]} />
      ) : null}

      {/* machine core */}
      <group position={OUT.core}>
        <mesh geometry={cylinder(0.12, 0.2, 1.9, 24)} material={MAT.steel} position={[0, -0.95, 0]} />
        <mesh geometry={sphere(0.34, 40)} material={coreMat} scale={1 + 0.12 * kick(t, 0, 3) + 0.04 * Math.sin(at * 3)} />
        <group rotation={[coreSpin(t) * 0.7, coreSpin(t), 0.3]}>
          <mesh geometry={torus(0.52, 0.035, 12, 72)} material={MAT.gold} />
        </group>
        <group rotation={[0.9, -coreSpin(t) * 0.8, coreSpin(t) * 0.4]}>
          <mesh geometry={torus(0.64, 0.03, 12, 72)} material={MAT.chrome} />
        </group>
        <pointLight color={PALETTE.goldHot} intensity={(3 + 14 * ign) * (1 - 0.7 * dim)} distance={7} decay={1.6} />
      </group>
      <Shockwave t={t} t0={MACHINE.ignite} y={OUT.core[1]} />
      <Shockwave t={t} t0={MACHINE.explode.snapAt} y={BASE_TOP + 0.5} strength={0.7} />

      {/* gold bar piston */}
      <group position={OUT.goldPiston}>
        <mesh geometry={cylinder(0.34, 0.38, 0.55, 40)} material={MAT.steel} position={[0, 0.275, 0]} />
        <mesh geometry={torus(0.34, 0.03, 10, 48)} material={MAT.gold} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.55, 0]} />
        <mesh geometry={cylinder(0.07, 0.07, 1, 16)} material={MAT.chrome} scale={[1, 0.3 + lift, 1]} position={[0, 0.3 + (0.3 + lift) / 2, 0]} />
        <group position={[0, 0.6 + lift + jy, 0]} rotation={[0.08 * j, goldSpin(t) + 0.5, 0.1 * j]}>
          <mesh geometry={cylinder(0.33, 0.33, 0.05, 40)} material={MAT.darkSteel} />
          <mesh geometry={goldBarGeometry()} material={barMat} position={[0, 0.03, 0]} />
          <mesh geometry={sphere(0.62, 24)} material={halo} position={[0, 0.12, 0]} scale={[1, 0.55, 1]} renderOrder={9} />
        </group>
        <pointLight color={PALETTE.gold} intensity={2.4 * gGlow} distance={2.6} position={[0, 1.2 + lift, 0.4]} />
      </group>

      {/* dollar turbine */}
      <group position={[OUT.turbine[0] + 0.04 * j, OUT.turbine[1] + jy * 0.6, OUT.turbine[2]]}>
        <mesh geometry={roundedBox(0.18, 0.4, 0.16, 0.03)} material={MAT.steel} position={[0, -0.75, -0.05]} />
        <mesh geometry={torus(0.6, 0.075, 16, 96)} material={MAT.chrome} />
        <mesh geometry={torus(0.62, 0.02, 8, 96)} material={usdRing} position={[0, 0, 0.07]} />
        <group rotation={[0, 0, -turbineAngle(t)]}>
          {Array.from({length: 9}, (_, i) => (
            <group key={i} rotation={[0, 0, (i / 9) * Math.PI * 2]}>
              <mesh geometry={bladeGeometry(0.42, 0.2, 'turbine')} material={MAT.blueGloss} position={[0.12, 0, 0]} rotation={[0.5, 0, 0]} />
            </group>
          ))}
        </group>
        <mesh geometry={cylinder(0.17, 0.17, 0.16, 32)} material={MAT.chrome} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={glyph('$', 0.2, 0.05)} material={dollar} position={[0, 0, 0.11]} />
      </group>

      {/* bitcoin output */}
      <group position={[OUT.btc[0], OUT.btc[1] + jy, OUT.btc[2]]}>
        <mesh geometry={roundedBox(0.16, 0.6, 0.16, 0.03)} material={MAT.steel} position={[0, -0.7, 0]} />
        <mesh geometry={torus(0.5, 0.045, 12, 72)} material={MAT.chrome} rotation={[0, btcOutAngle(t) * 0.25, 0]} />
        <mesh geometry={torus(0.52, 0.016, 8, 72)} material={btcRing} rotation={[0, btcOutAngle(t) * 0.25, 0]} />
        <group rotation={[0.05 * j, btcOutAngle(t), 0]}>
          <BtcCoin r={0.36} mark={btcMark} thick={0.09} />
        </group>
      </group>
    </group>
  );
};
