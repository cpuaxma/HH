/** Scene-specific props: central bank, gavel, price tag, basket, briefcase, people, skyline, scale, chart panels, logo disc. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {basketGeo, panGeo, pedestalGeo, pedimentGeo, priceTagGeo, ribbonGeo, roundedBox, smoothPath, textGeo} from '../geometry';
import {makeMaterial, neon, useMaterial} from '../materials';
import type {V3} from '../core';
import {rand} from '../../design/motion';

type G = {position?: V3; rotation?: V3; scale?: number | V3; visible?: boolean};
const sc = (s: number | V3 = 1): V3 => (typeof s === 'number' ? [s, s, s] : s);

// ─── Central bank (classical columned building) ──────────────────────────────────────

export const CentralBank: React.FC<G & {doorGlow?: number}> = ({doorGlow = 0, scale = 1, ...g}) => {
  const marble = useMaterial('marble');
  const shade = useMemo(() => makeMaterial('marble', {color: '#d9cfe6', emissiveIntensity: 0}), []);
  const door = useMemo(() => neon('#ffd7b0', 1), []);
  door.color.set('#ffd7b0').multiplyScalar(0.6 + doorGlow * 2.2);
  const cols = [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25];
  const shaft = useMemo(() => new THREE.CylinderGeometry(0.105, 0.125, 1.3, 40), []);
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={roundedBox(3.7, 0.14, 1.6, 0.04)} material={marble} position={[0, 0.07, 0]} />
      <mesh geometry={roundedBox(3.45, 0.14, 1.42, 0.04)} material={marble} position={[0, 0.21, 0]} />
      <mesh geometry={roundedBox(3.2, 0.14, 1.26, 0.04)} material={marble} position={[0, 0.35, 0]} />
      <mesh geometry={roundedBox(2.8, 1.32, 0.4, 0.03)} material={shade} position={[0, 1.08, -0.28]} />
      <mesh geometry={roundedBox(0.55, 0.95, 0.02, 0.01)} material={door} position={[0, 0.9, -0.07]} />
      {cols.map((x) => (
        <group key={x} position={[x, 0, 0.3]}>
          <mesh geometry={roundedBox(0.32, 0.08, 0.32, 0.02)} material={marble} position={[0, 0.46, 0]} />
          <mesh geometry={shaft} material={marble} position={[0, 1.15, 0]} />
          <mesh geometry={roundedBox(0.34, 0.09, 0.34, 0.02)} material={marble} position={[0, 1.845, 0]} />
        </group>
      ))}
      <mesh geometry={roundedBox(3.3, 0.24, 1.12, 0.03)} material={marble} position={[0, 2.01, 0]} />
      <mesh geometry={roundedBox(3.5, 0.08, 1.22, 0.02)} material={marble} position={[0, 2.17, 0]} />
      <mesh geometry={pedimentGeo()} material={marble} position={[0, 2.52, 0]} />
    </group>
  );
};

// ─── Gavel and sound block ───────────────────────────────────────────────────────────

/** Origin = pivot at the end of the handle; head sits at x = -1.5. `swing` in radians (negative = raised). */
export const Gavel: React.FC<G & {swing: number}> = ({swing, scale = 1, ...g}) => {
  const wood = useMaterial('wood');
  const gold = useMaterial('gold');
  const head = useMemo(() => new THREE.CylinderGeometry(0.26, 0.26, 0.95, 48), []);
  const cap = useMemo(() => new THREE.CylinderGeometry(0.22, 0.24, 0.06, 48), []);
  const handle = useMemo(() => new THREE.CylinderGeometry(0.055, 0.07, 1.5, 24), []);
  const band = useMemo(() => new THREE.TorusGeometry(0.268, 0.03, 16, 64), []);
  const block = useMemo(() => new THREE.CylinderGeometry(0.62, 0.66, 0.2, 64), []);
  const blockBand = useMemo(() => new THREE.TorusGeometry(0.66, 0.025, 12, 80), []);
  const s = sc(scale);
  return (
    <group {...g} scale={s}>
      <group position={[-1.5, -0.475 - 0.1, 0]}>
        <mesh geometry={block} material={wood} />
        <mesh geometry={blockBand} material={gold} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} />
      </group>
      <group rotation={[0, 0, swing]}>
        <mesh geometry={handle} material={wood} rotation={[0, 0, Math.PI / 2]} position={[-0.75, 0, 0]} />
        <mesh material={gold} position={[0.02, 0, 0]}>
          <sphereGeometry args={[0.1, 24, 16]} />
        </mesh>
        <group position={[-1.5, 0, 0]}>
          <mesh geometry={head} material={wood} />
          {[-0.33, 0.33].map((y) => (
            <mesh key={y} geometry={band} material={gold} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0]} />
          ))}
          {[-0.49, 0.49].map((y) => (
            <mesh key={y} geometry={cap} material={gold} position={[0, y, 0]} />
          ))}
        </group>
      </group>
    </group>
  );
};

