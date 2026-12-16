// MASTER TIMELINE. apply(t) poses the entire world as a pure function of time t
// and returns post-processing parameters. Deterministic and scrubbable.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp, lerp, keys, ease, act, springStep, wobble, pop, rng, fbm1, impulses, SpringTrack, sstep, invLerp, noise1, smooth } from './lib/anim.js';
import { U } from './lib/materials.js';
import * as TX from './lib/textures.js';
import { makeSky, makeEnvironments, makeLights } from './world/env.js';
import { buildCity } from './world/city.js';
import { buildHuman, resetPose, walkPose, applyFace, mixFace, FACES, talkAmount } from './chars/human.js';
import { buildPepper, pepperFace } from './chars/pepper.js';
import { buildPigeon, posePigeon } from './chars/pigeon.js';
import { Billboards, InstancedProps, ballistic } from './fx/particles.js';
import { buildBadge, buildHeldSign, buildCashFan, coinGeometry, brickDebrisGeometry, buildEndCard } from './fx/props.js';

const B = CONFIG.beats;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SIDEWALK = 0.12;

// ---------------------------------------------------------------- CAMERA SHOTS
// Each: [start, end, fn(t, k) -> { pos, look, fov, focus(point or number), ap, roll }, whipOut?]
function shotList() {
  const S = [];
  // A: hook. black -> slam-in on Sal
  S.push({ t0: 0, t1: B.whip1, name: 'hook', fn: (t) => {
    const k = ease.outExpo(clamp((t - B.slam) / 0.32));
    const d = lerp(9.0, 0, k) + (t - B.slam) * 0.18 * -1;
    const push = (t - B.slam) * 0.12;
    return { pos: [lerp(1.2, 1.55, k) - push * 0.4, lerp(1.6, 0.95, k), 6.4 + Math.max(0, d) * 0.9 - push], look: [-1.15, 2.05, 0.7], fov: lerp(26, 50, k), focus: 'sal', ap: 8 };
  }, whipOut: 1 });
  // B: whip to street, pedestrians crossing foreground
  S.push({ t0: B.whip1, t1: 5.15, name: 'street', fn: (t) => {
    const k = (t - B.whip1) / (5.15 - B.whip1);
    return { pos: [lerp(3.5, 3.0, k), 1.3, lerp(5.6, 5.2, k)], look: [lerp(-1.0, -1.2, k), 1.45, 1.1], fov: 46, focus: 'sal', ap: 16 };
  }, whipIn: -1 });
  // C: snap push-in, pedestrian walks through Sal
  S.push({ t0: 5.15, t1: B.whip2, name: 'ghost', fn: (t) => {
    const k = ease.outExpo(clamp((t - 5.15) / 0.25));
    const drift = (t - 5.4) * 0.05;
    return { pos: [lerp(0.6, -0.15, k) - drift, lerp(1.5, 1.62, k), lerp(5.0, 2.5, k) - drift * 0.2], look: [-1.25, 1.45, 1.25], fov: lerp(40, 52, k), focus: 'sal', ap: 14 };
  }, whipOut: -1 });
  // D: tumbleweed + pigeon
  S.push({ t0: B.whip2, t1: B.counterCut, name: 'tumble', fn: (t) => {
    const push = ease.outExpo(clamp((t - 8.18) / 0.25)) * (1 - ease.inOutCubic(clamp((t - 8.75) / 0.25)));
    return { pos: [lerp(2.2, 0.2, push), lerp(0.55, 1.55, push), lerp(6.2, 3.5, push)], look: [lerp(-0.9, -1.25, push), lerp(1.45, 1.95, push), 1.1], fov: lerp(44, 30, push), focus: push > 0.5 ? 'salHead' : 'sal', ap: 10 };
  }, whipIn: 1 });
  // E: counter close-up -> rack focus to Sal
  S.push({ t0: B.counterCut, t1: B.helpCut, name: 'counter', fn: (t) => {
    const k = (t - B.counterCut) / (B.helpCut - B.counterCut);
    const rack = sstep(9.62, 9.85, t);
    return { pos: [lerp(3.35, 3.25, k), 1.72, lerp(3.0, 2.8, k)], look: [lerp(2.45, 2.2, rack), 1.72, 0.3], fov: 44, focus: rack > 0.5 ? 'salHead' : 'counter', focusMix: rack, ap: 16 };
  } });
  // F: Sal panics close-up
  S.push({ t0: B.helpCut, t1: B.wallBurst, name: 'help', fn: (t) => {
    const k = ease.outExpo(clamp((t - B.helpCut) / 0.18));
    return { pos: [lerp(2.6, 2.25, k), 1.72, lerp(3.2, 2.45, k)], look: [1.72, 1.78, 1.05], fov: lerp(40, 34, k), focus: 'salHead', ap: 18 };
  } });
  // G: wall burst, Pepper skids in (wide)
  S.push({ t0: B.wallBurst, t1: B.heroCut, name: 'burst', fn: (t) => {
    const k = (t - B.wallBurst) / (B.heroCut - B.wallBurst);
    return { pos: [lerp(2.4, 2.0, k), lerp(1.15, 1.0, k), lerp(7.6, 7.2, k)], look: [lerp(-2.6, -2.0, k), 1.3, 1.0], fov: 50, focus: 'pepper', ap: 8 };
  } });
  // H: low-angle hero on Pepper, snap, spotlight sweep starts
  S.push({ t0: B.heroCut, t1: B.sweepStart, name: 'hero', fn: (t) => {
    const k = (t - B.heroCut) / (B.sweepStart - B.heroCut);
    const snapPush = ease.outExpo(clamp((t - B.snap + 0.05) / 0.2)) * 0.35;
    return { pos: [lerp(-0.7, -0.95, k), lerp(0.32, 0.38, k), lerp(4.35, 4.05, k) - snapPush], look: [-1.62, 1.05, 2.3], fov: 40, focus: 'pepper', ap: 14, roll: -0.03 };
  }, whipOut: 0.7 });
  // I: spotlight sweep across the facade (wide)
  S.push({ t0: B.sweepStart, t1: B.flip, name: 'sweep', fn: (t) => {
    const k = ease.inOutSine((t - B.sweepStart) / (B.flip - B.sweepStart));
    return { pos: [lerp(1.8, 1.2, k), lerp(0.9, 1.1, k), lerp(8.6, 8.0, k)], look: [lerp(-3.5, -0.8, k), lerp(2.4, 2.6, k), 0.5], fov: 54, focus: 9, ap: 5 };
  }, whipIn: 0.7 });
  // J: color world reveal (wide hero push-in)
  S.push({ t0: B.flip, t1: B.headSnap, name: 'reveal', fn: (t) => {
    const k = ease.outCubic((t - B.flip) / (B.headSnap - B.flip));
    return { pos: [lerp(3.6, 3.1, k), lerp(1.25, 1.35, k), lerp(8.6, 7.8, k)], look: [-1.6, 2.3, 0.8], fov: 52, focus: 'pepper', ap: 7 };
  } });
  // K: crowd heads snap (close on crowd)
  S.push({ t0: B.headSnap, t1: B.stampede, name: 'heads', fn: (t) => {
    const k = ease.outExpo(clamp((t - B.headSnap) / 0.2));
    return { pos: [lerp(-0.7, -1.05, k), lerp(1.45, 1.5, k), lerp(1.05, 1.5, k)], look: [-4.1, 1.62, 3.55], fov: lerp(46, 38, k), focus: 'crowd', ap: 12 };
  } });
  // L: stampede, Sal flattened (low wide)
  S.push({ t0: B.stampede, t1: B.counterSpin, name: 'stampede', fn: (t) => {
    const k = (t - B.stampede) / (B.counterSpin - B.stampede);
    const ks = ease.inOutSine(clamp((t - B.squish + 0.25) / 0.35));
    return { pos: [lerp(3.9, 3.6, k), lerp(0.42, 0.55, k), lerp(2.9, 3.3, k)], look: [lerp(-2.2, 1.2, ks), lerp(1.05, 0.55, ks), lerp(1.6, 1.1, ks)], fov: lerp(48, 44, k), focus: ks > 0.5 ? 'salHead' : 'crowd', ap: 9 };
  } });
  // M: counter spins, coins rain, crowd at the door
  S.push({ t0: B.counterSpin, t1: 19.1, name: 'money', fn: (t) => {
    const k = (t - B.counterSpin) / (19.1 - B.counterSpin);
    const kc = ease.outExpo(clamp((t - B.kaching + 0.02) / 0.15)) * 0.25;
    return { pos: [lerp(3.5, 3.3, k) - kc * 0.3, 1.7, lerp(3.4, 3.0, k) - kc], look: [2.15, 1.65, 0.35], fov: 46, focus: 'counter', ap: 12 };
  } });
  // N: Pepper hero + badges slam
  S.push({ t0: 19.1, t1: 23.45, name: 'badges', fn: (t) => {
    const k = (t - 19.1) / (23.45 - 19.1);
    const a = lerp(-0.35, 0.15, ease.inOutSine(k));
    const R = 2.3;
    return { pos: [-1.62 + Math.sin(a) * R, lerp(0.35, 0.45, k), 2.3 + Math.cos(a) * R], look: [-1.62, 1.25, 2.3], fov: 46, focus: 'pepper', ap: 10, roll: 0.02 };
  } });
  // O: Sal pops out in sunglasses, pigeon returns, bell
  S.push({ t0: 23.45, t1: B.endCard, name: 'finale', fn: (t) => {
    const k = (t - 23.45) / (B.endCard - 23.45);
    const rack = sstep(24.75, 24.95, t) * (1 - sstep(25.55, 25.8, t));
    return { pos: [lerp(2.35, 2.05, k), lerp(1.5, 1.6, k), lerp(4.3, 3.9, k)], look: [lerp(0.75, 0.85, k), 1.6, 1.2], fov: 42, focus: rack > 0.5 ? 'pigeon' : 'salHead', ap: 13 };
  }, whipOut: 1 });
  // P: end card
  S.push({ t0: B.endCard, t1: 30.01, name: 'end', fn: (t) => {
    const k = ease.outCubic(clamp((t - B.endCard) / 1.6));
    return { pos: [0, lerp(0.45, 0.3, k), lerp(5.6, 4.5, k)], look: [0, 0.3, 0], fov: 42, focus: 4.5, ap: 4 };
  }, whipIn: -1 });
  return S;
}

