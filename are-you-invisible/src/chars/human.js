// Procedural semi-realistic human rig (Sal + pedestrians) with an expressive face.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fabric, skin as skinMat, ghostify } from '../lib/materials.js';
import { lerp, clamp } from '../lib/anim.js';
import * as TX from '../lib/textures.js';

const V3 = THREE.Vector3;
const cap = (r, len, mat, seg = 16) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const sph = (r, mat, ws = 32, hs = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat); m.castShadow = m.receiveShadow = true; return m; };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };

// Mouth: fan geometry projected on a sphere, with morph targets.
// Base = neutral closed line. Targets: open, smile, frown, wide, smirk, ooh
export function mouthGeometry(R, width, yC, cyl = false) {
  const N = 40;
  const shapes = {
    neutral: { w: 1, up: 0.05, dn: 0.07, curve: 0.0, skew: 0 },
    open:    { w: 0.92, up: 0.30, dn: 0.75, curve: 0.0, skew: 0 },
    smile:   { w: 1.15, up: 0.06, dn: 0.32, curve: 0.40, skew: 0 },
    frown:   { w: 0.95, up: 0.06, dn: 0.08, curve: -0.42, skew: 0 },
    wide:    { w: 1.25, up: 0.55, dn: 1.15, curve: -0.05, skew: 0 },
    smirk:   { w: 1.05, up: 0.04, dn: 0.10, curve: 0.10, skew: 0.38 },
    ooh:     { w: 0.55, up: 0.40, dn: 0.50, curve: 0.0, skew: 0 },
  };
  const build = (s) => {
    const pts = [new V3(0, 0, 0)];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const cx = Math.cos(a), sy = Math.sin(a);
      const x = cx * width * s.w;
      let y = (sy > 0 ? s.up : s.dn) * sy * width * 0.5;
      const xn = x / (width * s.w);
      y += s.curve * width * 0.5 * (xn * xn - 0.3) + s.skew * width * 0.5 * (xn * 0.5 + 0.5) * (xn * xn);
      pts.push(new V3(x, y, 0));
    }
    pts[0].y = (pts[N / 4].y + pts[(3 * N) / 4].y) / 2 + s.curve * width * 0.5 * -0.3;
    // project onto sphere
    return pts.map((p) => {
      const yy = p.y + yC;
      const z = Math.sqrt(Math.max(0, R * R - p.x * p.x - (cyl ? 0 : yy * yy))) + 0.0025;
      return new V3(p.x, yy, z);
    });
  };
  const base = build(shapes.neutral);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(base.length * 3);
  base.forEach((p, i) => p.toArray(pos, i * 3));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < N; i++) idx.push(0, 1 + i, 1 + ((i + 1) % N));
  geo.setIndex(idx);
  const col = new Float32Array(base.length * 3);
  for (let i = 0; i < base.length; i++) { const k = i === 0 ? 0.0 : Math.max(0, -Math.sin(((i - 1) / N) * Math.PI * 2)); col.set([0.16 + 0.35 * k, 0.03 + 0.04 * k, 0.04 + 0.05 * k], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const names = ['open', 'smile', 'frown', 'wide', 'smirk', 'ooh'];
  geo.morphAttributes.position = names.map((n) => {
    const p = build(shapes[n]); const a = new Float32Array(p.length * 3);
    p.forEach((v, i) => { a[i * 3] = v.x - base[i].x; a[i * 3 + 1] = v.y - base[i].y; a[i * 3 + 2] = v.z - base[i].z; });
    return new THREE.BufferAttribute(a, 3);
  });
  geo.morphTargetsRelative = true;
  geo.computeVertexNormals();
  return { geo, names };
}

export const FACES = {
  neutral:  { brow: 0, browIn: 0, lid: 0.15, open: 0, smile: 0.1, frown: 0, wide: 0, smirk: 0, ooh: 0, pupil: 1 },
  hopeful:  { brow: 0.55, browIn: 0.35, lid: 0.0, open: 0.25, smile: 1, frown: 0, wide: 0, smirk: 0, ooh: 0, pupil: 1.1 },
  deflated: { brow: -0.15, browIn: 0.85, lid: 0.45, open: 0, smile: 0, frown: 1, wide: 0, smirk: 0, ooh: 0, pupil: 0.9 },
  shocked:  { brow: 1.0, browIn: 0.4, lid: -0.15, open: 0.2, smile: 0, frown: 0.2, wide: 0, smirk: 0, ooh: 1, pupil: 0.6 },
  panicked: { brow: 1.0, browIn: 1.0, lid: -0.2, open: 0.2, smile: 0, frown: 0.3, wide: 1, smirk: 0, ooh: 0, pupil: 0.45 },
  smug:     { brow: 0.1, browIn: -0.35, lid: 0.4, open: 0, smile: 0.35, frown: 0, wide: 0, smirk: 1, ooh: 0, pupil: 1, browAsym: 0.7 },
  happy:    { brow: 0.45, browIn: 0.1, lid: 0.25, open: 0.55, smile: 1, frown: 0, wide: 0.2, smirk: 0, ooh: 0, pupil: 1.1 },
  phone:    { brow: -0.1, browIn: 0, lid: 0.55, open: 0, smile: 0, frown: 0.25, wide: 0, smirk: 0, ooh: 0, pupil: 1 },
  flat:     { brow: 0.9, browIn: 0.6, lid: 0.0, open: 0.3, smile: 0, frown: 0.2, wide: 0.4, smirk: 0, ooh: 0.6, pupil: 0.5 },
};
export function mixFace(a, b, k) {
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = lerp(a[key] ?? 0, b[key] ?? 0, k);
  return o;
}

export function buildHuman(opt = {}) {
  const o = Object.assign({
    height: 1.72, girth: 1.0, belly: 0.0, skin: '#d9a07a', shirt: '#888', pants: '#555', shoes: '#222', hair: '#2b1d14',
    mustache: false, apron: false, hairStyle: 'short', beanie: null, hood: null, ghost: false, seed: 1, headScale: 1, eyeColor: '#4a2e1a',
    coatLen: 0, phone: false, sign: false,
  }, opt);
  const S = o.height / 1.72;
  const R = {}; // rig
  const mats = [];
  const M = (m) => { if (o.ghost) ghostify(m); mats.push(m); return m; };
  const shirtM = M(fabric(o.shirt, { sheen: 0.55, roughness: 0.82 }));
  const pantsM = M(fabric(o.pants, { sheen: 0.4, roughness: 0.88 }));
  const skinM = M(skinMat(o.skin));
  const shoeM = M(new THREE.MeshPhysicalMaterial({ color: o.shoes, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  const hairM = M(new THREE.MeshPhysicalMaterial({ color: o.hair, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(o.hair).lerp(new THREE.Color('#ffffff'), 0.3), sheenRoughness: 0.35 }));
  const eyeWhiteM = M(new THREE.MeshPhysicalMaterial({ color: '#f4f1ec', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const irisM = M(new THREE.MeshPhysicalMaterial({ color: o.eyeColor, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }));
  const pupilM = M(new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }));
  const mouthM = M(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -2 }));
  R.mats = mats; R.skinM = skinM; R.shirtM = shirtM; R.pantsM = pantsM;

  const root = new THREE.Group(); R.root = root;
  const legLen = 0.8 * S;
  const hips = grp(root, 0, legLen, 0); R.hips = hips;
  const g = o.girth;

  // pelvis / pants
  {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2((0.15 + 0.03 * Math.sin(k * Math.PI)) * g * S + o.belly * 0.04, -0.1 * S + k * 0.2 * S)); }
    const pel = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), pantsM); pel.scale.z = 0.78; pel.castShadow = pel.receiveShadow = true; hips.add(pel);
  }
  // legs
  R.legs = [];
  for (const s of [-1, 1]) {
    const thigh = grp(hips, s * 0.09 * g * S, -0.04 * S, 0);
    const tl = 0.36 * S, sl = 0.36 * S;
    const tm = cap(0.072 * g * S, tl, pantsM); tm.position.y = -tl / 2; thigh.add(tm);
    const knee = grp(thigh, 0, -tl - 0.02 * S, 0);
    const sm = cap(0.058 * g * S, sl, pantsM); sm.position.y = -sl / 2; knee.add(sm);
    const ankle = grp(knee, 0, -sl - 0.03 * S, 0);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.11 * S, 0.08 * S, 0.27 * S, 3, 0.035 * S), shoeM);
    shoe.position.set(0, -0.025 * S, 0.06 * S); shoe.castShadow = shoe.receiveShadow = true; ankle.add(shoe);
    R.legs.push({ thigh, knee, ankle, side: s });
  }
  // torso (lathe barrel)
  const spine = grp(hips, 0, 0.06 * S, 0); R.spine = spine;
  {
    const pts = [];
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const k = i / n, y = k * 0.62 * S;
      let r = 0.16 + 0.05 * Math.sin(k * Math.PI * 0.9) + o.belly * 0.08 * Math.exp(-Math.pow((k - 0.32) / 0.22, 2));
      r += 0.03 * Math.exp(-Math.pow((k - 0.78) / 0.12, 2)); // chest
      if (k > 0.86) r *= Math.cos((k - 0.86) / 0.14 * Math.PI * 0.42);
      pts.push(new THREE.Vector2(Math.max(0.055, r * g * S), y));
    }
    const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), shirtM);
    torso.scale.z = 0.78; torso.position.y = -0.04 * S; torso.castShadow = torso.receiveShadow = true;
    spine.add(torso); R.torso = torso;
    // collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075 * S, 0.018 * S, 10, 28), shirtM); collar.rotation.x = Math.PI / 2; collar.position.y = 0.57 * S; collar.scale.y = 0.85; spine.add(collar);
    // buttons
    if (!o.coatLen) for (let i = 0; i < 4; i++) { const b = sph(0.009 * S, M(new THREE.MeshPhysicalMaterial({ color: '#f0e8d8', roughness: 0.3, clearcoat: 1 })), 10, 8); b.position.set(0, (0.18 + i * 0.1) * S, 0.0); spine.add(b); b.position.z = (0.16 + 0.05 * Math.sin((0.18 + i * 0.1) / 0.62 * Math.PI * 0.9) + o.belly * 0.08 * Math.exp(-Math.pow(((0.18 + i * 0.1) / 0.62 - 0.32) / 0.22, 2))) * g * S * 0.78 + 0.002; R.buttons = (R.buttons || []).concat(b); }
    if (o.coatLen) {
      const cpts = [];
      for (let i = 0; i <= 12; i++) { const k = i / 12; cpts.push(new THREE.Vector2((0.2 + 0.02 * k) * g * S, -o.coatLen * S * (1 - k) + k * 0.1 * S)); }
      const coat = new THREE.Mesh(new THREE.LatheGeometry(cpts, 36), shirtM); coat.scale.z = 0.8; coat.castShadow = true; coat.position.y = -0.02 * S;
      const coatPivot = grp(spine, 0, 0, 0); coatPivot.add(coat); R.coat = coatPivot;
    }
  }
  // apron
  if (o.apron) {
    const apM = M(fabric('#cfc4b2', { sheen: 0.5, roughness: 0.85 }));
    apM.side = THREE.DoubleSide;
    const top = [];
    const torsoR = (k) => 0.16 + 0.05 * Math.sin(k * Math.PI * 0.9) + o.belly * 0.08 * Math.exp(-Math.pow((k - 0.32) / 0.22, 2));
    for (let i = 0; i <= 16; i++) { const k = 0.05 + (i / 16) * 0.75; top.push(new THREE.Vector2((torsoR(k) + 0.012) * g * S, k * 0.62 * S - 0.04 * S)); }
    const apTop = new THREE.Mesh(new THREE.LatheGeometry(top, 24, -0.75, 1.5), apM); apTop.scale.z = 0.79; apTop.castShadow = true; spine.add(apTop);
    // skirt part hinged at waist
    const pivot = grp(spine, 0, 0.0, 0);
    const sk = [];
    const r0 = (torsoR(0.05) + 0.012) * g * S;
    for (let i = 0; i <= 10; i++) { const k = i / 10; sk.push(new THREE.Vector2(r0 + k * 0.03 * S, -k * 0.42 * S)); }
    sk.reverse();
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(sk, 24, -0.75, 1.5), apM); skirt.scale.z = 0.8; skirt.castShadow = true;
    pivot.add(skirt); R.apronSkirt = pivot;
    // pocket
    const pocket = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * S, 0.1 * S), apM); pocket.position.set(0, -0.12 * S, r0 * 0.8 + 0.012); pivot.add(pocket);
    // straps
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.1 * S, 0.008 * S, 6, 24, Math.PI), apM); strap.position.set(0, 0.5 * S, 0.06 * S); strap.rotation.x = -0.5; spine.add(strap);
  }
  const chest = grp(spine, 0, 0.5 * S, 0); R.chest = chest;
  // neck + head
  const neck = grp(chest, 0, 0.07 * S, 0); R.neck = neck;
  const nm = cap(0.055 * S, 0.06 * S, skinM); nm.position.y = 0.02 * S; neck.add(nm);
  const head = grp(neck, 0, 0.17 * S, 0.01 * S); R.head = head;
  const HR = 0.125 * S * o.headScale;
  {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(HR, 48, 36), skinM); skull.scale.set(0.98, 1.1, 1.0); skull.castShadow = skull.receiveShadow = true; head.add(skull);
    const jaw = sph(HR * 0.78, skinM, 32, 24); jaw.position.set(0, -HR * 0.42, HR * 0.12); jaw.scale.set(1.08, 0.75, 0.95); head.add(jaw);
    for (const s of [-1, 1]) {
      const cheek = sph(HR * 0.32, skinM, 24, 16); cheek.position.set(s * HR * 0.46, -HR * 0.22, HR * 0.62); head.add(cheek); R['cheek' + s] = cheek;
      const ear = sph(HR * 0.22, skinM, 20, 14); ear.scale.set(0.45, 1, 0.8); ear.position.set(s * HR * 0.98, -HR * 0.02, -HR * 0.05); head.add(ear);
    }
    const nose = sph(HR * (o.mustache ? 0.27 : 0.18), skinM, 32, 24); nose.position.set(0, -HR * 0.15, HR * 1.02); nose.scale.set(1, 0.95, 0.9); head.add(nose); R.nose = nose;
    // eyes
    R.eyes = [];
    const eR = HR * 0.22;
    for (const s of [-1, 1]) {
      const eg = grp(head, s * HR * 0.36, HR * 0.14, HR * 0.8);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(eR, 32, 24), eyeWhiteM); eg.add(ball);
      const look = grp(eg);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(eR * 0.68, 24, 16), irisM); iris.scale.z = 0.32; iris.position.z = eR * 0.8; look.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(eR * 0.34, 20, 12), pupilM); pupil.scale.z = 0.3; pupil.position.z = eR * 0.95; look.add(pupil);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(eR * 0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(eR * 0.25, eR * 0.3, eR * 1.0); look.add(hl);
      // lids: upper and lower shells
      const lidGeo = new THREE.SphereGeometry(eR * 1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const upper = new THREE.Mesh(lidGeo, skinM); upper.castShadow = false;
      const upPivot = grp(eg); upPivot.add(upper);
      const low = new THREE.Mesh(new THREE.SphereGeometry(eR * 1.1, 32, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), skinM);
      const lowPivot = grp(eg); lowPivot.add(low);
      // brow
      const bp = grp(head, s * HR * 0.37, HR * 0.42, HR * 0.86);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(HR * 0.07, HR * 0.3, 4, 12), hairM);
      brow.rotation.z = Math.PI / 2; brow.scale.set(1, 1, 0.6); bp.add(brow); brow.castShadow = true;
      R.eyes.push({ group: eg, look, pupil, upPivot, lowPivot, brow: bp, side: s, ball });
    }
    // mouth
    const mg = mouthGeometry(HR * 1.0, HR * 0.34, -HR * 0.48);
    const mouth = new THREE.Mesh(mg.geo, mouthM);
    mouth.position.z = HR * 0.12 * 0.0;
    mouth.scale.set(1, 1, 1);
    const mouthPivot = grp(head, 0, 0, HR * 0.05); mouthPivot.add(mouth);
    R.mouth = mouth; R.mouthNames = mg.names;
    // hair
    if (o.hairStyle === 'sal') {
      const bandGeo = new THREE.TorusGeometry(HR * 0.95, HR * 0.17, 12, 40, Math.PI * 1.2); bandGeo.rotateZ(-Math.PI * 0.1);
      const band = new THREE.Mesh(bandGeo, hairM); band.rotation.x = -Math.PI / 2 - 0.15; band.position.set(0, -HR * 0.02, -HR * 0.06); band.scale.set(1, 1.05, 1.6);
      band.castShadow = true; head.add(band);
      R.hairStrands = grp(head, 0, HR * 1.0, 0);
      for (let i = 0; i < 4; i++) {
        const st = new THREE.Mesh(new THREE.TorusGeometry(HR * 0.7, HR * 0.025, 6, 24, Math.PI * 0.7), hairM);
        st.rotation.y = Math.PI / 2; st.rotation.x = 0; st.position.set((i - 1.5) * HR * 0.12, -HR * 0.62, 0); st.rotation.z = -0.1;
        R.hairStrands.add(st);
      }
      // temples grey
      for (const s of [-1, 1]) { const t = sph(HR * 0.25, M(new THREE.MeshPhysicalMaterial({ color: '#6b6158', roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#bbbbbb') })), 16, 12); t.scale.set(0.5, 1, 0.9); t.position.set(s * HR * 0.92, HR * 0.2, -HR * 0.15); head.add(t); }
    } else if (o.hairStyle === 'short') {
      const hc = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.48), hairM);
      hc.scale.set(1.0, 1.12, 1.03); hc.rotation.x = -0.3; hc.position.y = HR * 0.06; hc.castShadow = true; head.add(hc);
    } else if (o.hairStyle === 'long') {
      const hc = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.07, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM);
      hc.scale.set(1.02, 1.14, 1.05); hc.rotation.x = -0.55; hc.position.y = HR * 0.02; hc.castShadow = true; head.add(hc);
      const back = cap(HR * 0.6, HR * 0.8, hairM); back.position.set(0, -HR * 0.6, -HR * 0.55); back.scale.z = 0.6; head.add(back); R.ponytail = back;
    }
    if (o.beanie) {
      const bm = M(fabric(o.beanie, { sheen: 0.8, roughness: 0.9 }));
      const b = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.09, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), bm); b.scale.set(1, 1.15, 1.04); b.position.y = HR * 0.12; b.rotation.x = -0.15; b.castShadow = true; head.add(b);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(HR * 1.06, HR * 0.09, 10, 36), bm); rim.rotation.x = Math.PI / 2 - 0.15; rim.position.y = HR * 0.18; head.add(rim);
    }
    if (o.hood) {
      const hm = M(fabric(o.hood, { sheen: 0.6, roughness: 0.9 }));
      const h = new THREE.Mesh(new THREE.TorusGeometry(HR * 0.95, HR * 0.28, 12, 36, Math.PI * 1.3), hm);
      h.rotation.set(0, Math.PI / 2, 0); h.rotateX(0); h.position.set(0, -HR * 0.6, -HR * 0.6); h.rotation.z = Math.PI * 0.35;
      h.castShadow = true; neck.add(h);
    }
    if (o.mustache) {
      const mm = M(new THREE.MeshPhysicalMaterial({ color: '#2a1a10', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#8a6a50'), sheenRoughness: 0.3 }));
      const must = grp(head, 0, -HR * 0.33, HR * 0.98); R.mustache = must;
      for (const s of [-1, 1]) {
        const wing = grp(must); wing.userData.side = s;
        for (let i = 0; i < 6; i++) {
          const k = i / 5;
          const tuft = sph(HR * (0.17 - k * 0.07), mm, 20, 14);
          tuft.scale.set(1.5, 0.75, 0.8);
          tuft.position.set(s * HR * (0.08 + k * 0.48), -HR * (0.02 + Math.sin(k * Math.PI) * 0.06) + k * k * HR * 0.22, -HR * k * k * 0.3);
          tuft.rotation.z = s * (-0.2 - k * 0.9);
          wing.add(tuft);
        }
        R['must' + s] = wing;
      }
    }
  }
  // arms
  R.arms = [];
  for (const s of [-1, 1]) {
    const sh = grp(chest, s * 0.2 * g * S, 0.02 * S, 0);
    const shBall = sph(0.07 * g * S, shirtM, 20, 14); sh.add(shBall);
    const ul = 0.27 * S, fl = 0.25 * S;
    const um = cap(0.058 * g * S, ul, shirtM); um.position.y = -ul / 2; sh.add(um);
    const el = grp(sh, 0, -ul - 0.02 * S, 0);
    const fm = cap(0.047 * g * S, fl, o.coatLen ? shirtM : skinM); fm.position.y = -fl / 2; el.add(fm);
    if (!o.coatLen) { const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * g * S, 0.06 * g * S, 0.06 * S, 20), shirtM); cuff.position.y = 0.0; el.add(cuff); }
    const wr = grp(el, 0, -fl - 0.03 * S, 0);
    const hand = new THREE.Group(); wr.add(hand);
    const palm = sph(0.048 * S, skinM, 20, 14); palm.scale.set(0.85, 1.1, 0.55); palm.position.y = -0.03 * S; hand.add(palm);
    const fingers = grp(hand, 0, -0.07 * S, 0);
    for (let f = 0; f < 4; f++) { const fc = cap(0.0125 * S, 0.045 * S, skinM, 8); fc.position.set((f - 1.5) * 0.022 * S, -0.02 * S, 0.005 * S); fingers.add(fc); }
    const thumb = cap(0.014 * S, 0.035 * S, skinM, 8); thumb.position.set(-s * 0.035 * S, -0.04 * S, 0.02 * S); thumb.rotation.z = s * 0.6; hand.add(thumb);
    R.arms.push({ sh, el, wr, hand, fingers, side: s });
  }
  // props: phone
  if (o.phone) {
    const ph = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.15, 0.01, 2, 0.006), M(new THREE.MeshPhysicalMaterial({ color: '#15171a', metalness: 0.6, roughness: 0.3, clearcoat: 1 })));
    ph.add(body);
    const scrOff = TX.phoneScreenTexture(o.seed, false), scrOn = TX.phoneScreenTexture(o.seed, true);
    const scrM = M(new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: scrOff, emissiveIntensity: 0.5, roughness: 0.15 }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.138), scrM); scr.position.z = 0.0055; ph.add(scr);
    R.phone = ph; R.phoneScreen = { mat: scrM, on: scrOn, off: scrOff };
    const hand = R.arms[0].hand; // left hand
    ph.position.set(0, -0.09 * S, 0.035 * S); ph.rotation.set(-1.2, 0, 0); hand.add(ph);
  }
  R.S = S; R.HR = HR; R.o = o; R.legLen = legLen;
  R.root.traverse((x) => { if (x.isMesh && x.castShadow === undefined) x.castShadow = true; });
  return R;
}

