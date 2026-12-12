import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BEATS, LAYOUT} from '../../timeline';
import {MAT, frosted, glow} from '../../design/materials';
import {box, cylinder, roundedBox, tagGeo} from '../../design/geometry';
import {bump, clamp, EASE, jolt, lerp, ramp, rng, springAt, track} from '../../design/motion';
import {ACCENT, PALETTE} from '../../design/palette';
import {useT} from '../Stage';
import {Car, Figures, Trees} from './props';
import {GoldCoin} from '../Symbols';
import {GlowDisc, Glints, glintBurst} from '../parts';
import {rot45} from './FedDiorama';

const CRIMSON = ACCENT.cpi;

/** A price-tag face drawn on a canvas; redrawn only when its number changes. */
const useTagTexture = (w = 256, h = 154) => {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    let last = '';
    const draw = (label: string, hot: number) => {
      const key = `${label}|${hot.toFixed(1)}`;
      if (key === last) return;
      last = key;
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#FBF7EF';
      g.fillRect(0, 0, w, h);
      g.fillStyle = CRIMSON;
      g.fillRect(0, 0, w, h * 0.2);
      g.fillStyle = `rgba(255,90,42,${0.15 + 0.5 * hot})`;
      g.fillRect(0, h * 0.86, w, h * 0.14);
      g.fillStyle = '#16181F';
      g.font = `800 ${Math.round(h * 0.55)}px Cairo`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.direction = 'ltr';
      g.fillText(label, w * 0.56, h * 0.56);
      tex.needsUpdate = true;
    };
    return {tex, draw};
  }, [w, h]);
};

const Tag: React.FC<{position: [number, number, number]; rotation?: [number, number, number]; scale: number; label: string; hot: number}> = ({position, rotation, scale, label, hot}) => {
  const {tex, draw} = useTagTexture();
  const mat = useMemo(() => new THREE.MeshStandardMaterial({map: tex, roughness: 0.5, metalness: 0, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12}), [tex]);
  draw(label, hot);
  mat.emissiveIntensity = 0.12 + 0.25 * hot;
  return <mesh geometry={tagGeo()} material={mat} position={position} rotation={rotation} scale={scale} castShadow visible={scale > 0.001} />;
};

const price = (base: number, t: number, i: number) => {
  // prices climb over the scene, in visible steps
  const steps = Math.floor(Math.max(0, t - BEATS.tagsStart) / 0.7 + i * 0.37);
  const v = base * (1 + 0.045 * steps);
  return `$${v.toFixed(2)}`;
};

/** Heat haze column + rising embers. */
const Embers: React.FC<{t: number; intensity: number}> = ({t, intensity}) => {
  const N = 70;
  const {geo, mat, seeds} = useMemo(() => {
    const r = rng(404);
    const seeds = Array.from({length: N}, () => ({x: (r() - 0.5) * 5, z: (r() - 0.5) * 4.5, sp: 0.35 + r() * 0.6, ph: r() * 10, sz: 2 + r() * 4}));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(N), 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {uColor: {value: new THREE.Color('#FF7A3A')}, uI: {value: 1}},
      vertexShader: 'attribute float aSize; varying float vA; void main(){ vA = aSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uI; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d)*uI; gl_FragColor = vec4(uColor*a*2.2, a); }',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return {geo, mat, seeds};
  }, []);
  const p = geo.getAttribute('position') as THREE.BufferAttribute;
  const s = geo.getAttribute('aSize') as THREE.BufferAttribute;
  seeds.forEach((e, i) => {
    const life = ((t * e.sp + e.ph) % 3.2) / 3.2;
    p.setXYZ(i, e.x + Math.sin(t * 1.3 + e.ph) * 0.15, 0.2 + life * 3.6, e.z + Math.cos(t * 1.1 + e.ph) * 0.15);
    s.setX(i, e.sz * Math.sin(Math.PI * life));
  });
  p.needsUpdate = s.needsUpdate = true;
  mat.uniforms.uI.value = intensity;
  return <points geometry={geo} material={mat} frustumCulled={false} visible={intensity > 0.01} />;
};

const hazeFrag = /* glsl */ `
uniform float uTime; uniform float uI; uniform vec3 uColor; varying vec2 vUv;
void main(){
  float w = sin(vUv.y * 18.0 - uTime * 3.0 + sin(vUv.x * 9.0 + uTime) * 1.5) * 0.5 + 0.5;
  float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
  float v = smoothstep(0.0, 0.15, vUv.y) * pow(1.0 - vUv.y, 1.5);
  float a = (0.35 + 0.65 * w) * edge * v * uI;
  gl_FragColor = vec4(uColor * a, a);
}`;

