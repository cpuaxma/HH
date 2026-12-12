import React, {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, KernelSize, Pass, TiltShiftEffect} from 'postprocessing';
import {applyPose, blurSamples, cameraAt, clock} from './camera';
import {track} from '../design/motion';
import {FPS} from '../timeline';

/**
 * Renders the scene several times along the camera path inside one frame and
 * averages the results: real frame-blended motion blur on whip-pans and fast
 * pushes. Calm frames render once.
 */
class BlendedRenderPass extends Pass {
  private sampleRT: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private blendMat: THREE.ShaderMaterial;
  private cam: THREE.OrthographicCamera;
  private sceneRef: THREE.Scene;

  constructor(scene: THREE.Scene, camera: THREE.OrthographicCamera) {
    super('BlendedRenderPass', scene, camera);
    this.sceneRef = scene;
    this.cam = camera;
    this.needsSwap = false;
    this.sampleRT = new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, samples: 2, depthBuffer: true});
    this.blendMat = new THREE.ShaderMaterial({
      uniforms: {tMap: {value: null}, uWeight: {value: 1}},
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tMap; uniform float uWeight; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tMap, vUv) * uWeight; }',
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blendMat);
    quad.frustumCulled = false;
    this.quadScene.add(quad);
  }

  setSize(width: number, height: number) {
    this.sampleRT.setSize(width, height);
  }

  render(renderer: THREE.WebGLRenderer, inputBuffer: THREE.WebGLRenderTarget) {
    const t = clock.t;
    const samples = blurSamples(t);
    const target = this.renderToScreen ? null : inputBuffer;
    if (samples.length === 1) {
      applyPose(this.cam, cameraAt(samples[0]));
      renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(this.sceneRef, this.cam);
      return;
    }
    const prevColor = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    this.blendMat.uniforms.uWeight.value = 1 / samples.length;
    this.blendMat.uniforms.tMap.value = this.sampleRT.texture;
    samples.forEach((s, i) => {
      applyPose(this.cam, cameraAt(s));
      renderer.shadowMap.needsUpdate = i === 0;
      renderer.setRenderTarget(this.sampleRT);
      renderer.setClearColor(prevColor, prevAlpha);
      renderer.clear();
      renderer.render(this.sceneRef, this.cam);
      renderer.setRenderTarget(target);
      renderer.render(this.quadScene, this.quadCam);
    });
    renderer.setClearColor(prevColor, prevAlpha);
    // leave the camera on the frame's own pose
    applyPose(this.cam, cameraAt(t));
  }
}

/** Final grade: exposure, ACES tone map, warm lift, vignette and film grain. */
class FinishEffect extends Effect {
  constructor() {
    super(
      'FinishEffect',
      /* glsl */ `
uniform float uExposure;
uniform float uFrame;
uniform float uVignette;
uniform float uGrain;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 aces(vec3 x) {
  const float a = 2.51; const float b = 0.03; const float c = 2.43; const float d = 0.59; const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * uExposure;
  c = aces(c * 0.9);
  // subtle split tone: cool shadows, warm highlights
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += (vec3(-0.004, 0.0, 0.012)) * (1.0 - l) + vec3(0.012, 0.004, -0.01) * l;
  vec2 d = (uv - 0.5) * vec2(1.0, 0.82);
  float v = smoothstep(0.78, 0.18, length(d));
  c *= mix(1.0 - uVignette, 1.0, v);
  float n = hash12(uv * resolution + vec2(uFrame * 37.0, uFrame * 91.0)) - 0.5;
  c += n * uGrain * (0.6 + 0.4 * (1.0 - l));
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`,
      {
        blendFunction: BlendFunction.SET,
        uniforms: new Map<string, THREE.Uniform>([
          ['uExposure', new THREE.Uniform(1)],
          ['uFrame', new THREE.Uniform(0)],
          ['uVignette', new THREE.Uniform(0.42)],
          ['uGrain', new THREE.Uniform(0.011)],
        ]),
      },
    );
  }
}

export const PostFX: React.FC = () => {
  const {gl, scene, camera, size} = useThree();
  const {composer, tilt, finish} = useMemo(() => {
    const composer = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType, multisampling: 2});
    composer.addPass(new BlendedRenderPass(scene, camera as THREE.OrthographicCamera));
    const tilt = new TiltShiftEffect({focusArea: 0.36, feather: 0.32, offset: 0.06, rotation: 0, kernelSize: KernelSize.MEDIUM, resolutionScale: 0.5});
    const bloom = new BloomEffect({mipmapBlur: true, luminanceThreshold: 0.8, luminanceSmoothing: 0.22, intensity: 1.05, radius: 0.72});
    const finish = new FinishEffect();
    composer.addPass(new EffectPass(camera, tilt));
    composer.addPass(new EffectPass(camera, bloom, finish));
    return {composer, tilt, finish};
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  // Rendering only: all animation is driven by useCurrentFrame() elsewhere.
  useFrame(() => {
    const t = clock.t;
    tilt.focusArea = track('focus', t);
    tilt.feather = 0.3;
    (finish.uniforms.get('uExposure') as THREE.Uniform).value = track('exposure', t);
    (finish.uniforms.get('uFrame') as THREE.Uniform).value = Math.round(t * FPS) % 977;
    composer.render(1 / FPS);
  }, 1);

  return null;
};
