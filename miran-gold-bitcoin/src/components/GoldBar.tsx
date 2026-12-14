// A real 3D gold ingot (8 vertices, projected and shaded per frame) with a warm neon-gold outline,
// a stamped top face, a moving sheen and optional dust.
import React from 'react';
import {C, FONT_EN} from '../theme';

type V = [number, number, number];
const BX = 1.0, BZ = 0.46, TX = 0.8, TZ = 0.3, HH = 0.44;
const VERTS: V[] = [
  [-BX, 0, -BZ], [BX, 0, -BZ], [BX, 0, BZ], [-BX, 0, BZ], // bottom 0-3
  [-TX, HH, -TZ], [TX, HH, -TZ], [TX, HH, TZ], [-TX, HH, TZ], // top 4-7
];
// Quads wound counter-clockwise seen from outside.
const FACES = [
  {i: [7, 6, 5, 4], name: 'top'},
  {i: [0, 1, 2, 3], name: 'bottom'},
  {i: [3, 2, 6, 7], name: 'front'},
  {i: [1, 0, 4, 5], name: 'back'},
  {i: [2, 1, 5, 6], name: 'right'},
  {i: [0, 3, 7, 4], name: 'left'},
];
const LIGHT: V = (() => {
  const l: V = [-0.35, 0.85, 0.55];
  const n = Math.hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();

const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const DARK = [92, 48, 4];
const MID = [214, 142, 30];
const BRIGHT = [255, 226, 140];
const goldAt = (k: number) => {
  const c = k < 0.6 ? mix(DARK, MID, k / 0.6) : mix(MID, BRIGHT, (k - 0.6) / 0.4);
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

export type GoldBarProps = {
  id: string;
  size: number; // px per unit (bar is ~2 units wide)
  yaw: number; // radians
  pitch?: number; // radians, positive tips the top toward the viewer
  roll?: number;
  sheen?: number; // 0..1 position of the moving highlight; <0 hides it
  dust?: number; // 0..1
  glow?: number; // 0..1+ neon outline strength
  style?: React.CSSProperties;
};

export const GoldBar: React.FC<GoldBarProps> = ({id, size, yaw, pitch = 0.42, roll = 0, sheen = -1, dust = 0, glow = 1, style}) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const rot = (v: V): V => {
    let [x, y, z] = [v[0], v[1] - HH / 2, v[2]];
    // yaw around Y
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    // pitch around X
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    // roll around Z
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    return [x, y, z];
  };
  const D = 7;
  const R = VERTS.map(rot);
  const P = R.map(([x, y, z]) => {
    const s = D / (D - z);
    return [x * s * size, -y * s * size] as [number, number];
  });

  const faces = FACES.map((f) => {
    const [a, b, c] = f.i.map((k) => R[k]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    const depth = f.i.reduce((s, k) => s + R[k][2], 0) / 4;
    const light = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    return {...f, n, depth, light};
  })
    .filter((f) => f.n[2] > 0.02)
    .sort((a, b) => a.depth - b.depth);

  const ext = size * 1.5;
  const pts = (idx: number[]) => idx.map((k) => P[k].join(',')).join(' ');
  const top = faces.find((f) => f.name === 'top');
  // Affine map of a 200×100 box onto the top face (vertices 7→6 is +x, 7→4 is +z away).
  let topMatrix = '';
  if (top) {
    const [p0, p1, p3] = [P[7], P[6], P[4]];
    topMatrix = `matrix(${(p1[0] - p0[0]) / 200},${(p1[1] - p0[1]) / 200},${(p3[0] - p0[0]) / 100},${(p3[1] - p0[1]) / 100},${p0[0]},${p0[1]})`;
  }

  return (
    <svg
      width={ext * 2}
      height={ext * 2}
      viewBox={`${-ext} ${-ext} ${ext * 2} ${ext * 2}`}
      style={{
        overflow: 'visible',
        filter: `drop-shadow(0 0 ${6 * glow}px ${C.gold}) drop-shadow(0 0 ${22 * glow}px rgba(255,200,61,${0.75 * Math.min(1, glow)})) saturate(${1 - dust * 0.45})`,
        ...style,
      }}
    >
      <defs>
        <linearGradient id={`${id}-sheen`} gradientUnits="userSpaceOnUse" x1={-ext} y1={-ext * 0.6} x2={ext} y2={ext * 0.6}>
          <stop offset={Math.max(0, sheen - 0.12)} stopColor="#fff" stopOpacity="0" />
          <stop offset={Math.max(0, Math.min(1, sheen))} stopColor="#fff" stopOpacity="0.85" />
          <stop offset={Math.min(1, sheen + 0.12)} stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-dust`} width="14" height="12" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="4" r="1.6" fill="#8d8a80" />
          <circle cx="10" cy="8" r="2.4" fill="#6f6b62" />
          <circle cx="12" cy="2" r="1.3" fill="#a7a395" />
          <circle cx="5" cy="10" r="1.6" fill="#7b776d" />
        </pattern>
      </defs>
      {faces.map((f) => {
        const k = 0.18 + 0.82 * f.light;
        return (
          <g key={f.name}>
            <polygon points={pts(f.i)} fill={goldAt(k)} stroke="#FFE7A0" strokeWidth={2.5} strokeLinejoin="round" />
            {f.name === 'top' && (
              <g transform={topMatrix} opacity={0.75}>
                <rect x={12} y={10} width={176} height={80} rx={8} fill="none" stroke="rgba(120,64,0,0.8)" strokeWidth={3} />
                <text x={100} y={44} textAnchor="middle" fontFamily={FONT_EN} fontWeight={800} fontSize={30} fill="rgba(110,58,0,0.9)">
                  999.9
                </text>
                <text x={100} y={76} textAnchor="middle" fontFamily={FONT_EN} fontWeight={700} fontSize={17} fill="rgba(110,58,0,0.85)" letterSpacing={3}>
                  FINE GOLD
                </text>
              </g>
            )}
            {dust > 0 && <polygon points={pts(f.i)} fill={`url(#${id}-dust)`} opacity={dust * 0.95} />}
            {dust > 0 && <polygon points={pts(f.i)} fill="#6d6a60" opacity={dust * 0.45} />}
            {sheen >= 0 && <polygon points={pts(f.i)} fill={`url(#${id}-sheen)`} style={{mixBlendMode: 'screen'}} />}
          </g>
        );
      })}
      {/* neon tube on the silhouette edges */}
      {faces.map((f) => (
        <polygon key={`e${f.name}`} points={pts(f.i)} fill="none" stroke={C.gold} strokeWidth={4 * Math.min(1.2, glow)} strokeLinejoin="round" opacity={0.85} />
      ))}
    </svg>
  );
};
