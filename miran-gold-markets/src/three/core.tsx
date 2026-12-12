/**
 * Stage infrastructure shared by every scene: gradient backdrop with light rays, studio
 * lighting + environment reflections, the lens-shifted camera rig with zoom-through
 * transitions, and the post-processing stack (zoom blur, bloom, tone mapping, vignette).
 */
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Bloom, EffectComposer, ToneMapping, Vignette} from '@react-three/postprocessing';
import {BlendFunction, Effect, EffectAttribute, ToneMappingMode} from 'postprocessing';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {useCurrentFrame} from 'remotion';
import {FPS, HEIGHT, WIDTH, beat, scene, transitionFx} from '../timeline';
import {Palette, STAGE_Y} from '../design/theme';
import {wobble} from '../design/motion';

export type V3 = [number, number, number];

// ─── Backdrop ──────────────────────────────────────────────────────────────────────────

const backdropVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.99999, 1.0); }`;

const backdropFrag = /* glsl */ `
uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uGlow; uniform vec3 uRays; uniform vec3 uSweepColor;
uniform vec2 uCenter; uniform float uTime; uniform float uGlowAmt; uniform float uRayAmt; uniform float uSweep;
uniform float uAspect; uniform float uRaySpin;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float y = smoothstep(0.0, 1.0, vUv.y);
  vec3 col = mix(uBottom, uTop, y * y * (3.0 - 2.0 * y));
  vec2 p = vUv - uCenter; p.x *= uAspect;
  float r = length(p);
  col += uGlow * uGlowAmt * (exp(-r * r * 9.0) * 0.9 + exp(-r * r * 2.2) * 0.25);
  float a = atan(p.y, p.x) + uRaySpin;
  float rays = pow(0.5 + 0.5 * sin(a * 12.0 + uTime * 0.12), 7.0) * 0.65
             + pow(0.5 + 0.5 * sin(a * 7.0 - uTime * 0.08 + 1.3), 12.0) * 0.55
             + pow(0.5 + 0.5 * sin(a * 19.0 + uTime * 0.05 + 2.1), 16.0) * 0.3;
  col += uRays * rays * uRayAmt * smoothstep(1.05, 0.08, r) * smoothstep(0.02, 0.16, r);
  float s = (vUv.x * 0.55 + vUv.y * 0.9) - uSweep;
  col += uSweepColor * exp(-s * s * 90.0) * 0.55 + uSweepColor * exp(-s * s * 8.0) * 0.12;
  col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

export const Backdrop: React.FC<{
  palette: Palette;
  glow?: number;
  rays?: number;
  /** Screen position (uv, y up) of the light-ray origin; defaults to the stage point. */
  center?: [number, number];
  /** Diagonal light sweep position, -1 (off) … 2. */
  sweep?: number;
  raySpin?: number;
  /** Seconds added to the clock (keeps continuous shots seamless across a scene cut). */
  timeOffset?: number;
}> = ({palette, glow = 0.55, rays = 0.25, center, sweep = -2, raySpin = 0, timeOffset = 0}) => {
  const frame = useCurrentFrame();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: backdropVert,
        fragmentShader: backdropFrag,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTop: {value: new THREE.Color()},
          uBottom: {value: new THREE.Color()},
          uGlow: {value: new THREE.Color()},
          uRays: {value: new THREE.Color()},
          uSweepColor: {value: new THREE.Color('#ffd98a')},
          uCenter: {value: new THREE.Vector2(0.5, 1 - STAGE_Y)},
          uTime: {value: 0},
          uGlowAmt: {value: 0},
          uRayAmt: {value: 0},
          uSweep: {value: -2},
          uAspect: {value: WIDTH / HEIGHT},
          uRaySpin: {value: 0},
        },
      }),
    [],
  );
  const u = mat.uniforms;
  u.uTop.value.set(palette.top);
  u.uBottom.value.set(palette.bottom);
  u.uGlow.value.set(palette.glow);
  u.uRays.value.set(palette.rays);
  u.uCenter.value.set(center?.[0] ?? 0.5, center?.[1] ?? 1 - STAGE_Y);
  u.uTime.value = frame / FPS + timeOffset;
  u.uGlowAmt.value = glow;
  u.uRayAmt.value = rays;
  u.uSweep.value = sweep;
  u.uRaySpin.value = raySpin;
  return (
    <mesh frustumCulled={false} renderOrder={-1000} material={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
};

// ─── Lights + environment ─────────────────────────────────────────────────────────────

export const Environment: React.FC = () => {
  const {gl, scene: s} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    s.environment = env;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, s]);
  return null;
};

