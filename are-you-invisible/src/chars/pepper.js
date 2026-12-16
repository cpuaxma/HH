// PEPPER: an anatomically accurate red chili (procedural), plus character rig and skateboard.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sssify } from '../lib/materials.js';
import { mouthGeometry } from './human.js';
import { lerp, clamp, smooth } from '../lib/anim.js';
import * as TX from '../lib/textures.js';

const V3 = THREE.Vector3;
const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// Tapered tube along a curve: rFn(u) radius
export function taperTube(curve, segs, radial, rFn, caps = true) {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, c = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i], r = rFn(u);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const n = new V3().addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / radial, u);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ CHILI BODY
export function chiliBody({ L = 1.0, R = 0.14, rows = 150, cols = 72, seed = 1 } = {}) {
  // spine: shoulder at origin, body hangs along -y, gentle S-curve, tip curls back and hooks up
  const spine = (s) => {
    const x = L * (0.055 * Math.sin(Math.PI * s * 1.1) - 0.05 * Math.pow(Math.max(0, s - 0.6) / 0.4, 2));
    const back = Math.pow(Math.max(0, s - 0.5) / 0.5, 2.0);
    const z = L * (0.025 * Math.sin(Math.PI * s) - 0.34 * back);
    const hook = Math.pow(Math.max(0, s - 0.84) / 0.16, 2.2);
    const y = -L * (s * 0.93 - 0.13 * hook);
    return new V3(x, y, z);
  };
  const radius = (s) => {
    if (s < 0.075) return R * (0.56 + 0.44 * Math.sin((Math.PI / 2) * (s / 0.075)));
    const u = (s - 0.075) / 0.925;
    return R * (1 - 0.06 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 1.55)), 0.72);
  };
  const cRed = new THREE.Color('#a10d08'), cDeep = new THREE.Color('#6e0604'), cOrange = new THREE.Color('#d8401a'), cYellow = new THREE.Color('#e9862a');
  const pos = [], col = [], uv = [], thin = [];
  const capRows = 8;
  const rowsTotal = capRows + rows + 1;
  const ref = new V3(0, 0, 1);
  const tmp = new THREE.Color();
  const noise = (a, b) => Math.sin(a * 1.7 + seed) * Math.sin(b * 2.3 + seed * 2.1) * 0.5 + Math.sin(a * 3.1 + b * 1.3) * 0.25;
  for (let i = 0; i < rowsTotal; i++) {
    let s, r, C, T;
    if (i < capRows) {
      // concave top (calyx seat)
      const k = i / capRows;
      s = 0; r = radius(0) * k;
      C = spine(0).add(new V3(0, -0.018 * L * Math.sin(k * Math.PI) - 0.004, 0));
    } else {
      s = (i - capRows) / rows;
      r = radius(s); C = spine(s);
    }
    const sA = Math.max(0.0005, Math.min(0.9995, s));
    T = spine(sA + 0.0005).sub(spine(sA - 0.0005)).normalize();
    const side = new V3().crossVectors(T, ref).normalize();
    const front = new V3().crossVectors(side, T).normalize();
    for (let j = 0; j <= cols; j++) {
      const th = (j / cols) * Math.PI * 2;
      const w = sstep(0.02, 0.2, s) * (1 - s * 0.55);
      const lobes = 1 + 0.05 * Math.cos(3 * th + 0.35 * Math.sin(5 * s)) * w + 0.016 * Math.sin(7 * th + s * 13) * w
        + 0.06 * Math.cos(3 * th) * (1 - sstep(0.0, 0.08, s)) * (i >= capRows ? 1 : 0.4)
        + 0.008 * noise(th * 3, s * 20) * w;
      const rr = r * lobes;
      const p = C.clone().addScaledVector(front, Math.cos(th) * rr).addScaledVector(side, Math.sin(th) * rr);
      pos.push(p.x, p.y, p.z);
      // color: deep red, orange-yellow blush near shoulders, darker in creases and toward tip
      tmp.copy(cRed);
      tmp.lerp(cOrange, (1 - sstep(0.04, 0.26, s)) * 0.55);
      tmp.lerp(cYellow, (1 - sstep(0.0, 0.09, s)) * 0.45);
      const crease = 0.5 - 0.5 * Math.cos(3 * th + 0.35 * Math.sin(5 * s));
      tmp.lerp(cDeep, (1 - crease) * 0.35 * w + sstep(0.75, 1.0, s) * 0.25);
      col.push(tmp.r, tmp.g, tmp.b);
      uv.push(j / cols, s);
      thin.push(clamp(1 - rr / R, 0, 1) * 0.9 + 0.1);
    }
  }
  const idx = [];
  for (let i = 0; i < rowsTotal - 1; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('thin', new THREE.Float32BufferAttribute(thin, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  // weld seam normals
  const n = g.attributes.normal;
  for (let i = 0; i < rowsTotal; i++) {
    const a = i * (cols + 1), b = a + cols;
    const nx = (n.getX(a) + n.getX(b)) / 2, ny = (n.getY(a) + n.getY(b)) / 2, nz = (n.getZ(a) + n.getZ(b)) / 2;
    const l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(a, nx / l, ny / l, nz / l); n.setXYZ(b, nx / l, ny / l, nz / l);
  }
  // fix the single pole at cap center: point up
  for (let j = 0; j <= cols; j++) n.setXYZ(j, 0, 1, 0);
  return { geo: g, spine, radius, L, R };
}

export function chiliMaterial() {
  const bump = TX.noiseTexture(256, 16, 5, 4, [6, 10]);
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true, color: '#ffffff', roughness: 0.3, metalness: 0,
    clearcoat: 1.0, clearcoatRoughness: 0.07, specularIntensity: 0.8, specularColor: new THREE.Color('#ffe8e0'),
    bumpMap: bump, bumpScale: 0.35, sheen: 0.25, sheenColor: new THREE.Color('#ff6040'), sheenRoughness: 0.4,
    envMapIntensity: 1.2,
  });
  return sssify(m, new THREE.Color('#ff2a08'), 1.0, true);
}

