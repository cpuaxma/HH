// Sal's shop, the street, distant city, props.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from '../lib/textures.js';
import { rng } from '../lib/anim.js';
import { wetGround, fabric } from '../lib/materials.js';
import { CONFIG } from '../config.js';

const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

function brickMat(tx, scaleM = 1.8, extra = {}) {
  for (const k of ['map', 'bump', 'rough']) { tx[k].wrapS = tx[k].wrapT = THREE.RepeatWrapping; tx[k].repeat.set(1 / scaleM, 1 / scaleM); }
  return new THREE.MeshPhysicalMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 2.2, roughnessMap: tx.rough, roughness: 1, ...extra });
}

function rectPath(p, x0, y0, x1, y1) { p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.lineTo(x0, y0); }

export function buildCity(scene) {
  const C = { group: new THREE.Group() };
  const G = C.group; scene.add(G);

  // ------------------------------------------------ textures
  const brickA = TX.brickTextures({ seed: 3, base: [158, 64, 44] });
  const brickB = TX.brickTextures({ seed: 8, base: [120, 92, 78] });
  const brickC = TX.brickTextures({ seed: 13, base: [104, 56, 48] });
  const conc = TX.concreteTextures({});
  const asph = TX.asphaltTextures({});
  const puddles = TX.puddleMask({});

  const shopBrick = brickMat(brickA);
  const leftBrick = brickMat(brickB);
  const rightBrick = brickMat(brickC);

  const trimMat = new THREE.MeshPhysicalMaterial({ color: '#1d2a24', roughness: 0.38, metalness: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const stoneMat = new THREE.MeshPhysicalMaterial({ color: '#b5ab9c', roughness: 0.8, bumpMap: conc.bump, bumpScale: 1 });
  C.mats = { shopBrick, leftBrick, rightBrick, trimMat };

  // ------------------------------------------------ SHOP FACADE (holes for window + door)
  {
    const s = new THREE.Shape();
    rectPath(s, -3.6, 0, 3.6, 7.2);
    const win = new THREE.Path(); rectPath(win, -3.15, 0.62, -0.25, 2.55); s.holes.push(win);
    const door = new THREE.Path(); rectPath(door, 0.35, 0.12, 1.65, 2.55); s.holes.push(door);
    for (const x of [-3.0, -0.6, 1.8]) { const w = new THREE.Path(); rectPath(w, x, 4.65, x + 1.3, 6.15); s.holes.push(w); }
    const geo = new THREE.ShapeGeometry(s);
    const facade = shadow(new THREE.Mesh(geo, shopBrick), false, true);
    G.add(facade);
    // frames
    const frame = (x0, y0, x1, y1, d = 0.1, t = 0.09) => {
      const grp = new THREE.Group();
      const w = x1 - x0, h = y1 - y0;
      const parts = [[x0 + w / 2, y1 + t / 2, w + 2 * t, t], [x0 + w / 2, y0 - t / 2, w + 2 * t, t], [x0 - t / 2, y0 + h / 2, t, h], [x1 + t / 2, y0 + h / 2, t, h]];
      for (const [cx, cy, ww, hh] of parts) {
        const m = shadow(new THREE.Mesh(new RoundedBoxGeometry(ww, hh, d, 2, 0.015), trimMat));
        m.position.set(cx, cy, d / 2 - 0.02); grp.add(m);
      }
      G.add(grp); return grp;
    };
    frame(-3.15, 0.62, -0.25, 2.55, 0.14, 0.11);
    frame(0.35, 0.12, 1.65, 2.55, 0.14, 0.1);
    for (const x of [-3.0, -0.6, 1.8]) {
      frame(x, 4.65, x + 1.3, 6.15, 0.1, 0.07);
      const sill = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.22), stoneMat)); sill.position.set(x + 0.65, 4.58, 0.08); G.add(sill);
      // upper window: dark glass + curtain
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshPhysicalMaterial({ color: '#0d1218', roughness: 0.05, metalness: 0.1, clearcoat: 1 }));
      g.position.set(x + 0.65, 5.4, -0.05); G.add(g);
      const cur = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.4, 8, 1), fabric('#d8c8a8', { sheen: 0.4 }));
      const pos = cur.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 40) * 0.025);
      cur.geometry.computeVertexNormals(); cur.position.set(x + 0.3, 5.4, -0.1); G.add(cur);
    }
    // window mullion
    const mull = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.93, 0.06), trimMat)); mull.position.set(-1.7, 1.585, 0.0); G.add(mull);
    // kick plate below window
    const kick = shadow(new THREE.Mesh(new RoundedBoxGeometry(3.15, 0.5, 0.16, 2, 0.02), trimMat)); kick.position.set(-1.7, 0.37, 0.04); G.add(kick);
    // cornice + pilasters
    const cornice = shadow(new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.35, 0.45, 2, 0.04), stoneMat)); cornice.position.set(0, 7.05, 0.18); G.add(cornice);
    const belt = shadow(new THREE.Mesh(new RoundedBoxGeometry(7.4, 0.18, 0.2, 2, 0.03), stoneMat)); belt.position.set(0, 4.42, 0.08); G.add(belt);
    for (const x of [-3.55, 3.55]) { const p = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.35, 7.0, 0.24, 2, 0.03), shopBrick)); p.position.set(x, 3.5, 0.1); G.add(p); }
  }

  // ------------------------------------------------ INTERIOR (seen through glass)
  {
    const inter = new THREE.Group(); G.add(inter);
    const wallM = new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.9 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), wallM); back.position.set(-1, 1.5, -4); inter.add(back);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(-1, 0.05, -2); inter.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), wallM); ceil.rotation.x = Math.PI / 2; ceil.position.set(-1, 3.0, -2); inter.add(ceil);
    for (const x of [-3.5, 1.9]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.2), wallM); sw.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; sw.position.set(x, 1.5, -2); inter.add(sw); }
    const r = rng(17);
    const shelfM = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.7 });
    const prodCols = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9', '#8e44ad', '#ecf0f1', '#d35400'];
    for (let row = 0; row < 4; row++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.05, 0.4), shelfM); sh.position.set(-1, 0.5 + row * 0.6, -3.75); inter.add(sh);
      for (let k = 0; k < 18; k++) {
        const w = 0.12 + r() * 0.15, h = 0.15 + r() * 0.3;
        const p = new THREE.Mesh(r() < 0.5 ? new THREE.BoxGeometry(w, h, 0.15) : new THREE.CylinderGeometry(w / 2, w / 2, h, 12),
          new THREE.MeshPhysicalMaterial({ color: prodCols[(r() * prodCols.length) | 0], roughness: 0.4, clearcoat: 0.5 }));
        p.position.set(-3.6 + k * 0.31 + r() * 0.05, 0.53 + row * 0.6 + h / 2, -3.72); inter.add(p);
      }
    }
    const counter = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.0, 0.7, 2, 0.04), new THREE.MeshPhysicalMaterial({ color: '#5a2a1a', roughness: 0.5, clearcoat: 0.6 }));
    counter.position.set(-0.4, 0.5, -2.2); inter.add(counter);
    // register on counter
    const reg = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.3, 0.4, 2, 0.03), new THREE.MeshPhysicalMaterial({ color: '#b8a36a', metalness: 0.8, roughness: 0.3 }));
    reg.position.set(-0.1, 1.15, -2.2); inter.add(reg);
    // pendant lamps
    C.pendants = [];
    for (const x of [-2.2, -0.2]) {
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.25, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#1a1a1a', metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }));
      shade.position.set(x, 2.6, -1.8); inter.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcc88') }));
      bulb.position.set(x, 2.5, -1.8); inter.add(bulb); C.pendants.push(bulb);
    }
    C.interior = inter;
  }

  // ------------------------------------------------ GLASS (tint layer + additive dielectric reflection layer)
  {
    const tint = new THREE.MeshPhysicalMaterial({ color: '#0c1418', roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false });
    const refl = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 2.2, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02 });
    C.glassReflMat = refl;
    const addGlass = (x0, y0, x1, y1, z = -0.03) => {
      const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
      const a = new THREE.Mesh(geo, tint); a.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); a.renderOrder = 2; G.add(a);
      const b = new THREE.Mesh(geo, refl); b.position.copy(a.position); b.position.z += 0.002; b.renderOrder = 3; G.add(b);
    };
    addGlass(-3.15, 0.62, -0.25, 2.55);
    addGlass(0.35, 0.12, 1.65, 2.55, -0.06);
    // door frame bar + handle
    const bar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.05), trimMat)); bar.position.set(1.0, 1.15, -0.03); G.add(bar);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 12), new THREE.MeshPhysicalMaterial({ color: '#d8b36a', metalness: 1, roughness: 0.2 }));
    handle.position.set(1.48, 1.25, 0.03); G.add(handle);
  }

  // ------------------------------------------------ DOOR BELL
  {
    const bell = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: '#d9a74a', metalness: 1, roughness: 0.18, clearcoat: 0.5 });
    const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(0.02 + 0.075 * Math.pow(k, 1.6), -k * 0.12)); }
    const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), brass); bell.add(b);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.18), brass); arm.position.set(0, 0.02, -0.08); bell.add(arm);
    bell.position.set(1.0, 2.5, 0.2);
    shadow(b); G.add(bell); C.bell = bell;
  }

  // ------------------------------------------------ AWNING (striped fabric with scalloped valance)
  {
    const stripes = TX.stripeTexture({});
    stripes.wrapS = THREE.RepeatWrapping; stripes.repeat.set(1, 1);
    const mat = fabric('#ffffff', { map: stripes, sheen: 0.7, roughness: 0.78 });
    mat.side = THREE.DoubleSide;
    const W = 5.4, depth = 1.45;
    const geo = new THREE.PlaneGeometry(W, depth, 40, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), v = (pos.getY(i) + depth / 2) / depth; // 0 at front, 1 at wall
      const y = 2.68 + v * 0.55 + Math.sin(v * Math.PI) * 0.06;
      const z = (1 - v) * depth;
      pos.setXYZ(i, x, y, z + 0.02);
    }
    geo.computeVertexNormals();
    const aw = shadow(new THREE.Mesh(geo, mat)); aw.position.x = -0.75; G.add(aw);
    // valance with scallops
    const vs = new THREE.Shape(); vs.moveTo(-W / 2, 0); vs.lineTo(W / 2, 0); vs.lineTo(W / 2, -0.22);
    const n = 16; for (let i = n; i >= 0; i--) { const x = -W / 2 + (i / n) * W; vs.quadraticCurveTo(x + W / n / 2, -0.36, x, -0.22); }
    const vgeo = new THREE.ShapeGeometry(vs, 4);
    const uv = vgeo.attributes.uv, vp = vgeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (vp.getX(i) + W / 2) / W, 0.5 + vp.getY(i));
    const val = shadow(new THREE.Mesh(vgeo, mat)); val.position.set(-0.75, 2.69, depth + 0.02); G.add(val);
    C.valance = val;
    // frame arms
    for (const x of [-3.4, 1.9]) {
      const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 8), trimMat));
      arm.position.set(x, 2.95, 0.72); arm.rotation.x = Math.PI / 2 + 0.36; G.add(arm);
    }
    C.awning = aw;
  }

  // ------------------------------------------------ SIGN: painted metal + neon
  {
    const st = TX.shopSignTextures(CONFIG.shopSign);
    const signMat = new THREE.MeshPhysicalMaterial({ map: st.map, roughnessMap: st.rough, roughness: 0.9, metalness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.25 });
    const box = shadow(new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.99, 0.12, 3, 0.03), new THREE.MeshPhysicalMaterial({ color: '#3a0d08', metalness: 0.6, roughness: 0.4 })));
    box.position.set(-0.75, 3.85, 0.1); G.add(box);
    const face = shadow(new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.97), signMat), false, true); face.position.set(-0.75, 3.85, 0.163); G.add(face);
    const neonTex = TX.neonTexture(CONFIG.shopSign, CONFIG.colors.neon);
    const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, color: new THREE.Color(0.05, 0.05, 0.05), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.97), neonMat); neon.position.set(-0.75, 3.85, 0.2); neon.renderOrder = 4; G.add(neon);
    C.neonMat = neonMat; C.signFace = face; C.signBox = box;
    for (const x of [-2.6, 1.1]) { const br = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), trimMat)); br.position.set(x, 4.38, 0.1); G.add(br); }
    // neon "OPEN" in window
    const c = TX.makeCanvas(512, 200), x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 512, 200); x.font = `900 150px ${TX.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.strokeStyle = '#ff2a6a'; x.lineWidth = 14; x.strokeText('OPEN', 256, 104); x.strokeStyle = '#ffe0f0'; x.lineWidth = 4; x.strokeText('OPEN', 256, 104);
    const om = new THREE.MeshBasicMaterial({ map: TX.tex(c), color: new THREE.Color(0.03, 0.03, 0.03), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const open = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.43), om); open.position.set(-2.3, 2.05, -0.12); open.renderOrder = 4; G.add(open);
    C.openMat = om;
  }

  // ------------------------------------------------ COUNTER DISPLAY
  {
    const panel = TX.makeCounterPanel(CONFIG.counter.label);
    panel.draw(String(CONFIG.counter.start));
    const grp = new THREE.Group();
    const casing = shadow(new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.72, 0.12, 3, 0.03), new THREE.MeshPhysicalMaterial({ color: '#202326', metalness: 0.75, roughness: 0.35, clearcoat: 0.5 })));
    grp.add(casing);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.613), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: panel.texture, emissiveIntensity: 1.2, roughness: 0.2 }));
    scr.position.z = 0.062; grp.add(scr);
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.613), C.glassReflMat); cover.position.z = 0.066; grp.add(cover);
    grp.position.set(2.62, 1.78, 0.07);
    G.add(grp);
    C.counter = { group: grp, panel, screen: scr };
  }

  // ------------------------------------------------ NEIGHBOR WALLS (left one bursts)
  {
    // left building: intact & broken version
    const mk = (broken) => {
      const s = new THREE.Shape(); rectPath(s, -14, 0, -3.6, 8.4);
      if (broken) {
        const h = new THREE.Path(); const r = rng(5);
        const cx = -4.85, cy = 1.32, n = 22;
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI * 2;
          const rr = (1.0 + (r() - 0.5) * 0.35) * (i === n ? 1 : 1);
          const px = cx + Math.cos(a) * 0.95 * rr, py = Math.max(0.13, cy + Math.sin(a) * 1.2 * rr);
          if (i === 0) h.moveTo(px, py); else h.lineTo(px, py);
        }
        s.holes.push(h);
      }
      for (const x of [-12.5, -9.8, -7.1]) { const w = new THREE.Path(); rectPath(w, x, 1.0, x + 1.6, 2.9); s.holes.push(w); }
      for (const x of [-12.5, -9.8, -7.1, -5.4]) { const w = new THREE.Path(); rectPath(w, x, 4.4, x + 1.2, 6.0); s.holes.push(w); }
      const m = shadow(new THREE.Mesh(new THREE.ShapeGeometry(s), leftBrick), false, true);
      m.position.z = -0.02; G.add(m); return m;
    };
    C.wallIntact = mk(false); C.wallBroken = mk(true); C.wallBroken.visible = false;
    // windows of left building
    const darkGlass = new THREE.MeshPhysicalMaterial({ color: '#141a20', roughness: 0.06, metalness: 0.2, clearcoat: 1 });
    for (const x of [-12.5, -9.8, -7.1]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.9), darkGlass); g.position.set(x + 0.8, 1.95, -0.1); G.add(g); }
    for (const x of [-12.5, -9.8, -7.1, -5.4]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), darkGlass); g.position.set(x + 0.6, 5.2, -0.1); G.add(g); }
    // cavity behind the hole
    const cav = new THREE.Group();
    const cm = new THREE.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.95, side: THREE.BackSide });
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, 2.0), cm); box.position.set(-4.85, 1.45, -1.05); cav.add(box);
    cav.visible = false; G.add(cav); C.cavity = cav;
    // right building
    const s = new THREE.Shape(); rectPath(s, 3.6, 0, 14, 9.2);
    for (const x of [4.6, 7.4, 10.2]) { const w = new THREE.Path(); rectPath(w, x, 1.0, x + 1.8, 2.8); s.holes.push(w); const w2 = new THREE.Path(); rectPath(w2, x + 0.2, 4.2, x + 1.5, 5.9); s.holes.push(w2); }
    const rb = shadow(new THREE.Mesh(new THREE.ShapeGeometry(s), rightBrick), false, true); rb.position.z = -0.02; G.add(rb);
    for (const x of [4.6, 7.4, 10.2]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), darkGlass); g.position.set(x + 0.9, 1.9, -0.1); G.add(g);
      const g2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), darkGlass); g2.position.set(x + 0.85, 5.05, -0.1); G.add(g2);
    }
  }

  // ------------------------------------------------ GROUND: sidewalk, curb, road (wet + puddles + planar reflection)
  {
    for (const k of ['map', 'bump', 'rough']) { conc[k].wrapS = conc[k].wrapT = THREE.RepeatWrapping; conc[k].repeat.set(1 / 3, 1 / 3); }
    const sideMat = wetGround(new THREE.MeshPhysicalMaterial({ map: conc.map, bumpMap: conc.bump, bumpScale: 1.2, roughnessMap: conc.rough, roughness: 1 }), puddles, { x0: -16, z0: -1, w: 30, d: 22 }, 0.55);
    const geo = new THREE.PlaneGeometry(400, 4.2); geo.rotateX(-Math.PI / 2);
    const uvs = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, p.getX(i), p.getZ(i));
    const side = shadow(new THREE.Mesh(geo, sideMat), false, true); side.position.set(-120, 0.12, 2.1); G.add(side);
    const side2 = side.clone(); side2.position.set(-120, 0.12, 19.0); G.add(side2);
    const curbMat = new THREE.MeshPhysicalMaterial({ color: '#9c968e', roughness: 0.7, bumpMap: conc.bump, bumpScale: 1 });
    for (const z of [4.2, 16.9]) { const curb = shadow(new THREE.Mesh(new THREE.BoxGeometry(400, 0.14, 0.2), curbMat)); curb.position.set(-120, 0.06, z); G.add(curb); }
    for (const k of ['map', 'bump']) { asph[k].wrapS = asph[k].wrapT = THREE.RepeatWrapping; asph[k].repeat.set(1 / 4, 1 / 4); }
    const roadMat = wetGround(new THREE.MeshPhysicalMaterial({ map: asph.map, bumpMap: asph.bump, bumpScale: 1.5, roughness: 0.75 }), puddles, { x0: -16, z0: -1, w: 30, d: 22 }, 1.0);
    const rg = new THREE.PlaneGeometry(400, 12.8); rg.rotateX(-Math.PI / 2);
    const ru = rg.attributes.uv, rp = rg.attributes.position; for (let i = 0; i < ru.count; i++) ru.setXY(i, rp.getX(i), rp.getZ(i));
    const road = shadow(new THREE.Mesh(rg, roadMat), false, true); road.position.set(-120, 0.0, 10.6); G.add(road);
    // lane markings
    const paint = new THREE.MeshPhysicalMaterial({ color: '#d9b43a', roughness: 0.55 });
    for (let x = -200; x < 40; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14), paint); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.006, 10.6); d.receiveShadow = true; G.add(d); }
    C.groundMeshes = [side, side2, road];
    C.groundMats = [sideMat, roadMat];
  }

  // ------------------------------------------------ STREET PROPS
  {
    const poleMat = new THREE.MeshPhysicalMaterial({ color: '#1f2a26', metalness: 0.7, roughness: 0.4, clearcoat: 0.4 });
    C.lampBulbs = [];
    for (const x of [-9.5, 5.5]) {
      const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 16), poleMat)); pole.position.set(x, 2.3, 3.9); G.add(pole);
      const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), poleMat)); arm.rotation.z = Math.PI / 2; arm.position.set(x, 4.55, 3.9); G.add(arm);
      const head = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 0.3, 20), poleMat)); head.position.set(x, 4.45, 3.9); G.add(head);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#665e55') }));
      bulb.position.set(x, 4.3, 3.9); G.add(bulb); C.lampBulbs.push(bulb);
    }
    // hydrant
    const red = new THREE.MeshPhysicalMaterial({ color: '#b3170f', roughness: 0.45, metalness: 0.3, clearcoat: 0.7 });
    const hy = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.6, 20), red); body.position.y = 0.42; hy.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), red); cap.position.y = 0.72; hy.add(cap);
    for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), red); n.rotation.z = Math.PI / 2; n.position.set(s * 0.18, 0.5, 0); hy.add(n); }
    hy.traverse((o) => o.isMesh && shadow(o)); hy.position.set(-6.6, 0.12, 3.75); G.add(hy);
    // trash can
    const tc = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.95, 24, 1, false), new THREE.MeshPhysicalMaterial({ color: '#2b3a33', metalness: 0.6, roughness: 0.45 })));
    tc.position.set(-7.6, 0.6, 3.7); G.add(tc);
    // planter + small tree
    const pl = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.5, 0.8, 2, 0.05), stoneMat)); pl.position.set(-11.2, 0.37, 3.75); G.add(pl);
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.9 }))); trunk.position.set(-11.2, 1.3, 3.75); G.add(trunk);
    const leafM = new THREE.MeshPhysicalMaterial({ color: '#4f6b3a', roughness: 0.7, sheen: 0.5, sheenColor: new THREE.Color('#9fd080') });
    const r = rng(4);
    for (let i = 0; i < 9; i++) { const b = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + r() * 0.15, 2), leafM)); b.position.set(-11.2 + (r() - 0.5) * 0.6, 2.2 + r() * 0.6, 3.75 + (r() - 0.5) * 0.6); G.add(b); }
    C.leafMat = leafM;
  }

  // ------------------------------------------------ DISTANT CITY (both sides + skyline) + bokeh lights
  {
    const win = TX.cityWindowTextures(5);
    C.cityMats = [];
    const r = rng(99);
    const addBlock = (x, z, w, h, d, facing) => {
      const map = win.map.clone(), em = win.emissive.clone();
      for (const t of [map, em]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 8, h / 16); t.needsUpdate = true; }
      const tint = new THREE.Color().setHSL(0.04 + r() * 0.06, 0.15 + r() * 0.2, 0.35 + r() * 0.25);
      const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0.15, color: tint, roughness: 0.85 });
      C.cityMats.push(m);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, h / 2, z + (facing > 0 ? -d / 2 : d / 2));
      G.add(b);
    };
    for (let x = -16; x > -190;) { const w = 6 + r() * 10; addBlock(x - w / 2, 0, w, 9 + r() * 22, 12, 1); x -= w + 0.4; }
    for (let x = 30; x > -190;) { const w = 6 + r() * 10; addBlock(x - w / 2, 21, w, 8 + r() * 26, 12, -1); x -= w + 0.4; }
    for (let i = 0; i < 26; i++) { const z = -120 + i * 10 + r() * 6; addBlock(-260 - r() * 60, z, 18 + r() * 20, 40 + r() * 90, 20, 1); }
    // billboard on roof
    const bbOff = TX.billboardTexture(CONFIG.billboard.before, false), bbOn = TX.billboardTexture(CONFIG.billboard.after, true);
    const bbMat = new THREE.MeshStandardMaterial({ map: bbOff, emissive: '#ffffff', emissiveMap: bbOn, emissiveIntensity: 0, roughness: 0.6 });
    const bb = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), bbMat); bb.position.set(-20, 14.5, 1.5); bb.rotation.y = 0.55; G.add(bb);
    const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(9.3, 4.8, 0.2), new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5 })); bbFrame.position.copy(bb.position); bbFrame.rotation.y = 0.55; bbFrame.translateZ(-0.12); G.add(bbFrame);
    C.billboard = { mat: bbMat, on: bbOn, off: bbOff };
    // second vertical blade sign on right building
    const bladeC = TX.makeCanvas(256, 1024), bx = bladeC.getContext('2d');
    bx.fillStyle = '#000'; bx.fillRect(0, 0, 256, 1024); bx.font = `900 150px ${TX.FONT}`; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.lineJoin = 'round';
    'HOT'.split('').forEach((ch, i) => { bx.strokeStyle = '#ffb020'; bx.lineWidth = 12; bx.strokeText(ch, 128, 190 + i * 300); bx.strokeStyle = '#fff4d0'; bx.lineWidth = 4; bx.strokeText(ch, 128, 190 + i * 300); });
    const bladeMat = new THREE.MeshBasicMaterial({ map: TX.tex(bladeC), color: new THREE.Color(0.03, 0.03, 0.03), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.2), bladeMat); blade.position.set(4.4, 5.4, 0.75); blade.rotation.y = -Math.PI / 2 + 0.0; G.add(blade);
    const blade2 = blade.clone(); blade2.rotation.y = Math.PI / 2; blade2.position.x = 4.42; G.add(blade2);
    const bladeBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.3, 0.9), new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.5, metalness: 0.5 })); bladeBox.position.set(4.41, 5.4, 0.75); G.add(bladeBox);
    C.bladeMat = bladeMat;

    // bokeh / city light points (string lights, car lights, signs)
    const N = 160;
    const geo = new THREE.SphereGeometry(1, 8, 6);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    const inst = new THREE.InstancedMesh(geo, mat, N);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    const pal = ['#ffb35a', '#ff7a3a', '#ff3b2f', '#ffd27a', '#ff5fa0', '#fff0d0'];
    C.bokehBase = [];
    for (let i = 0; i < N; i++) {
      const x = -25 - r() * 160, side = r() < 0.5;
      const z = side ? (1.0 + r() * 3) : (14 + r() * 5);
      const y = 1.0 + r() * (r() < 0.6 ? 5 : 14);
      const s = 0.08 + r() * 0.12 * (1 + (-x) / 80);
      m4.makeScale(s, s, s); m4.setPosition(x, y, z);
      inst.setMatrixAt(i, m4);
      col.set(pal[(r() * pal.length) | 0]);
      C.bokehBase.push(col.clone());
      inst.setColorAt(i, col);
    }
    inst.frustumCulled = false;
    G.add(inst);
    C.bokeh = inst;
  }

  // ------------------------------------------------ TUMBLEWEED
  {
    const r = rng(12);
    const geos = [];
    for (let i = 0; i < 26; i++) {
      const pts = []; let p = new THREE.Vector3((r() - 0.5), (r() - 0.5), (r() - 0.5)).normalize().multiplyScalar(0.3);
      for (let k = 0; k < 6; k++) { pts.push(p.clone()); p.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.25)); p.setLength(Math.min(0.36, Math.max(0.12, p.length()))); }
      geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008 + r() * 0.008, 4, false));
    }
    const tw = shadow(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: '#9b7a4c', roughness: 0.9 })));
    tw.visible = false; G.add(tw); C.tumbleweed = tw;
  }

  return C;
}
