import {useMemo} from 'react';
import * as THREE from 'three';
import {clamp, hash, lerp} from '../design/motion';
import {PALETTE} from '../design/palette';
import {applyCamera, cameraAt} from '../machine/camera';
import {BASE_TOP, FLOOR_Y, OUT, Y_ASM, anchorAt} from '../machine/layout';
import {cta, explodeAt} from '../machine/state';
import {DURATION_S, HEIGHT, SAFE_CX, SPARKS, WIDTH} from '../timeline';
import {Particles, rgb} from './parts/Particles';

/** Floor grid and a far back-wall grid, fading into the fog. */
export const Grids: React.FC = () => {
  const [floor, wall] = useMemo(() => {
    const mk = (size: number, div: number, op: number) => {
      const g = new THREE.GridHelper(size, div, PALETTE.gridHot, PALETTE.grid);
      const m = g.material as THREE.LineBasicMaterial;
      m.transparent = true;
      m.opacity = op;
      m.depthWrite = false;
      return g;
    };
    const f = mk(90, 90, 0.55);
    f.position.y = FLOOR_Y - 0.01;
    const w = mk(120, 60, 0.3);
    w.rotation.x = Math.PI / 2;
    w.position.set(0, 10, -24);
    return [f, w];
  }, []);
  return (
    <>
      <primitive object={floor} />
      <primitive object={wall} />
    </>
  );
};

const DUST = 260;
const [dr, dg, db] = rgb('#9fb6ff');
const [gr, gg, gb] = rgb(PALETTE.goldHot);

/** Floating dust. Every particle completes whole cycles over the video so the loop closes. */
export const Dust: React.FC<{t: number}> = ({t}) => (
  <Particles
    count={DUST}
    renderOrder={2}
    fill={(i, o) => {
      const h = 22;
      const cycles = 1 + Math.floor(hash(i * 9.1) * 2);
      const u = (hash(i * 3.7) + (t / DURATION_S) * cycles) % 1;
      const w = (2 * Math.PI) / DURATION_S;
      o.x = (hash(i * 1.1) - 0.5) * 22 + 0.4 * Math.sin(w * 3 * t + i);
      o.y = FLOOR_Y + u * h;
      o.z = (hash(i * 5.3) - 0.5) * 16 - 2 + 0.3 * Math.cos(w * 2 * t + i);
      o.size = 0.025 + 0.04 * hash(i * 7.9);
      o.alpha = 0.55 * Math.sin(Math.PI * u) * (0.4 + 0.6 * hash(i * 2.2));
      const warm = hash(i * 4.4) > 0.75;
      o.r = warm ? gr : dr;
      o.g = warm ? gg : dg;
      o.b = warm ? gb : db;
    }}
  />
);

const SPARK_N = 70;
const sparkOrigin = (at: (typeof SPARKS)[number]['at'], t: number, k: number): [number, number, number] => {
  const e = explodeAt(t);
  switch (at) {
    case 'core':
      return OUT.core;
    case 'gavel': {
      const p = anchorAt('gavel', e);
      return [p[0], p[1] - 0.12, p[2]];
    }
    case 'vessel':
      return anchorAt('vessel', e);
    case 'goldPiston':
      return [OUT.goldPiston[0], 0.1, OUT.goldPiston[2]];
    case 'snap': {
      const seam = [BASE_TOP, Y_ASM.crypto + 1.27, Y_ASM.jobs + 1.27, Y_ASM.inflation + 1.27][k % 4];
      const a = hash(k * 1.7) * Math.PI * 2;
      return [Math.sin(a) * 2.1, seam, Math.cos(a) * 2.1];
    }
  }
};

