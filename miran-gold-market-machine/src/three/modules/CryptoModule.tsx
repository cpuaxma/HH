import {useMemo} from 'react';
import {clamp, EASE, hash} from '../../design/motion';
import {PALETTE} from '../../design/palette';
import {LINK_ANGLE, LINK_R, MODULE_H, PART, polar} from '../../machine/layout';
import {btcGlow, btcMultiply, energyFlow, fanAngle} from '../../machine/state';
import {BtcCoin} from '../parts/Coin';
import {bladeGeometry, cylinder, lathe, sphere, torus} from '../parts/geometry';
import {MAT, fresnelMaterial, glassMaterial} from '../parts/materials';
import {useGlossGlow, useGlow} from '../parts/ModuleFrame';
import {Particles, rgb} from '../parts/Particles';

const COPIES = 6;

/** Crypto module: Bitcoin core spinning in a glass chamber, orbiting copies, cooling fan, energy inlet. */
export const CryptoModule: React.FC<{t: number; at: number; level: number}> = ({t, at, level}) => {
  const P = PART.crypto;
  const mult = btcMultiply(t);
  const glow = btcGlow(t);
  const chamber = useMemo(() => glassMaterial('#bff4ff'), []);
  chamber.opacity = 0.16;
  const rim = useMemo(() => fresnelMaterial(PALETTE.cyan, 1, 2.2), []);
  rim.uniforms.uIntensity.value = 0.5 + 1.6 * level;
  const mark = useGlow('#FFE7A0', 0.6 + 1.2 * glow * (0.4 + level));
  const body = useGlossGlow(MAT.btcOrange, PALETTE.btc, 0.05 + 0.35 * glow * (0.3 + level) + 0.5 * mult);
  const cyanGlow = useGlow(PALETTE.cyan, 0.6 + 3 * level);
  const spin = at * (1.1 + 2.2 * mult);
  const capProfile = lathe('chambercap', [
    [0.6, -0.08],
    [0.98, -0.08],
    [1.02, -0.04],
    [1.02, 0.04],
    [0.98, 0.08],
    [0.6, 0.08],
  ]);
  const [cr, cg, cb] = rgb(PALETTE.cyan);
  const [lx, lz] = polar(LINK_ANGLE, LINK_R);
  const flow = energyFlow(t);

  return (
    <group>
      {/* glass chamber */}
      <group position={P.core}>
        <mesh geometry={cylinder(0.9, 0.9, 1.5, 64, true)} material={chamber} renderOrder={4} />
        <mesh geometry={cylinder(0.9, 0.9, 1.5, 64, true)} material={rim} renderOrder={5} />
        {[-0.78, 0.78].map((y) => (
          <group key={y} position={[0, y, 0]}>
            <mesh geometry={capProfile} material={MAT.steel} />
            <mesh geometry={torus(1.0, 0.018, 6, 72)} material={cyanGlow} rotation={[Math.PI / 2, 0, 0]} position={[0, y > 0 ? 0.09 : -0.09, 0]} />
          </group>
        ))}
        {/* the core */}
        <group rotation={[0, spin, 0]} scale={1 + 0.08 * mult}>
          <BtcCoin r={0.4} body={body} mark={mark} thick={0.1} />
        </group>
        {/* orbiting copies */}
        {Array.from({length: COPIES}, (_, i) => {
          const appear = EASE.outBack(clamp(mult * (COPIES + 2) - i * 1.2, 0, 1));
          if (appear <= 0.001) return null;
          const a = (i / COPIES) * Math.PI * 2 + at * 1.5;
          const r = 0.66;
          return (
            <group key={i} position={[Math.cos(a) * r, 0.12 * Math.sin(at * 2 + i), Math.sin(a) * r]} scale={0.32 * appear} rotation={[0, -a + spin * 0.5, 0]}>
              <BtcCoin r={0.4} body={body} mark={mark} thick={0.12} />
            </group>
          );
        })}
      </group>

      {/* cooling fan rotor under the chamber */}
      <group position={P.fan}>
        <mesh geometry={torus(0.62, 0.04, 10, 64)} material={MAT.chrome} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={cylinder(0.12, 0.14, 0.14, 24)} material={MAT.gold} />
        <group rotation={[0, fanAngle(t), 0]}>
          {Array.from({length: 7}, (_, i) => (
            <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
              <mesh geometry={bladeGeometry(0.5, 0.2, 'fan')} material={MAT.steel} position={[0.08, 0, 0]} rotation={[Math.PI / 2 - 0.45, 0, 0]} />
            </group>
          ))}
        </group>
        <mesh geometry={cylinder(0.05, 0.05, 0.3, 12)} material={MAT.steel} position={[0, -0.2, 0]} />
      </group>

      {/* cheap energy flowing in from the link pipe above */}
      <Particles
        count={28}
        fill={(i, o) => {
          const u = (at * 0.9 + hash(i * 2.3)) % 1;
          const top = MODULE_H / 2 + 1.2;
          if (u < 0.55) {
            const k = u / 0.55;
            o.x = lx;
            o.z = lz;
            o.y = top - k * 1.15;
          } else {
            const k = (u - 0.55) / 0.45;
            const ang = Math.atan2(lz, lx) + k * 2.6;
            const r = LINK_R * (1 - k) + 0.35 * k;
            o.x = Math.cos(ang) * r;
            o.z = Math.sin(ang) * r;
            o.y = top - 1.15 - k * 0.9;
          }
          o.size = 0.07;
          o.alpha = flow * 1.4 * Math.sin(Math.PI * u);
          o.r = cr;
          o.g = cg;
          o.b = cb;
        }}
      />
      {flow > 0.01 ? <mesh geometry={sphere(0.12, 16)} material={cyanGlow} position={[P.inlet[0], P.inlet[1], P.inlet[2]]} scale={flow} /> : null}
    </group>
  );
};
