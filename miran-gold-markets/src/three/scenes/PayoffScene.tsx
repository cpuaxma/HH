import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT, Vec3} from '../../timeline';
import {MAT} from '../../design/materials';
import {cylinder, roundedBox} from '../../design/geometry';
import {bump, clamp, EASE, lerp, ramp, springAt, track} from '../../design/motion';
import {PALETTE} from '../../design/palette';
import {useT} from '../Stage';
import {GlassGlyph} from '../Symbols';
import {Glints, glintBurst} from '../parts';
import {GoldStream} from '../Fluid';
import {COIN_POS} from '../dioramas/CryptoDiorama';

/** A frosted number tile ("actual" / "expected"), drawn once with the bundled Cairo font. */
const useTileTexture = (value: string, label: string, accent: string) =>
  useMemo(() => {
    const w = 512;
    const h = 300;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(30,38,66,0.96)');
    grd.addColorStop(1, 'rgba(10,14,28,0.96)');
    g.fillStyle = grd;
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, 38);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = accent;
    g.stroke();
    g.fillStyle = '#FFFFFF';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = 'ltr';
    g.font = '800 128px Cairo';
    g.fillText(value, w / 2, h * 0.42);
    g.direction = 'rtl';
    g.font = '700 58px Cairo';
    g.fillStyle = accent;
    g.fillText(label, w / 2, h * 0.79);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [value, label, accent]);

const Tile: React.FC<{tex: THREE.Texture; position: Vec3; scale: number; glow: number}> = ({tex, position, scale, glow}) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: '#ffffff', roughness: 0.3, metalness: 0.1, transparent: true}), [tex]);
  mat.emissiveIntensity = 0.55 + glow;
  return (
    <mesh position={position} scale={scale} visible={scale > 0.001} material={mat}>
      <planeGeometry args={[1.36, 0.8]} />
    </mesh>
  );
};

/** Pan: shallow gold dish hanging from three rods. */
const Pan: React.FC<{position: Vec3; hang: number}> = ({position, hang}) => {
  const dish = useMemo(() => {
    const pts = [
      [0.01, 0],
      [0.6, 0.02],
      [0.78, 0.12],
      [0.8, 0.15],
      [0.76, 0.14],
      [0.58, 0.05],
      [0.01, 0.03],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const end = new THREE.Vector3(Math.cos(a) * 0.7, -hang + 0.14, Math.sin(a) * 0.7);
        const mid = end.clone().multiplyScalar(0.5);
        const len = end.length();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize());
        return <mesh key={i} geometry={cylinder(6)} material={MAT.gold()} position={mid} quaternion={q} scale={[0.012, len, 0.012]} />;
      })}
      <mesh geometry={dish} material={MAT.gold()} position={[0, -hang, 0]} castShadow />
    </group>
  );
};

