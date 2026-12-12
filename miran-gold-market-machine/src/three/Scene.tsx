import {Bloom, EffectComposer, SMAA, ToneMapping, Vignette} from '@react-three/postprocessing';
import {useThree} from '@react-three/fiber';
import {DepthOfFieldEffect, EffectPass, ToneMappingMode} from 'postprocessing';
import {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {PALETTE} from '../design/palette';
import {applyCamera, cameraAt} from '../machine/camera';
import {dimAt, ignition, slowmoAmount} from '../machine/state';
import {Dust, GoldFlow, Grids, Sparks} from './Atmosphere';
import {Balance} from './Balance';
import {Machine} from './Machine';
import {buildEnvironment} from './parts/materials';
import {useTime} from './useTime';

/** Drives the camera and the depth of field (with rack focus) from the timeline. */
const CameraRig: React.FC<{t: number; dof: DepthOfFieldEffect}> = ({t, dof}) => {
  const {camera} = useThree();
  const cam = cameraAt(t);
  useLayoutEffect(() => {
    applyCamera(camera as THREE.PerspectiveCamera, cam);
    dof.target!.set(...cam.focus);
    const dist = Math.hypot(cam.position[0] - cam.focus[0], cam.position[1] - cam.focus[1], cam.position[2] - cam.focus[2]);
    dof.cocMaterial.worldFocusRange = Math.max(0.6, dist * 0.42);
    dof.bokehScale = 2.6 * cam.dof * (1 + 0.6 * slowmoAmount(t));
  });
  return null;
};

export const Scene: React.FC = () => {
  const {t, at} = useTime();
  const {gl, scene, camera} = useThree();
  const env = useMemo(() => buildEnvironment(gl), [gl]);
  useLayoutEffect(() => {
    scene.environment = env;
    scene.background = new THREE.Color(PALETTE.bg);
    scene.fog = new THREE.FogExp2(PALETTE.bg, 0.018);
  }, [env, scene]);
  // reflections dim with the lights in the CTA silhouette
  scene.environmentIntensity = 1 - 0.75 * dimAt(t);
  const dof = useMemo(() => {
    const effect = new DepthOfFieldEffect(camera, {worldFocusRange: 3, bokehScale: 0, resolutionScale: 0.5});
    effect.target = new THREE.Vector3();
    return effect;
  }, [camera]);
  const dofPass = useMemo(() => new EffectPass(camera, dof), [camera, dof]);

  const dim = dimAt(t);
  const lit = 1 - 0.82 * dim;
  const ign = ignition(t);

  return (
    <>
      <CameraRig t={t} dof={dof} />
      <ambientLight color="#6f80c0" intensity={0.35 * lit + 0.05} />
      <hemisphereLight args={['#8fa8ff', '#140c08', 0.35 * lit]} />
      <directionalLight color="#fff0d8" intensity={2.3 * lit} position={[-6, 10, 8]} />
      <directionalLight color="#a9c0ff" intensity={0.7 * lit} position={[7, 2, 7]} />
      {/* rim lights stay on in the CTA so the machine reads as a silhouette */}
      <directionalLight color="#6fa8ff" intensity={3.2} position={[-8, 6, -10]} />
      <directionalLight color="#ffb36b" intensity={2.4 + 1.5 * ign} position={[8, 4, -10]} />
      <Grids />
      <Dust t={t} />
      <Machine t={t} at={at} />
      <Balance t={t} />
      <Sparks t={t} />
      <GoldFlow t={t} />
      <EffectComposer multisampling={0}>
        <primitive object={dofPass} />
        <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.12} intensity={0.95} radius={0.62} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <SMAA />
        <Vignette offset={0.28} darkness={0.62} />
      </EffectComposer>
    </>
  );
};