export function greenMaterials() {
  const bump = TX.noiseTexture(128, 8, 9, 3, [3, 3]);
  const calyx = new THREE.MeshPhysicalMaterial({ color: '#3b6a1a', roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2, bumpMap: bump, bumpScale: 0.6, sheen: 0.3, sheenColor: new THREE.Color('#a8e070'), side: THREE.DoubleSide });
  const stem = new THREE.MeshPhysicalMaterial({ color: '#56732a', roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35, bumpMap: bump, bumpScale: 1.2 });
  const cut = new THREE.MeshPhysicalMaterial({ color: '#b9b07a', roughness: 0.8 });
  return { calyx, stem, cut };
}

// Calyx (cap with 5 star-like sepals) + woody curved stem. Returns {group, stemPivot}
export function chiliTop(body, mats) {
  const { R, radius } = body;
  const top = new THREE.Group();
  // dome cap
  const capGeo = new THREE.SphereGeometry(R * 0.5, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const cp = capGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x); const k = 1 + 0.08 * Math.cos(5 * a); cp.setXYZ(i, x * k, cp.getY(i) * 0.42, z * k); }
  capGeo.computeVertexNormals();
  const capM = new THREE.Mesh(capGeo, mats.calyx); capM.position.y = -0.012; capM.castShadow = true; top.add(capM);
  // sepals
  const shoulderY = (rho) => {
    if (rho < radius(0)) return -0.006;
    const k = clamp((rho / R - 0.56) / 0.44, 0, 1);
    return -0.075 * body.L * (Math.asin(k) / (Math.PI / 2)) * 0.93;
  };
  const NL = 14, NW = 6;
  for (let k = 0; k < 5; k++) {
    const phi = (k / 5) * Math.PI * 2 + 0.3 + Math.sin(k * 2.7) * 0.12;
    const len = R * (0.78 + 0.12 * Math.sin(k * 1.9));
    const d = new V3(Math.cos(phi), 0, Math.sin(phi)), sd = new V3(-Math.sin(phi), 0, Math.cos(phi));
    const pos = [], idx = [];
    for (let i = 0; i <= NL; i++) {
      const l = i / NL;
      const rho = R * 0.22 + l * len;
      const wid = R * 0.32 * Math.sin(Math.PI * Math.min(1, 0.15 + l * 0.95)) * Math.pow(1 - l, 0.6) + 0.002;
      const y = shoulderY(rho) + 0.012 + l * l * 0.012 + 0.006 * Math.sin(l * Math.PI);
      for (let j = 0; j <= NW; j++) {
        const w = (j / NW) * 2 - 1;
        const ridge = (1 - w * w) * 0.006;
        const p = d.clone().multiplyScalar(rho).addScaledVector(sd, w * wid);
        p.y = y + ridge + (Math.abs(w) * 0.004);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.calyx); m.castShadow = true; top.add(m);
  }
  // stem (woody, curved, hooked)
  const stemPivot = new THREE.Group(); stemPivot.position.y = 0.01; top.add(stemPivot);
  const curve = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0.005, 0.06, 0.0), new V3(0.025, 0.12, 0.01), new V3(0.065, 0.165, 0.02), new V3(0.11, 0.175, 0.03)]);
  const sg = taperTube(curve, 40, 16, (u) => 0.021 - 0.006 * u + 0.016 * Math.pow(1 - u, 6));
  const stem = new THREE.Mesh(sg, mats.stem); stem.castShadow = true; stemPivot.add(stem);
  const endP = curve.getPointAt(1), endT = curve.getTangentAt(1);
  const cut = new THREE.Mesh(new THREE.CircleGeometry(0.0152, 16), mats.cut);
  cut.position.copy(endP); cut.lookAt(endP.clone().add(endT)); stemPivot.add(cut);
  return { group: top, stemPivot };
}