/** Scene 7: the loop lights up, a balance scale rises from the hub, actual vs expected tips it. */
export const PayoffScene: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  const rise = springAt(t, BEATS.scaleRise, {damping: 15, stiffness: 70}) * (1 - ramp(t, 51.9, 52.9, EASE.inOut));
  const tip = springAt(t, BEATS.tip, {damping: 7, stiffness: 60});
  const inR = springAt(t, BEATS.numbersIn, {damping: 15, stiffness: 90});
  const inL = springAt(t, BEATS.numbersIn + 0.35, {damping: 15, stiffness: 90});
  const qIn = springAt(t, BEATS.question, {damping: 12, stiffness: 100}) * (1 - ramp(t, 51.9, 52.7));
  const qPulse = 0.6 + 1.6 * Math.max(bump(t, BEATS.question + 0.3, 0.35), bump(t, BEATS.question + 1.1, 0.35), bump(t, BEATS.question + 1.9, 0.35));

  const actual = useTileTexture('3.4%', 'الصادر', PALETTE.gold);
  const expected = useTileTexture('3.1%', 'المتوقع', '#9FB4FF');

  const angle = -0.2 * tip;
  const half = 2.1;
  const top = 3.35;
  const hang = 1.15;
  const y0 = lerp(-3.6, 0, rise);

  const glints = useMemo(
    () => [
      ...glintBurst(81, BEATS.tip + 0.05, [1.5, 2.0, -1.5], 4, 0.4, 80, 0.5),
      ...glintBurst(82, BEATS.question + 0.2, [0, 4.4, 0], 3, 0.25, 120, 0.4),
      ...glintBurst(83, BEATS.question + 1.0, [0, 4.4, 0], 3, 0.25, 110, 0.4),
      ...glintBurst(84, BEATS.question + 1.8, [0, 4.4, 0], 3, 0.25, 100, 0.4),
    ],
    [],
  );

  // the four plinths feed the hub in one connected loop (pulses of light ride the rivers)
  const visible = t > BEATS.scaleRise - 0.2 && t < 53.2;
  return (
    <group position={LAYOUT.hub}>
      <group visible={visible} position={[0, y0, 0]} rotation={[0, Math.PI / 4, 0]}>
        <mesh geometry={cylinder(28)} material={MAT.gold()} position={[0, top / 2, 0]} scale={[0.11, top, 0.11]} castShadow />
        <mesh geometry={roundedBox(0.5, 0.18, 0.5, 0.05)} material={MAT.gold()} position={[0, 0.05, 0]} castShadow />
        <mesh position={[0, top + 0.12, 0]} material={MAT.gold()}>
          <sphereGeometry args={[0.16, 20, 14]} />
        </mesh>
        <group position={[0, top, 0]} rotation={[0, 0, angle]}>
          <mesh geometry={roundedBox(half * 2 + 0.2, 0.1, 0.1, 0.04)} material={MAT.gold()} castShadow />
          {[-1, 1].map((s) => {
            const tile = s > 0 ? {tex: actual, k: inR} : {tex: expected, k: inL};
            return (
              <group key={s} position={[s * half, 0, 0]} rotation={[0, 0, -angle]}>
                <Pan position={[0, 0, 0]} hang={hang} />
                <Tile tex={tile.tex} position={[s * (1 - tile.k) * 5, -hang + 0.62, 0.0]} scale={clamp(tile.k * 1.4) * 1.05} glow={0.3 * bump(t, BEATS.tip + 0.1, 0.4)} />
              </group>
            );
          })}
        </group>
      </group>
      <GlassGlyph glyph="?" color={PALETTE.gold} position={[0, 4.55 + 0.08 * Math.sin(t * 2), 0]} rotation={[0, Math.PI / 4 + Math.sin(t * 1.1) * 0.3, 0]} scale={0.95 * qIn} glow={qPulse * world} opacity={0.9} />
      <Glints glints={glints.map((g) => ({...g, pos: [g.pos[0] * 0.707 + g.pos[2] * 0.707, g.pos[1], -g.pos[0] * 0.707 + g.pos[2] * 0.707] as Vec3}))} />
    </group>
  );
};

/** Lift from the jobs plinth to the crypto plinth: gold rises into the air (cyan glow). */
export const LiftStream: React.FC = () => {
  const t = useT();
  const J = LAYOUT.jobs;
  const pts: Vec3[] = useMemo(() => {
    const c = Math.SQRT1_2;
    const pool: Vec3 = [J[0] + c * (1.95 + 1.45), 0.15, J[2] + c * (-1.95 + 1.45)];
    return [pool, [pool[0] - 1.2, 2.6, pool[2] - 0.6], [(pool[0] + COIN_POS[0]) / 2, 5.6, (pool[2] + COIN_POS[2]) / 2], [COIN_POS[0] + 1.5, 4.4, COIN_POS[2] + 0.8], COIN_POS];
  }, [J]);
  const head = ramp(t, BEATS.liftOff, BEATS.coinForm + 0.2, EASE.inOut);
  const tail = ramp(t, BEATS.liftOff + 0.9, BEATS.coinForm + 0.75, EASE.inOut);
  return <GoldStream points={pts} head={head} tail={tail} radius={0.17} glow={0.5} tint={PALETTE.cyan} tintAmt={0.3} />;
};