// ---------------------------------------------------------------- PEDESTRIANS
const PED_DEFS = [
  { shirt: '#6f7378', pants: '#3e4146', hair: '#2a2420', hairStyle: 'short', height: 1.78, coatLen: 0.55, lane: 1.25, dir: -1, x0: 7.5, v: 1.35, eyes: 'heart', skin: '#c99a7c', special: true },
  { shirt: '#8a8d91', pants: '#4a4d52', hair: '#1a1512', hairStyle: 'long', height: 1.66, coatLen: 0.0, hood: null, lane: 3.35, dir: -1, x0: 6.2, v: 1.3, eyes: 'dollar', skin: '#e2b496', x1: -3.0, lane2: 3.0 },
  { shirt: '#5b5f64', pants: '#2f3236', hair: '#3a2d22', hairStyle: 'short', beanie: '#4c4f55', height: 1.82, coatLen: 0.0, lane: 2.55, dir: 1, x0: -1.0, v: 1.45, eyes: 'heart', skin: '#a3755a', x1: -4.3, lane2: 3.55 },
  { shirt: '#9a9da1', pants: '#55585d', hair: '#6a5a4a', hairStyle: 'long', height: 1.62, coatLen: 0.5, lane: 3.7, dir: 1, x0: -2.2, v: 1.25, eyes: 'heart', skin: '#f0c8a8', x1: -2.5, lane2: 3.9 },
  { shirt: '#75797e', pants: '#3a3d42', hair: '#141210', hairStyle: 'short', hood: '#75797e', height: 1.75, lane: 2.2, dir: -1, x0: 9.8, v: 1.4, eyes: 'dollar', skin: '#7d553e', x1: -5.1, lane2: 3.25 },
  { shirt: '#64686d', pants: '#45484d', hair: '#2b2520', hairStyle: 'short', height: 1.7, coatLen: 0.6, lane: 3.0, dir: -1, x0: 3.4, v: 1.32, eyes: 'heart', skin: '#d8a888', x1: -1.9, lane2: 3.7 },
  { shirt: '#878b90', pants: '#2c2f33', hair: '#4a3020', hairStyle: 'long', beanie: '#5d6066', height: 1.68, lane: 2.85, dir: 1, x0: -5.5, v: 1.38, eyes: 'dollar', skin: '#b8866a', x1: -3.7, lane2: 3.95 },
  { shirt: '#6a6e73', pants: '#505358', hair: '#1f1a16', hairStyle: 'short', height: 1.85, coatLen: 0.0, lane: 3.55, dir: 1, x0: -8.0, v: 1.5, eyes: 'heart', skin: '#c48c6c', x1: -5.7, lane2: 3.4 },
];

export class Story {
  constructor(renderer, scene, camera, q) {
    this.r = renderer; this.scene = scene; this.cam = camera; this.q = q;
    this.shots = shotList();
    this.build();
  }