// ------------------------------------------------------------------ CHARACTER
export function buildPepper({ scale = 1.18 } = {}) {
  const P = {};
  const body = chiliBody({});
  const skinM = chiliMaterial();
  const limbM = sssify(new THREE.MeshPhysicalMaterial({ color: '#a8150c', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.2, sheenColor: new THREE.Color('#ff6040') }), new THREE.Color('#ff2a08'), 0.6, false);
  const greens = greenMaterials();
  P.mats = { skinM, limbM, ...greens };

  const root = new THREE.Group(); P.root = root;
  const board = buildSkateboard(); root.add(board.group); P.board = board;
  const rider = new THREE.Group(); rider.position.y = board.deckTop; root.add(rider); P.rider = rider;
  const squash = new THREE.Group(); rider.add(squash); P.squash = squash;
  const lean = new THREE.Group(); squash.add(lean); P.lean = lean;
  lean.scale.setScalar(scale);
  const legH = 0.3;
  const hipS = 0.58;
  const bodyG = new THREE.Group(); lean.add(bodyG); P.body = bodyG;
  const hipP = body.spine(hipS);
  bodyG.position.set(-hipP.x, legH - hipP.y, -hipP.z);
  const bodyMesh = new THREE.Mesh(body.geo, skinM); bodyMesh.castShadow = bodyMesh.receiveShadow = true; bodyG.add(bodyMesh);
  P.bodyMesh = bodyMesh; P.chili = body;
  const top = chiliTop(body, greens); bodyG.add(top.group); P.top = top.group; P.stemPivot = top.stemPivot;

  // helpers to place on the body surface
  const frameAt = (s) => {
    const C = body.spine(s), T = body.spine(Math.min(0.999, s + 0.001)).sub(body.spine(Math.max(0, s - 0.001))).normalize();
    const side = new V3().crossVectors(T, new V3(0, 0, 1)).normalize();
    const front = new V3().crossVectors(side, T).normalize();
    return { C, T, side, front, r: body.radius(s) };
  };
  P.frameAt = frameAt;

  // ---------------- face: sunglasses, brows, mouth
  const face = new THREE.Group(); bodyG.add(face); P.face = face;
  {
    const f = frameAt(0.2);
    const glasses = new THREE.Group(); P.glasses = glasses;
    const lensShape = new THREE.Shape();
    const w = 0.088, h = 0.06, rr = 0.02;
    lensShape.moveTo(-w / 2 + rr, h / 2); lensShape.lineTo(w / 2 - rr, h / 2); lensShape.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - rr);
    lensShape.lineTo(w / 2 - 0.008, -h / 2 + rr); lensShape.quadraticCurveTo(w / 2 - 0.012, -h / 2, w / 2 - rr - 0.01, -h / 2);
    lensShape.lineTo(-w / 2 + rr + 0.01, -h / 2); lensShape.quadraticCurveTo(-w / 2 + 0.012, -h / 2, -w / 2 + 0.008, -h / 2 + rr);
    lensShape.lineTo(-w / 2, h / 2 - rr); lensShape.quadraticCurveTo(-w / 2, h / 2, -w / 2 + rr, h / 2);
    const lensGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3, curveSegments: 10 });
    lensGeo.center();
    const frameGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.009, bevelSegments: 3, curveSegments: 10 });
    frameGeo.center();
    const lensM = new THREE.MeshPhysicalMaterial({ color: '#050608', roughness: 0.03, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.0, iridescence: 0.9, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600], envMapIntensity: 2.0 });
    const frameM = new THREE.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
    P.lensM = lensM;
    for (const s of [-1, 1]) {
      const lg = new THREE.Group();
      const fr = new THREE.Mesh(frameGeo, frameM); fr.castShadow = true; lg.add(fr);
      const ln = new THREE.Mesh(lensGeo, lensM); ln.position.z = 0.006; lg.add(ln);
      lg.position.set(s * 0.056, 0, -Math.abs(s) * 0.004); lg.rotation.y = s * 0.32;
      glasses.add(lg);
      // temple arm
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.11), frameM);
      arm.position.set(s * 0.105, 0.012, -0.06); arm.rotation.y = s * -0.55; glasses.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0055, 8, 16, Math.PI), frameM); bridge.scale.set(1, 0.7, 1); bridge.position.set(0, 0.012, 0.014); glasses.add(bridge);
    glasses.position.copy(f.C).addScaledVector(f.front, f.r * 0.86);
    glasses.lookAt(glasses.position.clone().add(f.front));
    face.add(glasses);
    // glint star (additive sprite)
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: TX.starSprite(), color: new THREE.Color(8, 8, 8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    gl.position.set(0.075, 0.018, 0.03); glasses.add(gl); gl.visible = false; P.glint = gl;
    // brows
    const browM = new THREE.MeshPhysicalMaterial({ color: '#2a0703', roughness: 0.5, clearcoat: 0.5 });
    P.brows = [];
    for (const s of [-1, 1]) {
      const bp = new THREE.Group();
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.05, 4, 10), browM); b.rotation.z = Math.PI / 2; bp.add(b); b.castShadow = true;
      const fb = frameAt(0.13);
      bp.position.copy(fb.C).addScaledVector(fb.front, fb.r * 0.97).addScaledVector(fb.side, -s * 0.055);
      bp.position.y += 0.005;
      bp.lookAt(bp.position.clone().add(fb.front.clone().addScaledVector(fb.side, -s * 0.5)));
      face.add(bp); P.brows.push({ g: bp, s, base: bp.position.clone() });
    }
    // mouth (projected on body cylinder)
    const fm = frameAt(0.33);
    const mg = mouthGeometry(fm.r * 1.0, 0.055, 0, true);
    const mouthM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const mouth = new THREE.Mesh(mg.geo, mouthM);
    const mp = new THREE.Group(); mp.position.copy(fm.C); mp.lookAt(fm.C.clone().add(fm.front)); mp.add(mouth); mp.rotateZ(0.08);
    face.add(mp);
    P.mouth = mouth; P.mouthNames = mg.names;
  }

  // ---------------- arms & legs
  P.arms = [];
  for (const s of [-1, 1]) {
    const f = frameAt(0.4);
    const sh = new THREE.Group();
    sh.position.copy(f.C).addScaledVector(f.side, -s * f.r * 0.92).addScaledVector(f.front, f.r * 0.1);
    bodyG.add(sh);
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), limbM); sh.add(nub);
    const ua = new THREE.Group(); sh.add(ua);
    const ul = 0.15, fl = 0.14;
    const um = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, ul, 4, 12), limbM); um.position.y = -ul / 2; um.castShadow = true; ua.add(um);
    const el = new THREE.Group(); el.position.y = -ul - 0.005; ua.add(el);
    const fmsh = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, fl, 4, 12), limbM); fmsh.position.y = -fl / 2; fmsh.castShadow = true; el.add(fmsh);
    const wr = new THREE.Group(); wr.position.y = -fl - 0.01; el.add(wr);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), limbM); palm.scale.set(0.9, 1.0, 0.6); palm.position.y = -0.022; palm.castShadow = true; wr.add(palm);
    const fingers = [];
    for (let k = 0; k < 3; k++) {
      const fg = new THREE.Group(); fg.position.set((k - 1) * 0.019, -0.045, 0); wr.add(fg);
      const fc = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.03, 4, 8), limbM); fc.position.y = -0.016; fg.add(fc);
      fingers.push(fg);
    }
    const th = new THREE.Group(); th.position.set(-s * 0.028, -0.02, 0.012); wr.add(th);
    const tc = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.026, 4, 8), limbM); tc.position.y = -0.014; th.add(tc); th.rotation.z = s * 0.7;
    P.arms.push({ sh, ua, el, wr, fingers, thumb: th, side: s });
  }
  P.legs = [];
  const shoeM = new THREE.MeshPhysicalMaterial({ color: '#f4f2ee', roughness: 0.45, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') });
  const soleM = new THREE.MeshPhysicalMaterial({ color: '#c41d12', roughness: 0.5, clearcoat: 0.4 });
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.07, legH, 0.03); lean.add(hip);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.13, 4, 12), limbM); th.position.y = -0.075; th.castShadow = true; hip.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.15; hip.add(kn);
    const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.11, 4, 12), limbM); sh.position.y = -0.065; sh.castShadow = true; kn.add(sh);
    const an = new THREE.Group(); an.position.y = -0.135; kn.add(an);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.05, 0.13, 3, 0.02), shoeM); shoe.position.set(0, -0.005, 0.025); shoe.castShadow = true; an.add(shoe);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.074, 0.016, 0.136, 2, 0.006), soleM); sole.position.set(0, -0.03, 0.025); an.add(sole);
    P.legs.push({ hip, kn, an, side: s });
  }
  P.scale = scale; P.legH = legH;
  return P;
}

