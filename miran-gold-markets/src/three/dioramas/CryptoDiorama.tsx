import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT, Vec3} from '../../timeline';
import {MAT, glow} from '../../design/materials';
import {box, cylinder, roundedBox} from '../../design/geometry';
import {bump, clamp, EASE, ramp, rng, springAt, track} from '../../design/motion';
import {ACCENT, PALETTE} from '../../design/palette';
import {useT} from '../Stage';
import {Figures, Trees} from './props';
import {BtcCoin, GlassGlyph} from '../Symbols';
import {Ball, GoldBlob, GoldStream} from '../Fluid';
import {GlowDisc, Glints, glintBurst} from '../parts';
import {rot45} from './FedDiorama';

const CYAN = ACCENT.crypto;
const C = LAYOUT.crypto;
/** World position where the Bitcoin forms (above the facility). */
export const COIN_POS: Vec3 = [C[0], 3.0, C[2]];

/** Server racks with blinking LEDs (instanced). */
const Racks: React.FC<{t: number; power: number}> = ({t, power}) => {
  const spots = useMemo(() => {
    const s: Array<[number, number]> = [];
    for (const z of [0.25, 1.05]) for (let i = 0; i < 6; i++) s.push([-1.55 + i * 0.62, z]);
    return s;
  }, []);
  const LED = 7;
  const {racks, leds, phase} = useMemo(() => {
    const racks = new THREE.InstancedMesh(roundedBox(0.44, 0.9, 0.5, 0.03), MAT.darkMetal(), spots.length);
    const leds = new THREE.InstancedMesh(box(), new THREE.MeshBasicMaterial({toneMapped: false}), spots.length * LED * 2);
    leds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(spots.length * LED * 2 * 3), 3);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => {
      m.makeTranslation(x, 0.45, z);
      racks.setMatrixAt(i, m);
      for (let k = 0; k < LED; k++) {
        for (const side of [0, 1]) {
          const id = (i * LED + k) * 2 + side;
          m.makeScale(0.05, 0.02, 0.005).setPosition(x - 0.12 + side * 0.24, 0.15 + k * 0.1, z + (z > 0.5 ? 0.253 : 0.253));
          leds.setMatrixAt(id, m);
        }
      }
    });
    racks.castShadow = true;
    racks.receiveShadow = true;
    const r = rng(9);
    const phase = Array.from({length: spots.length * LED * 2}, () => [r() * 10, 1.5 + r() * 5, r()]);
    return {racks, leds, phase};
  }, [spots]);
  const c = new THREE.Color();
  const cyan = new THREE.Color(CYAN);
  const white = new THREE.Color('#EFFFFF');
  phase.forEach(([ph, f, w], i) => {
    const on = Math.sin(t * f + ph) > 0.2 ? 1 : 0.15;
    c.copy(w > 0.85 ? white : cyan).multiplyScalar(on * (0.6 + 2.6 * power));
    leds.setColorAt(i, c);
  });
  leds.instanceColor!.needsUpdate = true;
  return (
    <>
      <primitive object={racks} />
      <primitive object={leds} />
    </>
  );
};

const Fan: React.FC<{position: [number, number, number]; spin: number}> = ({position, spin}) => (
  <group position={position}>
    <mesh geometry={cylinder(24)} material={MAT.ceramicDark()} scale={[0.26, 0.1, 0.26]} castShadow />
    <group rotation={[0, spin, 0]} position={[0, 0.055, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} geometry={box()} material={MAT.brushed()} rotation={[0, (i * Math.PI * 2) / 3, 0.25]} scale={[0.4, 0.012, 0.08]} />
      ))}
    </group>
    <mesh geometry={cylinder(16)} material={glow(CYAN, 1.4)} position={[0, 0.06, 0]} scale={[0.04, 0.01, 0.04]} />
  </group>
);