// ─── Price tag and basket ────────────────────────────────────────────────────────────

export const PriceTag: React.FC<G & {label: string; glow?: number}> = ({label, glow = 0, scale = 1, ...g}) => {
  const red = useMaterial('red');
  red.emissiveIntensity = 0.35 + glow;
  const ink = useMaterial('white');
  ink.emissiveIntensity = 0.5 + glow * 0.6;
  const ring = useMaterial('silver');
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={priceTagGeo()} material={red} />
      <mesh geometry={textGeo(label, 0.38, 0.05, 0.012)} material={ink} position={[0.25, 0, 0.13]} />
      <mesh material={ring} position={[-0.68, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.13, 0.025, 12, 40]} />
      </mesh>
    </group>
  );
};

export const Basket: React.FC<G & {glow?: number}> = ({glow = 0, scale = 1, ...g}) => {
  const red = useMemo(() => makeMaterial('red', {side: THREE.DoubleSide}), []);
  red.emissiveIntensity = 0.3 + glow;
  const silver = useMaterial('silver');
  const handle = useMemo(() => new THREE.TorusGeometry(0.95, 0.055, 16, 64, Math.PI), []);
  const rim = useMemo(() => new THREE.TorusGeometry(1.22, 0.04, 8, 4), []);
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={basketGeo()} material={red} />
      <mesh geometry={rim} material={silver} rotation={[Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.53, 0]} scale={[1.02, 1.02, 1]} />
      <mesh geometry={handle} material={silver} position={[0, 0.5, 0]} rotation={[0, 0.35, 0]} />
    </group>
  );
};

// ─── Briefcase, people and skyline ───────────────────────────────────────────────────

export const Briefcase: React.FC<G & {open: number; innerGlow?: number}> = ({open, innerGlow = 0, scale = 1, ...g}) => {
  const body = useMaterial('emeraldGloss');
  const gold = useMaterial('gold');
  const glow = useMemo(() => neon('#7dffd0', 1), []);
  glow.color.set('#7dffd0').multiplyScalar(innerGlow * 3);
  const handle = useMemo(() => new THREE.TorusGeometry(0.32, 0.06, 16, 48, Math.PI), []);
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={roundedBox(2.4, 1.45, 0.72, 0.12)} material={body} position={[0, 0, 0]} />
      <mesh geometry={roundedBox(2.42, 0.06, 0.74, 0.02)} material={gold} position={[0, 0.5, 0]} />
      {innerGlow > 0.01 && <mesh geometry={roundedBox(2.1, 0.02, 0.5, 0.01)} material={glow} position={[0, 0.72, 0]} />}
      {[-0.72, 0.72].map((x) => (
        <mesh key={x} geometry={roundedBox(0.2, 0.16, 0.08, 0.03)} material={gold} position={[x, 0.48, 0.38]} />
      ))}
      <group position={[0, 0.72, -0.36]} rotation={[-open * 1.95, 0, 0]}>
        <group position={[0, 0.13, 0.36]}>
          <mesh geometry={roundedBox(2.4, 0.26, 0.72, 0.1)} material={body} />
          <mesh geometry={handle} material={gold} position={[0, 0.13, 0]} />
        </group>
      </group>
    </group>
  );
};