  build() {
    const scene = this.scene;
    // environment
    this.env = makeEnvironments(this.r);
    this.sky = makeSky(); scene.add(this.sky);
    scene.fog = new THREE.FogExp2(new THREE.Color(CONFIG.colors.coldFog), 0.02);
    this.L = makeLights(scene, this.q);
    this.city = buildCity(scene);

    // ---------------- Sal
    this.sal = buildHuman({ height: 1.72, girth: 1.12, belly: 1.0, skin: '#d99c76', shirt: '#b3261c', pants: '#3a3f52', shoes: '#3b2416', hair: '#2b1d14', mustache: true, apron: true, hairStyle: 'sal', ghost: true, headScale: 1.12, seed: 1 });
    scene.add(this.sal.root);
    this.heldSign = buildHeldSign();
    this.sal.arms[1].hand.add(this.heldSign);
    this.heldSign.position.set(0.0, 0.32, 0.03);
    this.heldSign.rotation.set(0, 0, 0);
    this.cash = buildCashFan(); this.sal.arms[0].hand.add(this.cash); this.cash.position.set(0, -0.08, 0.04); this.cash.visible = false;
    // Sal's sunglasses
    {
      const g = new THREE.Group(); const fm = new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.04, metalness: 0.4, clearcoat: 1, iridescence: 0.8, iridescenceThicknessRange: [250, 650] });
      const HR = this.sal.HR;
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(HR * 0.17, HR * 0.12, 4, 16), fm); l.rotation.z = Math.PI / 2; l.scale.set(1.1, 1, 0.3); l.position.set(s * HR * 0.38, 0, 0); g.add(l); }
      const br = new THREE.Mesh(new THREE.BoxGeometry(HR * 0.3, HR * 0.04, HR * 0.04), fm); br.position.y = HR * 0.06; g.add(br);
      g.position.set(0, HR * 0.14, HR * 1.06); g.visible = false; this.sal.head.add(g); this.salShades = g;
    }
    this.sal.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    // ---------------- pedestrians
    this.peds = PED_DEFS.map((d, i) => {
      const h = buildHuman({ ...d, girth: 0.92, belly: 0.0, shoes: '#202224', phone: true, seed: i + 3, headScale: 1.0 });
      h.def = d;
      scene.add(h.root);
      // heart / dollar eyes
      const tex = d.eyes === 'heart' ? TX.heartSprite() : TX.dollarSprite();
      h.loveEyes = h.eyes.map((e) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(h.HR * 1.0, h.HR * 1.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(3, 3, 3), toneMapped: false }));
        m.position.set(0, 0, h.HR * 0.25); e.group.add(m); m.visible = false; return m;
      });
      h.root.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
      return h;
    });

    // ---------------- Pepper
    this.pep = buildPepper({});
    scene.add(this.pep.root);
    this.pep.root.traverse((o) => { if (o.isMesh) { o.layers.enable(1); if (!o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } } });

    // ---------------- pigeon
    this.pig = buildPigeon(); scene.add(this.pig.root);
    this.pig.root.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; } });

    // ---------------- volumetric spotlight cone
    {
      const geo = new THREE.CylinderGeometry(0.04, 1, 1, 64, 24, true);
      geo.translate(0, -0.5, 0); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { uColor: { value: new THREE.Color(CONFIG.colors.spotlight) }, uI: { value: 0 }, uTime: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying float vL; varying vec3 vP;
          void main(){ vL = position.z; vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vL; varying vec3 vP;
          float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
          float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
          void main(){
            float rim = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
            float fall = pow(1.0 - vL, 1.2) * smoothstep(0.0, 0.04, vL);
            float dust = 0.65 + 0.35 * n3(vP * vec3(6.0, 6.0, 2.0) + vec3(0.0, uTime * 0.3, -uTime * 0.6));
            gl_FragColor = vec4(uColor * uI * rim * fall * dust * 0.55, 1.0);
          }`,
      });
      this.beam = new THREE.Mesh(geo, mat); this.beam.frustumCulled = false; this.beam.renderOrder = 6;
      scene.add(this.beam);
      // spotlight housing
      const house = new THREE.Group();
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.7, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#1a1a1a', metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
      can.rotation.x = Math.PI / 2; house.add(can);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.1, 0.05) }));
      lens.position.z = 0.36; house.add(lens); this.spotLens = lens;
      scene.add(house); this.spotHouse = house;
    }

    // ---------------- particles & debris
    this.dust = new Billboards(220, TX.dustSprite(2), { additive: false });
    scene.add(this.dust.mesh);
    this.sparks = new Billboards(120, TX.radialSprite([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,200,120,0.9)'], [1, 'rgba(255,90,20,0)']]), { additive: true, fog: false });
    scene.add(this.sparks.mesh);
    this.motes = new Billboards(140, TX.radialSprite([[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']], 32), { additive: true, fog: false });
    scene.add(this.motes.mesh);
    this.stars = new Billboards(40, TX.starSprite(), { additive: true, fog: false, renderOrder: 9 });
    scene.add(this.stars.mesh);
    this.flames = new Billboards(260, TX.flameSprite(), { additive: true, fog: false, renderOrder: 8 });
    scene.add(this.flames.mesh);
    const brickM = this.city.mats.leftBrick.clone(); brickM.map = brickM.map.clone(); brickM.map.repeat.set(1, 1); brickM.map.needsUpdate = true;
    this.bricks = new InstancedProps(brickDebrisGeometry(), brickM, 90);
    scene.add(this.bricks.mesh);
    this.coins = new InstancedProps(coinGeometry(), new THREE.MeshPhysicalMaterial({ color: '#f2c14e', metalness: 1, roughness: 0.18, clearcoat: 0.6 }), 110);
    scene.add(this.coins.mesh);
    this.sweat = new InstancedProps(new THREE.SphereGeometry(0.009, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.02, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1, envMapIntensity: 2 }), 40, { shadow: false });
    scene.add(this.sweat.mesh);

    // ---------------- badges (attached to camera)
    const accents = ['#d8261a', '#ff2b6a', '#ff8a12'];
    this.badges = CONFIG.badges.map((b, i) => { const g = buildBadge(b.icon, b.label, accents[i]); this.cam.add(g); g.visible = false; return g; });
    this.badgeLight = new THREE.PointLight(0xfff0e0, 0, 6, 1.2); this.cam.add(this.badgeLight); this.badgeLight.position.set(0.8, 1.0, 0.5);
    scene.add(this.cam);

    // ---------------- end card
    this.end = buildEndCard();
    this.end.group.position.set(0, -60, 0);
    this.end.logoCenter = V(0.05, 0.55, 0);
    this.end.group.visible = false;
    scene.add(this.end.group);

    // ---------------- secondary motion (precomputed springs)
    this.springs = {
      pepStem: new SpringTrack((t) => [this.pepperAccel(t, 'x'), this.pepperAccel(t, 'z')], { dims: 2, stiffness: 260, damping: 9 }),
      apron: new SpringTrack((t) => [this.salAccel(t)], { dims: 1, stiffness: 140, damping: 7 }),
    };
    // blink schedule
    const r = rng(77); this.blinks = []; for (let t = 0.8; t < 30; t += 1.6 + r() * 2.2) this.blinks.push(t);
  }

  // ---------------------------------------------------------- CHARACTER PATH FUNCTIONS (pure)
  salPos(t) {
    if (t < B.counterCut) return [-1.3, SIDEWALK, 1.25];
    if (t < 23.45) return [1.72, SIDEWALK, 1.05];
    return [0.85, SIDEWALK, 1.55];
  }
  salAccel(t) {
    // drives apron sway: arm waving & panic produce body sway
    return Math.sin(t * 7.0) * (t < 3 ? 0.25 : 0.1) + (t > 10.25 && t < 11 ? Math.sin(t * 40) * 0.5 : 0) + (t > 23.45 && t < 23.9 ? 1 : 0);
  }
  pepperState(t) {
    // returns { x, z, yaw, speed, lean, squash, hop }
    const st = { x: -4.85, z: -0.7, yaw: 0, speed: 0, lean: 0, squash: 1, hop: 0, boardYaw: 0, visible: t >= B.wallBurst };
    if (t < B.wallBurst) return st;
    const t0 = B.wallBurst + 0.06, t1 = B.skidStop;
    if (t < t1) {
      const k = clamp((t - t0) / (t1 - t0));
      const e = ease.outCubic(k);
      // path: out of the hole toward the camera, then skid sideways to stop
      const p0 = V(-4.85, 0, -0.7), p1 = V(-3.6, 0, 2.6), p2 = V(-1.62, 0, 2.3);
      const a = p0.clone().lerp(p1, e), b = p1.clone().lerp(p2, e); const p = a.lerp(b, e);
      st.x = p.x; st.z = p.z;
      st.yaw = lerp(0.2, 1.75, ease.inOutCubic(clamp((k - 0.25) / 0.6)));
      st.speed = (1 - k) * 7;
      st.lean = -0.35 * Math.sin(Math.PI * clamp((k - 0.3) / 0.7));
      st.hop = k < 0.25 ? Math.sin(k / 0.25 * Math.PI) * 0.25 : 0;
      st.boardYaw = 0;
      return st;
    }
    st.x = -1.62; st.z = 2.3; st.speed = 0;
    // after stop: face camera (hero), squash on stop
    st.yaw = lerp(1.75, 0.2, ease.outBack(clamp((t - t1) / 0.35)));
    st.squash = 1 - wobble(t, t1, 0.16, 3.2, 5);
    st.lean = wobble(t, t1, 0.25, 2.2, 4) * -1;
    // ollie on snap? small hop when flip happens
    st.hop = Math.max(0, Math.sin(clamp((t - (B.flip - 0.05)) / 0.45) * Math.PI)) * 0.35 * (t > B.flip - 0.05 && t < B.flip + 0.4 ? 1 : 0);
    if (t > 15.72 && t < 16.3) st.hop = Math.sin((t - 15.72) / 0.58 * Math.PI) * 0.55;
    if (t > 19.1 && t < 23.45) { st.yaw = 0.0 + Math.sin(t * 1.3) * 0.05; }
    if (t >= 23.45) { // skates past in background
      const k = clamp((t - 24.6) / 2.2);
      st.x = lerp(-1.62, 6.5, ease.inCubic(k)); st.z = lerp(2.3, 3.4, k); st.yaw = lerp(0.2, Math.PI / 2, clamp(k * 4)); st.speed = k > 0 ? 4 * k + 1 : 0;
    }
    return st;
  }
  pepperAccel(t, axis) {
    const h = 1 / 60;
    const p = (tt) => { const s = this.pepperState(tt); return axis === 'x' ? s.x * Math.cos(s.yaw) - s.z * Math.sin(s.yaw) + s.lean * 0.3 : s.squash + s.hop; };
    return clamp((p(t + h) - 2 * p(t) + p(t - h)) / (h * h) * 0.004, -0.8, 0.8);
  }
  pedPos(i, t) {
    const d = PED_DEFS[i];
    if (d.special) {
      // walks through Sal around B.passThrough
      return { x: -1.3 - 1.35 * (t - (B.passThrough + 0.12)), z: 1.25, yaw: -Math.PI / 2, walk: true };
    }
    if (t < 9) return { x: d.x0 + d.dir * d.v * (t - 3), z: d.lane, yaw: d.dir > 0 ? Math.PI / 2 : -Math.PI / 2, walk: true };
    return { x: d.x1 + d.dir * d.v * (t - 15), z: d.lane2, yaw: d.dir > 0 ? Math.PI / 2 : -Math.PI / 2, walk: true };
  }

  // ---------------------------------------------------------- APPLY
  apply(t, center = true) {
    const P = this.basePost(t);
    this.applyWorld(t, P, center);
    this.applyCamera(t, P);
    return P;
  }

  shotAt(t) {
    for (const s of this.shots) if (t >= s.t0 && t < s.t1) return s;
    return this.shots[this.shots.length - 1];
  }

  basePost(t) {
    const W = this.warm(t);
    const cold = { exposure: 0.95, sat: 0.32 + 0.4 * smooth(clamp((t - B.sweepStart) / (B.flip - B.sweepStart))), contrast: 0.88, lift: V(0.035, 0.04, 0.05), gamma: V(1.02, 1.02, 1.05), gain: V(0.93, 0.97, 1.03), shadowTint: V(0.0, 0.005, 0.015), highTint: V(-0.01, 0.0, 0.01), bloom: 0.2, vignette: 0.35 };
    const warm = { exposure: 0.82, sat: 1.28, contrast: 1.12, lift: V(0.0, 0.0, 0.01), gamma: V(1.0, 1.0, 0.97), gain: V(1.05, 1.0, 0.9), shadowTint: V(-0.012, 0.004, 0.02), highTint: V(0.025, 0.01, -0.02), bloom: 0.36, vignette: 0.42 };
    const m = (a, b) => (typeof a === 'number' ? lerp(a, b, W) : a.clone().lerp(b, W));
    const P = {};
    for (const k of Object.keys(cold)) P[k] = m(cold[k], warm[k]);
    P.flash = 0; P.flashColor = new THREE.Color(1, 0.96, 0.9);
    P.grain = 0.04; P.flares = []; P.whip = null; P.black = 0; P.ca = 0.014;
    P.bloomThreshold = lerp(1.2, 1.0, W); P.heroSat = W ? 1.28 : 1.15; P.bloomRadius = 0.55;
    P.seed = Math.round(t * 30);
    P.aoAmount = 0.85;
    // flashes
    const flash = (t0, dur, amt, col) => { if (t >= t0 && t < t0 + dur) { const k = 1 - (t - t0) / dur; if (amt * k * k > P.flash) { P.flash = amt * k * k; if (col) P.flashColor = new THREE.Color(col); } } };
    flash(B.slam, 0.16, 0.55);
    flash(B.counterCut, 0.12, 0.35);
    flash(B.wallBurst, 0.22, 0.75, '#ffd2a0');
    flash(B.flip - 0.04, 0.42, 1.0, '#fff2e0');
    flash(B.badge1, 0.1, 0.3, '#fff0d0'); flash(B.badge2, 0.1, 0.3, '#fff0d0'); flash(B.badge3, 0.1, 0.3, '#fff0d0');
    flash(B.salPop, 0.1, 0.25);
    flash(B.endCard, 0.18, 0.4, '#ffb070');
    flash(B.logoForm, 0.3, 0.45, '#ffe6c8');
    if (t < B.slam) P.black = 1;
    return P;
  }

  warm(t) { return t < B.flip - 0.02 ? 0 : 1; }

  // ---------------------------------------------------------- WORLD
  applyWorld(t, P, center) {
    const W = this.warm(t);
    const L = this.L, C = this.city;
    const isEnd = t >= B.endCard;
    U.time.value = t;
    // ---- environment & lights
    this.scene.environment = isEnd ? this.env.studio : (W > 0.5 ? this.env.warm : this.env.cold);
    this.scene.environmentIntensity = isEnd ? 1.0 : lerp(0.8, 1.0, W);
    this.sky.material.uniforms.uWarm.value = W;
    this.sky.visible = !isEnd;
    this.scene.fog.color.set(W > 0.5 ? CONFIG.colors.warmFog : CONFIG.colors.coldFog);
    this.scene.fog.density = isEnd ? 0 : lerp(0.02, 0.0065, W);
    L.hemi.color.set(W ? '#ffc6a0' : '#c4ccd6'); L.hemi.groundColor.set(W ? '#4a2312' : '#3c3c3c');
    L.hemi.intensity = isEnd ? 0.15 : lerp(1.5, 0.55, W);
    L.sun.color.set(W ? '#ffb46a' : '#dfe6ee');
    L.sun.intensity = isEnd ? 0 : lerp(1.15, 3.3, W);
    const sunOff = W ? V(-22, 8.5, 16) : V(5, 22, 12);
    L.sun.target.position.set(-1, 0, 2); L.sun.position.copy(L.sun.target.position).add(sunOff);
    L.sun.shadow.radius = W ? 3 : 9;
    this.sky.material.uniforms.uSunDir.value.copy(sunOff).normalize();
    // neon flicker on after flip
    const neon = t < B.neonOn ? 0 : this.flicker(t, B.neonOn, 0.5);
    C.neonMat.color.setScalar(lerp(0.035, 7.5, neon));
    C.openMat.color.setScalar(lerp(0.03, 6.0, this.flicker(t, B.neonOn + 0.15, 0.45) * (t > B.neonOn + 0.15 ? 1 : 0)));
    C.bladeMat.color.setScalar(lerp(0.03, 5.0, t > B.neonOn + 0.25 ? this.flicker(t, B.neonOn + 0.25, 0.4) : 0));
    L.neon.intensity = neon * 9;
    L.interior.intensity = W ? 3 : 0.6;
    for (const b of C.pendants) b.material.color.setRGB(1, 0.8, 0.53).multiplyScalar(W ? 8 : 0.4);
    L.lamps.forEach((l) => (l.intensity = W ? 4 : 0));
    C.lampBulbs.forEach((b) => b.material.color.setRGB(1, 0.75, 0.45).multiplyScalar(W ? 14 : 0.35));
    const billOn = t > B.flip + 0.35 ? this.flicker(t, B.flip + 0.35, 0.35) : 0;
    C.billboard.mat.map = billOn > 0.5 ? C.billboard.on : C.billboard.off;
    C.billboard.mat.emissiveIntensity = billOn * 2.2;
    C.cityMats.forEach((m) => (m.emissiveIntensity = W ? 2.6 : 0.12));
    for (let i = 0; i < C.bokehBase.length; i++) {
      const c = C.bokehBase[i];
      const tw = 0.8 + 0.2 * Math.sin(t * 3 + i);
      this._c = this._c || new THREE.Color();
      this._c.copy(c).multiplyScalar(W ? 9 * tw : 0.25);
      if (!W) this._c.setRGB(0.25, 0.25, 0.26);
      C.bokeh.setColorAt(i, this._c);
    }
    C.bokeh.instanceColor.needsUpdate = true;
    C.leafMat.color.set(W ? '#5b8a32' : '#4f5a48');
    U.wet.value = W ? 1.0 : 0.75; U.reflStrength.value = W ? 1.0 : 0.55;
    C.glassReflMat.envMapIntensity = W ? 2.4 : 1.4;
    C.counter.screen.material.emissiveIntensity = W ? 2.2 : 1.1;
    L.hole.intensity = 0;
    L.rim.intensity = 0; L.key.intensity = 0;

    // ---- wall burst
    const burst = t >= B.wallBurst;
    C.wallIntact.visible = !burst; C.wallBroken.visible = burst; C.cavity.visible = burst;
    if (burst && t < B.flip) L.hole.intensity = 18 * Math.exp(-(t - B.wallBurst) * 1.5) + 2;
    // ---- counter display
    if (center) {
      let txt = String(CONFIG.counter.start), glitch = 0, lit = 0;
      if (t >= B.counterGlitch - 0.05 && t < B.counterSpin) {
        const g = t - B.counterGlitch;
        glitch = g < 0.35 ? 1 - g / 0.35 : 0;
        txt = g < 0.12 ? (Math.floor(t * 40) % 2 ? '0' : '-1') : String(CONFIG.counter.glitch);
        if (g < 0) txt = '0';
      }
      if (t >= B.counterSpin) {
        const k = clamp((t - B.counterSpin) / (B.kaching - 0.06 - B.counterSpin));
        const v = Math.round(lerp(CONFIG.counter.glitch, CONFIG.counter.final, ease.inOutCubic(k)));
        txt = v.toLocaleString('en-US'); lit = 1;
        glitch = k < 1 ? 0.15 * Math.sin(t * 50) ** 2 : 0;
      }
      C.counter.panel.draw(txt, glitch, lit, Math.floor(t * 30));
    }
    // ---- door bell
    C.bell.rotation.z = wobble(t, B.bell, 0.6, 5, 3) + wobble(t, 16.3, 0.4, 5, 3);
    C.valance.rotation.x = Math.sin(t * 1.7) * 0.03 + wobble(t, B.flip, 0.15, 3, 3);

    // ---- tumbleweed
    {
      const tw = C.tumbleweed;
      const k = (t - B.tumbleweed) / 1.7;
      tw.visible = k > 0 && k < 1;
      if (tw.visible) {
        const x = lerp(5.5, -5.5, k);
        const bounce = Math.abs(Math.sin(k * Math.PI * 3.2)) * 0.45 * (1 - k * 0.4);
        tw.position.set(x, 0.36 + bounce, 3.15 + Math.sin(k * 5) * 0.15);
        tw.rotation.set(k * 9, 0.4, k * 14);
      }
    }

    this.applySal(t, P);
    this.applyPeds(t, P);
    this.applyPepper(t, P);
    this.applyPigeon(t, P);
    this.applySpot(t, P, W);
    this.applyParticles(t, P);
    this.applyBadges(t, P);
    this.applyEnd(t, P);
    // scene visibility in end card
    const showWorld = !isEnd;
    C.group.visible = showWorld; this.sal.root.visible = showWorld && this.sal.root.visible; this.pig.root.visible = showWorld && this.pig.root.visible;
    this.pep.root.visible = showWorld && this.pep.root.visible;
    this.peds.forEach((p) => (p.root.visible = showWorld && p.root.visible));
    this.beam.visible = showWorld && this.beam.visible; this.spotHouse.visible = showWorld;
    L.sun.castShadow = showWorld;
  }

  flicker(t, t0, dur) {
    if (t < t0) return 0;
    const k = (t - t0) / dur;
    if (k >= 1) return 1;
    const pattern = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1];
    return pattern[Math.floor(k * pattern.length)] * (0.6 + 0.4 * k);
  }

  // ---------------------------------------------------------- SAL
  applySal(t, P) {
    const R = this.sal;
    resetPose(R);
    const [x, y, z] = this.salPos(t);
    R.root.position.set(x, y, z);
    R.root.visible = true;
    let face = FACES.hopeful;
    let yaw = 0.25;
    const talkSegs = CONFIG.subtitles.filter((s) => s.speaker === 'sal');
    let talk = 0; for (const s of talkSegs) talk = Math.max(talk, talkAmount(t, s.start + 0.05, s.end - 0.15, s.text.length > 18 ? 8 : 6));
    const armL = R.arms[1], armR = R.arms[0]; // armL holds the sign (+x side)
    this.heldSign.visible = t < 17;
    this.cash.visible = false; this.salShades.visible = false;
    R.root.scale.set(1, 1, 1);
    const blinkT = this.blinks;
    let look = { x: 0, y: 0 };
    if (t < B.passThrough) {
      // hopeful waving
      face = mixFace(FACES.hopeful, FACES.happy, 0.3 + 0.3 * Math.sin(t * 2));
      yaw = t < B.whip1 ? 0.12 : 0.45 + Math.sin(t * 1.3) * 0.15;
      armL.sh.rotation.z = 2.55 + Math.sin(t * 6.5) * 0.12; armL.el.rotation.x = -0.3 + Math.sin(t * 6.5 + 0.5) * 0.15;
      armR.sh.rotation.z = -0.5 - Math.max(0, Math.sin(t * 9)) * 0.9; armR.sh.rotation.x = -0.4; armR.el.rotation.x = -1.2 - Math.sin(t * 9) * 0.4;
      R.spine.rotation.z = Math.sin(t * 6.5) * 0.04;
      R.hips.position.y += Math.abs(Math.sin(t * 6.5)) * 0.015 + act(t, B.slam + 0.05, 0.2, 0, 0.0, 0, 0) ;
      look = { x: t > B.whip1 ? 0.5 : 0, y: 0 };
      // hop of joy at slam
      R.hips.position.y += Math.max(0, Math.sin(clamp((t - 0.55) / 0.35) * Math.PI)) * 0.06;
    } else if (t < B.whip2) {
      // ghost: shocked, looks at hands
      const k = sstep(5.45, 5.8, t);
      face = mixFace(FACES.hopeful, FACES.shocked, sstep(5.3, 5.45, t));
      face = mixFace(face, mixFace(FACES.shocked, FACES.deflated, 0.3), sstep(6.2, 6.8, t));
      yaw = lerp(0.45, 0.35, k);
      armL.sh.rotation.z = lerp(2.4, 0.5, k); armL.sh.rotation.x = lerp(0, -0.9, k); armL.el.rotation.x = lerp(-0.3, -1.4, k);
      armR.sh.rotation.z = lerp(-0.5, -0.4, k); armR.sh.rotation.x = lerp(-0.4, -0.9, k); armR.el.rotation.x = lerp(-1.2, -1.5, k);
      R.neck.rotation.x = lerp(0, 0.35, k) - sstep(6.3, 6.6, t) * 0.3;
      look = { x: 0, y: lerp(0, -0.9, k) + sstep(6.3, 6.6, t) * 0.9 };
      R.spine.rotation.x = -wobble(t, B.passThrough, 0.12, 3, 5);
    } else if (t < B.counterCut) {
      // deflated, pigeon on head
      face = FACES.deflated;
      yaw = 0.3;
      R.spine.rotation.x = 0.18; R.neck.rotation.x = 0.1;
      armL.sh.rotation.z = 0.35; armL.el.rotation.x = -0.2; armL.sh.rotation.x = -0.15;
      armR.sh.rotation.z = -0.15;
      R.hips.position.y -= 0.02;
      if (t > B.pigeonLand && t < B.pigeonFly + 0.2) { face = mixFace(FACES.deflated, { ...FACES.deflated, lookY: 1 }, 1); look = { x: 0.1, y: 0.95 }; }
      R.head.position.y = 0.17 * R.S + -wobble(t, B.pigeonLand, 0.015, 4, 6) * -1;
    } else if (t < B.helpCut) {
      // looks at counter then shocked
      const g = sstep(B.counterGlitch, B.counterGlitch + 0.15, t);
      face = mixFace(FACES.hopeful, FACES.shocked, g);
      yaw = lerp(0.9, 0.55, sstep(9.6, 9.8, t));
      R.neck.rotation.y = lerp(0.5, 0, sstep(9.6, 9.8, t));
      look = { x: lerp(0.6, 0, sstep(9.6, 9.8, t)), y: 0 };
      armL.sh.rotation.z = 0.45; armL.el.rotation.x = -0.4;
      armR.sh.rotation.z = lerp(-0.2, -1.2, g); armR.el.rotation.x = lerp(-0.2, -2.0, g); armR.sh.rotation.x = -0.6 * g;
      R.spine.rotation.x = -0.1 * g;
    } else if (t < B.wallBurst + 0.1) {
      // HELP!!! panic: flailing, trembling
      face = FACES.panicked;
      yaw = 0.55;
      const sh = Math.sin(t * 55) * 0.02;
      R.hips.position.x = sh; R.head.rotation.z = Math.sin(t * 47) * 0.05;
      armL.sh.rotation.z = 2.7 + Math.sin(t * 17) * 0.35; armL.el.rotation.x = -0.4 + Math.sin(t * 19) * 0.3;
      armR.sh.rotation.z = -2.6 - Math.sin(t * 15) * 0.35; armR.el.rotation.x = -0.5 + Math.sin(t * 21) * 0.3;
      look = { x: 0, y: 0.3 };
      R.hips.position.y += Math.abs(Math.sin(t * 14)) * 0.03;
    } else if (t < B.flip) {
      // shocked at wall burst, then curious
      face = mixFace(FACES.shocked, FACES.hopeful, sstep(12.4, 13.0, t));
      yaw = lerp(0.55, -0.7, ease.outBack(clamp((t - B.wallBurst - 0.05) / 0.3)));
      R.spine.rotation.x = -wobble(t, B.wallBurst + 0.05, 0.2, 2.5, 4);
      armL.sh.rotation.z = lerp(2.0, 0.4, sstep(11.6, 12.4, t)); armL.el.rotation.x = -0.6;
      armR.sh.rotation.z = lerp(-2.0, -0.3, sstep(11.6, 12.4, t)); armR.el.rotation.x = -0.6;
      look = { x: -0.4, y: 0 };
    } else if (t < B.squish) {
      // amazed by the color, then sees the stampede coming
      const k = sstep(15.55, 15.75, t);
      face = mixFace(FACES.happy, FACES.panicked, k);
      yaw = lerp(-0.3, -0.9, k);
      armL.sh.rotation.z = lerp(1.0, 2.6, k); armR.sh.rotation.z = lerp(-1.0, -2.6, k);
      armL.el.rotation.x = -0.5; armR.el.rotation.x = -0.5;
      look = { x: lerp(0, -0.6, k), y: 0.2 };
    } else if (t < 23.45) {
      // flattened pancake
      face = FACES.flat;
      yaw = -0.3;
      const k = springStep(t, B.squish, 1, 0, 6, 0.3);
      const flat = lerp(0.1, 1, clamp(k));
      R.root.scale.set(lerp(1.7, 1, clamp(k)), Math.max(0.06, flat), lerp(1.7, 1, clamp(k)));
      armL.sh.rotation.z = 1.4; armR.sh.rotation.z = -1.4;
      R.root.position.y = SIDEWALK + 0.005;
      look = { x: Math.sin(t * 6) * 0.6, y: Math.cos(t * 6) * 0.4 };
    } else {
      // pops out: smug, sunglasses, cash fan, wink
      const pp = pop(t, B.salPop, 0.38, 2.2);
      R.root.position.y = SIDEWALK + lerp(-1.9, 0, pp);
      R.root.scale.set(lerp(0.85, 1, pp), lerp(1.25, 1, pp), lerp(0.85, 1, pp));
      face = FACES.smug;
      yaw = 0.62;
      this.salShades.visible = true; this.cash.visible = true;
      // glasses slide down for the wink
      const lower = sstep(23.95, 24.08, t) * (1 - sstep(24.5, 24.65, t));
      this.salShades.position.y = R.HR * (0.14 - 0.17 * lower);
      this.salShades.rotation.x = 0.25 * lower;
      const wink = sstep(24.12, 24.18, t) * (1 - sstep(24.32, 24.42, t));
      face = { ...face, winkR: wink, smile: face.smile + wink * 0.6 };
      armR.sh.rotation.z = -0.9; armR.sh.rotation.x = -1.0; armR.el.rotation.x = -1.4 + Math.sin(t * 12) * 0.15; // fanning cash
      armR.wr.rotation.z = Math.sin(t * 12) * 0.35;
      armL.sh.rotation.z = lerp(0.5, 0.3, lower); armL.sh.rotation.x = -1.6 * lower; armL.el.rotation.x = -2.1 * lower - 0.3;
      look = { x: lerp(0.2, -0.3, sstep(24.6, 25.0, t)) * (1 - sstep(25.5, 25.8, t)), y: 0 };
      R.spine.rotation.z = Math.sin(t * 3) * 0.03;
      this.heldSign.visible = false;
    }
    R.root.rotation.y = yaw;
    face = { ...face, talk, lookX: look.x, lookY: look.y };
    applyFace(R, face, t, blinkT);
    // ghost
    const ghost = t >= B.passThrough && t < B.ghostEnd ? Math.min(1, (t - B.passThrough) / 0.12) * (1 - sstep(B.ghostEnd - 0.35, B.ghostEnd, t)) : 0;
    const gFl = ghost > 0 ? ghost * (0.85 + 0.15 * Math.sin(t * 40)) : 0;
    U.ghost.value = gFl;
    for (const m of R.mats) { const tr = gFl > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = !tr || gFl < 0.5; }
    // apron secondary motion
    if (R.apronSkirt) R.apronSkirt.rotation.x = this.springs.apron.at(t) * 0.25;
    if (R.mustache) R.mustache.rotation.x = Math.sin(t * 20) * 0.02 * talk;
    // sign held up with left hand
    this.heldSign.rotation.z = -armL.sh.rotation.z + 0.0;
    this.heldSign.rotation.y = 0;
  }

  // ---------------------------------------------------------- PEDESTRIANS
  applyPeds(t, P) {
    const W = this.warm(t);
    const door = V(1.0, SIDEWALK, 0.6);
    this.peds.forEach((h, i) => {
      resetPose(h);
      const d = h.def;
      let { x, z, yaw } = this.pedPos(i, t);
      let phase = (t * d.v / (0.62 * h.S)) * Math.PI + i * 1.7;
      let walkAmt = 1, run = 0;
      let headYaw = 0, headPitch = 0.42; // looking down at phone
      let phoneUp = 1;
      let face = FACES.phone;
      const visibleWin = true;
      // stop + head snap toward shop
      if (t >= B.headSnap - 0.02 && !d.special) {
        const tStop = B.headSnap;
        const p0 = this.pedPos(i, tStop);
        x = p0.x + d.dir * d.v * Math.min(t - tStop, 0.15) * 0.5; z = p0.z;
        walkAmt = 1 - sstep(tStop, tStop + 0.15, t);
        headYaw = -springStep(t, tStop, 0, 1, 5, 0.35) * (d.dir > 0 ? -1.2 : 1.2) * 0 ;
        // turn whole head toward the shop (-z): facing direction is +/-x so shop is at local +-x
        const turn = springStep(t, tStop + i * 0.012, 0, 1, 6, 0.3);
        headYaw = turn * (d.dir > 0 ? 1.25 : -1.25);
        headPitch = lerp(0.42, -0.1, turn);
        face = mixFace(FACES.phone, FACES.happy, turn);
        phoneUp = 1 - turn * 0.3;
        if (t >= B.stampede) {
          // stampede to the door: run cycle
          const ts = B.stampede + (i % 4) * 0.05;
          const k = clamp((t - ts) / 1.15);
          const kk = ease.inOutQuad(k);
          const slot = V(door.x + ((i % 4) - 1.5) * 0.45, SIDEWALK, door.z + 0.55 + Math.floor(i / 4) * 0.6);
          const pk = this.pedPos(i, tStop);
          x = lerp(pk.x, slot.x, kk); z = lerp(pk.z, slot.z, kk);
          const dx = slot.x - pk.x, dz = slot.z - pk.z;
          yaw = Math.atan2(dx, dz);
          if (k >= 1) yaw = Math.PI + Math.sin(t * 7 + i) * 0.25; // face the shop
          run = k < 1 ? 1 : 0; walkAmt = k < 1 ? 1 : 0.0;
          phase = t * 13 + i;
          headYaw = 0; headPitch = -0.15;
          face = FACES.happy;
          if (k >= 1) {
            // jostle at the door, arms up with phones
            h.hips.position.y = h.legLen + Math.abs(Math.sin(t * 9 + i)) * 0.05;
            h.arms[0].sh.rotation.z = -2.4 - Math.sin(t * 10 + i) * 0.3; h.arms[0].el.rotation.x = -0.4;
            h.arms[1].sh.rotation.z = 2.3 + Math.sin(t * 11 + i) * 0.3;
          }
        }
        if (t >= 19.1) {
          // queue in the background behind Pepper (happy, bouncing)
          const qx = 0.6 - i * 0.55, qz = 0.75 + (i % 2) * 0.25;
          x = qx; z = qz; yaw = Math.PI * 0.5 + 0.3; walkAmt = 0; run = 0;
          h.hips.position.y = h.legLen + Math.abs(Math.sin(t * 6 + i)) * 0.035;
          face = FACES.happy; headPitch = 0;
        }
      }
      h.root.position.set(x, SIDEWALK, z);
      h.root.rotation.y = yaw;
      if (walkAmt > 0 || run > 0) walkPose(h, phase, Math.max(walkAmt, run), run);
      // phone arm: right arm (index 0) raised in front of face
      if (run === 0 && !(t >= B.stampede && t < 19.1 && !d.special)) {
        const a = h.arms[0];
        a.sh.rotation.x = -0.75 * phoneUp - 0.1; a.sh.rotation.z = -0.08; a.el.rotation.x = -1.45 * phoneUp; a.wr.rotation.x = 0.2;
      }
      h.head.rotation.x = headPitch; h.neck.rotation.y = headYaw;
      const talkC = talkAmount(t, 17.15, 18.6, 7 + i * 0.6);
      face = { ...face, talk: t >= 17 && t < 19 ? talkC : 0, lookY: headPitch > 0.2 ? -0.7 : 0 };
      applyFace(h, face, t + i * 0.37, this.blinks);
      const love = t >= B.headSnap + 0.08 + i * 0.02 && !d.special;
      const lp = love ? pop(t, B.headSnap + 0.08 + i * 0.02, 0.3, 2.5) * (1 + 0.12 * Math.sin(t * 14 + i)) : 0;
      h.loveEyes.forEach((m) => { m.visible = love; m.scale.setScalar(Math.max(0.001, lp)); });
      if (h.phoneScreen) {
        const on = t > B.flip + 0.3 + i * 0.03;
        h.phoneScreen.mat.emissiveMap = on ? h.phoneScreen.on : h.phoneScreen.off;
        h.phoneScreen.mat.emissiveIntensity = on ? 3.5 : 0.35;
      }
      if (h.coat) h.coat.rotation.x = Math.sin(phase * 2) * 0.03 * (walkAmt + run * 2);
      // visibility: special ped only around the pass-through
      h.root.visible = d.special ? (t > 4.6 && t < 7.0) : true;
    });
  }

  // ---------------------------------------------------------- PEPPER
  applyPepper(t, P) {
    const Pp = this.pep;
    const st = this.pepperState(t);
    Pp.root.visible = st.visible;
    if (!st.visible) return;
    Pp.root.position.set(st.x, SIDEWALK + st.hop, st.z);
    Pp.root.rotation.y = st.yaw;
    // board tilt when skidding / hop
    Pp.board.group.rotation.z = st.lean * 0.4;
    Pp.board.group.rotation.x = st.hop > 0.01 ? -0.25 * Math.sin(st.hop * 6) : 0;
    Pp.board.wheels.forEach((w) => (w.rotation.x = -t * st.speed * 30));
    // squash & stretch (volume-preserving)
    const sq = st.squash;
    Pp.squash.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    Pp.lean.rotation.z = st.lean;
    Pp.lean.rotation.x = 0;
    // arms
    const [aR, aL] = Pp.arms; // aR side=-1 (character's right), aL side=+1
    const setArm = (a, z, x, el, wr = 0) => { a.ua.rotation.set(x, 0, z * a.side); a.el.rotation.set(el, 0, 0); a.wr.rotation.set(0, 0, wr); };
    // defaults: hand on hips, cool
    setArm(aR, 0.75, -0.2, -1.6); setArm(aL, 0.75, -0.2, -1.6);
    Pp.legs.forEach((l, i) => { l.hip.rotation.set(0, 0, l.side * 0.12); l.kn.rotation.set(0.15, 0, 0); l.an.rotation.set(-0.15, 0, -l.side * 0.12); });
    Pp.fingers = Pp.arms.forEach((a) => { a.fingers.forEach((f) => f.rotation.set(0.3, 0, 0)); });
    let face = { smirk: 1, brow: 0, talk: 0 };
    const pSegs = CONFIG.subtitles.filter((s) => s.speaker === 'pepper');
    let talk = 0; for (const s of pSegs) talk = Math.max(talk, talkAmount(t, s.start + 0.05, s.end - 0.15, 7));
    face.talk = talk;
    if (t < B.skidStop) {
      setArm(aR, 1.3, -0.4, -0.3); setArm(aL, 1.5, 0.4, -0.4); // arms out for balance
      Pp.legs.forEach((l) => { l.kn.rotation.x = 0.6; l.hip.rotation.x = -0.4; l.an.rotation.x = -0.2; });
      face = { smirk: 0.2, smile: 0.8, brow: 0.6, talk: 0, open: 0.4 };
    } else if (t < B.snap - 0.25) {
      // "Relax." palm-down gesture with right hand
      const g = Math.sin(clamp((t - 12.0) / 0.7) * Math.PI);
      setArm(aR, 0.5 + 0.4 * g, -0.9 * g - 0.2, -0.9 - 0.5 * g, 0);
      face = { smirk: 1, brow: 0.1, browR: wobble(t, B.glint - 0.1, 0.6, 2, 3), talk };
    } else if (t < B.sweepStart + 0.2) {
      // SNAP: raise right hand
      const raise = ease.outBack(clamp((t - (B.snap - 0.25)) / 0.2));
      setArm(aR, lerp(0.75, 0.35, raise), lerp(-0.2, -2.3, raise), lerp(-1.6, -1.2, raise));
      const snapK = t > B.snap ? 1 : 0;
      aR.thumb.rotation.z = aR.side * (0.7 - 0.9 * (1 - snapK));
      aR.fingers[1].rotation.x = snapK ? 1.4 : 0.2;
      face = { smirk: 1, brow: 0.3, talk };
    } else if (t < B.flip) {
      // presents the spotlight
      setArm(aR, 1.9, -0.6, -0.3); setArm(aL, 1.9, -0.6, -0.3);
      face = { smirk: 0.6, smile: 0.6, brow: 0.5, talk };
    } else if (t < 19.1) {
      // cool: arms crossed-ish
      setArm(aR, 0.35, -1.3, -1.9); setArm(aL, 0.35, -1.3, -1.9);
      face = { smirk: 1, brow: 0.1 + wobble(t, 15.4, 0.4, 2, 3), talk };
    } else if (t < 23.45) {
      // points at each badge as it lands
      const which = t < B.badge2 ? 0 : t < B.badge3 ? 1 : t < 22.45 ? 2 : 3;
      const tb = [B.badge1, B.badge2, B.badge3, 22.45][which];
      const k = ease.outBack(clamp((t - tb + 0.12) / 0.25));
      if (which < 3) {
        const targets = [[1.9, -2.2], [1.4, -1.5], [1.2, -1.0]];
        const [z, x] = targets[which];
        setArm(which === 1 ? aL : aR, lerp(0.75, z, k), lerp(-0.2, x, k), lerp(-1.6, -0.15, k));
        aR.fingers.forEach((f, i) => f.rotation.x = i === 0 ? 0 : 1.5);
      } else {
        // "Done." - adjusts sunglasses
        setArm(aR, lerp(0.75, 0.4, k), lerp(-0.2, -2.0, k), lerp(-1.6, -2.3, k));
      }
      face = { smirk: 1, brow: which === 3 ? 0.5 : 0.2, talk };
    }
    pepperFace(Pp, face);
    // sunglasses glint
    const gl = t - B.glint;
    Pp.glint.visible = gl > 0 && gl < 0.45;
    if (Pp.glint.visible) { const s = Math.sin((gl / 0.45) * Math.PI); Pp.glint.scale.setScalar(0.2 + s * 1.3); Pp.glint.rotation.z = gl * 3; Pp.glint.position.x = lerp(-0.07, 0.08, gl / 0.45); }
    const gl2 = t - 22.6; // second glint on "Done."
    if (gl2 > 0 && gl2 < 0.4) { Pp.glint.visible = true; const s = Math.sin((gl2 / 0.4) * Math.PI); Pp.glint.scale.setScalar(0.2 + s * 1.1); Pp.glint.rotation.z = gl2 * 3; }
    // stem / calyx secondary motion
    const sx = this.springs.pepStem.at(t, 0), sz = this.springs.pepStem.at(t, 1);
    Pp.top.rotation.z = -sx * 0.12; Pp.top.rotation.x = sz * 0.08;
    Pp.stemPivot.rotation.z = -sx * 0.5 + Math.sin(t * 2.2) * 0.03; Pp.stemPivot.rotation.x = sz * 0.6;
    // idle breathing bob
    Pp.body.scale.set(1, 1 + Math.sin(t * 3) * 0.01, 1);
  }

  // ---------------------------------------------------------- PIGEON
  applyPigeon(t, P) {
    const G = this.pig;
    const sal = this.sal;
    G.root.visible = false;
    G.shades.visible = false; G.bag.visible = false;
    const headTop = () => { sal.head.updateWorldMatrix(true, false); return sal.head.localToWorld(V(0, sal.HR * 1.08, 0)); };
    if (t > 7.15 && t < 9.0) {
      G.root.visible = true;
      this.scene.updateMatrixWorld();
      const top = headTop();
      const start = V(-4.5, 4.8, 3.0), end = V(4.0, 5.5, 4.5);
      let pos, fly = 0, phase = t * 38, pitch = 0, headTurn = 0.3, bob = 0, tuck = 0;
      if (t < B.pigeonLand) {
        const k = ease.outCubic((t - 7.15) / (B.pigeonLand - 7.15));
        pos = start.clone().lerp(top, k); pos.y += Math.sin(k * Math.PI) * 0.6;
        fly = 1 - sstep(0.85, 1, k) * 0.6; pitch = lerp(0.3, -0.4, k); tuck = 1 - k;
      } else if (t < B.pigeonFly) {
        pos = top; fly = Math.max(0, 1 - (t - B.pigeonLand) / 0.15) * 0.5; pitch = -wobble(t, B.pigeonLand, 0.2, 4, 6);
        bob = Math.sin(t * 14) > 0.3 ? 1 : 0;
        headTurn = t < B.pigeonPfft ? 0.2 + Math.sin(t * 3) * 0.4 : lerp(-0.2, 1.6, sstep(B.pigeonPfft, B.pigeonPfft + 0.1, t)); // turns away from the shop
      } else {
        const k = ease.inQuad(clamp((t - B.pigeonFly) / 0.6));
        pos = top.clone().lerp(end, k); fly = 1; pitch = 0.35; tuck = k; headTurn = 0;
      }
      G.root.position.copy(pos);
      G.root.rotation.y = t < B.pigeonLand ? 1.4 : t < B.pigeonFly ? 0.4 : -1.2;
      posePigeon(G, { fly, phase, color: 0, headBob: bob, headTurn, pitch, legsTuck: tuck });
    }
    if (t > B.pigeonReturn && t < B.endCard) {
      G.root.visible = true; G.shades.visible = true; G.bag.visible = true;
      // flies in, lands at the shop door, hops in (bell)
      const a = V(-3.0, 3.6, 3.6), b = V(0.95, SIDEWALK, 0.55), c = V(0.95, SIDEWALK, -0.6);
      let pos, fly, pitch = 0, tuck = 0, yaw = 2.6;
      const tl = 25.0;
      if (t < tl) {
        const k = ease.outCubic((t - B.pigeonReturn) / (tl - B.pigeonReturn));
        pos = a.clone().lerp(b, k); pos.y += Math.sin(k * Math.PI) * 0.5; fly = 1 - sstep(0.85, 1, k) * 0.8; pitch = lerp(0.2, -0.4, k); tuck = 1 - k;
        yaw = 2.2;
      } else {
        const k = clamp((t - tl) / 0.6);
        pos = b.clone().lerp(c, k); pos.y += Math.abs(Math.sin(k * Math.PI * 3)) * 0.06; fly = 0; yaw = Math.PI; pitch = 0;
        G.root.visible = k < 1;
      }
      G.root.position.copy(pos); G.root.rotation.y = yaw;
      G.root.scale.setScalar(1.15);
      posePigeon(G, { fly, phase: t * 36, color: 1, headBob: Math.sin(t * 12) > 0.5 ? 1 : 0, headTurn: 0, pitch, legsTuck: tuck });
    } else G.root.scale.setScalar(1);
  }

  // ---------------------------------------------------------- SPOTLIGHT + BEAM
  applySpot(t, P, W) {
    const L = this.L;
    const src = V(5.0, 9.0, 3.2);
    this.spotHouse.position.copy(src);
    const on = t < B.sweepStart - 0.06 ? 0 : (t < B.sweepStart + 0.12 ? this.flicker(t, B.sweepStart - 0.06, 0.18) : 1);
    const k = ease.inOutCubic(clamp((t - B.sweepStart) / (B.flip - 0.05 - B.sweepStart)));
    const tgt = V(lerp(-9.0, -0.9, k), lerp(1.4, 2.9, k) + Math.sin(k * Math.PI) * 0.6, lerp(0.4, 0.1, k));
    if (t > B.flip) tgt.set(-0.9 + Math.sin(t * 0.8) * 0.3, 2.9, 0.0);
    L.spot.position.copy(src); L.spot.target.position.copy(tgt);
    const I = on * (W ? 0.55 : 1.0);
    L.spot.intensity = I * (W ? 260 : 900);
    this.spotHouse.lookAt(tgt);
    this.spotLens.material.color.setRGB(1, 0.15, 0.06).multiplyScalar(0.3 + I * 30);
    const len = src.distanceTo(tgt) * 1.15;
    const rad = Math.tan(L.spot.angle) * len;
    this.beam.position.copy(src); this.beam.lookAt(tgt); this.beam.scale.set(rad, rad, len);
    this.beam.material.uniforms.uI.value = I * (W ? 0.7 : 1.0);
    this.beam.material.uniforms.uTime.value = t;
    this.beam.visible = I > 0.001;
    this._spot = { src, tgt, I };
    // key direction for pepper SSS (view space computed in applyCamera)
  }

  // ---------------------------------------------------------- PARTICLES
  applyParticles(t, P) {
    const r = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    const W = this.warm(t);
    // DUST: wall burst + skid + stampede + pop puff + pigeon pfft
    this.dust.update((i, o) => {
      let t0, life, p0, v, size0, size1, col;
      if (i < 80) { // wall burst
        t0 = B.wallBurst + r(i, 1) * 0.15; life = 1.6 + r(i, 2) * 1.2;
        p0 = [-4.85 + (r(i, 3) - 0.5) * 1.6, 0.3 + r(i, 4) * 2.2, 0.1];
        v = [(r(i, 5) - 0.3) * 3.5, (r(i, 6) - 0.2) * 1.4, 1.5 + r(i, 7) * 4]; size0 = 0.4; size1 = 2.4 + r(i, 8) * 1.5;
        col = [0.62, 0.55, 0.5];
      } else if (i < 120) { // skid
        const j = i - 80; t0 = B.wallBurst + 0.35 + (j / 40) * 0.5; life = 1.2;
        const ps = this.pepperState(t0); p0 = [ps.x, SIDEWALK + 0.05, ps.z]; v = [(r(i, 5) - 0.5) * 1.2, 0.4 + r(i, 6) * 0.5, (r(i, 7) - 0.5) * 1.2]; size0 = 0.15; size1 = 0.9; col = [0.6, 0.56, 0.52];
      } else if (i < 200) { // stampede
        const j = i - 120; t0 = B.stampede + 0.1 + (j / 80) * 1.4; life = 1.4 + r(i, 2) * 0.6;
        p0 = [lerp(-4.5, 1.8, r(i, 3)), SIDEWALK + 0.1, lerp(1.0, 3.6, r(i, 4))]; v = [(r(i, 5) - 0.5) * 2.0, 0.5 + r(i, 6) * 0.9, (r(i, 7) - 0.5) * 1.5];
        size0 = 0.3; size1 = 1.3 + r(i, 8) * 0.9; col = W ? [0.62, 0.46, 0.34] : [0.6, 0.6, 0.6];
        if (j === 0 || j === 1) { t0 = B.squish; p0 = [1.72, SIDEWALK, 1.05]; v = [(j - 0.5) * 2, 0.3, 0.5]; size1 = 1.5; }
      } else if (i < 212) { // Sal pop puff
        const j = i - 200; t0 = B.salPop; life = 0.7; p0 = [0.85, SIDEWALK + 0.2, 1.55]; const a = j / 12 * Math.PI * 2; v = [Math.cos(a) * 2.2, 0.6, Math.sin(a) * 2.2]; size0 = 0.2; size1 = 0.8; col = [1, 0.85, 0.7];
      } else { // pigeon pfft puff
        const j = i - 212; t0 = B.pigeonPfft + 0.02 + j * 0.01; life = 0.6;
        const pp = this.pig.root.position; p0 = [pp.x + 0.08, pp.y + 0.2, pp.z + 0.05]; v = [0.6 + r(i, 3) * 0.5, 0.2, 0.3]; size0 = 0.03; size1 = 0.25; col = [0.85, 0.88, 0.9];
        if (!this.pig.root.visible) return false;
      }
      const age = t - t0;
      if (age < 0 || age > life) return false;
      const [x, y, z] = ballistic(age, p0, v, 0.4, 2.2);
      const k = age / life;
      o.x = x; o.y = Math.max(SIDEWALK + 0.05, y); o.z = z; o.size = lerp(size0, size1, 1 - Math.pow(1 - k, 2.5));
      o.alpha = Math.min(1, age * 10) * Math.pow(1 - k, 1.5) * (i >= 120 && i < 200 ? 0.55 : 0.9);
      const lit = W ? [1.15, 0.85, 0.65] : [1, 1, 1];
      o.r = col[0] * lit[0]; o.g = col[1] * lit[1]; o.b = col[2] * lit[2]; o.rot = r(i, 9) * 6 + age * (r(i, 10) - 0.5);
      return true;
    });
    // SPARKS: skid + snap + glitch counter
    this.sparks.update((i, o) => {
      let t0, life, p0, v, g = -9.8;
      if (i < 90) {
        t0 = B.wallBurst + 0.3 + (i / 90) * 0.48; life = 0.35 + r(i, 1) * 0.3;
        const ps = this.pepperState(t0); const a = r(i, 2) * Math.PI * 2;
        p0 = [ps.x + (r(i, 3) - 0.5) * 0.3, SIDEWALK + 0.02, ps.z + (r(i, 4) - 0.5) * 0.2]; v = [Math.cos(a) * 3 + 1.5, 1.5 + r(i, 5) * 2.5, Math.sin(a) * 3];
      } else {
        const j = i - 90; t0 = B.snap + j * 0.003; life = 0.35;
        this.pep.arms[0].wr.updateWorldMatrix(true, false);
        const hp = this.pep.arms[0].wr.localToWorld(V(0, -0.04, 0.02));
        const a = (j / 30) * Math.PI * 2; p0 = [hp.x, hp.y, hp.z]; v = [Math.cos(a) * 2.5, Math.sin(a) * 2.5 + 1, (r(i, 3) - 0.5) * 2]; g = -3;
        if (!this.pep.root.visible) return false;
      }
      const age = t - t0;
      if (age < 0 || age > life) return false;
      const [x, y, z] = ballistic(age, p0, v, g, 1.5, SIDEWALK + 0.01, 0.4);
      const [x2, y2, z2] = ballistic(Math.max(0, age - 0.02), p0, v, g, 1.5, SIDEWALK + 0.01, 0.4);
      o.x = x; o.y = y; o.z = z; o.size = 0.03 + 0.02 * r(i, 6);
      o.alpha = 1 - age / life; o.r = 4; o.g = 2.2; o.b = 0.8;
      // streak oriented with velocity (subtle)
      o.stretch = 1 + Math.min(4, Math.hypot(x - x2, y - y2, z - z2) * 60);
      o.rot = Math.atan2(y - y2, x - x2) - Math.PI / 2;
      return true;
    });
    // MOTES in the spotlight beam
    const sp = this._spot;
    this.motes.update((i, o) => {
      if (!sp || sp.I <= 0.01 || t > B.endCard) return false;
      const u = r(i, 1) * 0.85 + 0.1;
      const p = sp.src.clone().lerp(sp.tgt, u);
      const rad = Math.tan(this.L.spot.angle) * sp.src.distanceTo(sp.tgt) * u * 0.8 * Math.sqrt(r(i, 2));
      const a = r(i, 3) * 6.283 + t * 0.2 * (r(i, 4) - 0.5);
      const dir = sp.tgt.clone().sub(sp.src).normalize();
      const side = V(0, 1, 0).cross(dir).normalize(); const up = dir.clone().cross(side).normalize();
      p.addScaledVector(side, Math.cos(a) * rad).addScaledVector(up, Math.sin(a) * rad);
      p.y += Math.sin(t * 0.7 + i) * 0.1;
      o.x = p.x; o.y = p.y; o.z = p.z; o.size = 0.025 + r(i, 5) * 0.03;
      o.alpha = sp.I * (0.4 + 0.6 * Math.sin(t * 2 + i) ** 2); o.r = 3; o.g = 0.8; o.b = 0.5;
      return true;
    });
    // STARS: ka-ching sparkle, badge sparkles, logo ding sparkle
    this.stars.update((i, o) => {
      let t0, p, life = 0.5;
      if (i < 12) { t0 = B.kaching + i * 0.03; p = V(2.62 + (r(i, 1) - 0.5) * 1.2, 1.78 + (r(i, 2) - 0.5) * 0.8, 0.3); }
      else if (i < 24) { t0 = B.salPop + 0.7 + (i - 12) * 0.06; this.salShades.updateWorldMatrix(true, false); p = this.salShades.localToWorld(V((r(i, 1) - 0.5) * 0.1, 0.02, 0.02)); life = 0.35; if (i > 14) return false; t0 = 24.3 + (i - 12) * 0.08; }
      else { t0 = B.ding - 0.02 + (i - 24) * 0.04; const LC = this.end.logoCenter; p = V(LC.x + (r(i, 1) - 0.5) * 1.6, -60 + LC.y + (r(i, 2) - 0.5) * 0.8, 0.4); }
      const age = t - t0;
      if (age < 0 || age > life) return false;
      const s = Math.sin((age / life) * Math.PI);
      o.x = p.x; o.y = p.y; o.z = p.z; o.size = 0.25 * s * (0.6 + r(i, 3)); o.alpha = s; o.r = 6; o.g = 5; o.b = 3.5; o.rot = age * 2;
      return true;
    });
    // FLAMES (end card swirl): spiral in the screen plane, converging on the logo, then bursting out
    const eg = this.end.group.position;
    const LC = this.end.logoCenter;
    this.flames.update((i, o) => {
      const t0 = B.endCard - 0.04 + (i / 260) * 0.55; const tEnd = B.logoForm - 0.04 + r(i, 1) * 0.1;
      if (t < t0 || t > tEnd + 0.7) return false;
      const k = clamp((t - t0) / (tEnd - t0));
      const dir = 1;
      const ang = r(i, 2) * 6.283 + dir * (k * 7.5 + k * k * 4.0);
      const rad = lerp(1.25 + r(i, 3) * 0.9, 0.04 + r(i, 4) * 0.12, ease.inQuad(k));
      let x = Math.cos(ang) * rad * 0.8, y = Math.sin(ang) * rad * 1.05, z = (r(i, 5) - 0.5) * 0.4 * (1 - k);
      const after = t - tEnd;
      let rot = ang + Math.PI; // tangent of the spiral (sprite's long axis is y)
      let stretch = 1.6 + 2.2 * k;
      if (after > 0) {
        const a2 = r(i, 6) * 6.283, sp = 3.2 + r(i, 10) * 2.5;
        x += Math.cos(a2) * after * sp; y += Math.sin(a2) * after * sp + after * after * 1.5;
        rot = a2 - Math.PI / 2; stretch = 2.5 * Math.max(0.3, 1 - after * 2);
      }
      o.x = eg.x + LC.x + x; o.y = eg.y + LC.y + y; o.z = eg.z + LC.z + z + 0.25;
      const fade = after > 0 ? Math.max(0, 1 - after * 1.6) : 1;
      o.size = (0.07 + r(i, 7) * 0.1) * fade * (0.8 + 0.2 * Math.sin(t * 23 + i));
      o.alpha = Math.min(1, (t - t0) * 6) * fade * (1 - 0.55 * k * (after > 0 ? 0 : 1));
      const hot = r(i, 8);
      o.r = 2.6; o.g = 0.55 + hot * 0.9; o.b = 0.12 + hot * 0.15; o.rot = rot; o.stretch = stretch;
      return o.size > 0.005;
    });
    // BRICK DEBRIS
    this.bricks.update((i, o) => {
      const t0 = B.wallBurst + r(i, 1) * 0.06;
      const age = t - t0;
      if (age < 0 || t > B.endCard) return false;
      const p0 = [-4.85 + (r(i, 2) - 0.5) * 1.6, 0.3 + r(i, 3) * 2.2, 0.05];
      const v = [(r(i, 4) - 0.35) * 5, 1 + r(i, 5) * 4, 2 + r(i, 6) * 6];
      const [x, y, z, landed] = ballistic(age, p0, v, -9.8, 0.25, SIDEWALK + 0.03, 0.3);
      o.x = x; o.y = y; o.z = Math.min(z, 4.0); o.s = 0.6 + r(i, 7) * 0.7;
      const spin = landed ? Math.min(age, 1.0) : age;
      o.rx = spin * (r(i, 8) - 0.5) * 14; o.ry = spin * (r(i, 9) - 0.5) * 12; o.rz = spin * (r(i, 10) - 0.5) * 10;
      if (landed) { o.rx = Math.round(o.rx / Math.PI) * Math.PI; o.rz = Math.round(o.rz / Math.PI) * Math.PI; }
      return true;
    });
    // COINS
    this.coins.update((i, o) => {
      const t0 = B.counterSpin + 0.2 + r(i, 1) * 1.8;
      const age = t - t0;
      if (age < 0 || age > 2.4 || t > 19.1) return false;
      const p0 = [lerp(1.4, 3.6, r(i, 2)), 3.4 + r(i, 3) * 0.6, lerp(0.4, 2.5, r(i, 4))];
      const [x, y, z, landed] = ballistic(age, p0, [(r(i, 5) - 0.5) * 0.6, -0.5, (r(i, 6) - 0.5) * 0.6], -9.8, 0, SIDEWALK + 0.005, 0.4);
      o.x = x; o.y = y; o.z = z; o.s = 1.2;
      o.rx = landed ? Math.PI / 2 : age * (6 + r(i, 7) * 8); o.ry = age * (3 + r(i, 8) * 6); o.rz = 0;
      return true;
    });
    // SWEAT
    this.sweat.update((i, o) => {
      const t0 = B.helpCut + (i / 40) * 0.75; const age = t - t0;
      if (age < 0 || age > 0.6 || t > B.wallBurst + 0.4) return false;
      this.sal.head.updateWorldMatrix(true, false);
      const side = i % 2 ? 1 : -1;
      const hp = this.sal.head.localToWorld(V(side * this.sal.HR * 0.8, this.sal.HR * 0.6, this.sal.HR * 0.3));
      const v = [side * (1.0 + r(i, 1)), 1.6 + r(i, 2), 0.6 + r(i, 3)];
      const [x, y, z] = ballistic(age, [hp.x, hp.y, hp.z], v, -9.8, 0);
      o.x = x; o.y = y; o.z = z; o.s = 0.8 + r(i, 4) * 0.8; o.sy = 1.4; o.rz = side * 0.5;
      return true;
    });
  }

  // ---------------------------------------------------------- BADGES (camera space)
  applyBadges(t, P) {
    const slots = [[-0.3, 0.6, -2.6], [0.3, 0.26, -2.6], [-0.3, -0.08, -2.6]];
    const times = [B.badge1, B.badge2, B.badge3];
    this.badgeLight.intensity = t > 19.1 && t < 23.45 ? 2.5 : 0;
    this.badges.forEach((g, i) => {
      const t0 = times[i];
      const vis = t >= t0 - 0.12 && t < 23.45;
      g.visible = vis;
      if (!vis) return;
      const [sx, sy, sz] = slots[i];
      // fly in from camera with spin, slam, overshoot, settle
      const k = clamp((t - (t0 - 0.12)) / 0.12);
      const zIn = lerp(-0.6, sz, ease.inQuad(k));
      const settle = springStep(t, t0, 1, 0, 3.5, 0.35);
      const sc = 0.4 * (1 + settle * 0.25 * (t >= t0 ? 1 : 0)) * (t < t0 ? lerp(0.5, 1, k) : 1);
      g.position.set(sx * (t < t0 ? lerp(0.3, 1, k) : 1), sy, t < t0 ? zIn : sz);
      g.scale.setScalar(sc);
      const spin = t < t0 ? (1 - k) * 4 : 0;
      g.rotation.set(Math.sin(t * 1.4 + i) * 0.12 - springStep(t, t0, 0.6, 0, 3, 0.3), Math.sin(t * 1.1 + i * 2) * 0.22 + spin + springStep(t, t0, -0.8, 0, 2.5, 0.35), (i - 1) * -0.06);
      // icon secondary animation
      if (g.userData.arrow) g.userData.arrow.position.z = 0.08 + Math.max(0, wobble(t, t0 + 0.05, 0.03, 9, 6));
      if (g.userData.hearts) g.userData.hearts.forEach((h, j) => h.scale.setScalar((j === 1 ? 0.38 : 1) * (1 + Math.max(0, Math.sin(t * 8 + j)) * 0.12)));
      if (g.userData.waves) g.userData.waves.forEach((w, j) => { const ph = ((t * 1.8 + j / 3) % 1); w.scale.setScalar(0.7 + ph * 0.6); w.material.emissiveIntensity = 2.5 * Math.sin(ph * Math.PI); });
    });
  }

  // ---------------------------------------------------------- END CARD
  applyEnd(t, P) {
    const E = this.end;
    const on = t >= B.endCard;
    E.group.visible = on;
    if (!on) return;
    const form = pop(t, B.logoForm - 0.05, 0.45, 2.0);
    E.logo.scale.setScalar(Math.max(0.001, form));
    const hold = Math.max(0, t - B.holdStart);
    const pulse = 1 + Math.sin(hold * Math.PI * 2 / 1.0) * 0.015 * Math.min(1, hold * 2);
    E.logo.scale.multiplyScalar(pulse);
    E.logo.position.copy(this.end.logoCenter);
    E.logo.rotation.set(0, Math.sin(t * 0.9) * 0.18 + (1 - form) * 2.5, Math.sin(t * 0.7) * 0.03);
    E.key.intensity = 45 * clamp(form); E.rim.intensity = 18 * clamp(form) + 6; E.fire.intensity = 14 * (1 - sstep(B.logoForm, B.logoForm + 0.8, t)) + 3;
    E.backdrop.material.uniforms.uGlow.value = 0.6 + 0.6 * sstep(B.logoForm - 0.1, B.logoForm + 0.3, t);
    E.backdrop.material.uniforms.uPulse.value = Math.sin(hold * Math.PI * 2) * Math.min(1, hold * 2);
    P.bloom = 0.55; P.bloomThreshold = 1.0; P.sat = 1.15; P.contrast = 1.08; P.exposure = 0.9;
  }

  // ---------------------------------------------------------- CAMERA
  applyCamera(t, P) {
    const shot = this.shotAt(t);
    const c = shot.fn(t);
    const cam = this.cam;
    const pos = V(...c.pos), look = V(...c.look);
    const inEnd = shot.name === 'end';
    if (inEnd) { pos.add(this.end.group.position); look.add(this.end.group.position); }
    // handheld micro-shake (position + rotation)
    const hh = inEnd ? 0.3 : 1;
    pos.x += fbm1(t * 0.9, 1) * 0.018 * hh; pos.y += fbm1(t * 1.1, 2) * 0.014 * hh;
    look.x += fbm1(t * 0.8, 3) * 0.02 * hh; look.y += fbm1(t * 0.7, 4) * 0.016 * hh;
    // impact shakes
    const imp = [
      [B.slam + 0.02, 0.09, 7], [B.passThrough, 0.02], [B.pigeonLand, 0.015], [B.counterCut, 0.03], [B.counterGlitch, 0.04],
      [B.wallBurst, 0.2, 4.5], [B.skidStop, 0.05], [B.snap, 0.025], [B.flip, 0.09, 5], [B.headSnap, 0.03],
      [B.squish, 0.12, 6], [B.kaching, 0.05], [B.badge1, 0.08], [B.badge2, 0.08], [B.badge3, 0.08], [B.salPop, 0.05], [B.logoForm, 0.06],
    ];
    let sh = impulses(t, imp);
    if (t > B.helpCut && t < B.wallBurst) sh += Math.sin(t * 61) * 0.012;
    if (t > B.stampede && t < 17.0) sh += Math.sin(t * 47) * 0.02 * Math.sin(Math.PI * (t - B.stampede) / (17 - B.stampede));
    pos.x += sh * 0.6; pos.y += impulses(t + 0.37, imp, 19) * 0.5; look.x += sh * 0.4;
    cam.position.copy(pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    // whip pans: rotate yaw quickly around the cut
    let whipVel = 0;
    const WHIP = 0.09;
    const prev = this.shots[this.shots.indexOf(shot) - 1];
    if (shot.whipIn && prev && t - shot.t0 < 0.14) {
      const k = 1 - ease.outCubic((t - shot.t0) / 0.14);
      cam.rotateY(shot.whipIn * k * 0.9); whipVel = shot.whipIn * k;
    }
    if (shot.whipOut && shot.t1 - t < WHIP) {
      const k = ease.inCubic(1 - (shot.t1 - t) / WHIP);
      cam.rotateY(-shot.whipOut * k * 0.9); whipVel = -shot.whipOut * k;
    }
    cam.rotateZ((c.roll || 0) + fbm1(t * 0.6, 9) * 0.006 * hh + impulses(t + 0.11, imp, 15) * 0.15);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1200;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (Math.abs(whipVel) > 0.01) P.whip = [whipVel * 0.08, 0];
    // focus
    const focusPoint = (f) => {
      if (typeof f === 'number') return f;
      let p;
      if (f === 'sal') { p = this.sal.root.position.clone(); p.y += 1.35; }
      else if (f === 'salHead') { this.sal.head.updateWorldMatrix(true, false); p = this.sal.head.localToWorld(V(0, 0, 0.1)); }
      else if (f === 'pepper') { this.pep.face.updateWorldMatrix(true, false); p = this.pep.glasses.getWorldPosition(V()); }
      else if (f === 'counter') p = V(2.62, 1.78, 0.1);
      else if (f === 'crowd') { p = this.peds[2].head.getWorldPosition(V()); }
      else if (f === 'pigeon') p = this.pig.root.position.clone().add(V(0, 0.1, 0));
      const d = p.sub(cam.position).dot(cam.getWorldDirection(V()));
      return Math.max(0.3, d);
    };
    let focus = focusPoint(c.focus);
    if (c.focusMix !== undefined) focus = lerp(focusPoint('counter'), focusPoint('salHead'), c.focusMix);
    P.focus = focus; P.aperture = c.ap; P.maxCoc = c.ap * 1.6 + 4;
    // flares: spotlight source, sun, glint
    const proj = (w) => { const v = w.clone().project(cam); return { x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5, depth: v.z * 0.5 + 0.5, behind: v.z > 1 }; };
    if (this._spot && this._spot.I > 0.01 && !inEnd) {
      const s = proj(this._spot.src.clone().add(this._spot.tgt.clone().sub(this._spot.src).normalize().multiplyScalar(0.5)));
      if (!s.behind) P.flares.push({ x: s.x, y: s.y, i: this._spot.I * 1.6, depth: s.depth, color: new THREE.Color(1.0, 0.25, 0.12) });
    }
    if (this.warm(t) && !inEnd) {
      const sunW = cam.position.clone().add(this.L.sun.position.clone().sub(this.L.sun.target.position).normalize().multiplyScalar(500));
      const s = proj(sunW);
      if (!s.behind) P.flares.push({ x: s.x, y: s.y, i: 0.55, depth: 0.99999, color: new THREE.Color(1.0, 0.62, 0.3) });
    }
    if (this.pep.glint.visible && this.pep.root.visible) {
      const s = proj(this.pep.glint.getWorldPosition(V()));
      P.flares.push({ x: s.x, y: s.y, i: 0.9 * this.pep.glint.scale.x, depth: 0.0, color: new THREE.Color(1, 0.95, 0.85) });
    }
    if (inEnd) {
      const k = Math.max(0, 1 - Math.abs(t - B.ding) / 0.4);
      if (k > 0) P.flares.push({ x: 0.62, y: 0.66, i: k * 1.6, depth: 0, color: new THREE.Color(1, 0.8, 0.55) });
    }
    // pepper SSS key-light direction in view space
    const keyDir = this.warm(t) ? this.L.sun.position.clone().sub(this.L.sun.target.position).normalize() : V(0.2, 1, 0.3).normalize();
    U.keyDirView.value.copy(keyDir.transformDirection(cam.matrixWorldInverse));
    // hero rim/key lights for Pepper shots
    if (['hero', 'badges', 'burst', 'reveal'].includes(shot.name)) {
      this.L.rim.position.set(-2.8, 2.6, 0.9); this.L.rim.target.position.set(-1.62, 0.9, 2.3);
      this.L.rim.intensity = this.warm(t) ? 30 : 14; this.L.rim.color.set(this.warm(t) ? '#ffb070' : '#d8e4ff');
      this.L.key.position.copy(cam.position).add(V(0.6, 0.8, 0)); this.L.key.intensity = this.warm(t) ? 2 : 3;
    }
    if (['help', 'counter', 'ghost', 'finale'].includes(shot.name)) {
      this.L.key.position.copy(cam.position).add(V(-0.8, 1.0, 0.2)); this.L.key.intensity = this.warm(t) ? 2.5 : 3.5;
    }
    this.shot = shot;
  }
}
