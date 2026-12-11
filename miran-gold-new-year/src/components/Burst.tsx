import React from 'react';
import {C, SHADOW_SM} from '../theme';
import {clamp01, out, rng} from '../motion';
import {sparklePath} from './Paper';

/** A paper firework: cut-paper strips that fan out, droop and fade. `t` = seconds since the burst. */
export const PaperBurst: React.FC<{
  cx: number;
  cy: number;
  t: number;
  r?: number;
  n?: number;
  seed?: number;
  rocketFrom?: number;
  palette?: string[];
}> = ({cx, cy, t, r = 230, n = 18, seed = 1, rocketFrom, palette = [C.gold, C.cream, C.goldLight]}) => {
  if (t < -0.55 || t > 2.3) return null;
  if (t < 0) {
    if (rocketFrom === undefined) return null;
    const k = out(clamp01((t + 0.55) / 0.55));
    const yy = rocketFrom + (cy - rocketFrom) * k;
    return (
      <g style={{filter: SHADOW_SM}}>
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={cx} cy={yy + i * 26} r={6 - i * 1.2} fill={i === 0 ? C.goldLight : C.gold} opacity={1 - i * 0.22} />
        ))}
      </g>
    );
  }
  const R = rng(seed);
  const k = out(clamp01(t / 0.62));
  const fall = t > 0.45 ? 80 * Math.pow(t - 0.45, 2) : 0;
  const alpha = 1 - clamp01((t - 1.35) / 0.85);
  const strips: React.ReactNode[] = [];
  const rings = [
    {count: n, len: r, w: 11, off: 0},
    {count: Math.round(n * 0.7), len: r * 0.6, w: 8, off: 0.5},
  ];
  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.count; i++) {
      const a = ((i + ring.off) / ring.count) * Math.PI * 2 + (R() - 0.5) * 0.18;
      const L = ring.len * (0.85 + R() * 0.3);
      const tip = L * k;
      const base = tip * 0.42;
      const mid = (tip + base) / 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = -sa * ring.w * (1 - clamp01((t - 1) / 1.2) * 0.4);
      const py = ca * ring.w * (1 - clamp01((t - 1) / 1.2) * 0.4);
      const droop = fall * (0.6 + 0.4 * (tip / r));
      const P = (d: number, ox = 0, oy = 0) => `${(cx + ca * d + ox).toFixed(1)},${(cy + sa * d + oy + droop * (d / Math.max(tip, 1))).toFixed(1)}`;
      const color = palette[(i + ri) % palette.length];
      strips.push(<path key={`${ri}-${i}`} d={`M${P(base)} L${P(mid, px, py)} L${P(tip)} L${P(mid, -px, -py)} Z`} fill={color} />);
      if (ri === 0 && i % 2 === 0) {
        const d = tip + 18;
        strips.push(
          <circle key={`d${i}`} cx={cx + ca * d} cy={cy + sa * d + droop * 1.1} r={5.5} fill={palette[(i + 1) % palette.length]} />,
        );
      }
    }
  });
  const flash = 1 - clamp01(t / 0.18);
  return (
    <g opacity={alpha}>
      {flash > 0 ? <circle cx={cx} cy={cy} r={r * 0.22 * flash} fill={C.paperWhite} /> : null}
      <g style={{filter: SHADOW_SM}}>{strips}</g>
      {t > 0.35 && t < 2
        ? [0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2 + seed;
            const d = r * (0.5 + 0.4 * ((i * 37) % 10) / 10);
            const tw = Math.max(0, Math.sin((t - 0.35) * 9 + i * 2));
            return (
              <path
                key={`s${i}`}
                d={sparklePath(10 + 8 * tw)}
                transform={`translate(${cx + Math.cos(a) * d},${cy + Math.sin(a) * d + fall})`}
                fill={C.paperWhite}
                opacity={tw}
              />
            );
          })
        : null}
    </g>
  );
};
