/**
 * Procedural geometry for every 3D icon. No external models: extrusions, lathes,
 * rounded boxes and text geometry (three's bundled helvetiker font for $, %, ₿, digits).
 * Everything is memoised per tab so each shape is built once.
 */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json';

const cache = new Map<string, THREE.BufferGeometry>();
const memo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g as T;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const FONT = new Font(helvetikerBold as any);

/** Extruded, bevelled text, centred on its bounding box. */
export const textGeo = (text: string, size = 1, depth = 0.3, bevel = 0.04) =>
  memo(`text:${text}:${size}:${depth}:${bevel}`, () => {
    const g = new TextGeometry(text, {
      font: FONT,
      size,
      depth,
      curveSegments: 14,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 5,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });

export const roundedBox = (w: number, h: number, d: number, r: number, seg = 4) =>
  memo(`rbox:${w}:${h}:${d}:${r}:${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, r));

const extrude = (key: string, shape: THREE.Shape, depth: number, bevel: number, bevelSegments = 5) =>
  memo(key, () => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments,
      curveSegments: 24,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });

/** Gold bar: trapezoid cross-section extruded along its length (x axis after rotation). */
export const goldBarGeo = () => {
  const s = new THREE.Shape();
  const wb = 0.62, wt = 0.46, h = 0.36;
  s.moveTo(-wb, -h / 2);
  s.lineTo(wb, -h / 2);
  s.lineTo(wt, h / 2);
  s.lineTo(-wt, h / 2);
  s.closePath();
  const g = extrude('goldbar', s, 1.7, 0.07, 6);
  return g;
};

/** Coin body: lathe with raised rim and bevelled edge. Faces point along +Z / -Z. */
export const coinGeo = () =>
  memo('coin', () => {
    const P = [
      [0, 0.075], [0.74, 0.075], [0.78, 0.115], [0.9, 0.12], [0.96, 0.1], [1.0, 0.05],
      [1.0, -0.05], [0.96, -0.1], [0.9, -0.12], [0.78, -0.115], [0.74, -0.075], [0, -0.075],
    ]
      .reverse() // bottom → top so the faces point outward
      .map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(P, 96);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });

/** Upward arrow (shaft + head), extruded. */
export const arrowGeo = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.17, -1);
  s.lineTo(0.17, -1);
  s.lineTo(0.17, 0.22);
  s.lineTo(0.5, 0.22);
  s.lineTo(0, 1);
  s.lineTo(-0.5, 0.22);
  s.lineTo(-0.17, 0.22);
  s.closePath();
  return extrude('arrow', s, 0.22, 0.05);
};

/** Price tag with a punched hole. */
export const priceTagGeo = () => {
  const s = new THREE.Shape();
  const r = 0.14;
  s.moveTo(-1.15, 0);
  s.lineTo(-0.62, 0.58);
  s.lineTo(1.1 - r, 0.58);
  s.quadraticCurveTo(1.1, 0.58, 1.1, 0.58 - r);
  s.lineTo(1.1, -0.58 + r);
  s.quadraticCurveTo(1.1, -0.58, 1.1 - r, -0.58);
  s.lineTo(-0.62, -0.58);
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(-0.68, 0, 0.11, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return extrude('pricetag', s, 0.14, 0.05);
};

/** Square shopping basket: 4-sided lathe, flat shaded. */
export const basketGeo = () =>
  memo('basket', () => {
    const P = [[0, 0], [0.82, 0], [1.16, 0.95], [1.24, 1.0], [1.24, 1.06], [1.1, 1.0], [0.78, 0.08], [0, 0.08]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    );
    const g = new THREE.LatheGeometry(P, 4).toNonIndexed();
    g.rotateY(Math.PI / 4);
    g.translate(0, -0.5, 0);
    g.computeVertexNormals();
    return g;
  });

/** Shallow pan for the balance scale. */
export const panGeo = () =>
  memo('pan', () => {
    const P = [[0, 0], [0.55, 0.02], [0.74, 0.14], [0.8, 0.2], [0.77, 0.21], [0.7, 0.16], [0.52, 0.06], [0, 0.04]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    );
    const g = new THREE.LatheGeometry(P, 64);
    g.computeVertexNormals();
    return g;
  });

/** Pedestal for the balance scale. */
export const pedestalGeo = () =>
  memo('pedestal', () => {
    const P = [[0, 0], [0.9, 0], [0.92, 0.06], [0.85, 0.14], [0.5, 0.2], [0.28, 0.32], [0.16, 0.42], [0.16, 0.45], [0, 0.45]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    );
    const g = new THREE.LatheGeometry(P, 64);
    g.computeVertexNormals();
    return g;
  });

/** Classical pediment (triangle) for the central-bank building. */
export const pedimentGeo = () => {
  const s = new THREE.Shape();
  s.moveTo(-1.75, 0);
  s.lineTo(1.75, 0);
  s.lineTo(0, 0.62);
  s.closePath();
  return extrude('pediment', s, 0.7, 0.04);
};

/** Flat ribbon along a 2D polyline (for glowing chart lines). Width in world units. */
export const ribbonGeo = (key: string, pts: [number, number][], width: number) =>
  memo(`ribbon:${key}:${width}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * width * 0.5;
      const ny = (dx / len) * width * 0.5;
      pos.push(pts[i][0] + nx, pts[i][1] + ny, 0, pts[i][0] - nx, pts[i][1] - ny, 0);
      if (i < pts.length - 1) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  });

/** Smooth a list of points with a Catmull-Rom spline. */
export const smoothPath = (pts: [number, number][], samples = 120): [number, number][] => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return c.getPoints(samples).map((p) => [p.x, p.y]);
};
