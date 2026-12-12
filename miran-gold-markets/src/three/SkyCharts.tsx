import React, {useMemo} from 'react';
import * as THREE from 'three';
import {uv, BEATS} from '../timeline';
import {box} from '../design/geometry';
import {bump, ramp, rng, track} from '../design/motion';
import {PALETTE} from '../design/palette';
import {useT} from './Stage';

type Panel = {u: number; v: number; y: number; w: number; h: number; n: number; seed: number; line?: boolean};

const PANELS: Panel[] = [
  {u: -8.5, v: 22, y: 9.5, w: 6, h: 3.4, n: 16, seed: 3},
  {u: 0.5, v: 26, y: 13, w: 7, h: 3.8, n: 20, seed: 11, line: true},
  {u: 8.5, v: 21, y: 8.6, w: 5.4, h: 3.2, n: 14, seed: 29},
];

/** Holographic candlestick charts pulsing in the sky above the world. */
const ChartPanel: React.FC<{p: Panel; t: number; world: number}> = ({p, t, world}) => {
  const data = useMemo(() => {
    const r = rng(p.seed);
    let v = 0.5;
    return Array.from({length: p.n}, () => {
      const o = v;
      v = Math.min(0.92, Math.max(0.1, v + (r() - 0.44) * 0.22));
      const c = v;
      const hi = Math.max(o, c) + r() * 0.08;
      const lo = Math.min(o, c) - r() * 0.08;
      return {o, c, hi, lo};
    });
  }, [p]);
  const {bodies, wicks, frame} = useMemo(() => {
    const mk = (n: number) => {
      const m = new THREE.InstancedMesh(box(), new THREE.MeshBasicMaterial({toneMapped: false, transparent: true}), n);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      m.frustumCulled = false;
      return m;
    };
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: '#1B2C5C', transparent: true, opacity: 0.25, depthWrite: false}));
    return {bodies: mk(p.n), wicks: mk(p.n), frame};
  }, [p.n]);
  const lineGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const lineMat = useMemo(() => new THREE.MeshBasicMaterial({toneMapped: false, side: THREE.DoubleSide, transparent: true}), []);

  const grow = ramp(t, BEATS.worldReveal + 0.2, BEATS.worldReveal + 2.2);
  const pulse = 0.65 + 0.35 * Math.sin(t * 2.1 + p.seed) + 1.2 * bump(t, BEATS.skyPulse + p.seed * 0.03, 0.6) + 1.4 * bump(t, BEATS.allLit + 0.6, 1.2);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const step = p.w / p.n;
  const pts: THREE.Vector3[] = [];
  data.forEach((d, i) => {
    const appear = Math.min(1, Math.max(0, grow * (p.n + 4) - i) / 4);
    const x = -p.w / 2 + step * (i + 0.5);
    const breathe = 1 + 0.08 * Math.sin(t * 1.7 + i * 0.9 + p.seed);
    const y0 = (Math.min(d.o, d.c) - 0.5) * p.h;
    const bh = Math.max(0.04, Math.abs(d.c - d.o) * p.h * breathe) * appear;
    m.makeScale(step * 0.55, bh, 0.06).setPosition(x, y0 + bh / 2, 0);
    bodies.setMatrixAt(i, m);
    const up = d.c >= d.o;
    c.set(up ? PALETTE.gold : '#6F8DFF').multiplyScalar((up ? 1.4 : 0.9) * pulse * world * appear);
    bodies.setColorAt(i, c);
    const wh = (d.hi - d.lo) * p.h * appear;
    m.makeScale(step * 0.08, Math.max(0.001, wh), 0.04).setPosition(x, (d.lo - 0.5) * p.h + wh / 2, 0);
    wicks.setMatrixAt(i, m);
    c.multiplyScalar(0.6);
    wicks.setColorAt(i, c);
    pts.push(new THREE.Vector3(x, (d.c - 0.5) * p.h + 0.35, 0.05));
  });
  bodies.instanceMatrix.needsUpdate = wicks.instanceMatrix.needsUpdate = true;
  bodies.instanceColor!.needsUpdate = wicks.instanceColor!.needsUpdate = true;
  (frame.material as THREE.MeshBasicMaterial).opacity = 0.22 * grow * world;

  if (p.line && pts.length > 1) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 80, 0.035, 5, false);
    lineGeo.copy(g);
    g.dispose();
    lineGeo.setDrawRange(0, Math.floor(80 * grow) * 5 * 6);
    lineMat.color.set(PALETTE.goldHot).multiplyScalar(1.8 * pulse * world);
  }
  const pos = uv(p.u, p.v, p.y);
  return (
    <group position={pos} rotation={[0, Math.PI / 4, 0]} visible={grow > 0.001}>
      <primitive object={frame} scale={[p.w + 0.6, p.h + 0.8, 1]} position={[0, 0, -0.1]} />
      <primitive object={bodies} />
      <primitive object={wicks} />
      {p.line && <mesh geometry={lineGeo} material={lineMat} />}
    </group>
  );
};

export const SkyCharts: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  return (
    <group>
      {PANELS.map((p, i) => (
        <ChartPanel key={i} p={p} t={t} world={world} />
      ))}
    </group>
  );
};