/** Faceless person icon: sphere head + capsule body. */
export const Person: React.FC<G & {material: THREE.Material}> = ({material, scale = 1, ...g}) => {
  const head = useMemo(() => new THREE.SphereGeometry(0.13, 24, 16), []);
  const body = useMemo(() => new THREE.CapsuleGeometry(0.15, 0.2, 8, 20), []);
  if (sc(scale)[0] < 1e-3) return null;
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={head} material={material} position={[0, 0.5, 0]} />
      <mesh geometry={body} material={material} position={[0, 0.16, 0]} />
    </group>
  );
};

const windowTexture = () => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#fff';
  c.fillRect(14, 12, 14, 18);
  c.fillRect(38, 12, 14, 18);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const buildingGeo = (w: number, h: number, d: number) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 0.28), uv.getY(i) * (h / 0.3));
  g.translate(0, h / 2, 0);
  return g;
};

/** Bar-chart skyline: each bar is a glossy tower with lit windows and a neon cap. `grow[i]` 0..1, `boost` brightens. */
export const Skyline: React.FC<G & {heights: number[]; grow: number[]; windows: number; capColor: string; capBoost?: number}> = ({
  heights,
  grow,
  windows,
  capColor,
  capBoost = 1,
  ...g
}) => {
  const tex = useMemo(windowTexture, []);
  const mat = useMemo(
    () => makeMaterial('emeraldGloss', {color: '#123a3a', emissive: '#8affd6', emissiveMap: tex, emissiveIntensity: 0, roughness: 0.18}),
    [tex],
  );
  mat.emissiveIntensity = windows;
  const cap = useMemo(() => neon(capColor, 2), [capColor]);
  cap.color.set(capColor).multiplyScalar(1.2 + capBoost * 1.6);
  const geos = useMemo(() => heights.map((h) => buildingGeo(0.5, h, 0.5)), [heights]);
  const capGeo = roundedBox(0.54, 0.06, 0.54, 0.02);
  const n = heights.length;
  return (
    <group {...g}>
      {heights.map((h, i) => {
        const k = Math.max(0.0001, grow[i] ?? 0);
        return (
          <group key={i} position={[(i - (n - 1) / 2) * 0.62, 0, (rand(i, 7) - 0.5) * 0.4]}>
            {k > 0.02 && <mesh geometry={geos[i]} material={mat} scale={[1, k, 1]} />}
            {k > 0.02 && <mesh geometry={capGeo} material={cap} position={[0, h * k + 0.03, 0]} />}
          </group>
        );
      })}
    </group>
  );
};

// ─── Balance scale ───────────────────────────────────────────────────────────────────

const UP = new THREE.Vector3(0, 1, 0);
const Rod: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; material: THREE.Material}> = ({a, b, r, material}) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} material={material}>
      <cylinderGeometry args={[r, r, len, 8]} />
    </mesh>
  );
};

/**
 * Origin at the base. `tilt` (radians, + = left pan down). Pan contents are rendered by
 * `left` / `right` at the pan's surface (local y = 0 is the pan floor).
 */
