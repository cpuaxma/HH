// The isometric world: floating islands for a bedroom, Tokyo, London and New York, the gold coin
// and its trail, the gold tracks, the peak zone, the 24-hour ring, the 5-day calendar and the logo.
// render(t) sets everything from t alone (no state carried between frames).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, lerp, seg, smooth, E, win, rng } from './util.js';

export const W = 1080, H = 1920;
const VIEW_H = 40, VIEW_W = VIEW_H * W / H;          // world units visible at zoom 1
const DEG = Math.PI / 180;
const EL = Math.atan(1 / Math.SQRT2);                  // true isometric elevation (35.26°)
const CAM_DIST = 100;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// screen-space layout helper for the iso view: r = right, u = up (world units at zoom 1)
const S = (r, u, y = 0) => V((r * Math.SQRT2 - u * Math.sqrt(6)) / 2, y, (-r * Math.SQRT2 - u * Math.sqrt(6)) / 2);
const ISO_DIR = V(1, 1, 1).normalize();
const ISO_RIGHT = V(1, 0, -1).normalize();
const ISO_UP = V(-1, 2, -1).normalize();

// ---------- palette ----------
const C = {
  gold: new THREE.Color('#D4AF37'),
  warm: new THREE.Color('#FFB547'),
  top: new THREE.Color('#252c3c'),
  rock: new THREE.Color('#141925'),
  roof: new THREE.Color('#1b202c'),
  plaza: new THREE.Color('#2d3547'),
  tree: new THREE.Color('#1d3236'),
};

// ---------- places ----------
const P = {
  bed: S(-3.4, -9.6),
  tokyo: S(0, 0),
  london: S(4.7, 7.7),
  newyork: S(-3.4, 15.4),
};
const CENTER = P.tokyo.clone().add(P.london).add(P.newyork).multiplyScalar(1 / 3).add(V(0, 2, 0));
const PEAK = P.london.clone().lerp(P.newyork, 0.5).add(V(0, 2.4, 0));
const DEPTH = { ring: 30, cal: 34, fade: 38, logo: 40, coinCta: 43 };

// ======================================================================================
// camera: keyframes [t, target, zoom, azimuth°, elevation°, follow]
// Every channel runs through a monotone cubic spline: velocity is continuous (no stop-go at
// keys) and nothing overshoots. `follow` is how strongly the camera drifts toward the coin.
// ======================================================================================
const CUP = CENTER.clone().addScaledVector(ISO_UP, -2.9);
const ISO_EL = EL / DEG;
const CAM_KEYS = [
  [0.0, S(-1.0, -3.6), 0.6, 12, 40, 0],
  [1.95, S(-3.05, -8.2, 0.2), 2.2, 36, 33, 0],
  [3.05, S(-2.9, -8.0, 0.2), 2.3, 47, 32, 0.35],
  [4.3, S(-1.5, -4.2, 0.8), 1.55, 46, 35, 0.55],
  [5.7, S(0, 0.6), 1.9, 38, 32, 0.45],
  [7.3, S(0.1, 1.0), 1.55, 54, 36, 0.25],
  [9.9, S(0.4, 1.4), 1.45, 66, 34, 0.25],
  [11.35, S(2.5, 4.6, 1.2), 1.25, 55, 37, 0.55],
  [13.0, S(4.7, 8.7), 1.55, 41, 35, 0.3],
  [15.6, S(4.6, 8.9), 1.75, 29, 32, 0.25],
  [17.9, S(4.4, 9.1), 1.62, 26, 34, 0.35],
  [19.3, S(0.8, 12.2, 1.2), 1.25, 38, 36, 0.55],
  [20.75, S(-3.4, 16.4), 1.4, 53, 33, 0.3],
  [22.85, S(0.6, 12.6, 1.2), 0.98, 50, 38, 0.12],
  [25.8, S(0.6, 12.7, 1.2), 1.04, 40, 36, 0.12],
  [28.7, S(0.6, 12.8, 1.2), 1.08, 31, 35, 0.08],
  [30.5, CENTER, 0.8, 45, ISO_EL, 0],
  [32.3, CENTER, 0.84, 61, ISO_EL, 0],
  [34.9, CENTER, 0.94, 50, ISO_EL, 0],
  [36.7, CUP, 1.0, 45, ISO_EL, 0],
  [40.0, CUP, 1.07, 45, ISO_EL, 0],
];
const KT = CAM_KEYS.map(k => k[0]);
const CHANNELS = [k => k[1].x, k => k[1].y, k => k[1].z, k => Math.log(k[2]), k => k[3], k => k[4], k => k[5]]
  .map(get => {
    const y = CAM_KEYS.map(get), n = y.length;
    const d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (KT[i + 1] - KT[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      const h0 = KT[i] - KT[i - 1], h1 = KT[i + 1] - KT[i];
      m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    }
    // endpoints: keep the start brisk (hook zoom) but never faster than the first secant allows
    return { y, m };
  });
function spline(ch, t) {
  t = clamp(t, KT[0], KT[KT.length - 1]);
  let i = 0;
  while (i < KT.length - 2 && t > KT[i + 1]) i++;
  const h = KT[i + 1] - KT[i], s = (t - KT[i]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ch.y[i] + (s3 - 2 * s2 + s) * h * ch.m[i] + (-2 * s3 + 3 * s2) * ch.y[i + 1] + (s3 - s2) * h * ch.m[i + 1];
}
// the camera before it follows the coin (the coin's own path only ever uses this one)
export function camBase(t) {
  const [x, y, z, lz, azd, eld, follow] = CHANNELS.map(ch => spline(ch, t));
  const target = V(x, y, z);
  const zoom = Math.exp(lz) * (1 + 0.01 * Math.sin(t * 0.55));
  const az = azd + 1.0 * Math.sin(t * 0.31 + 0.7);
  const azr = az * DEG, elr = eld * DEG;
  const dir = V(Math.cos(elr) * Math.sin(azr), Math.sin(elr), Math.cos(elr) * Math.cos(azr));
  const right = V(Math.cos(azr), 0, -Math.sin(azr));
  const up = dir.clone().cross(right).normalize();
  return { target, zoom, az, dir, right, up, follow: clamp(follow, 0, 1) };
}
// the coin keeps a steady size on screen as the camera zooms
const coinScale = t => clamp(1.55 / camBase(t).zoom, 0.8, 2.0);
const R0 = 0.56;         // coin radius at scale 1

// ======================================================================================
// textures
// ======================================================================================
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const glowTex = canvasTex(256, 256, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,255,255,.55)');
  r.addColorStop(0.45, 'rgba(255,255,255,.14)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const dotTex = canvasTex(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(255,255,255,.6)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
function windowTextures(seed) {
  const R = rng(seed);
  const lit = [];
  for (let i = 0; i < 64; i++) lit.push(R());
  const map = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#1c2130'; g.fillRect(0, 0, w, h);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 8; r++) {
      g.fillStyle = '#2a3245'; g.fillRect(18 + c * 60, 16 + r * 62, 34, 40);
    }
  });
  const emi = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 8; r++) {
      const v = lit[c * 8 + r];
      if (v < 0.72) {
        const k = 0.55 + 0.45 * (v / 0.72);
        g.fillStyle = `rgb(${255 * k | 0},${235 * k | 0},${200 * k | 0})`;
        g.fillRect(18 + c * 60, 16 + r * 62, 34, 40);
      }
    }
  });
  for (const t of [map, emi]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map, emi };
}
const WIN = [windowTextures(11), windowTextures(29), windowTextures(47)];

