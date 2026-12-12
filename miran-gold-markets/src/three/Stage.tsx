import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {applyPose, cameraAt, clock} from './camera';
import {FPS, LAYOUT} from '../timeline';
import {bump, ramp, springAt, track} from '../design/motion';
import {BEATS} from '../timeline';
import {ACCENT, PALETTE} from '../design/palette';

/** Current time in seconds (global timeline). */
export const useT = () => useCurrentFrame() / FPS;

/** Procedural studio for reflections: dark room with warm softboxes and a cool rim. */
const useStudioEnv = () => {
  const {gl} = useThree();
  return useMemo(() => {
    const room = new THREE.Scene();
    const dome = new THREE.SphereGeometry(30, 32, 16);
    const colors: number[] = [];
    const pos = dome.attributes.position;
    const sky = new THREE.Color('#46557C');
    const horizon = new THREE.Color('#121A36');
    const floor = new THREE.Color('#05070C');
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 30;
      const c = y > 0 ? horizon.clone().lerp(sky, Math.pow(y, 0.8)) : horizon.clone().lerp(floor, Math.min(1, -y * 2.5));
      colors.push(c.r, c.g, c.b);
    }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    room.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
    const panel = (w: number, h: number, color: string, power: number, p: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide}));
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    panel(16, 7, '#FFF1DC', 3.2, [0, 16, 4]); // big overhead key
    panel(3, 14, '#FFE2B0', 2.6, [-15, 4, 6]); // warm strip left
    panel(2.2, 12, '#A9C6FF', 1.6, [12, 3, -12]); // cool rim back-right
    panel(18, 0.5, '#FFFFFF', 5, [8, 1.2, 14]); // crisp horizon line (front)
    panel(0.6, 10, '#FFE9C8', 4, [16, 3, 2]); // vertical strip on the hook side
    panel(10, 4, '#FFD9A6', 0.45, [14, 6, 10]); // faint fill near camera side
    panel(16, 1.4, '#FFD49A', 2.6, [-17, 1.6, 0]); // low warm horizon opposite the hook camera (pool reflections)
    panel(9, 6, '#FFE6C0', 0.9, [18, 5, 0]); // soft box behind the hook camera (coin faces)
    panel(6, 3, '#8E7BFF', 0.6, [-10, 6, -14]); // faint accent
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(room, 0.03);
    pmrem.dispose();
    return rt.texture;
  }, [gl]);
};

/** Screen-space gradient backdrop: deep navy to black with a soft upper glow. */
const useBackdrop = () =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 270;
    c.height = 480;
    const g = c.getContext('2d')!;
    const lin = g.createLinearGradient(0, 0, 0, 480);
    lin.addColorStop(0, '#0C1838');
    lin.addColorStop(0.45, '#070E22');
    lin.addColorStop(1, '#020309');
    g.fillStyle = lin;
    g.fillRect(0, 0, 270, 480);
    const rad = g.createRadialGradient(135, 150, 10, 135, 150, 260);
    rad.addColorStop(0, 'rgba(60,80,150,0.35)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 270, 480);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

/**
 * One roaming "event" light instead of a light per diorama (every extra light
 * costs shading time on every material): it follows whatever is glowing now.
 */
const fxLight = (t: number): {pos: [number, number, number]; color: string; intensity: number} => {
  const c = Math.SQRT1_2;
  const R = LAYOUT.rates;
  const J = LAYOUT.jobs;
  const C = LAYOUT.crypto;
  const keep = 1 - ramp(t, 52.2, 54.2);
  const cands: Array<{pos: [number, number, number]; color: string; intensity: number}> = [
    {pos: [R[0] + c, 3.6, R[2] + c], color: PALETTE.goldHot, intensity: 6 * springAt(t, BEATS.ratesUp - 0.1, {damping: 16, stiffness: 140}) * (1 - ramp(t, 17.5, 18.4))},
    {pos: [J[0], 1.2, J[2]], color: ACCENT.jobs, intensity: 4 * springAt(t, BEATS.caseOpen, {damping: 11, stiffness: 85}) * (1 - ramp(t, 31, 33.5))},
    {pos: [J[0] + c * 3.4, 1.0, J[2] - c * 0.5], color: PALETTE.goldHot, intensity: 5 * springAt(t, BEATS.weak, {damping: 14, stiffness: 70}) * (1 - ramp(t, 38.6, 39.4))},
    {pos: [C[0], 3.5, C[2] + 1], color: PALETTE.goldHot, intensity: 8 * springAt(t, BEATS.coinForm + 0.85, {damping: 12, stiffness: 95}) * (1 - ramp(t, 46, 47))},
    {pos: [0, 3.65, 2], color: PALETTE.goldHot, intensity: 14 * springAt(t, BEATS.markForm + 0.2, {damping: 13, stiffness: 70}) * (1 - ramp(t, BEATS.meltBack, BEATS.meltBack + 0.55)) * (0.6 + bump(t, BEATS.sweep + 0.6, 0.7))},
  ];
  void keep;
  return cands.reduce((a, b) => (b.intensity > a.intensity ? b : a));
};

export const Stage: React.FC = () => {
  const t = useT();
  const {scene, camera, gl} = useThree();
  const env = useStudioEnv();
  const backdrop = useBackdrop();
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight('#FFE6C2', 2.4);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.025;
    l.shadow.radius = 5;
    l.shadow.blurSamples = 12;
    return l;
  }, []);

  // Applied during render so the very first frame is already correct.
  clock.t = t;
  scene.environment = env;
  scene.background = backdrop;
  scene.environmentIntensity = 1;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;
  const pose = cameraAt(t);
  applyPose(camera as THREE.OrthographicCamera, pose);

  // Shadow camera follows the point of interest, sized to the view.
  const span = Math.min(30, Math.max(6, pose.viewH * 0.75));
  key.shadow.camera.left = -span;
  key.shadow.camera.right = span;
  key.shadow.camera.top = span;
  key.shadow.camera.bottom = -span;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 80;
  key.shadow.camera.updateProjectionMatrix();
  const focus = pose.target;
  key.position.set(focus.x - 9, focus.y + 22, focus.z + 5);
  key.target.position.copy(focus);
  key.target.updateMatrixWorld();

  const world = track('world', t);
  const fx = fxLight(t);
  const accents: Array<[keyof typeof ACCENT, number]> = [
    ['rates', track('glowRates', t)],
    ['cpi', track('glowCpi', t)],
    ['jobs', track('glowJobs', t)],
    ['crypto', track('glowCrypto', t)],
  ];

  return (
    <>
      <hemisphereLight args={['#4A5C94', '#07080D', 0.55 * world]} />
      <primitive object={key} intensity={2.5 * world} />
      <primitive object={key.target} />
      <directionalLight position={[-14, 9, -16]} intensity={1.2 * world} color="#93B5FF" />
      <directionalLight position={[16, 6, 12]} intensity={0.35 * world} color="#FFD7A0" />
      {accents.map(([id, g]) => {
        const p = LAYOUT[id];
        return <pointLight key={id} position={[p[0], 4.2, p[2]]} color={ACCENT[id]} intensity={22 * g * world} distance={13} decay={1.6} />;
      })}
      <pointLight position={[0, 3.5, 0]} color={PALETTE.goldHot} intensity={3 * world} distance={9} decay={1.6} />
      <pointLight position={fx.pos} color={fx.color} intensity={fx.intensity * world} distance={7} decay={1.5} />
    </>
  );
};
