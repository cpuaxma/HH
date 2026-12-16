// Hero props: 3D service badges, held sign, cash fan, coins, sweat, debris, end-card set.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from '../lib/textures.js';
import { chiliBody, chiliTop, chiliMaterial, greenMaterials } from '../chars/pepper.js';

const gold = () => new THREE.MeshPhysicalMaterial({ color: '#e7b551', metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.1 });
const enamel = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0.2 });

function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.35 * s);
  h.bezierCurveTo(-0.55 * s, 0.0, -0.42 * s, 0.42 * s, 0, 0.2 * s);
  h.bezierCurveTo(0.42 * s, 0.42 * s, 0.55 * s, 0.0, 0, -0.35 * s);
  return h;
}

export function buildBadge(kind, label, accent) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  // coin body with raised rim (lathe)
  const prof = [];
  const R = 0.5;
  prof.push(new THREE.Vector2(0, -0.04), new THREE.Vector2(R * 0.98, -0.04), new THREE.Vector2(R, -0.03), new THREE.Vector2(R, 0.045), new THREE.Vector2(R * 0.97, 0.06), new THREE.Vector2(R * 0.9, 0.06), new THREE.Vector2(R * 0.88, 0.035), new THREE.Vector2(0, 0.035));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), gold()); body.rotation.x = Math.PI / 2; inner.add(body);
  // knurled edge ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.94, 0.012, 8, 96), gold()); ring.position.z = 0.06; inner.add(ring);
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.88, 96), new THREE.MeshPhysicalMaterial({ map: TX.badgeFaceTexture(label, accent), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 }));
  face.position.z = 0.036; inner.add(face);
  const icon = new THREE.Group(); icon.position.z = 0.05; icon.scale.setScalar(0.95); inner.add(icon);
  const red = enamel('#e0281a'), white = enamel('#fbf3e6'), dark = enamel('#1c1c1c');
  if (kind === 'bullseye') {
    const rings = [[0.24, red], [0.19, white], [0.14, red], [0.09, white], [0.045, red]];
    rings.forEach(([r, m], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 64), m); c.rotation.x = Math.PI / 2; c.position.z = 0.01 + i * 0.012; icon.add(c); });
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 12), gold()); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.17; arrow.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 12), dark); tip.rotation.z = Math.PI / 2; tip.position.x = -0.01; arrow.add(tip);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.003, 0.04), red); f.position.set(0.32, 0, s * 0.012); f.rotation.x = s * 0.6; arrow.add(f); }
    arrow.position.set(0.0, 0.0, 0.08); arrow.rotation.set(0.0, -0.9, 0.55); icon.add(arrow);
    g.userData.arrow = arrow;
  } else if (kind === 'hearts') {
    const hg = new THREE.ExtrudeGeometry(heartShape(0.62), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 6, curveSegments: 24 });
    hg.center();
    const big = new THREE.Mesh(hg, enamel('#ff2b55')); big.position.set(-0.02, -0.02, 0.05); icon.add(big);
    const small = new THREE.Mesh(hg, enamel('#ff7aa0')); small.scale.setScalar(0.38); small.position.set(0.2, 0.17, 0.09); small.rotation.z = -0.3; icon.add(small);
    // like bubble
    const bub = new THREE.Group();
    const bc = TX.makeCanvas(256, 128), bx = bc.getContext('2d');
    bx.fillStyle = '#ffffff'; bx.font = `900 84px ${TX.FONT}`; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText('♥ 9K', 128, 68);
    const pill = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.11, 0.04, 4, 0.05), enamel('#ff3b30')); bub.add(pill);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: TX.tex(bc), transparent: true })); lbl.position.z = 0.022; bub.add(lbl);
    bub.position.set(-0.17, 0.2, 0.1); bub.rotation.z = 0.12; icon.add(bub);
    g.userData.hearts = [big, small, bub];
  } else {
    const mega = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.05, 0.3, 48, 1, true), enamel('#ffb020')); cone.material.side = THREE.DoubleSide; cone.rotation.z = -Math.PI / 2; cone.position.x = 0.05; mega.add(cone);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 48), white); rim.rotation.y = Math.PI / 2; rim.position.x = 0.2; mega.add(rim);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 24), red); back.rotation.z = Math.PI / 2; back.position.x = -0.13; mega.add(back);
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.12, 0.04, 2, 0.015), dark); handle.position.set(-0.07, -0.09, 0); handle.rotation.z = 0.2; mega.add(handle);
    mega.position.set(-0.08, 0, 0.12); mega.rotation.y = 0.35; icon.add(mega);
    const waves = [];
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.12 + i * 0.07, 0.012, 8, 32, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#ff9a20', emissiveIntensity: 1.2, roughness: 0.3 }));
      w.rotation.z = -Math.PI * 0.3; w.position.set(0.15, 0, 0.12); icon.add(w); waves.push(w);
    }
    g.userData.waves = waves;
  }
  inner.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  g.userData.inner = inner;
  return g;
}

