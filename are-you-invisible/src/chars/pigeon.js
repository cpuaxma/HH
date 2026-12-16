// Pigeon: feathered wings/tail, iridescent neck, grey -> colorful with sunglasses + tiny shopping bag.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from '../lib/textures.js';
import { lerp } from '../lib/anim.js';

export function buildPigeon() {
  const P = {};
  const root = new THREE.Group(); P.root = root;
  const body = new THREE.Group(); body.position.y = 0.085; root.add(body); P.body = body;
  const featherTex = TX.featherTexture(3);
  const grey = new THREE.Color('#8b9098'), greyDark = new THREE.Color('#5e636b');
  const bodyM = new THREE.MeshPhysicalMaterial({ color: grey.clone(), roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#d8dde6'), sheenRoughness: 0.45, bumpMap: TX.noiseTexture(128, 32, 4, 3, [4, 4]), bumpScale: 0.6 });
  const neckM = new THREE.MeshPhysicalMaterial({ color: '#5f6670', roughness: 0.45, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [250, 700], sheen: 1, sheenColor: new THREE.Color('#7fc0a0') });
  const featherM = new THREE.MeshPhysicalMaterial({ map: featherTex, color: grey.clone(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65, sheen: 0.8, sheenColor: new THREE.Color('#e0e6ee') });
  const featherDarkM = featherM.clone(); featherDarkM.color = greyDark.clone();
  P.mats = { bodyM, neckM, featherM, featherDarkM };
  P.base = { body: grey.clone(), feather: grey.clone(), dark: greyDark.clone(), neck: new THREE.Color('#5f6670') };
  P.color = { body: new THREE.Color('#3aa0ff'), feather: new THREE.Color('#ff6a2a'), dark: new THREE.Color('#7a2cff'), neck: new THREE.Color('#13c48a') };

  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), bodyM); b.scale.set(0.062, 0.058, 0.105); b.castShadow = true; body.add(b);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), bodyM); belly.scale.set(0.058, 0.05, 0.07); belly.position.set(0, -0.012, 0.03); body.add(belly);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), neckM); neck.scale.set(0.042, 0.05, 0.045); neck.position.set(0, 0.04, 0.07); body.add(neck); neck.castShadow = true;
  const head = new THREE.Group(); head.position.set(0, 0.085, 0.095); body.add(head); P.head = head;
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 18), bodyM); hm.scale.set(0.95, 1, 1.1); head.add(hm); hm.castShadow = true;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.034, 12), new THREE.MeshPhysicalMaterial({ color: '#3d3a38', roughness: 0.4, clearcoat: 0.6 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.005, 0.045); head.add(beak); P.beak = beak;
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#e8e4da', roughness: 0.8 })); cere.position.set(0, 0.002, 0.032); cere.scale.set(1, 0.7, 1.3); head.add(cere);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#e0701a', roughness: 0.2, clearcoat: 1 })); eye.position.set(s * 0.024, 0.008, 0.017); head.add(eye);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: '#000' })); pu.position.set(s * 0.029, 0.009, 0.02); head.add(pu);
  }
  // sunglasses (hidden until return)
  {
    const g = new THREE.Group(); const fm = new THREE.MeshPhysicalMaterial({ color: '#080808', roughness: 0.05, metalness: 0.3, clearcoat: 1, iridescence: 1, iridescenceThicknessRange: [300, 600] });
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 16), fm); l.rotation.z = Math.PI / 2; l.rotation.y = s * 0.5; l.position.set(s * 0.027, 0.009, 0.019); g.add(l); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.003), fm); br.position.set(0, 0.014, 0.03); g.add(br);
    g.visible = false; head.add(g); P.shades = g;
  }
  // shopping bag (hidden until return), hangs from beak
  {
    const bag = new THREE.Group();
    const bm = new THREE.MeshPhysicalMaterial({ map: TX.bagTexture(), roughness: 0.6, sheen: 0.4 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.06, 0.025, 2, 0.004), bm); box.position.y = -0.045; box.castShadow = true; bag.add(box);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0025, 6, 16, Math.PI), new THREE.MeshPhysicalMaterial({ color: '#222', roughness: 0.5 })); handle.position.y = -0.015; bag.add(handle);
    bag.position.set(0, -0.012, 0.055); bag.visible = false; head.add(bag); P.bag = bag;
  }
  // wings
  P.wings = [];
  for (const s of [-1, 1]) {
    const flap = new THREE.Group(); flap.position.set(s * 0.045, 0.03, 0.035); body.add(flap);
    const spread = new THREE.Group(); flap.add(spread);
    const covert = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bodyM); covert.scale.set(0.018, 0.03, 0.075); covert.position.set(0, 0, -0.045); spread.add(covert); covert.castShadow = true;
    const feathers = [];
    for (let i = 0; i < 7; i++) {
      const fg = new THREE.Group();
      const len = 0.12 + i * 0.008;
      const geo = new THREE.PlaneGeometry(0.034, len, 1, 4); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -len / 2);
      const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k); p.setY(k, -z * z * 0.6); } geo.computeVertexNormals();
      const f = new THREE.Mesh(geo, i < 3 ? featherM : featherDarkM); f.castShadow = true; fg.add(f);
      fg.position.set(0, 0.006 - i * 0.0015, -0.03 - i * 0.004);
      spread.add(fg); feathers.push(fg);
    }
    P.wings.push({ flap, spread, feathers, side: s });
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 0.005, -0.09); body.add(tail); P.tail = tail;
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.PlaneGeometry(0.03, 0.11); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -0.055);
    const f = new THREE.Mesh(geo, featherDarkM); f.rotation.y = (i - 2.5) * 0.12; f.position.y = i * 0.0008; f.castShadow = true; tail.add(f);
  }
  // legs
  const legM = new THREE.MeshPhysicalMaterial({ color: '#c0505a', roughness: 0.5 });
  P.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.02, 0.0, 0.0); root.add(leg);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), legM); shin.position.y = 0.035; leg.add(shin);
    for (let t = -1; t <= 1; t++) { const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.03, 5), legM); toe.rotation.x = Math.PI / 2; toe.rotation.y = t * 0.4; toe.position.set(t * 0.008, 0.004, 0.012); leg.add(toe); }
    P.legs.push(leg);
  }
  return P;
}