export const CryptoDiorama: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  const keep = 1 - ramp(t, 52.2, 54.2);
  const power = clamp((track('glowCrypto', t) - 0.3) / 0.7) * world;

  // Bitcoin forms from liquid gold
  const coinIn = springAt(t, BEATS.coinForm + 0.85, {damping: 12, stiffness: 95});
  const blobGrow = ramp(t, BEATS.coinForm + 0.05, BEATS.coinForm + 0.8, EASE.out);
  const blobShrink = ramp(t, BEATS.coinForm + 0.8, BEATS.coinForm + 1.4, EASE.inOut);
  const core = 0.72 * blobGrow * (1 - blobShrink);
  const balls: Ball[] = [];
  if (core > 0.01) {
    balls.push({p: COIN_POS, r: core});
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + t * 2.4;
      const conv = 1 - blobGrow;
      const rr = 0.35 + 0.75 * conv + 0.15 * Math.sin(t * 5 + i);
      balls.push({p: [COIN_POS[0] + Math.cos(a) * rr, COIN_POS[1] + Math.sin(a * 1.3) * 0.25, COIN_POS[2] + Math.sin(a) * rr], r: 0.24 * (1 - blobShrink)});
    }
  }

  const cheap = ramp(t, BEATS.cheapGold + 0.5, BEATS.cheapGold + 1.3);
  const mult = (i: number) => springAt(t, BEATS.multiply + i * 0.13, {damping: 13, stiffness: 90});
  const coinGlow = (0.12 + 0.45 * cheap + 0.5 * ramp(t, BEATS.multiply, BEATS.multiply + 1.2) + 0.5 * bump(t, BEATS.coinForm + 0.9, 0.35)) * world;
  const spinY = (t - BEATS.coinForm) * 1.5;

  // Miniature percent sign shrinks (lower rates)
  const pctIn = springAt(t, BEATS.coinForm + 1.3, {damping: 14, stiffness: 100});
  const pctDown = ramp(t, BEATS.percentShrink, BEATS.percentShrink + 1.0, EASE.inOut);
  const pctScale = 0.85 * pctIn * (1 - 0.6 * pctDown) * keep;

  const cheapStream: Vec3[] = useMemo(() => [rot45([-2.3, 0.1, 2.2]), rot45([-1.6, 1.2, 1.6]), rot45([-0.6, 2.4, 0.6]), [0, 3.0, 0]].map((p) => [p[0] + C[0], p[1], p[2] + C[2]] as Vec3), []);

  const glints = useMemo(
    () => [
      ...glintBurst(61, BEATS.coinForm + 0.9, COIN_POS, 7, 0.7, 90, 0.9),
      ...glintBurst(62, BEATS.multiply + 0.2, COIN_POS, 10, 1.4, 80, 1.6),
      ...glintBurst(63, BEATS.percentShrink + 0.2, [COIN_POS[0] + 1.2, 2.9, COIN_POS[2] - 1.2], 4, 0.3, 60, 0.6, '#BFF8FF'),
    ],
    [],
  );

  // orbiting copies
  const copies = Array.from({length: 6}, (_, i) => {
    const s = mult(i) * keep;
    const a = (i / 6) * Math.PI * 2 + (t - BEATS.multiply) * 1.3;
    const r = 1.7 * s;
    const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.38).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
    return {p: [COIN_POS[0] + p.x, COIN_POS[1] + p.y, COIN_POS[2] + p.z] as Vec3, s, rot: a * 1.5};
  });

  return (
    <group>
      <group position={C}>
        <group rotation={[0, Math.PI / 4, 0]}>
          {/* mining facility */}
          <group position={[0, 0, -1.45]}>
            <mesh geometry={roundedBox(4.0, 0.85, 1.5, 0.05)} material={MAT.ceramic()} position={[0, 0.425, 0]} castShadow receiveShadow />
            <mesh geometry={box()} material={glow(CYAN, 1 + 2.5 * power)} position={[0, 0.6, 0.755]} scale={[3.6, 0.035, 0.01]} />
            <mesh geometry={box()} material={MAT.ceramicDark()} position={[-1.2, 0.3, 0.755]} scale={[0.5, 0.55, 0.01]} />
            {[-1.3, -0.45, 0.45, 1.3].map((x, i) => (
              <Fan key={x} position={[x, 0.9, 0]} spin={t * (6 + i) * (0.4 + power)} />
            ))}
            <mesh geometry={box()} material={MAT.brushed()} position={[1.75, 0.95, -0.4]} scale={[0.25, 0.25, 0.4]} castShadow />
          </group>
          <Racks t={t} power={power} />
          {/* cables */}
          {[-1.2, 0, 1.2].map((x) => (
            <mesh key={x} geometry={box()} material={MAT.ceramicDark()} position={[x, 0.02, -0.4]} scale={[0.05, 0.02, 0.9]} />
          ))}
          <Figures
            states={[
              {p: [2.4, 0, 0.6], yaw: -1.2},
              {p: [-2.35, 0, 1.6], yaw: 0.8, bob: 0.004 * Math.sin(t * 4)},
            ]}
            max={3}
            hat={CYAN}
          />
          <Trees spots={[[2.7, 2.1, 0.8], [-2.8, 2.6, 0.75], [2.85, -2.7, 0.9], [-2.8, -2.6, 0.85]]} />
          <mesh geometry={roundedBox(1.6, 0.04, 0.9, 0.02)} material={MAT.asphalt()} position={[1.9, 0.02, 1.95]} receiveShadow />
        </group>
        <GlowDisc position={[0, 0.03, 0]} size={6.5} color={CYAN} opacity={0.12 * power} />
      </group>
      <GoldBlob center={COIN_POS} half={1.6} balls={balls} resolution={40} glow={0.25} />
      <BtcCoin position={[COIN_POS[0], COIN_POS[1] + 0.08 * Math.sin(t * 1.7), COIN_POS[2]]} radius={0.95} scale={coinIn * keep} glow={coinGlow} rotation={[0, Math.PI / 4 + spinY, 0]} />
      {copies.map((c, i) => (
        <BtcCoin key={i} position={c.p} radius={0.36} scale={c.s} glow={coinGlow * 0.8} rotation={[0, Math.PI / 4 + c.rot, 0]} shadow={false} />
      ))}
      <GlassGlyph glyph="%" color={CYAN} position={[COIN_POS[0] + 1.15, 3.3 - 0.7 * pctDown, COIN_POS[2] - 1.15]} rotation={[0, Math.PI / 4, 0]} scale={pctScale} glow={1.4 * world} />
      <GoldStream points={cheapStream} head={ramp(t, BEATS.cheapGold, BEATS.cheapGold + 0.9, EASE.inOut)} tail={ramp(t, BEATS.cheapGold + 0.75, BEATS.cheapGold + 1.5, EASE.inOut)} radius={0.1} glow={0.3} />
      <Glints glints={glints} />
    </group>
  );
};
