import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json';

/**
 * Procedural geometry, built once and cached by key. Nothing is loaded from disk except
 * three.js's bundled Helvetiker typeface for the $, % and B glyphs.
 */
const cache = new Map<string, THREE.BufferGeometry>();
const memo = <G extends THREE.BufferGeometry>(key: string, make: () => G): G => {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g as G;
};

export const roundedBox = (w: number, h: number, d: number, r = 0.06, seg = 3) =>
  memo(`rb:${w}:${h}:${d}:${r}:${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, r));

export const cylinder = (rt: number, rb: number, h: number, seg = 48, open = false) =>
  memo(`cy:${rt}:${rb}:${h}:${seg}:${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));

export const sphere = (r: number, seg = 40) => memo(`sp:${r}:${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)));

export const torus = (r: number, tube: number, rs = 20, ts = 96, arc = Math.PI * 2) =>
  memo(`to:${r}:${tube}:${rs}:${ts}:${arc}`, () => new THREE.TorusGeometry(r, tube, rs, ts, arc));

export const capsule = (r: number, len: number) => memo(`ca:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 8, 20));

/** Spur gear: trapezoid teeth around a root circle, beveled extrusion, centred on Z. */
export const gear = (teeth: number, rOuter: number, depth: number, hole = 0.25, spokes = 0) =>
  memo(`gear:${teeth}:${rOuter}:${depth}:${hole}:${spokes}`, () => {
    const toothH = Math.min(0.16, rOuter * 0.16);
    const rRoot = rOuter - toothH;
    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const pts: [number, number][] = [
        [rRoot, a],
        [rOuter, a + step * 0.2],
        [rOuter, a + step * 0.45],
        [rRoot, a + step * 0.65],
      ];
      pts.forEach(([r, ang], j) => {
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        if (i === 0 && j === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
      const a2 = a + step;
      shape.absarc(0, 0, rRoot, a + step * 0.65, a2, false);
    }
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, rOuter * hole, 0, Math.PI * 2, true);
    shape.holes.push(holePath);
    if (spokes > 0) {
      const rin = rRoot * 0.72;
      const rhub = rOuter * hole + 0.08 * rOuter;
      for (let s = 0; s < spokes; s++) {
        const a0 = (s / spokes) * Math.PI * 2 + 0.25;
        const a1 = ((s + 1) / spokes) * Math.PI * 2 - 0.25;
        const p = new THREE.Path();
        p.absarc(0, 0, rin, a0, a1, false);
        p.absarc(0, 0, rhub + 0.05 * rOuter, a1 - 0.08, a0 + 0.08, true);
        p.closePath();
        shape.holes.push(p);
      }
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.18,
      bevelSize: Math.min(0.025, rOuter * 0.03),
      bevelSegments: 2,
      curveSegments: 6,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  });

/** Helical spring along +Y, unit height (scale Y to compress). */
export const helix = (radius: number, turns: number, tube: number) =>
  memo(`helix:${radius}:${turns}:${tube}`, () => {
    class Helix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(u: number, target = new THREE.Vector3()) {
        const a = u * turns * Math.PI * 2;
        return target.set(Math.cos(a) * radius, u - 0.5, Math.sin(a) * radius);
      }
    }
    return new THREE.TubeGeometry(new Helix(), Math.round(turns * 48), tube, 12, false);
  });

/** Lathe from a 2D profile [r, y]. */
export const lathe = (key: string, profile: [number, number][], seg = 64) =>
  memo(`lathe:${key}`, () => {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    g.computeVertexNormals();
    return g;
  });

/** Smooth profile helper: samples a function y→r. */
export const profileFrom = (y0: number, y1: number, n: number, r: (y: number) => number): [number, number][] =>
  Array.from({length: n + 1}, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return [Math.max(0.0001, r(y)), y];
  });

const font = new FontLoader().parse(helvetikerBold as never);

