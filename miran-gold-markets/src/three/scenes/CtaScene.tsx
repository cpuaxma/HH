import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT, Vec3} from '../../timeline';
import {MAT} from '../../design/materials';
import {knotGeo} from '../../design/geometry';
import {bump, clamp, EASE, lerp, ramp, springAt, track} from '../../design/motion';
import {ACCENT, PALETTE, PLINTH_IDS} from '../../design/palette';
import {useT} from '../Stage';
import {Ball, GoldBlob, GoldStream} from '../Fluid';
import {Glints, glintBurst} from '../parts';

/** Where the brand mark settles (centre of the hook composition). */
export const MARK_POS: Vec3 = [0, 2.45, 0];

/**
 * Scene 8: the world dims, four streams of gold leave the plinths and pour into
 * the hub, where they knot into the brand mark ("the golden thread"). At the end
 * the mark melts back into the pool, handing over to frame 1.
 */
export const CtaScene: React.FC = () => {
  const t = useT();
  const streams = useMemo(
    () =>
      PLINTH_IDS.map((id) => {
        const p = LAYOUT[id];
        const out = new THREE.Vector3(p[0], 0, p[2]).normalize();
        return [
          [p[0] - out.x * 1.5, 0.4, p[2] - out.z * 1.5],
          [p[0] * 0.62, 3.6, p[2] * 0.62],
          [p[0] * 0.22, 3.4, p[2] * 0.22],
          MARK_POS,
        ] as Vec3[];
      }),
    [],
  );
  const s0 = BEATS.dim + 0.05;
  const head = (i: number) => ramp(t, s0 + i * 0.08, s0 + 0.95 + i * 0.08, EASE.inOut);
  const tail = (i: number) => ramp(t, s0 + 0.7 + i * 0.08, s0 + 1.45 + i * 0.08, EASE.inOut);

  // blob gathers at the centre, then the knot takes over
  const gather = ramp(t, BEATS.markForm - 0.35, BEATS.markForm + 0.25, EASE.out);
  const form = springAt(t, BEATS.markForm + 0.2, {damping: 13, stiffness: 70});
  const melt = ramp(t, BEATS.meltBack, BEATS.meltBack + 0.55, EASE.in);
  const blobOut = ramp(t, BEATS.markForm + 0.2, BEATS.markForm + 0.75, EASE.inOut);
  const balls: Ball[] = [];
  const core = 0.85 * gather * (1 - blobOut);
  if (core > 0.01) {
    balls.push({p: MARK_POS, r: core});
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + t * 3;
      balls.push({p: [MARK_POS[0] + Math.cos(a) * 0.55, MARK_POS[1] + Math.sin(a * 2) * 0.2, MARK_POS[2] + Math.sin(a) * 0.55], r: 0.3 * gather * (1 - blobOut)});
    }
  }
  // melting: drops slide down into the pool, gone before the loop seam
  if (melt > 0 && melt < 1) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const k = clamp(melt * 1.25 - i * 0.03);
      balls.push({p: [Math.cos(a) * 0.9 * (1 - k * 0.5), lerp(MARK_POS[1], -0.3, k * k), Math.sin(a) * 0.9 * (1 - k * 0.5)], r: 0.26 * (1 - k)});
    }
  }
  const markScale = form * (1 - melt);
  const sweep = bump(t, BEATS.sweep + 0.6, 0.7);
  const markGlow = (0.15 + 0.9 * bump(t, BEATS.markForm + 0.45, 0.4) + 0.6 * sweep) * 1;
  const markMat = useMemo(() => (MAT.gold() as THREE.MeshPhysicalMaterial).clone(), []);
  markMat.emissive.set(PALETTE.goldHot);
  markMat.emissiveIntensity = markGlow * 0.6;

  const glints = useMemo(
    () => [
      ...glintBurst(91, BEATS.markForm + 0.4, MARK_POS, 7, 1.0, 110, 0.7),
      ...glintBurst(92, BEATS.sweep + 0.3, MARK_POS, 5, 1.0, 90, 1.0),
    ],
    [],
  );
  const world = track('world', t);
  return (
    <group>
      {streams.map((pts, i) => (
        <GoldStream key={i} points={pts} head={head(i)} tail={tail(i)} radius={0.11} glow={0.25} tint={ACCENT[PLINTH_IDS[i]]} tintAmt={0.35} />
      ))}
      <GoldBlob center={MARK_POS} half={2.2} balls={balls} resolution={40} glow={0.3} />
      <group position={[MARK_POS[0], MARK_POS[1] - (1 - markScale) * 0.4, MARK_POS[2]]} rotation={[0.35 + Math.sin(t * 0.6) * 0.08, Math.PI / 4 + (t - BEATS.markForm) * 0.45, 0.2]} scale={1.15 * markScale} visible={markScale > 0.002}>
        <mesh geometry={knotGeo()} material={markMat} castShadow />
      </group>
      <Glints glints={glints} />
    </group>
  );
};