// ------------------------------------------------------------ POSING HELPERS
export function resetPose(R) {
  R.hips.position.set(0, R.legLen, 0); R.hips.rotation.set(0, 0, 0);
  R.spine.rotation.set(0, 0, 0); R.chest.rotation.set(0, 0, 0); R.neck.rotation.set(0, 0, 0); R.head.rotation.set(0, 0, 0);
  for (const l of R.legs) { l.thigh.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.ankle.rotation.set(0, 0, 0); }
  for (const a of R.arms) { a.sh.rotation.set(0, 0, a.side * 0.12); a.el.rotation.set(-0.15, 0, 0); a.wr.rotation.set(0, 0, 0); a.fingers.rotation.set(0, 0, 0); }
  R.root.scale.set(1, 1, 1);
}

// Walk / run cycle. phase in radians, amt 0..1, run 0..1
export function walkPose(R, phase, amt = 1, run = 0) {
  const A = lerp(0.42, 0.85, run) * amt;
  const kneeA = lerp(0.75, 1.5, run) * amt;
  R.legs.forEach((l, i) => {
    const ph = phase + i * Math.PI;
    const sw = Math.sin(ph);
    l.thigh.rotation.x = -A * sw - run * 0.25 * amt;
    const kb = Math.max(0, Math.cos(ph)) ** 1.4 * kneeA + 0.08 * amt;
    l.knee.rotation.x = kb;
    l.ankle.rotation.x = -l.thigh.rotation.x * 0.35 - kb * 0.3 + Math.max(0, -sw) * 0.2 * amt;
  });
  R.arms.forEach((a, i) => {
    const ph = phase + (i === 0 ? Math.PI : 0) ;
    a.sh.rotation.x = Math.sin(ph) * lerp(0.35, 0.95, run) * amt;
    a.el.rotation.x = -lerp(0.25, 1.4, run) * amt - 0.1;
  });
  const bob = Math.abs(Math.cos(phase)) * lerp(0.025, 0.06, run) * R.S * amt;
  R.hips.position.y = R.legLen - 0.02 * R.S * amt + bob - run * 0.05 * R.S * amt;
  R.hips.rotation.z = Math.sin(phase) * 0.04 * amt;
  R.hips.rotation.y = Math.sin(phase) * 0.08 * amt;
  R.spine.rotation.y = -Math.sin(phase) * 0.12 * amt;
  R.spine.rotation.x = run * 0.35 * amt;
  R.head.rotation.x = -run * 0.2 * amt;
}

