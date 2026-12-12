import {useMemo} from 'react';
import * as THREE from 'three';
import {hash, ramp} from '../design/motion';
import {MODULE_ACCENTS} from '../design/palette';
import {BASE_TOP, LINK_ANGLE, LINK_R, MODULE_H, MODULE_R, PIPE_ANGLE, PIPE_R, moduleY} from '../machine/layout';
import {driveAngle, explodeAt, moduleLevel, scanRing, shellOpacity} from '../machine/state';
import {LINK_TEASE} from '../timeline';
import {CryptoModule} from './modules/CryptoModule';
import {InflationModule} from './modules/InflationModule';
import {JobsModule} from './modules/JobsModule';
import {RateModule} from './modules/RateModule';
import {OutputBase} from './OutputBase';
import {cylinder, sphere} from './parts/geometry';
import {MAT} from './parts/materials';
import {ModuleFrame} from './parts/ModuleFrame';
import {Particles} from './parts/Particles';

const unitPipe = cylinder(1, 1, 1, 20);
const deg = (d: number) => (d * Math.PI) / 180;

const pipeMat = () => {
  const m = MAT.darkSteel.clone();
  m.emissive = new THREE.Color('#000');
  return m;
};

/** The whole machine: four modules stacked on the output base, connected by glowing pipes. */
export const Machine: React.FC<{t: number; at: number}> = ({t, at}) => {
  const e = explodeAt(t);
  const ys = [0, 1, 2, 3].map((i) => moduleY(i, e));
  const levels = [0, 1, 2, 3].map((i) => moduleLevel(i, t));
  const shell = shellOpacity(t);
  const scan = scanRing(t);
  const drive = driveAngle(t);
  const mainMats = useMemo(() => [0, 1, 2, 3].map(pipeMat), []);
  const linkMats = useMemo(() => [0, 1, 2].map(pipeMat), []);

  mainMats.forEach((m, i) => {
    m.emissive.set(MODULE_ACCENTS[i]);
    m.emissiveIntensity = 0.1 + 1.3 * Math.min(1.2, levels[i]);
  });
  const linkState = LINK_TEASE.map((lt, i) => {
    const k = ramp(t, lt.t0, lt.t0 + 0.6);
    const hot = k * (1 - ramp(t, lt.t0 + 2.4, lt.t0 + 3.6));
    return {color: new THREE.Color(MODULE_ACCENTS[i]).lerp(new THREE.Color(lt.accent), k), hot, i};
  });
  linkMats.forEach((m, i) => {
    m.emissive.copy(linkState[i].color);
    m.emissiveIntensity = 0.1 + 0.6 * Math.min(1, levels[i]) + 2.8 * linkState[i].hot;
  });

  const topY = ys[0] + MODULE_H / 2;
  const pipeBottom = BASE_TOP + 0.05;

  return (
    <group>
      <OutputBase t={t} at={at} />

      {/* back drive shaft */}
      <mesh geometry={unitPipe} material={MAT.chrome} scale={[0.05, topY - BASE_TOP, 0.05]} position={[0, (topY + BASE_TOP) / 2, -1.7]} />

      {/* main pipes: module → base */}
      {ys.map((y, i) => {
        const L = y - pipeBottom;
        return (
          <group key={i} rotation={[0, deg(PIPE_ANGLE[i]), 0]}>
            <mesh geometry={unitPipe} material={mainMats[i]} scale={[0.075, L, 0.075]} position={[0, pipeBottom + L / 2, PIPE_R]} />
            <mesh geometry={unitPipe} material={MAT.steel} scale={[0.06, PIPE_R - MODULE_R + 0.15, 0.06]} rotation={[Math.PI / 2, 0, 0]} position={[0, y, (PIPE_R + MODULE_R - 0.15) / 2]} />
            <mesh geometry={sphere(0.11, 16)} material={MAT.chrome} position={[0, y, PIPE_R]} />
            <mesh geometry={unitPipe} material={MAT.chrome} scale={[0.11, 0.08, 0.11]} position={[0, pipeBottom + 0.04, PIPE_R]} />
          </group>
        );
      })}

      {/* link pipes between neighbouring modules (they take the next module's colour as a tease) */}
      {[0, 1, 2].map((i) => {
        const yTop = ys[i] - MODULE_H / 2;
        const yBot = ys[i + 1] + MODULE_H / 2;
        const L = Math.max(0.02, yTop - yBot);
        return (
          <group key={i} rotation={[0, deg(LINK_ANGLE), 0]}>
            <mesh geometry={unitPipe} material={linkMats[i]} scale={[0.06, L + 0.2, 0.06]} position={[0, (yTop + yBot) / 2, LINK_R]} />
          </group>
        );
      })}

      {/* flow pulses in the pipes */}
      <Particles
        count={4 * 4 + 3 * 5}
        fill={(n, o) => {
          if (n < 16) {
            const i = Math.floor(n / 4);
            const lv = levels[i];
            const u = (at * 0.55 + (n % 4) / 4 + hash(i) * 0.3) % 1;
            const a = deg(PIPE_ANGLE[i]);
            o.x = Math.sin(a) * (PIPE_R + 0.01);
            o.z = Math.cos(a) * (PIPE_R + 0.01);
            o.y = ys[i] - u * (ys[i] - pipeBottom);
            o.size = 0.16;
            o.alpha = Math.min(1, lv) * 0.9 * Math.sin(Math.PI * u);
            const c = new THREE.Color(MODULE_ACCENTS[i]);
            o.r = c.r;
            o.g = c.g;
            o.b = c.b;
          } else {
            const k = n - 16;
            const i = Math.floor(k / 5);
            const st = linkState[i];
            const yTop = ys[i] - MODULE_H / 2;
            const yBot = ys[i + 1] + MODULE_H / 2;
            const u = (at * 1.1 + (k % 5) / 5) % 1;
            const a = deg(LINK_ANGLE);
            o.x = Math.sin(a) * (LINK_R + 0.01);
            o.z = Math.cos(a) * (LINK_R + 0.01);
            o.y = yTop + 0.1 - u * (yTop - yBot + 0.2);
            o.size = 0.15;
            o.alpha = st.hot * Math.sin(Math.PI * u) * 1.2;
            o.r = st.color.r;
            o.g = st.color.g;
            o.b = st.color.b;
          }
        }}
      />

      <group position={[0, ys[0], 0]}>
        <ModuleFrame accent={MODULE_ACCENTS[0]} level={levels[0]} shellOpacity={shell} scan={scan} drive={drive}>
          <RateModule t={t} level={levels[0]} />
        </ModuleFrame>
      </group>
      <group position={[0, ys[1], 0]}>
        <ModuleFrame accent={MODULE_ACCENTS[1]} level={levels[1]} shellOpacity={shell} scan={scan} drive={-drive}>
          <InflationModule t={t} at={at} level={levels[1]} />
        </ModuleFrame>
      </group>
      <group position={[0, ys[2], 0]}>
        <ModuleFrame accent={MODULE_ACCENTS[2]} level={levels[2]} shellOpacity={shell} scan={scan} drive={drive}>
          <JobsModule t={t} at={at} level={levels[2]} />
        </ModuleFrame>
      </group>
      <group position={[0, ys[3], 0]}>
        <ModuleFrame accent={MODULE_ACCENTS[3]} level={levels[3]} shellOpacity={shell} scan={scan} drive={-drive}>
          <CryptoModule t={t} at={at} level={levels[3]} />
        </ModuleFrame>
      </group>
    </group>
  );
};