export function pepperFace(P, f) {
  const inf = P.mouth.morphTargetInfluences;
  const vals = { open: clamp((f.open || 0) + (f.talk || 0) * 0.8), smile: f.smile || 0, frown: f.frown || 0, wide: f.wide || 0, smirk: f.smirk ?? 1, ooh: f.ooh || 0 };
  P.mouthNames.forEach((n, i) => { inf[i] = vals[n]; });
  P.brows.forEach((b) => {
    const raise = (f.brow || 0) + (b.s > 0 ? (f.browR || 0) : (f.browL || 0));
    b.g.position.copy(b.base); b.g.position.y += raise * 0.025;
    b.g.rotation.z = 0; b.g.rotateZ(b.s * (f.browIn || 0) * 0.4);
  });
}

// ------------------------------------------------------------------ SKATEBOARD
export function buildSkateboard() {
  const S = {};
  const g = new THREE.Group(); S.group = g;
  const len = 0.82, wid = 0.215;
  const shape = new THREE.Shape();
  const r = wid / 2;
  shape.moveTo(-len / 2 + r, -r); shape.lineTo(len / 2 - r, -r); shape.absarc(len / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-len / 2 + r, r); shape.absarc(-len / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const bend = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); const e = Math.max(0, Math.abs(x) - 0.26); p.setY(i, p.getY(i) + e * e * 3.2 + 0.0); }
    geo.computeVertexNormals(); return geo;
  };
  const wood = TX.woodTexture(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2, 6);
  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 16, steps: 1 });
  deckGeo.rotateX(Math.PI / 2);
  // subdivide-ish: extrude geometry has few verts along x; re-mesh via tessellation for bend
  const tess = new THREE.ShapeGeometry(shape, 24);
  const deckM = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.5, clearcoat: 0.6 });
  // Build deck from top+bottom tessellated shapes + side strip for smooth bending
  const mkLayer = (y, flip, mat) => {
    const gg = tess.clone(); gg.rotateX(flip ? Math.PI / 2 : -Math.PI / 2); gg.translate(0, y, 0);
    // more subdivisions along x
    return new THREE.Mesh(bend(subdivideX(gg, 40)), mat);
  };
  const gripM = new THREE.MeshPhysicalMaterial({ map: TX.gripTexture(), roughness: 0.95 });
  const botM = new THREE.MeshPhysicalMaterial({ map: TX.deckBottomTexture(), roughness: 0.4, clearcoat: 0.9 });
  const top = mkLayer(0.007, false, gripM); const bot = mkLayer(-0.007, true, botM);
  // UV for bottom graphic
  { const p = bot.geometry.attributes.position, uv = bot.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + len / 2) / len, (p.getZ(i) + r) / wid); }
  const edge = new THREE.Mesh(bend(subdivideX(new THREE.CylinderGeometry(1, 1, 1, 8), 1)), deckM); edge.visible = false;
  // side edge: tube around outline
  const outline = shape.getPoints(64).map((p) => new V3(p.x, 0, -p.y));
  const edgeCurve = new THREE.CatmullRomCurve3(outline, true);
  const eg = new THREE.TubeGeometry(edgeCurve, 160, 0.0075, 6, true);
  const deckEdge = new THREE.Mesh(bend(eg), deckM);
  const deck = new THREE.Group(); deck.add(top, bot, deckEdge);
  deck.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const wheelR = 0.028;
  const truckH = 0.045;
  const deckY = wheelR * 2 + truckH * 0.55;
  deck.position.y = deckY;
  g.add(deck);
  S.deck = deck;
  // trucks + wheels
  const alu = new THREE.MeshPhysicalMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.28 });
  const wheelM = new THREE.MeshPhysicalMaterial({ color: '#f3d36a', roughness: 0.42, sheen: 0.3, clearcoat: 0.3 });
  const prof = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; prof.push(new THREE.Vector2(wheelR * (0.55 + 0.45 * Math.sin(a)), (i / 10 - 0.5) * 0.034)); }
  prof.unshift(new THREE.Vector2(0.008, -0.017)); prof.push(new THREE.Vector2(0.008, 0.017));
  const wheelGeo = new THREE.LatheGeometry(prof, 24); wheelGeo.rotateZ(Math.PI / 2); wheelGeo.rotateY(Math.PI / 2);
  S.wheels = [];
  for (const x of [-0.27, 0.27]) {
    const hanger = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.025, 0.17, 2, 0.008), alu); hanger.position.set(x, wheelR, 0); g.add(hanger);
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.015, 0.06, 2, 0.005), alu); base.position.set(x, deckY - 0.014, 0); g.add(base);
    const king = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, deckY - wheelR, 8), alu); king.position.set(x, (deckY + wheelR) / 2, 0); g.add(king);
    for (const z of [-0.1, 0.1]) {
      const w = new THREE.Mesh(wheelGeo, wheelM); w.position.set(x, wheelR, z); w.castShadow = true; g.add(w); S.wheels.push(w);
    }
    [hanger, base, king].forEach((m) => { m.castShadow = true; });
  }
  S.deckTop = deckY + 0.012;
  S.wheelR = wheelR;
  return S;
}

