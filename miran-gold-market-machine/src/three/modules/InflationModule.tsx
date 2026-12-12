import {useMemo} from 'react';
import * as THREE from 'three';
import {hash} from '../../design/motion';
import {FONTS, PALETTE} from '../../design/palette';
import {PART} from '../../machine/layout';
import {driveAngle, goldGlow, pressure} from '../../machine/state';
import {useCanvasTexture} from '../parts/CanvasLabel';
import {cylinder, gear, lathe, profileFrom, roundedBox, sphere, tagGeometry, torus} from '../parts/geometry';
import {MAT, fresnelMaterial} from '../parts/materials';
import {useGlossGlow, useGlow} from '../parts/ModuleFrame';
import {Particles, rgb} from '../parts/Particles';

const BASE_PRICES = [2.49, 3.99, 1.79, 5.49, 4.29, 2.99];
const TAG_GAP = 0.6;
const LOOP = TAG_GAP * BASE_PRICES.length;

const planeGeo = new THREE.PlaneGeometry(0.42, 0.2);

/** One price tag with a live number that ticks upward. */
const PriceTag: React.FC<{i: number; at: number; s: number; level: number}> = ({i, at, s, level}) => {
  const ticks = Math.floor(at * 3 + i * 0.37);
  const price = BASE_PRICES[i] * (1 + 0.004 * ticks);
  const label = `$${price.toFixed(2)}`;
  const tex = useCanvasTexture(256, 128, label, (g, w, h) => {
    g.fillStyle = '#FFF3D6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0A0F24';
    g.font = `38px ${FONTS.pixel}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2 + 4);
  });
  const faceMat = useMemo(() => new THREE.MeshStandardMaterial({map: tex, roughness: 0.45, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25}), [tex]);
  faceMat.emissiveIntensity = 0.05 + 0.12 * level;
  const x = ((((i * TAG_GAP + s) % LOOP) + LOOP) % LOOP) - LOOP / 2;
  const vis = THREE.MathUtils.smoothstep(1.68 - Math.abs(x), 0, 0.25);
  if (vis <= 0.001) return null;
  return (
    <group position={[x, 0.24, 0.02]} scale={vis} rotation={[-0.22, 0, 0.04 * Math.sin(at * 3 + i)]}>
      <mesh geometry={tagGeometry()} material={MAT.orangeGloss} />
      <mesh geometry={planeGeo} material={faceMat} position={[0.06, 0, 0.032]} />
      <mesh geometry={roundedBox(0.05, 0.2, 0.05, 0.015, 1)} material={MAT.steel} position={[0, -0.24, -0.02]} />
    </group>
  );
};

const vesselGeo = () =>
  lathe(
    'vessel',
    profileFrom(-0.62, 0.62, 40, (y) => 0.52 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.62, 3.2)), 1 / 2.6)),
  );

/** Inflation module: price-tag conveyor, pressure vessel with heat and embers, shrinking gold coin gear. */
export const InflationModule: React.FC<{t: number; at: number; level: number}> = ({t, at, level}) => {
  const p = Math.max(0, pressure(t));
  const P = PART.inflation;
  const s = at * 0.42;
  const heat = new THREE.Color(PALETTE.crimson).lerp(new THREE.Color(PALETTE.orange), Math.min(1, p));
  const vesselMat = useGlossGlow(MAT.orangeGloss, '#ff3a1a', 0.05 + 1.5 * p * p * (0.4 + 0.6 * level));
  vesselMat.emissive.copy(heat);
  const haze = useMemo(() => fresnelMaterial(PALETTE.orange, 0, 1.8), []);
  haze.uniforms.uIntensity.value = p * p * 1.4 * (0.3 + 0.7 * level);
  const coinMat = useGlossGlow(MAT.gold, '#ffb02e', 0.08 * goldGlow(t));
  const gaugeGlow = useGlow(PALETTE.crimson, 0.8 + 2.5 * p);
  const coinScale = 1 - 0.38 * Math.min(1, p);
  const sx = 1 + 0.22 * p;
  const sy = 1 + 0.09 * p;
  const drive = driveAngle(t);
  const [er, eg, eb] = rgb(PALETTE.orange);

  return (
    <group>
      {/* Conveyor */}
      <group position={P.conveyor}>
        <mesh geometry={roundedBox(3.25, 0.07, 0.56, 0.03)} material={MAT.rubber} />
        {Array.from({length: 12}, (_, i) => {
          const x = ((((i * 0.27 + s) % 3.24) + 3.24) % 3.24) - 1.62;
          return <mesh key={i} geometry={roundedBox(0.04, 0.012, 0.5, 0.005, 1)} material={MAT.darkSteel} position={[x, 0.04, 0]} />;
        })}
        {[-1.62, 1.62].map((x) => (
          <mesh key={x} geometry={cylinder(0.065, 0.065, 0.62, 24)} material={MAT.chrome} rotation={[Math.PI / 2, 0, -s / 0.065]} position={[x, 0, 0]} />
        ))}
        {[-0.3, 0.3].map((z) => (
          <mesh key={z} geometry={roundedBox(3.3, 0.06, 0.035, 0.012)} material={MAT.steel} position={[0, 0.03, z]} />
        ))}
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} geometry={roundedBox(0.08, 0.46, 0.4, 0.02)} material={MAT.darkSteel} position={[x, -0.27, 0]} />
        ))}
        {BASE_PRICES.map((_, i) => (
          <PriceTag key={i} i={i} at={at} s={s} level={level} />
        ))}
      </group>

      {/* Pressure vessel */}
      <group position={P.vessel}>
        <mesh geometry={cylinder(0.36, 0.42, 0.72, 32)} material={MAT.darkSteel} position={[0, -1.01, 0]} />
        <group scale={[sx, sy, sx]}>
          <mesh geometry={vesselGeo()} material={vesselMat} />
          {[-0.32, 0.32].map((y) => (
            <mesh key={y} geometry={torus(0.47, 0.035, 10, 64)} material={MAT.steel} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0]} />
          ))}
          <mesh
            geometry={vesselGeo()}
            material={haze}
            scale={1.1 + 0.03 * Math.sin(at * 11)}
            renderOrder={8}
          />
          <mesh geometry={vesselGeo()} material={haze} scale={1.22 + 0.04 * Math.sin(at * 7 + 1)} renderOrder={8} />
        </group>
        <mesh geometry={cylinder(0.08, 0.1, 0.22, 16)} material={MAT.steel} position={[0, 0.62 * sy + 0.08, 0]} />
        <mesh geometry={torus(0.13, 0.025, 8, 32)} material={MAT.redGloss} rotation={[Math.PI / 2, 0, at * 0.5]} position={[0, 0.62 * sy + 0.2, 0]} />
        {/* pressure gauge */}
        <group position={[0, 0.3, 0.5 * sx + 0.04]}>
          <mesh geometry={cylinder(0.15, 0.15, 0.05, 32)} material={MAT.chrome} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={cylinder(0.125, 0.125, 0.02, 32)} material={MAT.gunmetal} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]} />
          <mesh
            geometry={roundedBox(0.02, 0.11, 0.01, 0.004, 1)}
            material={gaugeGlow}
            rotation={[0, 0, 2.2 - 4.4 * Math.min(1, p) + 0.05 * Math.sin(at * 40) * p]}
            position={[0, 0, 0.035]}
          />
        </group>
      </group>
      <Particles
        count={46}
        fill={(i, o) => {
          const ph = hash(i * 3.1);
          const u = (at * 0.55 + ph) % 1;
          const r = 0.15 + 0.4 * hash(i * 7.7);
          const a = hash(i * 1.3) * Math.PI * 2 + u * 2.4;
          o.x = P.vessel[0] + Math.cos(a) * r * sx;
          o.y = P.vessel[1] + 0.35 + u * 1.15;
          o.z = P.vessel[2] + Math.sin(a) * r * sx;
          o.size = 0.035 + 0.03 * hash(i * 5.5);
          o.alpha = Math.max(0, (p - 0.3) / 0.7) * Math.sin(Math.PI * u) * 1.6 * (0.3 + 0.7 * level);
          o.r = er;
          o.g = eg * (0.7 + 0.3 * hash(i));
          o.b = eb;
        }}
      />

      {/* Gold coin gear (shrinks as pressure rises) + steel pinion */}
      <group position={P.coinGear} rotation={[0, -0.35, 0]}>
        <group scale={coinScale} rotation={[0, 0, drive * 0.8]}>
          <mesh geometry={gear(16, 0.45, 0.1, 0.12)} material={coinMat} />
          <mesh geometry={cylinder(0.3, 0.3, 0.13, 48)} material={coinMat} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={torus(0.24, 0.018, 8, 48)} material={MAT.brass} position={[0, 0, 0.07]} />
          <mesh geometry={sphere(0.05, 12)} material={MAT.chrome} position={[0, 0, 0.08]} />
        </group>
        <mesh geometry={cylinder(0.05, 0.05, 1.4, 12)} material={MAT.steel} position={[0, -0.72, -0.08]} />
        <mesh geometry={gear(10, 0.2, 0.08, 0.25)} material={MAT.chrome} position={[-0.5 * coinScale - 0.12, -0.42, 0]} rotation={[0, 0, -drive * 1.6]} />
      </group>
    </group>
  );
};