export const BalanceScale: React.FC<G & {tilt: number; left?: React.ReactNode; right?: React.ReactNode}> = ({tilt, left, right, scale = 1, ...g}) => {
  const gold = useMaterial('gold');
  const silver = useMaterial('silver');
  const pillar = useMemo(() => new THREE.CylinderGeometry(0.07, 0.09, 2.55, 32), []);
  const pivotY = 2.95;
  const arm = 1.75;
  const hang = 1.35;
  const ends = [-1, 1].map((sgn) => new THREE.Vector3(sgn * arm * Math.cos(tilt), pivotY + sgn * arm * Math.sin(-tilt), 0));
  const pans = ends.map((e) => new THREE.Vector3(e.x, e.y - hang, 0));
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={pedestalGeo()} material={gold} />
      <mesh geometry={pillar} material={gold} position={[0, 0.45 + 1.27, 0]} />
      <mesh material={gold} position={[0, pivotY + 0.22, 0]}>
        <sphereGeometry args={[0.14, 32, 20]} />
      </mesh>
      <mesh geometry={roundedBox(3.7, 0.1, 0.14, 0.04)} material={gold} position={[0, pivotY, 0]} rotation={[0, 0, -tilt]} />
      <mesh material={gold} position={[0, pivotY, 0.09]}>
        <cylinderGeometry args={[0.12, 0.12, 0.06, 32]} />
      </mesh>
      {ends.map((e, i) => (
        <group key={i}>
          {[Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3].map((a) => (
            <Rod key={a} a={e} b={new THREE.Vector3(pans[i].x + Math.cos(a) * 0.7, pans[i].y + 0.18, Math.sin(a) * 0.7)} r={0.012} material={silver} />
          ))}
          <group position={pans[i]}>
            <mesh geometry={panGeo()} material={gold} />
            <group position={[0, 0.06, 0]}>{i === 0 ? left : right}</group>
          </group>
        </group>
      ))}
    </group>
  );
};

// ─── Chart panels (glowing grid of charts) ───────────────────────────────────────────

const linePath = (seed: number): [number, number][] => {
  const pts: [number, number][] = [];
  let y = 0;
  for (let i = 0; i < 9; i++) {
    y += (rand(i, seed) - 0.42) * 0.5;
    y = Math.max(-0.55, Math.min(0.55, y));
    pts.push([-0.95 + (i / 8) * 1.9, y]);
  }
  return smoothPath(pts, 90);
};

/** A floating glass screen with a neon line chart or candlesticks. `pulse` 0..1 brightens all neon. */
export const ChartPanel: React.FC<G & {seed: number; kind: 'line' | 'candles'; pulse: number; reveal: number; tint: string}> = ({
  seed,
  kind,
  pulse,
  reveal,
  tint,
  scale = 1,
  ...g
}) => {
  const glass = useMemo(() => makeMaterial('ink', {color: '#0b1838', transparent: true, opacity: 0.72, roughness: 0.15, clearcoat: 1}), []);
  const edge = useMemo(() => neon(tint, 1), [tint]);
  const lineM = useMemo(() => neon(tint, 1), [tint]);
  const up = useMemo(() => neon('#32f5a6', 1), []);
  const down = useMemo(() => neon('#ff4d6d', 1), []);
  const b = 0.9 + pulse * 2.2;
  edge.color.set(tint).multiplyScalar(0.5 + pulse * 1.4);
  lineM.color.set(tint).multiplyScalar(b);
  up.color.set('#32f5a6').multiplyScalar(b * 0.9);
  down.color.set('#ff4d6d').multiplyScalar(b * 0.9);
  const path = useMemo(() => linePath(seed), [seed]);
  const geo = ribbonGeo(`panel${seed}`, path, 0.045);
  geo.setDrawRange(0, Math.floor((geo.index!.count / 6) * reveal) * 6);
  const candles = useMemo(
    () =>
      Array.from({length: 9}, (_, i) => {
        const o = (rand(i, seed) - 0.5) * 0.8;
        const c = o + (rand(i, seed + 1) - 0.45) * 0.5;
        return {x: -0.85 + i * 0.21, o, c, hi: Math.max(o, c) + 0.1 + rand(i, seed + 2) * 0.12, lo: Math.min(o, c) - 0.1 - rand(i, seed + 3) * 0.12};
      }),
    [seed],
  );
  const frameGeo = roundedBox(2.3, 1.55, 0.05, 0.05);
  return (
    <group {...g} scale={sc(scale)}>
      <mesh geometry={frameGeo} material={glass} />
      {[[0, 0.79, 2.3, 0.025], [0, -0.79, 2.3, 0.025], [-1.16, 0, 0.025, 1.6], [1.16, 0, 0.025, 1.6]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.03]} material={edge}>
          <boxGeometry args={[w, h, 0.01]} />
        </mesh>
      ))}
      {kind === 'line' ? (
        <mesh geometry={geo} material={lineM} position={[0, 0, 0.05]} />
      ) : (
        candles.map((cd, i) => {
          if (i / candles.length > reveal) return null;
          const m = cd.c >= cd.o ? up : down;
          const h = Math.max(0.05, Math.abs(cd.c - cd.o));
          return (
            <group key={i} position={[cd.x, 0, 0.05]}>
              <mesh material={m} position={[0, (cd.hi + cd.lo) / 2, 0]}>
                <boxGeometry args={[0.018, cd.hi - cd.lo, 0.01]} />
              </mesh>
              <mesh material={m} position={[0, (cd.o + cd.c) / 2, 0.01]}>
                <boxGeometry args={[0.1, h, 0.03]} />
              </mesh>
            </group>
          );
        })
      )}
    </group>
  );
};