/** Key light + two coloured rim lights from behind + soft fill. */
export const Lights: React.FC<{palette: Palette; env?: number; key?: number; rim?: number}> = ({
  palette,
  env = 0.85,
  key = 2.4,
  rim = 5,
}) => {
  const {scene: s} = useThree();
  useLayoutEffect(() => {
    s.environmentIntensity = env;
  });
  return (
    <>
      <ambientLight intensity={0.18} color={palette.key} />
      <directionalLight position={[3.5, 5, 7]} intensity={key} color={palette.key} />
      <directionalLight position={[-6, 2.5, -5]} intensity={rim} color={palette.rimA} />
      <directionalLight position={[6, 1.5, -5]} intensity={rim} color={palette.rimB} />
      <directionalLight position={[0, -5, 3]} intensity={0.5} color={palette.glow} />
    </>
  );
};

// ─── Camera ───────────────────────────────────────────────────────────────────────────

export interface CamPose {
  pos: V3;
  target: V3;
  fov?: number;
  roll?: number;
}

/**
 * Applies a camera pose every frame. A lens shift puts `target` at STAGE_Y of the frame
 * height, leaving the lower third free for captions.
 */
export const useStageCamera = (pose: CamPose) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pose.pos);
    const roll = pose.roll ?? 0;
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(...pose.target);
    cam.fov = pose.fov ?? 30;
    cam.near = 0.05;
    cam.far = 400;
    cam.setViewOffset(WIDTH, HEIGHT, 0, (0.5 - STAGE_Y) * HEIGHT, WIDTH, HEIGHT);
    cam.updateProjectionMatrix();
  });
};

/**
 * Zoom-through: during the out phase the camera accelerates into `hero` (and the FOV widens
 * for a sense of speed); during the in phase it starts inside the new hero and decelerates
 * back to its base pose. The white flash and radial blur are applied globally (Effects).
 */
export const withTransition = (
  base: CamPose,
  hero: V3,
  t: {out: number; in: number; outKind: string; inKind: string},
): CamPose => {
  const pos = new THREE.Vector3(...base.pos);
  const target = new THREE.Vector3(...base.target);
  const h = new THREE.Vector3(...hero);
  let fov = base.fov ?? 30;
  const near = (from: THREE.Vector3) => h.clone().add(from.clone().sub(h).normalize().multiplyScalar(0.3));
  if (t.out > 0 && t.outKind === 'zoom') {
    const e = Math.pow(t.out, 2.3);
    pos.lerp(near(pos), e);
    target.lerp(h, Math.min(1, t.out * 1.6));
    fov += 16 * e;
  }
  if (t.out > 0 && t.outKind === 'collapse') {
    const e = Math.pow(t.out, 2);
    pos.add(pos.clone().sub(target).multiplyScalar(0.25 * e));
  }
  if (t.in > 0 && (t.inKind === 'zoom' || t.inKind === 'collapse')) {
    const e = Math.pow(t.in, 2);
    const k = t.inKind === 'zoom' ? 1 : 0.35;
    const n = near(pos);
    pos.lerp(n, e * k);
    target.lerp(h, e * k);
    fov += 14 * e * k;
  }
  return {pos: pos.toArray() as V3, target: target.toArray() as V3, fov, roll: base.roll};
};

// ─── Post-processing ──────────────────────────────────────────────────────────────────

const zoomBlurFrag = /* glsl */ `
uniform float strength;
uniform vec2 center;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (strength < 0.0005) { outputColor = inputColor; return; }
  vec2 d = (uv - center) * strength;
  vec4 acc = vec4(0.0);
  float tot = 0.0;
  for (int i = 0; i < 28; i++) {
    float t = float(i) / 27.0;
    float w = 1.0 - 0.65 * t;
    acc += texture2D(inputBuffer, uv - d * t) * w;
    tot += w;
  }
  outputColor = acc / tot;
}`;

/** Radial "zoom" motion blur, driven by camera speed during fly-throughs and impacts. */
class ZoomBlurEffect extends Effect {
  constructor() {
    super('ZoomBlur', zoomBlurFrag, {
      attributes: EffectAttribute.CONVOLUTION,
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['strength', new THREE.Uniform(0)],
        ['center', new THREE.Uniform(new THREE.Vector2(0.5, 1 - STAGE_Y))],
      ]),
    });
  }
}

/** Extra blur pulses on in-scene impacts (camera-shake moments). */
const impactBlur = (frame: number) => {
  const hits: [string, string][] = [
    ['hook', 'shock'],
    ['cpi', 'shake'],
  ];
  let b = 0;
  for (const [id, name] of hits) {
    const f = frame - (scene(id as never).from + beat(id as never, name));
    if (f >= 0 && f < 14) b = Math.max(b, Math.abs(wobble(f, 0, 2.2, 6)) * 0.16);
  }
  return b;
};

export const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const fx = transitionFx(frame);
  const zoom = useMemo(() => new ZoomBlurEffect(), []);
  (zoom.uniforms.get('strength') as THREE.Uniform).value = fx.blur * 0.42 + impactBlur(frame);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={zoom} dispose={null} />
      <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.9} luminanceSmoothing={0.22} radius={0.78} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.28} darkness={0.62} />
    </EffectComposer>
  );
};