// Apply a face expression object
export function applyFace(R, f, t = 0, blinkTimes = null) {
  const HR = R.HR;
  let blink = 0;
  if (blinkTimes) for (const bt of blinkTimes) { const d = Math.abs(t - bt); if (d < 0.09) blink = Math.max(blink, 1 - d / 0.09); }
  R.eyes.forEach((e) => {
    const s = e.side;
    const asym = (f.browAsym || 0) * (s > 0 ? 1 : -0.6);
    const wink = (f.winkR && s > 0 ? f.winkR : 0) + (f.winkL && s < 0 ? f.winkL : 0);
    const lid = clamp(Math.max(f.lid + blink * (1 - f.lid), wink), -0.3, 1);
    e.upPivot.rotation.x = lerp(-1.15, 0.48, (lid + 0.3) / 1.3);
    e.lowPivot.rotation.x = lerp(0.1, -0.35, clamp(f.smile * 0.5 + f.lid * 0.3 + wink * 0.6));
    e.brow.position.y = HR * (0.42 + 0.14 * (f.brow + asym) - wink * 0.05);
    e.brow.rotation.z = -s * 0.38 * f.browIn + (f.browAsym ? -s * 0.12 * f.browAsym : 0);
    e.look.rotation.set(-(f.lookY || 0) * 0.35, (f.lookX || 0) * 0.45, 0);
    const p = f.pupil ?? 1; e.pupil.scale.set(p, p, 0.3);
  });
  const inf = R.mouth.morphTargetInfluences;
  const talk = f.talk || 0;
  const vals = { open: clamp(f.open + talk * 0.7), smile: f.smile, frown: f.frown, wide: f.wide, smirk: f.smirk, ooh: f.ooh };
  R.mouthNames.forEach((n, i) => { inf[i] = vals[n] || 0; });
  if (R.mustache) {
    const lift = f.smile * 0.08 + f.smirk * 0.12 - f.frown * 0.1 + (f.wide || 0) * 0.08 + talk * 0.05;
    R['must-1'].rotation.z = -lift * (1 - (f.smirk || 0) * 0.8);
    R['must1'].rotation.z = lift * (1 + (f.smirk || 0) * 0.6);
    R.mustache.position.y = -HR * 0.33 + (f.wide || 0) * HR * 0.06 + talk * HR * 0.02;
  }
  for (const s of [-1, 1]) { const c = R['cheek' + s]; if (c) c.position.y = -HR * 0.22 + (f.smile + (f.smirk || 0) * (s > 0 ? 1 : 0.2)) * HR * 0.06; }
}

// Mouth talk flap from a deterministic syllable pattern
export function talkAmount(t, t0, t1, rate = 9) {
  if (t < t0 || t > t1) return 0;
  const x = (t - t0) * rate;
  const env = Math.min(1, (t - t0) * 12) * Math.min(1, (t1 - t) * 8);
  return env * (0.5 + 0.5 * Math.sin(x * Math.PI * 2)) * (0.6 + 0.4 * Math.sin(x * 1.7 + 1.3));
}
