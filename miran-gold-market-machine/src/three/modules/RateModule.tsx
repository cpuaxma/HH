import {PALETTE} from '../../design/palette';
import {PART} from '../../machine/layout';
import {gavelAngle, rateLevel} from '../../machine/state';
import {cylinder, glyph, helix, pedimentGeometry, roundedBox, sphere, tickRing, torus} from '../parts/geometry';
import {MAT} from '../parts/materials';
import {useGlossGlow, useGlow} from '../parts/ModuleFrame';

const COLS = [-0.62, -0.37, -0.12, 0.12, 0.37, 0.62];
const LEDS = 27;

/** Rates module: marble Fed building, the % rate dial, the gavel and the tension coil. */
export const RateModule: React.FC<{t: number; level: number}> = ({t, level}) => {
  const rate = rateLevel(t);
  const gavel = gavelAngle(t);
  const p = PART.rate;
  const ledOn = useGlow(PALETTE.violet, 2.2 + level * 1.5);
  const ledOff = useGlow('#2a2350', 0.25);
  const percent = useGlow('#c7b2ff', 0.8 + level * 2.2);
  const trim = useGlow(PALETTE.violet, 0.6 + level * 2.5);
  const ticks = useGlow('#d9ccff', 0.6 + level);
  const coilMat = useGlossGlow(MAT.chrome, PALETTE.violet, 0.15 + rate * 1.6 * (0.4 + level));
  const needleAngle = ((135 - 270 * rate) * Math.PI) / 180;
  const coilH = 1.05 * (1.2 - 0.6 * rate);
  const strike = Math.max(0, 1 - Math.abs(t - 12.22) * 5);
  const blockMat = useGlossGlow(MAT.brass, PALETTE.goldHot, 0.05 + 6 * strike);

  return (
    <group>
      {/* Fed building on stepped marble platform */}
      <group position={p.building}>
        <mesh geometry={roundedBox(1.95, 0.62, 1.12, 0.04)} material={MAT.darkSteel} position={[0, -0.86, 0]} />
        <mesh geometry={roundedBox(1.85, 0.1, 1.05, 0.03)} material={MAT.marbleShade} position={[0, -0.5, 0]} />
        <mesh geometry={roundedBox(1.7, 0.1, 0.95, 0.03)} material={MAT.marble} position={[0, -0.4, 0]} />
        <mesh geometry={roundedBox(1.35, 1.0, 0.45, 0.04)} material={MAT.marbleShade} position={[0, 0.17, -0.2]} />
        {COLS.map((x) => (
          <group key={x} position={[x, 0.17, 0.28]}>
            <mesh geometry={cylinder(0.065, 0.075, 1.0, 20)} material={MAT.marble} />
            <mesh geometry={roundedBox(0.19, 0.06, 0.19, 0.015)} material={MAT.marble} position={[0, 0.52, 0]} />
            <mesh geometry={roundedBox(0.19, 0.06, 0.19, 0.015)} material={MAT.marble} position={[0, -0.52, 0]} />
          </group>
        ))}
        <mesh geometry={roundedBox(1.62, 0.13, 0.85, 0.03)} material={MAT.marble} position={[0, 0.74, 0.03]} />
        <mesh geometry={roundedBox(1.6, 0.025, 0.02, 0.008)} material={trim} position={[0, 0.66, 0.46]} />
        <mesh geometry={pedimentGeometry()} material={MAT.marble} position={[0, 0.8, 0.1]} />
        <mesh geometry={sphere(0.05, 16)} material={trim} position={[0, 0.98, 0.37]} />
      </group>

      {/* Rate dial */}
      <group position={p.dial}>
        <mesh geometry={cylinder(0.64, 0.64, 0.1, 64)} material={MAT.darkSteel} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={cylinder(0.57, 0.57, 0.02, 64)} material={MAT.gunmetal} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.055]} />
        <mesh geometry={torus(0.6, 0.045, 14, 72)} material={MAT.gold} position={[0, 0, 0.06]} />
        <mesh geometry={tickRing(40, 0.53, 0.05, 0.014, 5)} material={ticks} position={[0, 0, 0.07]} />
        {Array.from({length: LEDS}, (_, i) => {
          const a = ((135 - (270 * (i + 0.5)) / LEDS) * Math.PI) / 180;
          const on = (i + 0.5) / LEDS <= rate;
          return (
            <mesh
              key={i}
              geometry={roundedBox(0.045, 0.07, 0.02, 0.01, 1)}
              material={on ? ledOn : ledOff}
              position={[Math.cos(a + Math.PI / 2) * 0.42, Math.sin(a + Math.PI / 2) * 0.42, 0.075]}
              rotation={[0, 0, a]}
            />
          );
        })}
        <mesh geometry={glyph('%', 0.2, 0.05)} material={percent} position={[0, -0.27, 0.09]} />
        <group rotation={[0, 0, needleAngle]} position={[0, 0, 0.1]}>
          <mesh geometry={roundedBox(0.04, 0.4, 0.025, 0.01, 1)} material={MAT.redGloss} position={[0, 0.17, 0]} />
        </group>
        <mesh geometry={sphere(0.06, 20)} material={MAT.gold} position={[0, 0, 0.11]} />
        {/* stand */}
        <mesh geometry={roundedBox(0.2, 0.5, 0.14, 0.03)} material={MAT.steel} position={[0, -0.6, -0.05]} />
      </group>

      {/* Gavel on its post, striking a sound block */}
      <group position={[p.gavelPivot[0], 0, 0]}>
        <mesh geometry={roundedBox(0.1, 1.3, 0.1, 0.03)} material={MAT.steel} position={[0, -0.47, 0.08]} />
        <mesh geometry={cylinder(0.12, 0.12, 1.0, 24)} material={MAT.marbleShade} position={[0, -0.63, 0.75]} />
        <mesh geometry={roundedBox(0.36, 0.1, 0.36, 0.03)} material={blockMat} position={[0, -0.085, 0.75]} />
        <group position={[0, p.gavelPivot[1], p.gavelPivot[2]]} rotation={[gavel, 0, 0]}>
          <mesh geometry={cylinder(0.05, 0.05, 0.16, 16)} material={MAT.chrome} rotation={[0, 0, Math.PI / 2]} />
          <mesh geometry={cylinder(0.032, 0.032, 0.62, 16)} material={MAT.gold} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.3]} />
          <group position={[0, 0, 0.6]}>
            <mesh geometry={cylinder(0.11, 0.11, 0.34, 28)} material={MAT.marble} rotation={[0, 0, Math.PI / 2]} />
            {[-0.13, 0.13].map((x) => (
              <mesh key={x} geometry={cylinder(0.118, 0.118, 0.04, 28)} material={MAT.gold} rotation={[0, 0, Math.PI / 2]} position={[x, 0, 0]} />
            ))}
          </group>
        </group>
      </group>

      {/* Tension coil: compresses (tightens) as rates rise */}
      <group position={[p.coil[0], -1.12, p.coil[2]]}>
        <mesh geometry={cylinder(0.3, 0.32, 0.06, 32)} material={MAT.darkSteel} position={[0, 0.03, 0]} />
        <mesh geometry={helix(0.22, 7, 0.028)} material={coilMat} scale={[1, coilH, 1]} position={[0, 0.06 + coilH / 2, 0]} />
        <mesh geometry={cylinder(0.035, 0.035, 1.5, 12)} material={MAT.chrome} position={[0, 0.75, 0]} />
        <mesh geometry={cylinder(0.29, 0.29, 0.06, 32)} material={MAT.brass} position={[0, 0.09 + coilH, 0]} />
      </group>
    </group>
  );
};