// pose: fly 0..1 (wings spread), phase (radians) for flap, colorful 0..1
export function posePigeon(P, { fly = 0, phase = 0, color = 0, headBob = 0, headTurn = 0, pitch = 0, legsTuck = 0 }) {
  for (const w of P.wings) {
    const s = w.side;
    w.spread.rotation.y = s * lerp(0.05, 1.45, fly);
    w.spread.rotation.x = lerp(0.0, 0.1, fly);
    w.flap.rotation.z = s * fly * (0.35 + Math.sin(phase) * 1.0);
    w.feathers.forEach((f, i) => { f.rotation.y = -s * i * lerp(0.03, 0.17, fly); f.rotation.x = lerp(0.02, -0.05, fly) * i * 0.2; });
  }
  P.tail.rotation.x = lerp(-0.05, 0.25, fly);
  P.tail.children.forEach((f, i) => { f.rotation.y = (i - 2.5) * lerp(0.06, 0.22, fly); });
  P.head.position.z = 0.095 + headBob * 0.018;
  P.head.rotation.y = headTurn;
  P.body.rotation.x = pitch;
  P.legs.forEach((l) => { l.scale.y = 1 - legsTuck * 0.7; l.rotation.x = legsTuck * 0.8; });
  const k = color;
  P.mats.bodyM.color.copy(P.base.body).lerp(P.color.body, k);
  P.mats.featherM.color.copy(P.base.feather).lerp(P.color.feather, k);
  P.mats.featherDarkM.color.copy(P.base.dark).lerp(P.color.dark, k);
  P.mats.neckM.color.copy(P.base.neck).lerp(P.color.neck, k);
}
