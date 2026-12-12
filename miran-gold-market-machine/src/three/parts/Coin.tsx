import * as THREE from 'three';
import {cylinder, glyph, roundedBox, torus} from './geometry';
import {MAT} from './materials';

/** The ₿ mark built from an extruded "B" plus the two strokes above and below. */
export const BtcGlyph: React.FC<{size: number; material: THREE.Material; depth?: number}> = ({size, material, depth = 0.04}) => (
  <group>
    <mesh geometry={glyph('B', size, depth)} material={material} />
    {[-0.1, 0.08].map((x) =>
      [-1, 1].map((s) => (
        <mesh
          key={`${x}:${s}`}
          geometry={roundedBox(size * 0.09, size * 0.24, depth * 1.4, size * 0.02, 1)}
          material={material}
          position={[x * size, s * size * 0.6, 0]}
        />
      )),
    )}
  </group>
);

/** A Bitcoin coin facing +Z: body, rim and ₿ on both faces. */
export const BtcCoin: React.FC<{r: number; body?: THREE.Material; mark: THREE.Material; thick?: number}> = ({r, body = MAT.btcOrange, mark, thick = 0.09}) => (
  <group>
    <mesh geometry={cylinder(r, r, thick, 64)} material={body} rotation={[Math.PI / 2, 0, 0]} />
    <mesh geometry={torus(r, thick * 0.38, 12, 64)} material={MAT.gold} />
    {[1, -1].map((s) => (
      <group key={s} position={[0, 0, (s * thick) / 2]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
        <mesh geometry={torus(r * 0.82, r * 0.025, 6, 64)} material={MAT.gold} />
        <group position={[0, 0, 0.012]}>
          <BtcGlyph size={r * 0.9} material={mark} depth={0.03} />
        </group>
      </group>
    ))}
  </group>
);