/** Spark bursts: ballistic, deterministic, gone after ~1s. */
export const Sparks: React.FC<{t: number}> = ({t}) => {
  const active = SPARKS.filter((s) => t >= s.t0 && t < s.t0 + 1.2);
  if (active.length === 0) return null;
  return (
    <>
      {active.map((s, si) => {
        const [r, g, b] = rgb(s.color);
        return (
          <Particles
            key={si}
            count={SPARK_N}
            renderOrder={12}
            fill={(i, o) => {
              if (i >= s.count) return;
              const dt = t - s.t0;
              const life = 0.5 + 0.6 * hash(i * 2.9 + si);
              const k = dt / life;
              if (k >= 1 || dt < 0.012) return;
              const [ox, oy, oz] = sparkOrigin(s.at, t, i);
              const th = hash(i * 1.3 + si * 7) * Math.PI * 2;
              const up = 0.2 + 0.8 * hash(i * 4.1 + si);
              const sp = 2.2 + 3.5 * hash(i * 6.7 + si);
              const vx = Math.cos(th) * sp * (1 - up * 0.5);
              const vz = Math.sin(th) * sp * (1 - up * 0.5);
              const vy = up * sp;
              o.x = ox + vx * dt;
              o.y = oy + vy * dt - 4.9 * dt * dt;
              o.z = oz + vz * dt;
              o.size = 0.05 * (1 - k) + 0.015;
              o.alpha = (1 - k) * 2.2;
              o.r = r;
              o.g = g * (0.8 + 0.2 * (1 - k));
              o.b = b * (1 - k);
            }}
          />
        );
      })}
    </>
  );
};

const FLOW = 160;
const scratch = new THREE.PerspectiveCamera();
const LOGO_SCREEN = {x: SAFE_CX, y: 720, r: 200};

/** World point that sits at a screen position at a given depth in front of the camera. */
const screenToWorld = (t: number, sx: number, sy: number, depth: number) => {
  applyCamera(scratch, cameraAt(t));
  const v = new THREE.Vector3((sx / WIDTH) * 2 - 1, -(sy / HEIGHT) * 2 + 1, 0.5).unproject(scratch);
  const dir = v.sub(scratch.position).normalize();
  const fwd = new THREE.Vector3();
  scratch.getWorldDirection(fwd);
  const d = depth / Math.max(0.2, dir.dot(fwd));
  return scratch.position.clone().add(dir.multiplyScalar(d));
};

/** CTA: the gold output streams up into a ring where the logo forms, then flows back into the core for the loop. */
export const GoldFlow: React.FC<{t: number}> = ({t}) => {
  const c = cta(t);
  if (c.flowOn <= 0.001 && c.returnFlow <= 0.001) return null;
  const goingBack = c.returnFlow > 0 && t > 55.0;
  const depth = 6;
  const center = screenToWorld(t, LOGO_SCREEN.x, LOGO_SCREEN.y, depth);
  const edge = screenToWorld(t, LOGO_SCREEN.x + LOGO_SCREEN.r, LOGO_SCREEN.y, depth);
  const ringR = center.distanceTo(edge);
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  applyCamera(scratch, cameraAt(t));
  right.setFromMatrixColumn(scratch.matrixWorld, 0);
  up.setFromMatrixColumn(scratch.matrixWorld, 1);
  const src = new THREE.Vector3(OUT.goldPiston[0], 0.75, OUT.goldPiston[2]);
  const core = new THREE.Vector3(...OUT.core);
  const [r, g, b] = rgb(PALETTE.gold);
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  return (
    <Particles
      count={FLOW}
      renderOrder={13}
      fill={(i, o) => {
        const a = (i / FLOW) * Math.PI * 2;
        const ring = q
          .copy(center)
          .addScaledVector(right, Math.cos(a) * ringR * (0.96 + 0.06 * hash(i)))
          .addScaledVector(up, Math.sin(a) * ringR * (0.96 + 0.06 * hash(i)));
        if (!goingBack) {
          const delay = hash(i * 3.3) * 0.45;
          const k = clamp((c.flow - delay) / 0.55);
          const ctrl = new THREE.Vector3(lerp(src.x, ring.x, 0.3), Math.max(src.y, ring.y) + 1.5, lerp(src.z, ring.z, 0.5));
          const u = 1 - k;
          p.set(0, 0, 0)
            .addScaledVector(src, u * u)
            .addScaledVector(ctrl, 2 * u * k)
            .addScaledVector(ring, k * k);
          o.alpha = (k > 0 ? 1.3 : 0) * c.flowOn;
        } else {
          const delay = hash(i * 5.1) * 0.35;
          const k = clamp((c.returnFlow - delay) / 0.65);
          p.copy(ring).lerp(core, k * k);
          o.alpha = 1.4 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.1)) * (k < 1 ? 1 : 0);
        }
        o.x = p.x;
        o.y = p.y;
        o.z = p.z;
        o.size = 0.06 + 0.04 * hash(i * 8.8);
        o.r = r;
        o.g = g;
        o.b = b * 0.8;
      }}
    />
  );
};
export {LOGO_SCREEN};
