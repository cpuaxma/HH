import {useMemo} from 'react';
import * as THREE from 'three';
import {lerp} from '../design/motion';
import {FONTS, PALETTE} from '../design/palette';
import {BALANCE_SCALE, BALANCE_Z} from '../machine/layout';
import {balance} from '../machine/state';
import {useCanvasTexture} from './parts/CanvasLabel';
import {cylinder, glyph, lathe, roundedBox, sphere, torus} from './parts/geometry';
import {MAT} from './parts/materials';
import {useGlow} from './parts/ModuleFrame';

const plateGeo = new THREE.PlaneGeometry(0.66, 0.38);
export const BALANCE_REST_Y = 4.5;
export const balanceY = (up: number) => lerp(-3.2, BALANCE_REST_Y, up);

const NumberPlate: React.FC<{value: string; label: string; color: string}> = ({value, label, color}) => {
  const tex = useCanvasTexture(256, 148, `${value}|${label}`, (g, w, h) => {
    g.fillStyle = '#0d1430';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = color;
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.textAlign = 'center';
    g.fillStyle = color;
    g.font = `18px ${FONTS.pixel}`;
    g.fillText(label, w / 2, 40);
    g.fillStyle = '#ffffff';
    g.font = `44px ${FONTS.pixel}`;
    g.fillText(value, w / 2, 112);
  });
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: tex, toneMapped: false}), [tex]);
  return (
    <group>
      <mesh geometry={roundedBox(0.72, 0.44, 0.06, 0.02)} material={MAT.darkSteel} />
      <mesh geometry={plateGeo} material={mat} position={[0, 0, 0.032]} />
    </group>
  );
};

/** Glossy balance scale that rises in the finale: actual vs expected tip it. */
export const Balance: React.FC<{t: number}> = ({t}) => {
  const b = balance(t);
  const q = useGlow(PALETTE.goldHot, 0.4 + 3.2 * b.glint);
  if (b.up <= 0.001) return null;
  const pan = lathe('pan', [
    [0.01, -0.06],
    [0.3, -0.05],
    [0.46, 0.02],
    [0.48, 0.05],
    [0.44, 0.03],
    [0.01, -0.02],
  ]);
  const half = 1.35;
  const tilt = b.tilt;
  const end = (s: number): [number, number] => [s * half * Math.cos(tilt), s * half * Math.sin(tilt)];
  const plateIn = b.platesIn;

  return (
    <group position={[0, balanceY(b.up), BALANCE_Z]} scale={lerp(0.5, 1, b.up) * BALANCE_SCALE}>
      {/* column and foot */}
      <mesh geometry={cylinder(0.5, 0.6, 0.12, 48)} material={MAT.darkSteel} position={[0, -1.55, 0]} />
      <mesh geometry={cylinder(0.06, 0.09, 1.6, 20)} material={MAT.gold} position={[0, -0.75, 0]} />
      <mesh geometry={sphere(0.11, 20)} material={MAT.chrome} position={[0, 0.06, 0]} />
      {/* beam */}
      <group rotation={[0, 0, tilt]}>
        <mesh geometry={roundedBox(2.85, 0.08, 0.1, 0.035)} material={MAT.gold} />
        <mesh geometry={roundedBox(0.12, 0.34, 0.06, 0.02)} material={MAT.chrome} position={[0, 0.2, 0]} />
      </group>
      {/* pans (stay level) */}
      {[-1, 1].map((s) => {
        const [x, y] = end(s);
        return (
          <group key={s} position={[x, y, 0]}>
            {[0, 1, 2].map((k) => {
              const a = (k / 3) * Math.PI * 2;
              return (
                <mesh
                  key={k}
                  geometry={cylinder(0.008, 0.008, 0.78, 6)}
                  material={MAT.chrome}
                  position={[Math.cos(a) * 0.2, -0.39, Math.sin(a) * 0.2]}
                  rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}
                />
              );
            })}
            <mesh geometry={pan} material={MAT.gold} position={[0, -0.8, 0]} scale={1.15} />
            <group position={[s * (1 - plateIn) * 2.4, -0.55 + (1 - plateIn) * 0.6, 0.05]} scale={plateIn > 0.01 ? 1 : 0.001}>
              <NumberPlate value={s > 0 ? '3.4%' : '3.1%'} label={s > 0 ? 'ACTUAL' : 'EXPECTED'} color={s > 0 ? PALETTE.gold : '#8fb4ff'} />
            </group>
          </group>
        );
      })}
      {/* question-mark glint */}
      <group position={[0, 0.75 + 0.04 * Math.sin(t * 2), 0]} rotation={[0, 0.3 * Math.sin(t * 1.2), 0]} scale={0.9 + 0.12 * b.glint}>
        <mesh geometry={glyph('?', 0.42, 0.08)} material={q} />
        <mesh geometry={torus(0.34, 0.012, 6, 64)} material={q} rotation={[0, 0, 0]} scale={0.9 + 0.3 * b.glint} />
      </group>
    </group>
  );
};