// ======================================================================================
export async function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = canvasTex(8, 1024, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#111a33'); l.addColorStop(0.45, '#0b1122'); l.addColorStop(1, '#05070c');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
  });

  const camera = new THREE.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H / 2, -VIEW_H / 2, 0.1, 420);
  scene.add(camera);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#3a4f8a', '#07080d', 1.1);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight('#a9bcff', 1.0);
  moon.position.copy(CENTER).add(V(-14, 30, 10));
  moon.target.position.copy(CENTER);
  moon.castShadow = true;
  moon.shadow.mapSize.set(4096, 4096);
  Object.assign(moon.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 90 });
  moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  const sunLight = new THREE.DirectionalLight('#ffbf73', 0);
  sunLight.position.copy(CENTER).add(V(-30, 14, -22));
  sunLight.target.position.copy(CENTER);
  scene.add(sunLight, sunLight.target);

  // ---------- materials ----------
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...o });
  const M = {
    top: std(C.top), rock: std(C.rock), roof: std(C.roof), plaza: std(C.plaza), tree: std(C.tree),
    trunk: std('#1a1a1f'), dark: std('#161b27'), wall: std('#232a3b'), floor: std('#2b2522'),
    blanket: std('#2f3d63'), sheet: std('#c9c4b8'), skin: std('#c79a76'), hair: std('#1b1714'),
    wood: std('#3a2c22'),
    goldMetal: new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: 0.3, envMap, envMapIntensity: 1.3,
      emissive: C.gold, emissiveIntensity: 0.25 }),
  };
  const basic = (color, k = 1, o = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(k), ...o });
    m.userData.base = color.clone();
    return m;
  };
  const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  // ======================================================================================
  // islands
  // ======================================================================================
  const lightables = [];       // { mat, base, city, at, k }
  const cityLit = { tokyo: 0, london: 0, newyork: 0, bed: 0 };

  function makeIsland(radius, sides, seed, depth = radius * 1.15) {
    const R = rng(seed);
    const g = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, 0.7, sides), M.top);
    slab.position.y = -0.35;
    const rockGeo = new THREE.ConeGeometry(radius * 0.95, depth, sides, 3);
    rockGeo.rotateX(Math.PI);
    rockGeo.translate(0, -0.7 - depth / 2, 0);
    const pos = rockGeo.attributes.position;
    const key = (x, y, z) => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    const jit = new Map();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y > -0.75 || y < -0.7 - depth + 0.01) continue;        // keep top ring and tip
      const k = key(x, y, z);
      if (!jit.has(k)) jit.set(k, [1 + (R() - 0.5) * 0.35, (R() - 0.5) * 0.5]);
      const [s, dy] = jit.get(k);
      pos.setXYZ(i, x * s, y + dy, z * s);
    }
    rockGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rockGeo, M.rock);
    g.add(slab, rock);
    // gold rim along the top edge
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      pts.push(V(Math.sin(a) * radius, 0.0, Math.cos(a) * radius));
    }
    const path = new THREE.CurvePath();
    for (let i = 0; i < sides; i++) path.add(new THREE.LineCurve3(pts[i], pts[(i + 1) % sides]));
    const rimMat = basic(C.gold, 0.25);
    const rim = new THREE.Mesh(new THREE.TubeGeometry(path, sides * 6, 0.045, 4, true), rimMat);
    g.add(rim);
    shadowy(slab); rock.receiveShadow = true;
    return { group: g, rimMat };
  }

  // windowed building with its base at y=0
  function building(w, d, h, city, seed) {
    const R = rng(seed);
    const T = WIN[seed % 3];
    const map = T.map.clone(), emi = T.emi.clone();
    for (const t of [map, emi]) {
      t.repeat.set(Math.max(w, d) / 1.0, h / 2.4);
      t.offset.set(Math.floor(R() * 4) * 0.25, Math.floor(R() * 8) * 0.125);
      t.needsUpdate = true;
    }
    const side = new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: C.warm, emissiveIntensity: 0,
      roughness: 0.8, metalness: 0.1 });
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, [side, side, M.roof, M.roof, side, side]);
    mesh.castShadow = mesh.receiveShadow = true;
    lightables.push({ mat: side, kind: 'emissive', city, k: 1.35 });
    return mesh;
  }

  // emissive accent (gold) that switches on with its city
  function accent(geo, city, k = 2.2) {
    const m = basic(C.warm, 0.06);
    lightables.push({ mat: m, kind: 'basic', city, k, off: 0.06 });
    return new THREE.Mesh(geo, m);
  }

  const world = new THREE.Group();
  scene.add(world);
  const islands = {};
  const cityGroups = {};

  // plaza disc + lamp ring
  function plaza(g, city, r = 1.25) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 24), M.plaza);
    disc.position.y = 0.04; disc.receiveShadow = true;
    g.add(disc);
    const ring = accent(new THREE.TorusGeometry(r - 0.08, 0.035, 4, 48), city, 1.6);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.09;
    g.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 4), M.trunk);
      post.position.set(Math.sin(a) * (r + 0.12), 0.25, Math.cos(a) * (r + 0.12));
      const bulb = accent(new THREE.SphereGeometry(0.07, 6, 4), city, 3.0);
      bulb.position.set(post.position.x, 0.5, post.position.z);
      g.add(post, bulb);
    }
  }

  function tree(g, x, z, s = 1) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.06 * s, 0.25 * s, 4), M.trunk);
    trunk.position.y = 0.12 * s;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.75 * s, 5), M.tree);
    cone.position.y = 0.6 * s;
    t.add(trunk, cone);
    t.position.set(x, 0, z);
    g.add(shadowy(t));
  }

  // fill an island with buildings; corridors keep the track lanes clear
  function fillCity(g, city, radius, seed, opt) {
    const R = rng(seed);
    const list = [];
    const corridors = opt.corridors || [];
    for (let x = -radius; x <= radius; x += 1.05) for (let z = -radius; z <= radius; z += 1.05) {
      const jx = x + (R() - 0.5) * 0.3, jz = z + (R() - 0.5) * 0.3;
      const p = V(jx, 0, jz);
      const d = p.length();
      if (d > radius - 0.75 || d < 1.85) continue;
      if (corridors.some(dir => { const al = p.dot(dir); return al > 0 && p.clone().addScaledVector(dir, -al).length() < 1.0; })) continue;
      if ((opt.reserve || []).some(([rx, rz, rr]) => Math.hypot(jx - rx, jz - rz) < rr)) continue;
      const front = jx + jz;                                     // toward the camera
      if (front > 1.0) {
        if (R() < 0.55) tree(g, jx, jz, 0.8 + R() * 0.4);
        else list.push([jx, jz, 0.6 + R() * 0.5, R]);
        continue;
      }
      const back = clamp((-front + 1) / (radius * 1.4));
      list.push([jx, jz, lerp(opt.hMin, opt.hMax, back * (0.55 + 0.45 * R())), R]);
    }
    const out = [];
    list.forEach(([x, z, h, R2], i) => {
      const w = 0.62 + R() * 0.3, d = 0.62 + R() * 0.3;
      const b = building(w, d, h, city, seed + i * 7 + 1);
      b.position.set(x, 0, z);
      b.rotation.y = (R() < 0.5 ? 0 : Math.PI / 2);
      g.add(b);
      out.push({ obj: b, dist: Math.hypot(x, z), h });
    });
    return out;
  }

  // ---------------- bedroom ----------------
  {
    const isl = makeIsland(3.0, 7, 3);
    const g = isl.group;
    g.position.copy(P.bed);
    islands.bed = isl;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 3.4), M.floor);
    floor.position.y = 0.04;
    const wallA = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.14), M.wall); wallA.position.set(0, 1.2, -1.63);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 3.4), M.wall); wallB.position.set(-1.63, 1.2, 0);
    // window with moonlight
    const winM = basic(new THREE.Color('#6f86c8'), 0.85);
    const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.75), winM); win1.position.set(0.55, 1.5, -1.555);
    const frame1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.75, 0.03), M.dark); frame1.position.set(0.55, 1.5, -1.54);
    const frame2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.03), M.dark); frame2.position.set(0.55, 1.5, -1.54);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 1.0), std('#3b2f3f')); rug.position.set(0.55, 0.09, 0.5);
    // bed
    const bed = new THREE.Group();
    const frameB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 2.15), M.wood); frameB.position.y = 0.24;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.1), M.wood); head.position.set(0, 0.5, -1.05);
    const matt = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 2.0), M.sheet); matt.position.y = 0.48;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.38), M.sheet); pillow.position.set(0, 0.62, -0.72);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 1.42), M.blanket); blanket.position.set(0, 0.6, 0.25);
    const fold = new THREE.Mesh(new THREE.BoxGeometry(1.27, 0.05, 0.22), M.sheet); fold.position.set(0, 0.72, -0.38);
    const headBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), M.skin); headBall.position.set(0, 0.8, -0.66);
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.235, 1), M.hair); hair.position.set(-0.02, 0.86, -0.75);
    hair.scale.set(1, 0.8, 0.85);
    bed.add(frameB, head, matt, pillow, blanket, fold, headBall, hair);
    bed.position.set(-0.75, 0, -0.38);
    // nightstand
    const ns = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.6, 0.6), M.wood); ns.position.set(0.48, 0.38, -1.15);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.3, 6), M.dark); lamp.position.set(0.6, 0.83, -1.3);
    g.add(shadowy(floor), shadowy(wallA), shadowy(wallB), win1, frame1, frame2, shadowy(rug), shadowy(bed), shadowy(ns), shadowy(lamp));
    world.add(g);
    cityGroups.bed = { g, blanket, headBall, hair };
  }
  const NIGHTSTAND_TOP = P.bed.clone().add(V(0.42, 0.68, -1.08));

  // "z z z"
  const zTex = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#fff'; g.font = '900 100px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('z', w / 2, w / 2 + 6);
  });
  const zs = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, color: '#dfe6ff', transparent: true, depthWrite: false }));
    scene.add(s);
    return s;
  });

  // ---------------- Tokyo ----------------
  const dirTL = P.london.clone().sub(P.tokyo).setY(0).normalize();
  const dirLN = P.newyork.clone().sub(P.london).setY(0).normalize();
  const tokyoB = [], londonB = [], nyB = [];
  {
    const isl = makeIsland(4.7, 8, 5);
    const g = isl.group; g.position.copy(P.tokyo); islands.tokyo = isl;
    plaza(g, 'tokyo');
    // Skytree-like tower
    const tw = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.6, 8.6, 6), M.dark); shaft.position.y = 4.3;
    const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.4, 8), M.dark); deck1.position.y = 5.3;
    const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.28, 8), M.dark); deck2.position.y = 6.9;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.6, 4), M.dark); ant.position.y = 9.4;
    const band1 = accent(new THREE.CylinderGeometry(0.505, 0.505, 0.08, 8), 'tokyo', 2.6); band1.position.y = 5.3;
    const band2 = accent(new THREE.CylinderGeometry(0.345, 0.345, 0.07, 8), 'tokyo', 2.6); band2.position.y = 6.9;
    const tip = accent(new THREE.SphereGeometry(0.08, 6, 4), 'tokyo', 4); tip.position.y = 10.2;
    tw.add(shadowy(shaft), shadowy(deck1), shadowy(deck2), ant, band1, band2, tip);
    tw.position.set(-2.4, 0, -1.3);
    g.add(tw);
    // pagoda
    const pg = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const s = 1.15 - i * 0.16;
      const body = new THREE.Mesh(new THREE.BoxGeometry(s, 0.42, s), M.dark); body.position.y = 0.21 + i * 0.62;
      const glow = accent(new THREE.BoxGeometry(s * 0.7, 0.16, s + 0.02), 'tokyo', 1.4); glow.position.y = body.position.y;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(s * 0.95 + 0.32, 0.3, 4), M.roof);
      roof.rotation.y = Math.PI / 4; roof.position.y = 0.55 + i * 0.62;
      pg.add(shadowy(body), glow, shadowy(roof));
    }
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.8, 4), M.dark); fin.position.y = 3.5;
    pg.add(fin);
    pg.position.set(1.0, 0, -2.9);
    g.add(pg);
    tokyoB.push(...fillCity(g, 'tokyo', 4.7, 101, { hMin: 0.9, hMax: 3.6, corridors: [dirTL], reserve: [[-2.4, -1.3, 1.0], [1.0, -2.9, 1.1]] }));
    world.add(g);
    cityGroups.tokyo = { g };
  }

  // ---------------- London ----------------
  let clockHands = [], eye = null, arrow = null, clockFaceMats = [];
  const CLOCK = V(-1.7, 0, -1.2);
  {
    const isl = makeIsland(4.7, 8, 7);
    const g = isl.group; g.position.copy(P.london); islands.london = isl;
    plaza(g, 'london');
    const popper = new THREE.Group(); g.add(popper);
    // clock tower
    const ct = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.0, 0.95), M.dark); base.position.y = 2.5;
    const glowStrips = accent(new THREE.BoxGeometry(0.97, 4.0, 0.2), 'london', 0.9); glowStrips.position.y = 2.6;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 1.2), M.dark); head.position.y = 5.65;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 4), M.roof); spire.rotation.y = Math.PI / 4; spire.position.y = 7.2;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.9, 4), M.dark); pin.position.y = 8.5;
    ct.add(shadowy(base), glowStrips, shadowy(head), shadowy(spire), pin);
    const faceTex = canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#3a2a10'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 14, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.lineWidth = i % 3 ? 5 : 10;
        c.beginPath();
        c.moveTo(w / 2 + Math.sin(a) * 92, w / 2 - Math.cos(a) * 92);
        c.lineTo(w / 2 + Math.sin(a) * 108, w / 2 - Math.cos(a) * 108);
        c.stroke();
      }
    });
    for (const [rx, px, pz] of [[Math.PI / 2, 0.61, 0], [0, 0, 0.61]]) {
      const fm = new THREE.MeshBasicMaterial({ map: faceTex, color: new THREE.Color(0.08, 0.07, 0.05), transparent: true });
      clockFaceMats.push(fm);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), fm);
      face.position.set(px, 5.65, pz); face.rotation.y = rx;
      ct.add(face);
      for (const len of [0.3, 0.2]) {
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.035, len, 0.01), M.dark);
        hand.geometry.translate(0, len / 2, 0);
        const pivot = new THREE.Group();
        pivot.position.set(px * 1.02, 5.65, pz * 1.02); pivot.rotation.y = rx;
        pivot.add(hand); hand.position.z = 0.01;
        ct.add(pivot);
        clockHands.push({ hand, speed: len > 0.25 ? 1.4 : 0.35 });
      }
    }
    ct.position.copy(CLOCK);
    popper.add(ct);
    // dome
    const dome = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.3, 10), M.dark); drum.position.y = 0.65;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.roof); cap.position.y = 1.3;
    const ring = accent(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 10), 'london', 2); ring.position.y = 1.05;
    const lantern = accent(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 6), 'london', 2.5); lantern.position.y = 2.25;
    dome.add(shadowy(drum), shadowy(cap), ring, lantern);
    dome.position.set(0.4, 0, -3.0);
    popper.add(dome);
    // observation wheel
    eye = new THREE.Group();
    const wheel = new THREE.Group();
    const rimT = accent(new THREE.TorusGeometry(1.35, 0.05, 5, 40), 'london', 1.6);
    wheel.add(rimT);
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.7, 0.03), M.dark); sp.rotation.z = (i / 8) * Math.PI;
      wheel.add(sp);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const cab = accent(new THREE.BoxGeometry(0.14, 0.12, 0.14), 'london', 2.6);
      cab.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0);
      wheel.add(cab);
    }
    wheel.position.y = 1.55;
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.08), M.dark); legA.position.set(0, 0.8, 0.35); legA.rotation.x = 0.25;
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.08), M.dark); legB.position.set(0, 0.8, -0.35); legB.rotation.x = -0.25;
    eye.add(wheel, legA, legB);
    eye.userData.wheel = wheel;
    eye.position.set(2.3, 0, -1.6);
    eye.rotation.y = Math.PI / 4 + 0.3;
    popper.add(shadowy(eye));
    // price arrow
    const shape = new THREE.Shape();
    [[-0.22, 0], [0.22, 0], [0.22, 0.85], [0.52, 0.85], [0, 1.45], [-0.52, 0.85], [-0.22, 0.85]].forEach(([x, y], i) =>
      (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    const ag = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
    ag.translate(0, -0.7, -0.11);
    arrow = new THREE.Mesh(ag, M.goldMetal.clone());
    arrow.material.emissiveIntensity = 0.6;
    arrow.rotation.y = Math.PI / 4;
    scene.add(arrow);
    londonB.push(...fillCity(popper, 'london', 4.7, 202, { hMin: 0.8, hMax: 2.4,
      corridors: [dirTL.clone().negate(), dirLN], reserve: [[CLOCK.x, CLOCK.z, 1.0], [0.4, -3.0, 1.2], [2.3, -1.6, 1.5]] }));
    world.add(g);
    cityGroups.london = { g, popper };
  }

  // ---------------- New York ----------------
  const NY_TOWERS = [];
  {
    const isl = makeIsland(4.7, 8, 9);
    const g = isl.group; g.position.copy(P.newyork); islands.newyork = isl;
    plaza(g, 'newyork');
    // a stepped spire tower
    const emp = new THREE.Group();
    [[1.3, 3.4], [1.0, 2.4], [0.72, 1.6], [0.45, 0.8]].reduce((y, [w, h], i) => {
      const b = building(w, w, h, 'newyork', 300 + i);
      b.position.y = y; emp.add(b); return y + h;
    }, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 1.6, 4), M.dark); mast.position.y = 9.0;
    const beacon = accent(new THREE.SphereGeometry(0.09, 6, 4), 'newyork', 4); beacon.position.y = 9.85;
    emp.add(mast, beacon);
    emp.position.set(-1.6, 0, -2.5);
    g.add(emp);
    NY_TOWERS.push({ obj: emp, h: 9.0, dist: 0 });
    // crown tower
    const cr = new THREE.Group();
    const crb = building(1.0, 1.0, 5.6, 'newyork', 310); cr.add(crb);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.7, 6), M.roof); crown.position.y = 6.45;
    const bands = accent(new THREE.ConeGeometry(0.5, 1.2, 6, 1, true), 'newyork', 2.2); bands.position.y = 6.35; bands.scale.setScalar(1.04);
    cr.add(shadowy(crown), bands);
    cr.position.set(1.4, 0, -2.6);
    g.add(cr);
    NY_TOWERS.push({ obj: cr, h: 7.3, dist: 0 });
    // the two rooftops the coin hops onto
    const hopA = building(1.0, 1.0, 4.4, 'newyork', 320); hopA.position.set(0.9, 0, -0.9); g.add(hopA);
    const hopB = building(0.95, 0.95, 3.2, 'newyork', 330); hopB.position.set(-1.0, 0, 0.6); g.add(hopB);
    NY_TOWERS.push({ obj: hopA, h: 4.4, dist: 1 }, { obj: hopB, h: 3.2, dist: 1.2 });
    nyB.push(...fillCity(g, 'newyork', 4.7, 404, { hMin: 1.6, hMax: 6.4,
      corridors: [dirLN.clone().negate()], reserve: [[-1.6, -2.5, 1.2], [1.4, -2.6, 1.0], [0.9, -0.9, 0.9], [-1.0, 0.6, 0.9]] }));
    world.add(g);
    cityGroups.newyork = { g };
  }
  const ROOF_A = P.newyork.clone().add(V(0.9, 4.4, -0.9));
  const ROOF_B = P.newyork.clone().add(V(-1.0, 3.2, 0.6));
  // rise order for New York: nearest first
  const nyRise = [...NY_TOWERS, ...nyB].sort((a, b) => a.dist - b.dist);
  nyRise.forEach((b, i) => { b.at = 18.75 + i * 0.09; });
  const londonPop = [...londonB].sort((a, b) => a.dist - b.dist);
  londonPop.forEach((b, i) => { b.at = 10.95 + i * 0.07; });

  // ---------------- small decorative islands ----------------
  const smalls = [];
  [[-8.5, 3.5, 1.3, 2], [8.3, -3.0, 1.0, 1], [8.8, 13.5, 1.5, 3], [-9.0, 9.0, 1.1, 2], [6.8, 21.0, 1.2, 2],
    [-7.4, -14.5, 1.0, 1], [5.6, -12.5, 1.4, 2], [-9.3, 21.5, 0.9, 1], [10.5, 5.2, 0.7, 0], [-5.8, -3.5, 0.8, 1]]
    .forEach(([r, u, rad, trees], i) => {
      const isl = makeIsland(rad, 6, 50 + i, rad * 1.4);
      const g = isl.group;
      g.position.copy(S(r, u, -1.2 + (i % 3) * 0.8));
      const R = rng(70 + i);
      for (let k = 0; k < trees; k++) tree(g, (R() - 0.5) * rad, (R() - 0.5) * rad, 0.7 + R() * 0.4);
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), basic(C.gold, 1.4));
      cr.position.set(0, 0.3, 0); cr.scale.y = 1.6;
      g.add(cr);
      world.add(g);
      smalls.push({ g, base: g.position.clone(), ph: i * 1.7, rim: isl.rimMat, cr });
    });

  // ======================================================================================
  // gold tracks
  // ======================================================================================
  function track(a, b, dir, r) {
    const mid = a.clone().lerp(b, 0.5);
    const pts = [
      a.clone().add(V(0, 0.1, 0)),
      a.clone().addScaledVector(dir, 1.9).add(V(0, 0.12, 0)),
      a.clone().addScaledVector(dir, r + 0.6).add(V(0, 1.0, 0)),
      mid.clone().add(V(0, 2.6, 0)),
      b.clone().addScaledVector(dir, -(r + 0.6)).add(V(0, 1.0, 0)),
      b.clone().addScaledVector(dir, -1.9).add(V(0, 0.12, 0)),
      b.clone().add(V(0, 0.1, 0)),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const SEG = 260;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.075, 8, false), basic(C.warm, 1.5));
    const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.2, 8, false), additive(C.gold, 0.12));
    scene.add(core, halo);
    return { curve, core, halo, SEG, len: curve.getLength() };
  }
  const TRACK_TL = track(P.tokyo, P.london, dirTL, 4.7);
  const TRACK_LN = track(P.london, P.newyork, dirLN, 4.7);
  const setReveal = (tr, f) => {
    const n = Math.floor(clamp(f) * tr.SEG) * 8 * 6;
    tr.core.geometry.setDrawRange(0, n);
    tr.halo.geometry.setDrawRange(0, n);
    tr.core.visible = tr.halo.visible = n > 0;
  };

  // ======================================================================================
  // sun, moon, stars, dust
  // ======================================================================================
  const spriteM = (color, opacity = 1, map = glowTex) => new THREE.SpriteMaterial({ map, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false });
  const sun = new THREE.Group();
  const sunHalo = new THREE.Sprite(spriteM('#ff9a3d', 0.55)); sunHalo.scale.setScalar(18);
  const sunGlow = new THREE.Sprite(spriteM('#ffc766', 0.9)); sunGlow.scale.setScalar(7);
  const sunCore = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf73').multiplyScalar(1.05), transparent: true }));
  sun.add(sunHalo, sunGlow, sunCore);
  scene.add(sun);
  const moonG = new THREE.Group();
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), new THREE.MeshBasicMaterial({ color: '#d9dceb', transparent: true }));
  const moonGlow = new THREE.Sprite(spriteM('#9fb3ff', 0.5)); moonGlow.scale.setScalar(7);
  moonG.add(moonGlow, moonDisc);
  scene.add(moonG);

  const stars = new THREE.Group();
  camera.add(stars);
  [[520, 2.0, 0.75], [180, 3.2, 0.85], [45, 5.0, 1.0]].forEach(([n, size, op], li) => {
    const R = rng(900 + li);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (R() - 0.5) * 70; pos[i * 3 + 1] = (R() - 0.5) * 120; pos[i * 3 + 2] = -300; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex, color: li === 2 ? '#ffe7b0' : '#cfd8ff',
      transparent: true, opacity: op, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending }));
    pts.userData.op = op;
    stars.add(pts);
  });

  const DUST_N = 260;
  const dustBase = [];
  {
    const R = rng(77);
    for (let i = 0; i < DUST_N; i++) dustBase.push([S((R() - 0.5) * 26, -16 + R() * 42, -3 + R() * 10), R() * 6.28, 0.2 + R() * 0.5]);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 4, map: dotTex, color: '#e8c25a', transparent: true,
    opacity: 0.55, depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // city light beams (London + New York glowing together)
  const beamTex = canvasTex(8, 256, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.7, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
  });
  const beams = [P.london, P.newyork].map(p => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: beamTex, color: C.gold, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(p).add(V(0, 7, 0));
    scene.add(m);
    return m;
  });

  // ======================================================================================
  // peak zone
  // ======================================================================================
  const peak = new THREE.Group();
  peak.position.copy(PEAK);
  scene.add(peak);
  const flat = m => { m.rotation.x = -Math.PI / 2; return m; };
  const peakDisc = flat(new THREE.Mesh(new THREE.CircleGeometry(2.3, 6), additive(C.gold, 0.2)));
  const peakHex = flat(new THREE.Mesh(new THREE.RingGeometry(2.2, 2.34, 6), additive(new THREE.Color('#ffd36b'), 0.9)));
  const segs = [];
  for (let i = 0; i < 4; i++) {
    const gap = 0.12;
    const m = flat(new THREE.Mesh(new THREE.RingGeometry(2.75, 3.12, 40, 1, Math.PI / 2 - i * Math.PI / 2 - gap / 2, -(Math.PI / 2 - gap)),
      new THREE.MeshBasicMaterial({ color: C.warm.clone().multiplyScalar(2), transparent: true, side: THREE.DoubleSide, depthWrite: false })));
    segs.push(m);
    peak.add(m);
  }
  const trackRing = flat(new THREE.Mesh(new THREE.RingGeometry(2.75, 3.12, 64), additive(new THREE.Color('#3a3220'), 0.6)));
  const waves = [0, 1, 2].map(() => {
    const m = flat(new THREE.Mesh(new THREE.RingGeometry(1, 1.07, 64), additive(C.gold, 0)));
    peak.add(m);
    return m;
  });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 7, 24, 1, true),
    new THREE.MeshBasicMaterial({ map: beamTex, color: C.gold, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  column.position.y = -3.5;
  column.rotation.x = Math.PI;
  peak.add(peakDisc, peakHex, trackRing, column);

  // ======================================================================================
  // 24-hour ring, calendar, logo (these face the camera)
  // ======================================================================================
  const ring24 = new THREE.Group();
  scene.add(ring24);
  const ringSpin = new THREE.Group();
  ring24.add(ringSpin);
  const RING_R = 12.2;
  ringSpin.add(new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.09, 6, 160), basic(C.gold, 1.6, { transparent: true })));
  ringSpin.add(new THREE.Mesh(new THREE.TorusGeometry(RING_R - 0.7, 0.025, 4, 160), basic(C.gold, 0.6, { transparent: true })));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const big = i % 6 === 0;
    const tk = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.22 : 0.1, big ? 1.1 : 0.55, 0.05), basic(C.gold, big ? 2.4 : 1.4, { transparent: true }));
    tk.position.set(Math.sin(a) * (RING_R - 0.45), Math.cos(a) * (RING_R - 0.45), 0);
    tk.rotation.z = -a;
    ringSpin.add(tk);
  }
  const ringSweep = new THREE.Mesh(new THREE.RingGeometry(RING_R - 0.25, RING_R + 0.25, 96, 1, 0, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: C.warm.clone().multiplyScalar(1.6), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring24.add(ringSweep);
  ring24.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; } o.renderOrder = 5; });

  // calendar
  const DAYS = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const cal = new THREE.Group();
  scene.add(cal);
  const calInner = new THREE.Group();
  cal.add(calInner);
  const PW = 7.2, PH = 6.4;
  const board = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.5, PH + 0.9, 0.25), std('#11151f', { flatShading: false }));
  board.position.set(0, -0.15, -0.35);
  const boardEdge = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.62, PH + 1.02, 0.12), basic(C.gold, 0.9));
  boardEdge.position.set(0, -0.15, -0.42);
  calInner.add(board, boardEdge);
  const pages = [];
  for (let i = 0; i < 5; i++) {
    const tex = canvasTex(720, 640, (g, w, h) => {
      g.fillStyle = '#151a26'; g.fillRect(0, 0, w, h);
      const band = g.createLinearGradient(0, 0, 0, 120);
      band.addColorStop(0, '#f0cf6b'); band.addColorStop(1, '#b8891f');
      g.fillStyle = band; g.fillRect(0, 0, w, 120);
      g.strokeStyle = 'rgba(212,175,55,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#F4F1EA'; g.font = '900 150px Cairo';
      g.fillText(DAYS[i], w / 2, 330);
      for (let k = 0; k < 5; k++) {
        const x = w / 2 + (2 - k) * 92;               // right-to-left: day 1 on the right
        g.beginPath(); g.arc(x, 540, k === i ? 26 : 18, 0, Math.PI * 2);
        g.fillStyle = k <= i ? '#e9c35a' : 'rgba(244,241,234,.18)';
        g.fill();
      }
    });
    const pivot = new THREE.Group();
    pivot.position.set(0, PH / 2, 0.02 * (5 - i));
    const pm = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, transparent: true });
    const page = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), pm);
    page.position.y = -PH / 2;
    // plain back, so a flipping page never shows mirrored text
    const back = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: '#1a1f2c', side: THREE.BackSide, transparent: true }));
    back.position.y = -PH / 2;
    page.userData.back = back;
    pivot.add(page, back);
    calInner.add(pivot);
    pages.push({ pivot, page, pm });
  }
  for (let k = 0; k < 5; k++) {
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 16), M.goldMetal);
    rg.position.set(-PW / 2 + 0.9 + k * (PW - 1.8) / 4, PH / 2 + 0.05, 0.12);
    rg.rotation.y = Math.PI / 2;
    calInner.add(rg);
  }
  cal.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; } o.renderOrder = 6; });
  const FLIPS = [32.45, 32.9, 33.35, 33.8, 34.25];

  // world fade to black (between the world and the logo)
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: '#030406', transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  fade.position.z = -(CAM_DIST - DEPTH.fade);
  fade.renderOrder = 8;
  camera.add(fade);

  // logo
  const logoImg = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'src/logo.png'; });
  const logoTex = canvasTex(1024, 1024, (g, w) => {
    g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, Math.PI * 2); g.clip();
    g.drawImage(logoImg, 0, 0, w, w); g.restore();
  });
  const LOGO_SIZE = 12;
  const logo = new THREE.Group();
  const logoPlane = new THREE.Mesh(new THREE.PlaneGeometry(LOGO_SIZE, LOGO_SIZE), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthTest: false, depthWrite: false }));
  const logoHalo = new THREE.Sprite(spriteM(C.gold, 0)); logoHalo.scale.setScalar(LOGO_SIZE * 1.9);
  const logoFlash = new THREE.Sprite(spriteM('#fff2c4', 0)); logoFlash.scale.setScalar(4);
  const logoWave = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 96), additive(new THREE.Color('#ffd36b'), 0));
  // a light sweep across the metal of the logo (brighter where the logo is brighter)
  const glintMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: logoTex }, pos: { value: -1 }, amt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float pos; uniform float amt; varying vec2 vUv;
      void main(){ vec4 c = texture2D(map, vUv); float lum = dot(c.rgb, vec3(.3, .59, .11));
        float d = (vUv.x + vUv.y * 0.6) - pos; float b = exp(-d * d / 0.0035);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * b * lum * amt * c.a, 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
  });
  const logoGlint = new THREE.Mesh(new THREE.PlaneGeometry(LOGO_SIZE, LOGO_SIZE), glintMat);
  logoGlint.position.z = 0.01;
  logo.add(logoHalo, logoPlane, logoGlint, logoWave, logoFlash);
  logo.traverse(o => { if (o.material) { o.material.depthTest = false; } o.renderOrder = 9; });
  scene.add(logo);
  const LOGO_P = CENTER.clone().addScaledVector(ISO_DIR, DEPTH.logo);
  const LOGO_RIM = LOGO_SIZE * 0.475;

  // ======================================================================================
  // coin
  // ======================================================================================
  const faceTex = canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    const rad = g.createRadialGradient(c * 0.8, c * 0.7, 10, c, c, c);
    rad.addColorStop(0, '#fff0b0'); rad.addColorStop(0.45, '#e2bd52'); rad.addColorStop(1, '#a37a1c');
    g.fillStyle = rad; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
    g.lineWidth = 18; g.strokeStyle = '#8f6a17'; g.beginPath(); g.arc(c, c, c - 14, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 6; g.strokeStyle = '#ffe9a0'; g.beginPath(); g.arc(c, c, c - 48, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.fillStyle = '#9c741a';
      g.beginPath(); g.arc(c + Math.sin(a) * (c - 31), c - Math.cos(a) * (c - 31), 5, 0, Math.PI * 2); g.fill();
    }
    // candles + rising arrow (engraved)
    g.fillStyle = '#9a7219';
    [[-70, 40, 70], [-10, 10, 110], [50, -30, 150]].forEach(([x, y, h]) => {
      g.fillRect(c + x - 16, c + y - h / 2 + 30, 32, h);
      g.fillRect(c + x - 3, c + y - h / 2 + 10, 6, h + 40);
    });
    g.strokeStyle = '#7d5c12'; g.lineWidth = 22; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(c - 130, c + 110); g.lineTo(c - 40, c + 40); g.lineTo(c + 10, c + 80); g.lineTo(c + 120, c - 60); g.stroke();
    g.fillStyle = '#7d5c12'; g.beginPath(); g.moveTo(c + 150, c - 100); g.lineTo(c + 70, c - 80); g.lineTo(c + 135, c - 20); g.fill();
  });
  const edgeTex = canvasTex(1024, 32, (g, w, h) => {
    for (let x = 0; x < w; x += 8) { g.fillStyle = (x / 8) % 2 ? '#a17a1f' : '#e8c460'; g.fillRect(x, 0, 8, h); }
  });
  const coinFace = new THREE.MeshStandardMaterial({ map: faceTex, bumpMap: faceTex, bumpScale: 2.2, metalness: 1, roughness: 0.24,
    envMap, envMapIntensity: 1.9, emissive: new THREE.Color('#ffcf5a'), emissiveMap: faceTex, emissiveIntensity: 0.3 });
  const coinEdge = new THREE.MeshStandardMaterial({ map: edgeTex, metalness: 1, roughness: 0.3, envMap, envMapIntensity: 1.4,
    emissive: new THREE.Color('#ffcf5a'), emissiveMap: edgeTex, emissiveIntensity: 0.4 });
  // rendered in the transparent pass so that, in the CTA, it draws over the fade-to-black layer
  coinFace.transparent = coinEdge.transparent = true;
  const coinGeo = new THREE.CylinderGeometry(R0, R0, 0.13, 64);
  const coin = new THREE.Mesh(coinGeo, [coinEdge, coinFace, coinFace]);
  coin.castShadow = true;
  scene.add(coin);
  const coinGlow = new THREE.Sprite(spriteM('#ffc94d', 0.9)); scene.add(coinGlow);
  const coinLight = new THREE.PointLight('#ffbf4d', 0, 9, 1.6); scene.add(coinLight);
  const TRAIL_N = 34;
  const trail = [];
  for (let i = 0; i < TRAIL_N; i++) { const s = new THREE.Sprite(spriteM('#ffc24a', 0)); scene.add(s); trail.push(s); }
  const sparks = [];
  for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(spriteM('#ffe2a0', 0, dotTex)); scene.add(s); sparks.push(s); }

  // ---------- coin choreography ----------
  // state: { p: position of centre, a: axle (unit), spin: angle about the axle }
  const Y = UP;
  const qFrom = (a, spin) => {
    const q0 = new THREE.Quaternion().setFromUnitVectors(Y, a.clone().normalize());
    return new THREE.Quaternion().setFromAxisAngle(a.clone().normalize(), spin).multiply(q0);
  };
  const horizAxle = d => { const h = V(d.x, 0, d.z); if (h.lengthSq() < 1e-6) h.set(1, 0, 0); return h.normalize().cross(UP).normalize(); };
  const arc = (p0, p1, h, u, upv = UP) => p0.clone().lerp(p1, u).addScaledVector(upv, 4 * h * u * (1 - u));
  const PLAZA_T = P.tokyo.clone().add(V(0, 0.1, 0));
  const PLAZA_L = P.london.clone().add(V(0, 0.1, 0));
  const PLAZA_N = P.newyork.clone().add(V(0, 0.1, 0));
  const toBed = P.bed.clone().sub(P.tokyo).setY(0).normalize();
  const sideT = toBed.clone().cross(UP).normalize();
  const BOUNCE = [
    [4.95, PLAZA_T.clone().addScaledVector(toBed, 1.05)],
    [5.85, PLAZA_T.clone().addScaledVector(toBed, 0.15).addScaledVector(sideT, 0.6)],
    [6.55, PLAZA_T.clone().addScaledVector(toBed, -0.45).addScaledVector(sideT, 0.35)],
    [7.0, PLAZA_T.clone().addScaledVector(toBed, -0.7).addScaledVector(sideT, -0.05)],
  ];
  const BOUNCE_H = [2.4, 1.2, 0.5];
  const circleT0 = 7.0;
  const FLOOR1 = P.bed.clone().add(V(0.78, 0.08, -0.32));
  const FLOOR2 = P.bed.clone().add(V(1.45, 0.1, 0.95));
  const mixQ = (a, b, w) => a.clone().slerp(b, w);
  const circAng0 = Math.atan2(BOUNCE[3][1].z - P.tokyo.z, BOUNCE[3][1].x - P.tokyo.x);
  const circRad = BOUNCE[3][1].clone().sub(PLAZA_T).setY(0).length();
  const TOWER_ORB = P.london.clone().add(CLOCK).add(V(0, 3.5, 0));
  const ORB_R = 1.55;

  function rollOn(tr, u, s) {
    const p = tr.curve.getPointAt(clamp(u));
    const d = tr.curve.getTangentAt(clamp(u));
    const side = d.clone().cross(UP).normalize();
    const n = side.clone().cross(d).normalize();          // up-ish normal of the track
    return { p: p.addScaledVector(n, 0.075 + R0 * s), a: side, spin: -(u * tr.len) / (R0 * s) };
  }

  const segments = [
    // 1. spinning like a top on the nightstand, hops down, rolls across the floor
    [0, 3.05, t => {
      const s = coinScale(t);
      const r = V(0, R0 * s, 0);
      // spin speeds up, with a slight precessing wobble
      const th = 0.4 + t * 6.5 + t * t * 1.6;
      const wob = 0.18 * Math.sin(t * 2.3);
      const spinA = V(Math.cos(th), wob, Math.sin(th)).normalize();
      const onStand = { p: NIGHTSTAND_TOP.clone().add(r), q: qFrom(spinA, 0) };
      const hopDir = FLOOR1.clone().sub(NIGHTSTAND_TOP);
      const hopU = E.inOutSine(seg(t, 1.55, 2.15));
      const hop = { p: arc(NIGHTSTAND_TOP.clone().add(r), FLOOR1.clone().add(r), 0.55, hopU), q: qFrom(horizAxle(hopDir), -hopU * 7) };
      const rollD = FLOOR2.clone().sub(FLOOR1);
      const rollU = E.inOutSine(seg(t, 2.15, 3.05));
      const roll = { p: FLOOR1.clone().lerp(FLOOR2, rollU).add(r), q: qFrom(horizAxle(rollD), -7 - rollU * rollD.length() / (R0 * s)) };
      if (t < 1.55) {
        const w = smooth(seg(t, 1.4, 1.55));
        return { p: onStand.p, q: mixQ(onStand.q, hop.q, w) };
      }
      if (t < 2.15) {
        const w = smooth(seg(t, 1.55, 1.75));
        return { p: hop.p, q: mixQ(onStand.q, hop.q, w).slerp(roll.q, smooth(seg(t, 2.0, 2.15))) };
      }
      return roll;
    }],
    // 2. leap from the bedroom into Tokyo
    [3.05, 4.95, t => {
      const s = coinScale(t);
      const u = E.inOutSine(seg(t, 3.05, 4.95));
      const p0 = FLOOR2.clone().add(V(0, R0 * s, 0));
      const p1 = BOUNCE[0][1].clone().add(V(0, R0 * s, 0));
      const d = p1.clone().sub(p0);
      return { p: arc(p0, p1, 4.4, u), a: horizAxle(d), spin: -u * 24 };
    }],
    // 3. bounces across the Tokyo plaza, then rolls around it
    [4.95, 9.95, t => {
      const s = coinScale(t);
      if (t < circleT0) {
        let i = 0; while (i < 2 && t > BOUNCE[i + 1][0]) i++;
        const [ta, pa] = BOUNCE[i], [tb, pb] = BOUNCE[i + 1];
        const u = seg(t, ta, tb);
        const p = arc(pa, pb, BOUNCE_H[i], u).add(V(0, R0 * s, 0));
        return { p, a: horizAxle(pb.clone().sub(pa)), spin: -22 - (i + u) * 5 };
      }
      const ang = circAng0 + (t - circleT0) * 1.9;
      const r = circRad;
      const p = V(P.tokyo.x + Math.cos(ang) * r, PLAZA_T.y + R0 * s, P.tokyo.z + Math.sin(ang) * r);
      const tan = V(-Math.sin(ang), 0, Math.cos(ang));
      return { p, a: horizAxle(tan), spin: -37 - (t - circleT0) * 1.9 * r / (R0 * s) };
    }],
    // 4. rolls along the gold track to London
    [9.95, 12.75, t => rollOn(TRACK_TL, E.inOutSine(seg(t, 9.95, 12.75)), coinScale(t))],
    // 5. London: hops up and circles the clock tower, then comes back down
    [12.75, 18.0, t => {
      const s = coinScale(t);
      const angAt = tt => 2.2 + (tt - 13.55) * 1.35;
      const orb = tt => TOWER_ORB.clone().add(V(Math.cos(angAt(tt)) * ORB_R, 0.25 * Math.sin(tt * 2.1), Math.sin(angAt(tt)) * ORB_R));
      const orbAxle = tt => horizAxle(V(-Math.sin(angAt(tt)), 0, Math.cos(angAt(tt))));
      const start = PLAZA_L.clone().add(V(0, R0 * s, 0));
      if (t < 13.55) {
        const u = E.inOutSine(seg(t, 12.75, 13.55));
        return { p: arc(start, orb(13.55), 0.9, u), a: orbAxle(13.55), spin: -u * 6 };
      }
      if (t < 17.25) return { p: orb(t), a: orbAxle(t), spin: -6 - (t - 13.55) * 5 };
      const u = E.inOutSine(seg(t, 17.25, 18.0));
      return { p: arc(orb(17.25), start, 0.8, u), a: orbAxle(17.25).lerp(rollOn(TRACK_LN, 0, s).a, u).normalize(), spin: -24.5 - u * 6 };
    }],
    // 6. track to New York
    [18.0, 20.55, t => rollOn(TRACK_LN, E.inOutSine(seg(t, 18.0, 20.55)), coinScale(t))],
    // 7. hops over the rising towers, then into the peak zone and circles inside it
    [20.55, 29.0, t => {
      const s = coinScale(t);
      const r = V(0, R0 * s, 0);
      const pts = [[20.55, PLAZA_N.clone().add(r)], [21.35, ROOF_A.clone().add(r)], [22.05, ROOF_B.clone().add(r)]];
      const peakOrb = tt => {
        const ang = (tt - 23.2) * 2.4 - 0.9;
        return PEAK.clone().add(V(Math.cos(ang) * 1.25, 0.55 + 0.2 * Math.sin(tt * 3.0), Math.sin(ang) * 1.25));
      };
      const peakAxle = tt => { const ang = (tt - 23.2) * 2.4 - 0.9; return horizAxle(V(-Math.sin(ang), 0, Math.cos(ang))); };
      if (t < 21.35) { const u = seg(t, 20.55, 21.35); return { p: arc(pts[0][1], pts[1][1], 1.7, E.inOutSine(u)), a: horizAxle(pts[1][1].clone().sub(pts[0][1])), spin: -u * 9 }; }
      if (t < 22.05) { const u = seg(t, 21.35, 22.05); return { p: arc(pts[1][1], pts[2][1], 1.0, E.inOutSine(u)), a: horizAxle(pts[2][1].clone().sub(pts[1][1])), spin: -9 - u * 8 }; }
      if (t < 23.2) { const u = E.inOutSine(seg(t, 22.05, 23.2)); return { p: arc(pts[2][1], peakOrb(23.2), 1.6, u), a: peakAxle(23.2), spin: -17 - u * 10 }; }
      return { p: peakOrb(t), a: peakAxle(t), spin: -27 - (t - 23.2) * 6 };
    }],
    // 8. rides the 24-hour ring
    [29.0, 32.3, t => {
      const c = camBase(t);
      const ctr = CENTER.clone().addScaledVector(c.dir, DEPTH.ring + 1);
      const ringPt = ang => ctr.clone().addScaledVector(c.right, Math.sin(ang) * RING_R).addScaledVector(c.up, Math.cos(ang) * RING_R);
      const s = coinScale(t);
      if (t < 29.75) {
        const u = E.inOutSine(seg(t, 29.0, 29.75));
        const p0 = PEAK.clone().add(V(Math.cos((29 - 23.2) * 2.4 - 0.9) * 1.25, 0.55, Math.sin((29 - 23.2) * 2.4 - 0.9) * 1.25));
        return { p: arc(p0, ringPt(0), 2.0, u, c.up), a: c.dir.clone(), spin: -u * 4 };
      }
      const ang = 2 * Math.PI * E.inOutSine(seg(t, 29.75, 32.3));
      return { p: ringPt(ang), a: c.dir.clone(), spin: -4 - ang * RING_R / (R0 * s) };
    }],
    // 9. hovers on top of the calendar, hopping with each page flip
    [32.3, 35.0, t => {
      const c = camBase(t);
      const top = CENTER.clone().addScaledVector(c.dir, DEPTH.cal + 2).addScaledVector(c.up, PH * 0.775 + 1.6);
      let hop = 0;
      for (const f of FLIPS) { const u = seg(t, f - 0.05, f + 0.4); hop += 4 * u * (1 - u) * 0.8; }
      const th = t * 6.0;
      if (t < 32.85) {
        const ringTop = CENTER.clone().addScaledVector(c.dir, DEPTH.ring + 1).addScaledVector(c.up, RING_R);
        const u = E.inOutSine(seg(t, 32.3, 32.85));
        return { p: ringTop.lerp(top, u).addScaledVector(c.up, hop), a: c.dir.clone().lerp(V(Math.cos(th), 0, Math.sin(th)), u).normalize(), spin: 0 };
      }
      return { p: top.clone().addScaledVector(c.up, hop), a: V(Math.cos(th), 0, Math.sin(th)), spin: 0 };
    }],
    // 10. flies onto the logo, lands, then glides out and circles the logo's gold rim
    [35.0, 40.01, t => {
      const c = camBase(t);
      const lc = LOGO_P.clone().addScaledVector(c.dir, DEPTH.coinCta - DEPTH.logo);
      if (t < 36.25) {
        const top = CENTER.clone().addScaledVector(c.dir, DEPTH.cal + 2).addScaledVector(c.up, PH * 0.775 + 1.6);
        const u = E.inOutSine(seg(t, 35.0, 36.25));
        const th = t * 6.0;
        const a = V(Math.cos(th), 0, Math.sin(th)).lerp(c.dir, E.inOutCubic(seg(t, 35.2, 36.1))).normalize();
        return { p: top.lerp(lc, u).addScaledVector(c.up, 4 * 2.4 * u * (1 - u)), a, spin: 0 };
      }
      const rimAng = tt => -(tt - 36.9) * 0.9;                       // clockwise from the top
      const out = E.inOutCubic(seg(t, 36.75, 37.7));
      const ang = rimAng(Math.max(t, 37.7));
      const rimP = lc.clone().addScaledVector(c.right, Math.sin(ang) * LOGO_RIM).addScaledVector(c.up, Math.cos(ang) * LOGO_RIM);
      const p = lc.clone().lerp(rimP, out);
      return { p, a: c.dir.clone(), spin: 0.5 * Math.sin(t * 1.3) - (t - 36.25) * 1.2 };
    }],
  ];
  const BLEND = 0.18;
  function coinAt(t) {
    let i = segments.findIndex(s => t < s[1]);
    if (i < 0) i = segments.length - 1;
    const cur = segments[i];
    const st = cur[2](t);
    const toQ = x => x.q || qFrom(x.a, x.spin);
    let q = toQ(st);
    let p = st.p;
    // blend into the previous segment around the boundary so nothing ever jumps
    const prev = segments[i - 1];
    if (prev && t < cur[0] + BLEND) {
      const w = smooth(clamp((t - (cur[0] - BLEND)) / (2 * BLEND)));
      const ps = prev[2](t);
      p = ps.p.clone().lerp(p, w);
      q = toQ(ps).slerp(q, w);
    }
    const next = segments[i + 1];
    if (next && t > cur[1] - BLEND) {
      const w = smooth(clamp((t - (cur[1] - BLEND)) / (2 * BLEND)));
      const ns = next[2](t);
      p = p.clone().lerp(ns.p, w);
      q = q.clone().slerp(toQ(ns), w);
    }
    return { p, q };
  }

  // ======================================================================================
  // ambient life: market-open light waves, landing rings, traffic, track pulses
  // ======================================================================================
  const flatRing = (w = 0.04) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(1, 1 + w, 96), additive(new THREE.Color('#ffcf6a'), 0));
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  };
  const OPEN_WAVES = [['tokyo', 6.3], ['london', 12.3], ['newyork', 19.25]].flatMap(([city, t0]) =>
    [0, 1].map(k => ({ m: flatRing(k ? 0.025 : 0.05), p: P[city].clone().add(V(0, 0.13, 0)), t0: t0 + k * 0.2 })));
  const HITS = [2.15, 4.95, 5.85, 6.55, 7.0, 12.75, 21.35, 22.05].map(h => ({ h, m: flatRing(0.06), p: null }));
  const TRAFFIC = ['tokyo', 'london', 'newyork'].map((city, ci) => {
    const n = 30;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 5, map: dotTex, color: '#ffe0a0', transparent: true, opacity: 0,
      depthWrite: false, sizeAttenuation: false, blending: THREE.AdditiveBlending }));
    scene.add(pts);
    const R = rng(500 + ci);
    const cars = [...Array(n)].map((_, i) => ({ lane: i % 2, ph: R() * Math.PI * 2, sp: 0.35 + R() * 0.25 }));
    return { city, pts, cars };
  });
  const PULSES = [[TRACK_TL, 9.6, 12.4], [TRACK_LN, 17.7, 20.2]].map(([tr, a, b]) => ({
    tr, a, b,
    head: (() => { const s2 = new THREE.Sprite(spriteM('#fff0c0', 0)); scene.add(s2); return s2; })(),
    dots: [0, 1, 2, 3].map(() => { const s2 = new THREE.Sprite(spriteM('#ffd27a', 0)); scene.add(s2); return s2; }),
  }));

  function ambient(t, lvl, cam) {
    for (const w of OPEN_WAVES) {
      const u = seg(t, w.t0, w.t0 + 1.4);
      w.m.visible = u > 0 && u < 1;
      w.m.position.copy(w.p);
      w.m.scale.setScalar(1.25 + 5.0 * E.outCubic(u));
      w.m.material.opacity = 0.95 * (1 - u) * smooth(clamp(u * 8));
    }
    for (const hit of HITS) {
      const u = seg(t, hit.h, hit.h + 0.65);
      hit.m.visible = u > 0 && u < 1;
      if (!hit.m.visible) continue;
      if (!hit.p) { const c = coinAt(hit.h); hit.p = c.p.clone().add(V(0, -R0 * coinScale(hit.h) + 0.03, 0)); }
      hit.m.position.copy(hit.p);
      hit.m.scale.setScalar(0.25 + 1.5 * E.outCubic(u) * coinScale(hit.h));
      hit.m.material.opacity = 0.85 * (1 - u);
    }
    for (const tf of TRAFFIC) {
      const a = tf.pts.geometry.attributes.position;
      const c = P[tf.city];
      tf.cars.forEach((car, i) => {
        const r = car.lane ? 1.73 : 1.57;
        const ang = car.ph + (car.lane ? -1 : 1) * car.sp * t;
        a.setXYZ(i, c.x + Math.cos(ang) * r, c.y + 0.12, c.z + Math.sin(ang) * r);
      });
      a.needsUpdate = true;
      tf.pts.material.opacity = 0.9 * clamp(lvl[tf.city]) * (1 - seg(t, 35.3, 36.5));
    }
    for (const pl of PULSES) {
      const rev = seg(t, pl.a, pl.b);
      pl.head.visible = rev > 0 && rev < 1;
      if (pl.head.visible) {
        pl.head.position.copy(pl.tr.curve.getPointAt(rev));
        pl.head.scale.setScalar(1.3 + 0.3 * Math.sin(t * 20));
        pl.head.material.opacity = 0.95;
      }
      pl.dots.forEach((d, k) => {
        const u = ((t - pl.b) * 0.3 + k / 4) % 1;
        const on = t > pl.b ? smooth(clamp((t - pl.b) * 2)) * (1 - seg(t, 34.8, 35.6)) : 0;
        d.visible = on > 0;
        if (!d.visible) return;
        d.position.copy(pl.tr.curve.getPointAt(clamp(u)));
        d.scale.setScalar(0.9);
        d.material.opacity = 0.75 * on * Math.sin(Math.PI * clamp(u));
      });
    }
  }

  // the live camera: the base camera plus a soft, lagging follow of the coin (across the screen only)
  function camAt(t) {
    const c = camBase(t);
    if (c.follow > 0.001) {
      const avg = V();
      for (let i = 0; i < 10; i++) avg.add(coinAt(t - i * 0.07).p);
      const off = avg.multiplyScalar(0.1).sub(c.target);
      off.addScaledVector(c.dir, -off.dot(c.dir));
      c.target.addScaledVector(off, c.follow);
    }
    return c;
  }

  // ======================================================================================
  // composer
  // ======================================================================================
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.6, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ======================================================================================
  // per-frame
  // ======================================================================================
  function cityLevel(t) {
    const tokyo = E.inOutSine(seg(t, 6.3, 8.6)) * (1 - 0.45 * E.inOutSine(seg(t, 19.5, 21.5))) + 0.45 * E.inOutSine(seg(t, 29.3, 30.6)) * seg(t, 6, 8);
    const london = E.inOutSine(seg(t, 12.3, 14.4)) * (0.85 + 0.25 * E.inOutSine(seg(t, 15.3, 16.2)) + 0.2 * E.inOutSine(seg(t, 20.6, 21.6)));
    const newyork = E.inOutSine(seg(t, 19.2, 21.4)) * (0.85 + 0.35 * E.inOutSine(seg(t, 20.6, 21.6)));
    return { tokyo, london: Math.min(london, 1.3), newyork: Math.min(newyork, 1.25), bed: 0 };
  }

  function render(t) {
    const cam = camAt(t);
    camera.position.copy(cam.target).addScaledVector(cam.dir, CAM_DIST);
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.target);
    camera.zoom = cam.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const lvl = cityLevel(t);
    for (const L of lightables) {
      let k = lvl[L.city];
      if (L.kind === 'emissive') L.mat.emissiveIntensity = L.k * k;
      else L.mat.color.copy(L.mat.userData.base).multiplyScalar(L.off + (L.k - L.off) * k);
    }
    // stagger: override per building for the "one by one" switch-on
    const flash = u => E.outCubic(u) + 0.7 * Math.sin(Math.PI * u) * (1 - u);   // switch-on with a brief flare
    for (const b of tokyoB) { const m = b.obj.material[0]; m.emissiveIntensity = 1.35 * lvl.tokyo * flash(seg(t, 6.3 + b.dist * 0.45, 7.0 + b.dist * 0.45)) / Math.max(0.2, E.inOutSine(seg(t, 6.3, 8.6))); }
    for (const b of londonB) { const m = b.obj.material[0]; m.emissiveIntensity = 1.35 * lvl.london * flash(seg(t, 12.3 + b.dist * 0.42, 13.0 + b.dist * 0.42)) / Math.max(0.2, E.inOutSine(seg(t, 12.3, 14.4))); }
    for (const b of nyB) { const m = b.obj.material[0]; m.emissiveIntensity = 1.35 * lvl.newyork * flash(seg(t, b.at + 0.35, b.at + 1.05)) / Math.max(0.2, E.inOutSine(seg(t, 19.2, 21.4))); }
    for (const k of ['tokyo', 'london', 'newyork']) islands[k].rimMat.color.copy(C.gold).multiplyScalar(0.22 + 1.5 * lvl[k]);
    islands.bed.rimMat.color.copy(C.gold).multiplyScalar(0.3 + 0.4 * (1 - seg(t, 3, 5)));

    // London pops up, New York rises
    for (const b of londonPop) {
      const u = seg(t, b.at, b.at + 0.55);
      b.obj.scale.y = Math.max(0.001, E.outBack(u));
      b.obj.visible = u > 0;
    }
    {
      const lp = cityGroups.london.popper;
      // landmarks pop with the first buildings
      lp.children.forEach(ch => {
        if (londonB.some(b => b.obj === ch)) return;
        const at = ch.position.equals(CLOCK) ? 11.3 : ch === eye ? 11.6 : 11.45;
        const u = seg(t, at, at + 0.7);
        ch.scale.set(1, Math.max(0.001, E.outBack(u)), 1);
        ch.visible = u > 0;
      });
    }
    for (const b of nyRise) {
      const u = seg(t, b.at, b.at + 1.1);
      b.obj.scale.y = Math.max(0.02, E.outCubic(u));
    }
    // clock faces and hands
    const clockLit = E.inOutSine(seg(t, 13.1, 13.9));
    clockFaceMats.forEach(m => m.color.setRGB(0.08 + 1.0 * clockLit, 0.07 + 0.8 * clockLit, 0.05 + 0.42 * clockLit));
    clockHands.forEach(h => { h.hand.parent.rotation.z = 0; h.hand.rotation.z = -t * h.speed * 2; });
    eye.userData.wheel.rotation.z = -t * 0.25;

    // price arrow: appears and bounces
    {
      const a = 1.45 * E.outBack(seg(t, 14.6, 15.2)) * (1 - E.inOutCubic(seg(t, 21.5, 22.3)));
      const tb = Math.max(0, t - 15.2);
      const bounce = Math.abs(Math.sin(tb * Math.PI * 1.35)) * 0.55 * (0.6 + 0.4 * seg(t, 15.2, 15.6));
      arrow.position.copy(P.london).add(V(1.55, 3.0 + bounce, 1.15));
      const sq = 1 - 0.12 * (1 - Math.abs(Math.sin(tb * Math.PI * 1.35))) * seg(t, 15.2, 15.6);
      arrow.scale.set(a / Math.sqrt(sq), a * sq, a / Math.sqrt(sq));
      arrow.visible = a > 0.001;
      arrow.rotation.y = Math.PI / 4 + 0.25 * Math.sin(t * 1.2);
    }

    // bedroom
    {
      const bg = cityGroups.bed;
      const br = 1 + 0.06 * Math.sin(t * 2.2);
      bg.blanket.scale.y = br;
      const zo = 1 - seg(t, 3.2, 4.2);
      zs.forEach((z, i) => {
        const ph = (t * 0.55 + i / 3) % 1;
        z.position.copy(P.bed).add(V(-0.75, 1.25, -1.0)).add(V(0.35 * ph + 0.1 * Math.sin(ph * 6 + i), 1.3 * ph, 0.25 * ph));
        z.scale.setScalar(0.3 + 0.35 * ph);
        z.material.opacity = Math.sin(ph * Math.PI) * 0.85 * zo;
      });
    }

    // islands bob
    smalls.forEach(s => { s.g.position.y = s.base.y + 0.18 * Math.sin(t * 0.7 + s.ph); s.g.rotation.y = 0.05 * Math.sin(t * 0.3 + s.ph); s.cr.rotation.y = t * 0.8 + s.ph; });

    // tracks reveal just ahead of the coin
    setReveal(TRACK_TL, seg(t, 9.6, 12.4));
    setReveal(TRACK_LN, seg(t, 17.7, 20.2));
    const trackGlow = 1 + 0.45 * E.inOutSine(seg(t, 20.6, 21.6)) * (1 - seg(t, 28.5, 29.5));
    TRACK_TL.core.material.color.copy(C.warm).multiplyScalar(1.5 * trackGlow);
    TRACK_LN.core.material.color.copy(C.warm).multiplyScalar(1.5 * trackGlow);

    // sun travels west with the opening markets
    {
      const k1 = E.inOutSine(seg(t, 4.2, 8.2)), k2 = E.inOutSine(seg(t, 10.3, 13.5)), k3 = E.inOutSine(seg(t, 18.2, 21.0));
      const anchor = P.tokyo.clone().lerp(P.london, k2).lerp(P.newyork, k3);
      const rise = lerp(-3.0, 4.2, k1) + 0.6 * k2 + 0.4 * k3;
      sun.position.copy(anchor).addScaledVector(cam.dir, -45).addScaledVector(cam.right, -1.2).add(V(0, rise * 1.22, 0));
      sun.quaternion.copy(camera.quaternion);
      const vis = E.inOutSine(seg(t, 4.2, 6.0)) * (1 - 0.55 * E.inOutSine(seg(t, 10.5, 13.0))) * (1 - E.inOutSine(seg(t, 19.0, 22.0)));
      sunCore.material.opacity = vis;
      sunGlow.material.opacity = 0.7 * vis;
      sunHalo.material.opacity = 0.3 * vis;
      sunLight.intensity = 1.6 * vis;
      hemi.intensity = 1.05 + 0.35 * vis;
      moonG.position.copy(P.bed).addScaledVector(cam.dir, -45).addScaledVector(cam.right, -3.7).add(V(0, 1.6 * 1.22, 0));
      moonG.quaternion.copy(camera.quaternion);
      const mv = 1 - E.inOutSine(seg(t, 5.0, 8.0));
      moonDisc.material.opacity = 0.62 * mv; moonGlow.material.opacity = 0.3 * mv;
    }

    // stars: parallax and slow twinkle
    {
      const r = cam.target.dot(cam.right) + cam.az * 0.25, u = cam.target.dot(cam.up);
      stars.position.set(-r * 0.08, -u * 0.08, 0);
      stars.scale.setScalar(Math.pow(cam.zoom, -0.75));
      stars.children.forEach((p, i) => { p.material.opacity = p.userData.op * (0.8 + 0.2 * Math.sin(t * (1.1 + i * 0.7) + i)); });
    }
    // gold dust drifting
    {
      const a = dustGeo.attributes.position;
      dustBase.forEach(([b, ph, sp], i) => {
        a.setXYZ(i, b.x + 0.6 * Math.sin(t * sp + ph), b.y + 0.5 * Math.sin(t * sp * 0.8 + ph * 2) + ((t * sp * 0.35 + ph) % 3), b.z + 0.6 * Math.cos(t * sp + ph));
      });
      a.needsUpdate = true;
      dust.material.opacity = 0.5 * (1 - seg(t, 35.3, 36.8));
    }

    // London + New York glow together
    {
      const g = E.inOutSine(seg(t, 20.6, 21.8)) * (1 - E.inOutSine(seg(t, 27.5, 29.2)));
      beams.forEach((b, i) => { b.material.opacity = g * (0.08 + 0.03 * Math.sin(t * 3 + i * 1.5)); b.scale.set(1, 0.6 + 0.4 * g, 1); });
    }

    // peak zone
    {
      const show = E.outBack(seg(t, 21.9, 22.7)) * (1 - E.inOutCubic(seg(t, 28.6, 29.4)));
      const fadeV = clamp(show);
      peak.scale.setScalar(Math.max(0.001, show));
      peak.visible = show > 0.001;
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
      peakDisc.material.opacity = (0.1 + 0.08 * pulse) * fadeV;
      peakHex.material.opacity = (0.6 + 0.4 * pulse) * fadeV;
      peakHex.rotation.z = t * 0.4;
      peakDisc.rotation.z = t * 0.4;
      trackRing.material.opacity = 0.7 * fadeV;
      column.material.opacity = 0.12 * fadeV * (0.8 + 0.2 * pulse);
      // countdown: 4 segments drain one after another (4 hours)
      segs.forEach((m, i) => {
        const t0 = 23.95 + i * 1.05;
        const drained = E.inOutSine(seg(t, t0 + 0.75, t0 + 1.05));
        const blink = t > t0 && t < t0 + 1.05 ? 0.18 * Math.sin((t - t0) * Math.PI * 4) : 0;
        m.material.opacity = fadeV * (1 - 0.8 * drained);
        m.material.color.copy(C.warm).multiplyScalar((2.0 + blink * 2) * (1 - 0.5 * drained));
      });
      waves.forEach((w, i) => {
        const ph = ((t - 22.4) * 0.8 + i / 3) % 1;
        const on = t > 22.4 ? 1 : 0;
        w.scale.setScalar(1 + ph * 3.2);
        w.material.opacity = on * fadeV * 0.7 * (1 - ph) * smooth(clamp(ph * 5));
      });
    }

    // 24-hour ring
    {
      const show = E.outCubic(seg(t, 29.05, 29.9)) * (1 - E.inOutCubic(seg(t, 35.05, 35.8)));
      ring24.visible = show > 0.001;
      ring24.position.copy(CENTER).addScaledVector(cam.dir, DEPTH.ring);
      ring24.quaternion.copy(camera.quaternion);
      ring24.scale.setScalar(0.75 + 0.25 * show);
      ringSpin.rotation.z = -(t - 29) * 0.55 - 0.6 * (1 - show);
      ringSpin.children.forEach(m => { m.material.opacity = show; });
      // sweep follows the coin around the ring
      const sweepAng = 2 * Math.PI * E.inOutSine(seg(t, 29.75, 32.3));
      ringSweep.rotation.z = Math.PI / 2 - sweepAng;
      ringSweep.material.opacity = 0.5 * show * win(t, 29.6, 32.6, 0.3, 0.4);
    }

    // calendar
    {
      const show = E.outBack(seg(t, 31.75, 32.4)) * (1 - E.inOutCubic(seg(t, 35.0, 35.7)));
      cal.visible = show > 0.001;
      cal.position.copy(CENTER).addScaledVector(cam.dir, DEPTH.cal);
      cal.quaternion.copy(camera.quaternion);
      cal.scale.setScalar(Math.max(0.001, show) * 1.55);
      calInner.rotation.set(-0.12 + 0.04 * Math.sin(t * 0.9), 0.32 * Math.sin((t - 31.7) * 0.5) + 0.1, 0);
      pages.forEach((pg, i) => {
        const f = E.inOutCubic(seg(t, FLIPS[i], FLIPS[i] + 0.4));
        // last page stays; earlier pages flip over the top
        const flip = i < 4 ? f : 0;
        pg.pivot.rotation.x = -flip * Math.PI * 0.97;
        pg.pm.opacity = (i < 4 ? 1 - smooth(seg(flip, 0.55, 0.95)) : 1) * clamp(show * 1.5);
        pg.page.userData.back.material.opacity = pg.pm.opacity;
      });
    }

    // fade the world to black, bring the logo in
    {
      fade.material.opacity = E.inOutSine(seg(t, 35.25, 37.0));
      const show = E.outBack(seg(t, 35.15, 36.0));
      logo.visible = show > 0.001;
      logo.position.copy(LOGO_P);
      logo.quaternion.copy(camera.quaternion);
      logo.rotateY((1 - E.outBack(seg(t, 35.15, 36.3))) * 1.45);
      logo.scale.setScalar(Math.max(0.001, show));
      logoPlane.material.opacity = clamp(seg(t, 35.15, 35.6) * 1.2);
      const land = seg(t, 36.25, 37.1);
      logoFlash.material.opacity = t > 36.25 ? 0.9 * (1 - E.outCubic(land)) : 0;
      logoFlash.scale.setScalar(4 + 10 * E.outCubic(land));
      logoWave.material.opacity = t > 36.25 ? 0.8 * (1 - land) : 0;
      logoWave.scale.setScalar(1 + (LOGO_RIM + 0.6) * E.outCubic(land));
      const sw = t < 38 ? seg(t, 36.45, 37.3) : seg(t, 38.5, 39.35);
      glintMat.uniforms.pos.value = -0.35 + 2.3 * E.inOutSine(sw);
      glintMat.uniforms.amt.value = (sw > 0 && sw < 1 ? 2.6 : 0) * clamp(show);
      logoHalo.material.opacity = (0.12 + 0.1 * E.inOutSine(seg(t, 36.25, 37.0)) + 0.03 * Math.sin(t * 2)) * clamp(show);
    }

    // coin
    {
      const s = coinScale(t);
      const { p, q } = coinAt(t);
      coin.position.copy(p);
      coin.quaternion.copy(q);
      coin.scale.setScalar(s);
      const cta = t > 34.9;
      coin.renderOrder = cta ? 10 : 0;
      for (const m of [coinFace, coinEdge]) { m.depthTest = !cta; }
      coinGlow.material.depthTest = !cta; coinGlow.renderOrder = cta ? 10 : 0;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
      const hookGlow = 1 + 0.5 * (1 - seg(t, 2.5, 4)) * pulse;
      coinGlow.position.copy(p);
      coinGlow.scale.setScalar(2.5 * s * hookGlow);
      coinGlow.material.opacity = 0.5;
      coinLight.position.copy(p).add(V(0, 1.1, 0));
      coinLight.intensity = (9 + 4 * pulse) * (1 - seg(t, 35.2, 36.2));
      // trail: past positions, brighter when moving fast
      const pp = coinAt(t - 0.05).p;
      const speed = p.distanceTo(pp) / 0.05;
      const tv = clamp((speed - 1.0) / 6);
      trail.forEach((sp, i) => {
        const tp = coinAt(t - (i + 1) * 0.016).p;
        sp.position.copy(tp);
        const f = 1 - i / TRAIL_N;
        sp.scale.setScalar(s * (0.35 + 1.5 * f));
        sp.material.opacity = 0.5 * f * f * tv;
        sp.material.depthTest = !cta; sp.renderOrder = cta ? 10 : 0;
      });
      // sparks when it lands
      const hits = [2.15, 4.95, 5.85, 6.55, 12.75, 21.35, 22.05, 36.25];
      sparks.forEach((sp, i) => {
        let best = null;
        for (const h of hits) if (t >= h && t < h + 0.8) best = h;
        if (best === null) { sp.material.opacity = 0; return; }
        const u = (t - best) / 0.8;
        const R = rng(i * 31 + Math.round(best * 100));
        const a = R() * Math.PI * 2, el = 0.4 + R() * 1.0, sp0 = 1.2 + R() * 1.8;
        const base = coinAt(best).p;
        sp.position.copy(base).add(V(Math.cos(a) * sp0 * u, el * 2.2 * u - 2.4 * u * u, Math.sin(a) * sp0 * u));
        sp.scale.setScalar(0.22 * s * (1 - u));
        sp.material.opacity = (1 - u) * 0.9;
        sp.material.depthTest = !cta; sp.renderOrder = cta ? 10 : 0;
      });
    }

    ambient(t, lvl, cam);
    composer.render();
  }

  return { render, renderer, camAt, coinAt };
}