/** Extruded glyph geometry ($, %, B, ?), centred. */
export const glyph = (text: string, size: number, depth: number) =>
  memo(`glyph:${text}:${size}:${depth}`, () => {
    const g = new TextGeometry(text, {
      font,
      size,
      depth,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: depth * 0.25,
      bevelSize: size * 0.035,
      bevelSegments: 3,
    });
    g.computeBoundingBox();
    g.center();
    g.computeVertexNormals();
    return g;
  });

/** Extruded shape helper. */
export const extrude = (key: string, shape: () => THREE.Shape, depth: number, bevel = 0.02) =>
  memo(`ex:${key}:${depth}:${bevel}`, () => {
    const g = new THREE.ExtrudeGeometry(shape(), {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 12,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  });

/** Price tag outline: rectangle with a pointed left end and a punched hole. */
export const tagGeometry = () =>
  extrude(
    'tag',
    () => {
      const s = new THREE.Shape();
      const w = 0.62;
      const h = 0.34;
      s.moveTo(-w / 2, 0);
      s.lineTo(-w / 2 + 0.13, h / 2);
      s.lineTo(w / 2, h / 2);
      s.lineTo(w / 2, -h / 2);
      s.lineTo(-w / 2 + 0.13, -h / 2);
      s.closePath();
      const hole = new THREE.Path();
      hole.absarc(-w / 2 + 0.12, 0, 0.035, 0, Math.PI * 2, true);
      s.holes.push(hole);
      return s;
    },
    0.03,
    0.012,
  );

/** Gold bar: trapezoid cross-section extruded along X. */
export const goldBarGeometry = () =>
  memo('goldbar', () => {
    const s = new THREE.Shape();
    const wb = 0.5;
    const wt = 0.36;
    const h = 0.2;
    s.moveTo(-wb / 2, 0);
    s.lineTo(wb / 2, 0);
    s.lineTo(wt / 2, h);
    s.lineTo(-wt / 2, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.85, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3});
    g.translate(0, 0, -0.425);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });

/** Fan / turbine blade. */
export const bladeGeometry = (len: number, width: number, key: string) =>
  extrude(
    `blade:${key}`,
    () => {
      const s = new THREE.Shape();
      s.moveTo(0, -width * 0.3);
      s.quadraticCurveTo(len * 0.5, -width * 0.65, len, -width * 0.2);
      s.quadraticCurveTo(len * 1.02, width * 0.35, len * 0.85, width * 0.5);
      s.quadraticCurveTo(len * 0.4, width * 0.45, 0, width * 0.3);
      s.closePath();
      return s;
    },
    0.025,
    0.01,
  );

/** Triangular pediment for the marble building. */
export const pedimentGeometry = () =>
  extrude(
    'pediment',
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.78, 0);
      s.lineTo(0.78, 0);
      s.lineTo(0, 0.34);
      s.closePath();
      return s;
    },
    0.5,
    0.02,
  );

/** Instanced-free tick ring: many thin boxes merged into one geometry. */
export const tickRing = (count: number, r: number, len: number, w: number, major = 5) =>
  memo(`ticks:${count}:${r}:${len}:${w}:${major}`, () => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < count; i++) {
      const isMajor = i % major === 0;
      const l = isMajor ? len * 1.7 : len;
      const b = new THREE.BoxGeometry(w * (isMajor ? 1.6 : 1), l, 0.02);
      const a = (i / count) * Math.PI * 2;
      b.translate(0, r - l / 2, 0);
      b.rotateZ(-a);
      parts.push(b);
    }
    return mergeGeometries(parts);
  });

/** Minimal merge (positions, normals, uvs, indices). */
export const mergeGeometries = (geos: THREE.BufferGeometry[]) => {
  const out = new THREE.BufferGeometry();
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let offset = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0 : g0;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + offset);
    else for (let i = 0; i < p.count; i++) idx.push(i + offset);
    offset += p.count;
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
};
