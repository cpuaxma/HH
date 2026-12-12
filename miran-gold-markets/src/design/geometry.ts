import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {FontLoader, Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json';

/**
 * Procedural geometry, cached and shared. No external models: every symbol is
 * built from shapes, lathes, extrusions and a bundled typeface (digits/symbols only).
 */

const cache = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

let font: Font | null = null;
const getFont = () => {
  if (!font) font = new FontLoader().parse(helvetikerBold as never);
  return font;
};

export const roundedBox = (w: number, h: number, d: number, r = 0.08, seg = 3) =>
  memo(`rb-${w}-${h}-${d}-${r}-${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999));

export const box = () => memo('box', () => new THREE.BoxGeometry(1, 1, 1));
export const sphere = (seg = 24) => memo(`sph-${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66)));
export const cylinder = (seg = 24) => memo(`cyl-${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg));
export const cone = (seg = 16) => memo(`cone-${seg}`, () => new THREE.ConeGeometry(1, 1, seg));
export const capsule = () => memo('capsule', () => new THREE.CapsuleGeometry(0.5, 1, 6, 12));
export const plane = () => memo('plane', () => new THREE.PlaneGeometry(1, 1));

const text3d = (str: string, size: number, depth: number, bevel = 0.035) => {
  const g = new TextGeometry(str, {
    font: getFont(),
    size,
    depth,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 3,
  });
  g.center();
  g.computeVertexNormals();
  return g;
};

/** "$" glyph, ~1 unit tall, centred. */
export const dollarGeo = () => memo('usd', () => text3d('$', 1.0, 0.28, 0.05));
/** "%" glyph, ~1 unit tall, centred. */
export const percentGeo = () => memo('pct', () => text3d('%', 1.0, 0.26, 0.045));
/** "?" glyph. */
export const questionGeo = () => memo('q', () => text3d('?', 1.0, 0.24, 0.045));

/** Bitcoin mark: a "B" with the two strokes poking out top and bottom. */
export const btcGlyphGeo = () =>
  memo('btcGlyph', () => {
    const b = new TextGeometry('B', {
      font: getFont(),
      size: 0.78,
      depth: 0.08,
      curveSegments: 10,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    b.computeBoundingBox();
    const bb = b.boundingBox!;
    const parts: THREE.BufferGeometry[] = [b.toNonIndexed()];
    const stem = (x: number, y: number) => {
      const s = new THREE.BoxGeometry(0.075, 0.17, 0.1).toNonIndexed();
      s.translate(x, y, 0.05);
      parts.push(s);
    };
    const x0 = bb.min.x + 0.16;
    const x1 = bb.min.x + 0.33;
    stem(x0, bb.max.y + 0.06);
    stem(x1, bb.max.y + 0.06);
    stem(x0, bb.min.y - 0.06);
    stem(x1, bb.min.y - 0.06);
    parts.forEach((p) => p.deleteAttribute('uv'));
    const g = mergeGeometries(parts)!;
    g.center();
    g.computeVertexNormals();
    return g;
  });

/** Coin body: raised rim + recessed faces. Axis = Z (faces the camera). */
export const coinGeo = (radius = 1, thickness = 0.22) =>
  memo(`coin-${radius}-${thickness}`, () => {
    const R = radius;
    const h = thickness / 2;
    const pts = [
      [0.0001, -h + 0.035],
      [R - 0.17, -h + 0.035],
      [R - 0.14, -h],
      [R - 0.03, -h],
      [R, -h + 0.03],
      [R, h - 0.03],
      [R - 0.03, h],
      [R - 0.14, h],
      [R - 0.17, h - 0.035],
      [0.0001, h - 0.035],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 64);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });

/** Gold bar: trapezoid ingot with sloped ends, ~1.7 long (X), 0.85 deep, 0.42 tall. */
export const goldBarGeo = () =>
  memo('bar', () => {
    const s = new THREE.Shape();
    const wb = 0.86 / 2;
    const wt = 0.6 / 2;
    const h = 0.42;
    s.moveTo(-wb, 0);
    s.lineTo(wb, 0);
    s.lineTo(wt, h);
    s.lineTo(-wt, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 1.6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, steps: 1});
    g.center();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = 1 - 0.13 * ((y + 0.21) / 0.42);
      p.setZ(i, p.getZ(i) * k);
    }
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });

/** Up arrow, ~1 tall, extruded. */
export const arrowGeo = () =>
  memo('arrow', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.14, -0.5);
    s.lineTo(0.14, -0.5);
    s.lineTo(0.14, 0.08);
    s.lineTo(0.36, 0.08);
    s.lineTo(0, 0.5);
    s.lineTo(-0.36, 0.08);
    s.lineTo(-0.14, 0.08);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3});
    g.center();
    g.computeVertexNormals();
    return g;
  });

/** Brand mark: the golden thread, tied into a closed knot. */
export const knotGeo = () => memo('knot', () => new THREE.TorusKnotGeometry(0.95, 0.2, 260, 28, 2, 3));

/** Price tag card with a punched hole, ~0.5 x 0.3. */
export const tagGeo = () =>
  memo('tag', () => {
    const s = new THREE.Shape();
    const w = 0.5;
    const h = 0.3;
    const r = 0.04;
    s.moveTo(-w / 2 + 0.09, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + 0.09, h / 2);
    s.lineTo(-w / 2, 0);
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(-w / 2 + 0.08, 0, 0.025, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.015, bevelEnabled: false});
    g.translate(0, 0, -0.0075);
    // UVs: map the card face to 0..1 for the number texture
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
    return g;
  });

/** Sweep a cross-section along a curve. `profile(t)` returns [side, up] offsets. */
export const sweep = (
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  profile: (t: number) => Array<[number, number]>,
  closed = false,
  target?: THREE.BufferGeometry,
) => {
  const first = profile(0);
  const m = first.length;
  const count = (segments + 1) * m;
  const g = target ?? new THREE.BufferGeometry();
  let pos = g.getAttribute('position') as THREE.BufferAttribute | undefined;
  let flow = g.getAttribute('aFlow') as THREE.BufferAttribute | undefined;
  if (!pos) {
    pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    flow = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
    g.setAttribute('position', pos);
    g.setAttribute('aFlow', flow);
    const idx: number[] = [];
    const ring = closed ? m : m - 1;
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < ring; j++) {
        const a = i * m + j;
        const b = i * m + ((j + 1) % m);
        const c = (i + 1) * m + j;
        const d = (i + 1) * m + ((j + 1) % m);
        idx.push(a, b, c, b, d, c);
      }
    }
    g.setIndex(idx);
  }
  const up = new THREE.Vector3(0, 1, 0);
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const N = new THREE.Vector3();
  const len = curve.getLength();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    S.crossVectors(T, up).normalize();
    N.crossVectors(S, T).normalize();
    const prof = profile(t);
    for (let j = 0; j < m; j++) {
      const [sx, sy] = prof[j];
      const k = i * m + j;
      pos.setXYZ(k, P.x + S.x * sx + N.x * sy, P.y + S.y * sx + N.y * sy, P.z + S.z * sx + N.z * sy);
      flow!.setXY(k, t * len, sx);
    }
  }
  pos.needsUpdate = true;
  flow!.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
};