export function buildHeldSign() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.36, 0.015, 2, 0.006), new THREE.MeshPhysicalMaterial({ color: '#c9a26b', roughness: 0.85 }));
  board.castShadow = true; g.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.34), new THREE.MeshPhysicalMaterial({ map: TX.heldSignTexture("WE'RE OPEN!!!"), roughness: 0.85, sheen: 0.2 }));
  face.position.z = 0.0085; g.add(face);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), new THREE.MeshStandardMaterial({ map: TX.woodTexture(), roughness: 0.8 }));
  stick.position.set(0, -0.38, -0.01); stick.castShadow = true; g.add(stick);
  return g;
}

export function buildCashFan() {
  const g = new THREE.Group();
  const tx = TX.banknoteTexture();
  const m = new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.7, side: THREE.DoubleSide, sheen: 0.3 });
  for (let i = 0; i < 7; i++) {
    const geo = new THREE.PlaneGeometry(0.16, 0.07, 4, 1); geo.translate(0.07, 0, 0);
    const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 12) * 0.006); geo.computeVertexNormals();
    const b = new THREE.Mesh(geo, m); b.rotation.z = (i - 3) * 0.22 + Math.PI / 2; b.position.z = i * 0.0015; b.castShadow = true; g.add(b);
  }
  return g;
}

export function coinGeometry() {
  const g = new THREE.CylinderGeometry(0.05, 0.05, 0.008, 28);
  g.rotateX(Math.PI / 2);
  return g;
}

export function brickDebrisGeometry() { return new RoundedBoxGeometry(0.21, 0.065, 0.1, 1, 0.01); }

// ------------------------------------------------------------ END CARD SET
export function buildEndCard() {
  const E = { group: new THREE.Group() };
  const G = E.group;
  // backdrop: dark radial gradient sphere
  const bd = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uGlow: { value: 1 }, uPulse: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uGlow; uniform float uPulse; varying vec3 vP;
      void main(){ float c = max(dot(vP, normalize(vec3(0.0, 0.09, -1.0))), 0.0);
        vec3 col = mix(vec3(0.010, 0.003, 0.003), vec3(0.38, 0.055, 0.018), pow(c, 7.0)) * uGlow * (1.0 + uPulse * 0.25);
        col += vec3(0.9, 0.35, 0.08) * pow(c, 60.0) * 0.45 * uGlow;
        col *= mix(0.35, 1.0, smoothstep(-0.45, 0.1, vP.y));
        gl_FragColor = vec4(col, 1.0); }`,
  }));
  G.add(bd); E.backdrop = bd;
  // floor reflection plane (glossy black)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshPhysicalMaterial({ color: '#080303', roughness: 0.15, metalness: 0.2, clearcoat: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.25; floor.visible = false; G.add(floor);
  // 3D chili logo (no face) lying diagonally
  const body = chiliBody({ L: 1.0, R: 0.14, seed: 3 });
  const greens = greenMaterials();
  const logo = new THREE.Group();
  const chili = new THREE.Group();
  const m = new THREE.Mesh(body.geo, chiliMaterial()); m.castShadow = true; chili.add(m);
  const top = chiliTop(body, greens); chili.add(top.group);
  chili.position.y = 0.45;
  logo.add(chili);
  logo.rotation.set(0.15, 0.0, -1.18);
  const logoPivot = new THREE.Group(); logoPivot.add(logo); G.add(logoPivot);
  E.logo = logoPivot; E.chili = chili;
  // bokeh lights behind
  const N = 60;
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), N);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const pal = ['#ff5a1a', '#ffb040', '#ff2a14', '#ffd27a'];
  let s = 7;
  const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N; i++) {
    const sc = 0.05 + rr() * 0.09;
    m4.makeScale(sc, sc, sc); m4.setPosition((rr() - 0.5) * 16, (rr() - 0.3) * 12, -9 - rr() * 10);
    inst.setMatrixAt(i, m4); col.set(pal[i % 4]).multiplyScalar(2 + rr() * 5); inst.setColorAt(i, col);
  }
  G.add(inst); E.bokeh = inst;
  // lights
  E.key = new THREE.SpotLight(0xffe0c0, 0, 20, 0.6, 0.7, 1.0); E.key.position.set(2.5, 3.5, 4); G.add(E.key); E.key.target.position.set(0, 0.3, 0); G.add(E.key.target);
  E.rim = new THREE.PointLight(0xff4010, 0, 10, 1.5); E.rim.position.set(-2, 1.5, -1.5); G.add(E.rim);
  E.fire = new THREE.PointLight(0xff7a20, 0, 8, 1.5); E.fire.position.set(0, 0.2, 1.2); G.add(E.fire);
  return E;
}