const Haze: React.FC<{t: number; intensity: number}> = ({t, intensity}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {uTime: {value: 0}, uI: {value: 0}, uColor: {value: new THREE.Color('#FF6A2E')}},
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: hazeFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  mat.uniforms.uTime.value = t;
  mat.uniforms.uI.value = intensity * 0.22;
  return (
    <mesh material={mat} position={[0, 1.8, 0]} visible={intensity > 0.01}>
      <planeGeometry args={[6, 3.6]} />
    </mesh>
  );
};

export const CpiDiorama: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  const g = track('glowCpi', t);
  const keep = 1 - ramp(t, 52.2, 54.2);
  const heat = clamp((g - 0.35) / 0.65) * world;

  // Conveyor: tags ride right -> left; spawn from the printer, drop into the bin.
  const belt = Math.max(0, t - 17.2) * 0.5;
  const N = 8;
  const span = 5.0;
  const tags = Array.from({length: N}, (_, i) => {
    const s = (belt + (i * span) / N) % span;
    const x = 2.45 - s;
    const k = s / span;
    const appear = clamp(k / 0.08) * clamp((1 - k) / 0.08);
    const drop = clamp((k - 0.92) / 0.08);
    return {x, y: 0.5 - drop * 0.25, scale: 1.25 * appear * (t > 17.2 ? 1 : 0), label: price(1.49 + i * 0.35, t, i), hot: bump(t % 0.7, 0.05, 0.12)};
  });

  // Hero tag above the supermarket: big ticking number.
  const heroIn = springAt(t, BEATS.tagsStart + 0.4, {damping: 14, stiffness: 90});
  const heroSteps = Math.floor(Math.max(0, t - BEATS.tagsStart - 0.6) / 0.7);
  const heroVal = 4.99 * (1 + 0.06 * heroSteps);
  const heroTick = bump((t - BEATS.tagsStart - 0.6) % 0.7, 0.04, 0.1);

  // Purchasing power: the gold coin shrinks as prices climb (and jolts on each tick).
  const shrink = ramp(t, BEATS.coinShrink, BEATS.macroCoin + 1.6, EASE.inOut);
  const coinS = lerp((1 - 0.5 * shrink) * (1 - 0.04 * heroTick), 1, ramp(t, 52.2, 54.2));
  const coinGlow = 0.1 + 0.6 * bump(t, BEATS.macroCoin + 0.5, 0.6);

  const glints = useMemo(() => [...glintBurst(31, BEATS.macroCoin + 0.35, [-2.4, 0.8, 0], 5, 0.35, 60, 0.9)], []);

  return (
    <group position={LAYOUT.cpi}>
      <group rotation={[0, Math.PI / 4, 0]}>
        {/* supermarket */}
        <group position={[-1.2, 0, -0.95]}>
          <mesh geometry={roundedBox(2.3, 1.0, 1.4, 0.05)} material={MAT.ceramic()} position={[0, 0.5, 0]} castShadow receiveShadow />
          <mesh geometry={box()} material={frosted(CRIMSON, 0.55)} position={[0, 0.38, 0.705]} scale={[1.9, 0.56, 0.02]} />
          {Array.from({length: 8}, (_, i) => (
            <mesh
              key={i}
              geometry={box()}
              material={i % 2 ? MAT.ceramic() : glow(CRIMSON, 0.9)}
              position={[-0.98 + i * 0.28, 0.8, 0.82]}
              rotation={[0.45, 0, 0]}
              scale={[0.28, 0.02, 0.32]}
              castShadow
            />
          ))}
          <mesh geometry={roundedBox(1.3, 0.26, 0.06, 0.02)} material={glow(CRIMSON, 1.5 + heat)} position={[0, 1.15, 0.45]} />
          <mesh geometry={box()} material={MAT.ceramicDark()} position={[0.6, 0.0, 1.2]} scale={[0.6, 0.01, 0.6]} />
          <Car position={[0.45, 0.01, 1.15]} rotationY={Math.PI / 2} />
          <Car position={[0.82, 0.01, 1.15]} rotationY={Math.PI / 2} tone="dark" />
        </group>
        {/* price-tag factory with sawtooth roof and chimney */}
        <group position={[1.55, 0, -1.0]}>
          <mesh geometry={roundedBox(1.9, 0.85, 1.4, 0.04)} material={MAT.ceramic()} position={[0, 0.425, 0]} castShadow receiveShadow />
          {[-0.6, 0, 0.6].map((x) => (
            <mesh key={x} geometry={box()} material={MAT.ceramic()} position={[x, 0.98, 0]} rotation={[0, 0, 0.6]} scale={[0.5, 0.06, 1.38]} castShadow />
          ))}
          {[-0.6, 0, 0.6].map((x) => (
            <mesh key={`g${x}`} geometry={box()} material={glow(CRIMSON, 1.2 + heat * 1.5)} position={[x + 0.2, 0.96, 0]} scale={[0.02, 0.22, 1.3]} />
          ))}
          <mesh geometry={cylinder(16)} material={MAT.ceramic()} position={[0.75, 1.25, -0.45]} scale={[0.13, 1.1, 0.13]} castShadow />
          <mesh geometry={cylinder(16)} material={glow(CRIMSON, 1.5 + 2 * heat)} position={[0.75, 1.81, -0.45]} scale={[0.135, 0.04, 0.135]} />
          <mesh geometry={box()} material={MAT.ceramicDark()} position={[0.55, 0.3, 0.705]} scale={[0.45, 0.5, 0.02]} />
        </group>
        {/* conveyor belt with rollers */}
        <group position={[0, 0, 1.2]}>
          <mesh geometry={roundedBox(5.4, 0.07, 0.5, 0.03)} material={MAT.darkMetal()} position={[0, 0.34, 0]} castShadow receiveShadow />
          {Array.from({length: 18}, (_, i) => {
            const x = 2.6 - ((((belt * 1.0 + i * 0.3) % 5.4) + 5.4) % 5.4);
            return <mesh key={i} geometry={box()} material={MAT.brushed()} position={[x, 0.378, 0]} scale={[0.03, 0.006, 0.46]} />;
          })}
          {[-2.4, -0.8, 0.8, 2.4].map((x) => (
            <mesh key={x} geometry={box()} material={MAT.brushed()} position={[x, 0.15, 0]} scale={[0.05, 0.3, 0.44]} castShadow />
          ))}
          <mesh geometry={box()} material={glow(CRIMSON, 1.4)} position={[0, 0.3, 0.255]} scale={[5.3, 0.015, 0.005]} />
          {/* printer at the start, bin at the end */}
          <mesh geometry={roundedBox(0.55, 0.55, 0.62, 0.05)} material={MAT.ceramic()} position={[2.6, 0.62, 0]} castShadow />
          <mesh geometry={box()} material={glow(CRIMSON, 2 + heroTick * 3)} position={[2.6, 0.75, 0.315]} scale={[0.3, 0.05, 0.01]} />
          <mesh geometry={roundedBox(0.5, 0.3, 0.5, 0.04)} material={frosted(CRIMSON, 0.5)} position={[-2.75, 0.15, 0]} />
          {tags.map((tg, i) => (
            <Tag key={i} position={[tg.x, tg.y + 0.19 * tg.scale, 0.0]} rotation={[-0.12, 0, 0]} scale={tg.scale * keep} label={tg.label} hot={tg.hot} />
          ))}
        </group>
        {/* hero tag floating over the supermarket */}
        <group position={[-1.0, 2.35 + 0.06 * Math.sin(t * 1.6), -0.3]} rotation={[0, 0, 0.08 * Math.sin(t * 0.9) + jolt(t, BEATS.tagsStart + 0.4, 2, 3) * 0.2]}>
          <Tag position={[0, 0, 0]} scale={3.4 * heroIn * keep * (1 + 0.05 * heroTick)} label={`$${heroVal.toFixed(2)}`} hot={heroTick} />
          <mesh geometry={cylinder(6)} material={MAT.brushed()} position={[-0.75, 0.55, 0]} scale={[0.006, 1.0 * heroIn * keep, 0.006]} />
        </group>
        {/* purchasing power: coin on a pedestal */}
        <mesh geometry={cylinder(32)} material={MAT.marble()} position={[-2.4, 0.12, 0]} scale={[0.36, 0.24, 0.36]} castShadow receiveShadow />
        <mesh geometry={cylinder(32)} material={glow(CRIMSON, 1.4)} position={[-2.4, 0.245, 0]} scale={[0.37, 0.012, 0.37]} />
        <GoldCoin position={[-2.4, 0.3 + 0.44 * coinS, 0]} radius={0.44} scale={coinS} glow={coinGlow} rotation={[0, -0.15 + Math.sin(t * 0.7) * 0.3, 0]} />
        <Figures
          states={[
            {p: [-0.4, 0, -0.35], yaw: 0.3},
            {p: [-0.15, 0, -0.42], yaw: -0.4},
            {p: [0.95, 0, -0.4], yaw: 0.0, bob: 0.004 * Math.sin(t * 5)},
            {p: [1.9, 0, 0.45], yaw: 1.5},
            {p: [-1.8, 0, 0.45], yaw: -0.8},
          ]}
          max={6}
        />
        <Trees
          spots={[
            [-2.75, -2.6, 0.9],
            [2.7, -2.6, 1.0],
            [2.8, 2.1, 0.8],
            [-2.8, 2.2, 0.85],
            [0.3, 2.3, 0.7],
          ]}
        />
        <Haze t={t} intensity={heat} />
        <Embers t={t} intensity={heat * 0.9} />
      </group>
      <GlowDisc position={[0, 0.02, 0]} size={7} color={PALETTE.crimson} opacity={0.12 * heat} />
      <Glints glints={glints.map((gl) => ({...gl, pos: rot45(gl.pos)}))} />
    </group>
  );
};
