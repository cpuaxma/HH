import React from 'react';
import {SW, SH, WINDOW_PATH, polyD} from '../glass/Window';
import {LEAD, clamp, rng, easeIn} from '../glass/palette';

type P = [number, number];
const C: P = [575, 255]; // impact point in stage space
const R = rng(2000);
const RAYS = 12;
// Each ray: a jagged polyline from the impact point outward.
const rays: P[][] = Array.from({length: RAYS}, (_, i) => {
  const a0 = (i / RAYS) * Math.PI * 2 + (R() - 0.5) * 0.35;
  const len = 420 + R() * 520;
  const pts: P[] = [C];
  let a = a0;
  for (let d = 70; d < len; d += 60 + R() * 50) {
    a += (R() - 0.5) * 0.35;
    pts.push([C[0] + Math.cos(a) * d, C[1] + Math.sin(a) * d]);
  }
  return pts;
});
const atR = (ray: P[], r: number): P => {
  for (let i = 1; i < ray.length; i++) {
    const d = Math.hypot(ray[i][0] - C[0], ray[i][1] - C[1]);
    if (d >= r) return ray[i];
  }
  return ray[ray.length - 1];
};
const RINGS = [85, 190];
// Inner shards (fall out) and the ring segments connecting the rays.
const shards = rays.map((ray, i) => {
  const nx = rays[(i + 1) % RAYS];
  const a1 = atR(ray, RINGS[0]), b1 = atR(nx, RINGS[0]);
  const a2 = atR(ray, RINGS[1]), b2 = atR(nx, RINGS[1]);
  return {inner: [C, a1, b1] as P[], outer: [a1, a2, b2, b1] as P[], dir: R(), spin: (R() - 0.5) * 120, fallOuter: R() < 0.45};
});
const pathLen = (pts: P[]) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/** Crack + shatter over the window. crackT/shatterT are seconds since each event; heal fades it all out. */
export const Crack: React.FC<{crackT: number; shatterT: number; heal: number}> = ({crackT, shatterT, heal}) => {
  if (crackT < 0) return null;
  const grow = clamp(crackT / 0.16);
  const op = 1 - heal;
  return (
    <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <clipPath id="crack-clip"><path d={WINDOW_PATH} /></clipPath>
      </defs>
      <g clipPath="url(#crack-clip)" opacity={op}>
        {/* the hole left behind */}
        {shatterT > 0 && shards.map((s, i) => (
          <path key={i} d={polyD(s.fallOuter ? [s.inner[0], ...s.outer.slice(1, 3), s.inner[2]] : s.inner)} fill="#08080a" opacity={clamp(shatterT / 0.1) * 0.92} />
        ))}
        {rays.map((ray, i) => {
          const L = pathLen(ray);
          return (
            <g key={i}>
              <path d={'M' + ray.map(([x, y]) => `${x} ${y}`).join('L')} fill="none" stroke={LEAD} strokeWidth={6} strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - grow)} />
              <path d={'M' + ray.map(([x, y]) => `${x + 2} ${y - 2}`).join('L')} fill="none" stroke="#EAF2FF" strokeWidth={2} strokeLinejoin="round" opacity={0.85} strokeDasharray={L} strokeDashoffset={L * (1 - grow)} />
            </g>
          );
        })}
        {crackT > 0.08 && shards.map((s, i) => (
          <path key={i} d={'M' + s.outer.map(([x, y]) => `${x} ${y}`).join('L')} fill="none" stroke="#DDE8FF" strokeWidth={2.5} opacity={clamp((crackT - 0.08) / 0.1) * 0.9} />
        ))}
        {/* flash at the impact */}
        <circle cx={C[0]} cy={C[1]} r={60 + crackT * 300} fill="#FFFFFF" opacity={clamp(1 - crackT / 0.25) * 0.7} />
      </g>
      {/* falling shards (not clipped, they tumble out of the window) */}
      {shatterT > 0 && shatterT < 1.6 && shards.map((s, i) => {
        const pieces = s.fallOuter ? [s.inner, s.outer] : [s.inner];
        return pieces.map((pts, j) => {
          const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
          const tt = Math.max(0, shatterT - j * 0.06 - s.dir * 0.08);
          const dx = (cx - C[0]) * 0.6 * tt, dy = 1400 * tt * tt * 0.5 + (cy - C[1]) * 0.3 * tt;
          return (
            <path key={`${i}-${j}`} d={polyD(pts)} fill={j ? '#3D5FB0' : '#9FB8E8'} stroke={LEAD} strokeWidth={5}
              opacity={(1 - easeIn(clamp(tt / 1.3))) * op}
              transform={`translate(${dx} ${dy}) rotate(${s.spin * tt} ${cx} ${cy})`} />
          );
        });
      })}
    </svg>
  );
};