/** Neon line chart in world space (caution scene). `reveal` 0..1 draws it left → right. */
export const NeonLine: React.FC<G & {points: [number, number][]; width?: number; color: string; reveal: number; boost?: number; id: string}> = ({
  points,
  width = 0.06,
  color,
  reveal,
  boost = 2,
  id,
  ...g
}) => {
  const m = useMemo(() => neon(color, boost), [color, boost]);
  const path = useMemo(() => smoothPath(points, 160), [points]);
  const geo = ribbonGeo(id, path, width);
  geo.setDrawRange(0, Math.floor((geo.index!.count / 6) * reveal) * 6);
  return <mesh {...g} geometry={geo} material={m} />;
};

// ─── Logo disc (CTA) ─────────────────────────────────────────────────────────────────

let logoPromise: Promise<THREE.Texture> | null = null;
let logoTexture: THREE.Texture | null = null;
/** Loads public/logo.png once. Video.tsx waits for it before mounting the canvas. */
export const loadLogo = () => {
  if (!logoPromise) {
    logoPromise = new Promise((resolve, reject) =>
      new THREE.TextureLoader().load(
        staticFile('logo.png'),
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          logoTexture = t;
          resolve(t);
        },
        undefined,
        reject,
      ),
    );
  }
  return logoPromise;
};

const sweepFrag = /* glsl */ `
uniform float uSweep; varying vec2 vUv;
void main() {
  float s = (vUv.x * 0.8 + vUv.y) - uSweep;
  float a = exp(-s * s * 55.0) * 0.85;
  gl_FragColor = vec4(vec3(1.0, 0.9, 0.65) * a * 1.6, a);
}`;
const sweepVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

/** The brand logo on a thick gold coin, with a light sweep across its face. */
export const LogoDisc: React.FC<G & {sweep: number}> = ({sweep, scale = 1, ...g}) => {
  const tex = logoTexture;
  // unlit so the artwork keeps its exact colours (the gold rim and the sweep give the gloss)
  const face = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(0.92, 0.92, 0.92)}), []);
  const gold = useMaterial('gold');
  const sweepMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: sweepVert,
        fragmentShader: sweepFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {uSweep: {value: -1}},
      }),
    [],
  );
  if (tex && face.map !== tex) {
    face.map = tex;
    face.needsUpdate = true;
  }
  sweepMat.uniforms.uSweep.value = sweep;
  const R = 1.25;
  return (
    <group {...g} scale={sc(scale)}>
      <mesh material={gold} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R + 0.06, R + 0.06, 0.16, 96]} />
      </mesh>
      <mesh material={gold}>
        <torusGeometry args={[R + 0.04, 0.06, 20, 96]} />
      </mesh>
      <mesh material={face} position={[0, 0, 0.083]}>
        <circleGeometry args={[R, 96]} />
      </mesh>
      <mesh material={sweepMat} position={[0, 0, 0.09]}>
        <circleGeometry args={[R, 96]} />
      </mesh>
    </group>
  );
};