// Subdivide a flat XZ geometry along X by re-sampling via a dense grid clip (simple approach: tessellate triangles)
function subdivideX(geo, n) {
  // Uniform triangle subdivision (2 levels) to give the bend enough vertices
  let g = geo.index ? geo.toNonIndexed() : geo;
  for (let level = 0; level < 3; level++) {
    const p = g.attributes.position, uv = g.attributes.uv;
    const np = [], nuv = [];
    for (let i = 0; i < p.count; i += 3) {
      const A = [p.getX(i), p.getY(i), p.getZ(i)], B = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], C = [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)];
      const ua = uv ? [uv.getX(i), uv.getY(i)] : [0, 0], ub = uv ? [uv.getX(i + 1), uv.getY(i + 1)] : [0, 0], uc = uv ? [uv.getX(i + 2), uv.getY(i + 2)] : [0, 0];
      const m = (a, b) => a.map((v, k) => (v + b[k]) / 2);
      const AB = m(A, B), BC = m(B, C), CA = m(C, A), uAB = m(ua, ub), uBC = m(ub, uc), uCA = m(uc, ua);
      const tris = [[A, AB, CA, ua, uAB, uCA], [AB, B, BC, uAB, ub, uBC], [CA, BC, C, uCA, uBC, uc], [AB, BC, CA, uAB, uBC, uCA]];
      for (const t of tris) { np.push(...t[0], ...t[1], ...t[2]); nuv.push(...t[3], ...t[4], ...t[5]); }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(nuv, 2));
  }
  g.computeVertexNormals();
  return g;
}
