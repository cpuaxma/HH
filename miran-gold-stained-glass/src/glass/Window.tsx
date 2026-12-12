import React from 'react';
import {Delaunay} from 'd3-delaunay';
import {GLASS, GlassName, LEAD, clamp, mix, rng} from './palette';

export const SW = 980; // stage (window) size
export const SH = 1000;
/** Gothic lancet: straight sides, pointed arch on top. */
export const WINDOW_PATH = `M0 ${SH} L0 330 A 830 830 0 0 1 ${SW / 2} 0 A 830 830 0 0 1 ${SW} 330 L${SW} ${SH} Z`;

export type Pane = {pts: [number, number][]; cx: number; cy: number; r: number};
const cache = new Map<number, Pane[]>();
export const makePanes = (seed: number, cols = 8, rows = 10): Pane[] => {
  const hit = cache.get(seed);
  if (hit) return hit;
  const R = rng(seed);
  const pts: [number, number][] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      pts.push([((i + 0.15 + R() * 0.7) / cols) * SW, ((j + 0.15 + R() * 0.7) / rows) * SH]);
  const vor = Delaunay.from(pts).voronoi([0, 0, SW, SH]);
  const panes: Pane[] = pts.map((_, i) => {
    const poly = (vor.cellPolygon(i) ?? []) as [number, number][];
    let cx = 0, cy = 0;
    poly.forEach(([x, y]) => ((cx += x), (cy += y)));
    return {pts: poly, cx: cx / Math.max(1, poly.length), cy: cy / Math.max(1, poly.length), r: R()};
  });
  cache.set(seed, panes);
  return panes;
};

export const polyD = (pts: [number, number][], shrink = 1, cx = 0, cy = 0) =>
  'M' + pts.map(([x, y]) => `${(cx + (x - cx) * shrink).toFixed(1)} ${(cy + (y - cy) * shrink).toFixed(1)}`).join('L') + 'Z';

// ---- Moods: which glass a pane gets, by its position (nx, ny in 0..1) and a per-pane random r. ----
export type Mood = 'dawn' | 'balance' | 'market' | 'storm' | 'blaze' | 'fire' | 'calm' | 'reveal';
type Pick = [GlassName, number]; // glass + tone (0 = light .. 1 = base .. 2 = deep)
const tone = ([g, t]: Pick) => {
  const [l, b, d] = GLASS[g];
  return t <= 1 ? mix(l, b, t) : mix(b, d, t - 1);
};
const sun = (nx: number, ny: number, x: number, y: number) => Math.hypot((nx - x) * 0.98, ny - y);

export const moodColor = (m: Mood, nx: number, ny: number, r: number): string => {
  const ang = Math.atan2(ny - 0.32, nx - 0.5);
  const ray = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 14) % 2 === 0;
  switch (m) {
    case 'dawn':
    case 'balance':
    case 'market': {
      const d = sun(nx, ny, 0.5, m === 'market' ? 0.3 : 0.32);
      if (d < 0.13) return tone(['gold', 0.3 + r * 0.5]);
      if (d < 0.24) return tone([r < 0.5 ? 'amber' : 'gold', 0.6 + r * 0.6]);
      if (ny > 0.8) return tone([r < 0.75 ? 'emerald' : 'amber', 1 + r * 0.6]);
      if (ny > 0.62) return tone([r < 0.6 ? 'emerald' : 'cobalt', 0.9 + r * 0.5]);
      if (m === 'market' && r > 0.78) return tone(['ruby', 1 + r * 0.3]);
      return tone([ray ? 'cobalt' : r < 0.3 ? 'violet' : 'cobalt', ray ? 1.1 + r * 0.5 : 0.6 + r * 0.5]);
    }
    case 'storm': {
      if (ny > 0.82) return tone(['emerald', 1.5 + r * 0.4]);
      if (r > 0.86) return tone(['violet', 1.4]);
      return tone([r < 0.7 ? 'cobalt' : 'steel', 1.35 + r * 0.55]);
    }
    case 'blaze':
    case 'fire': {
      const d = sun(nx, ny, 0.5, m === 'fire' ? 0.3 : 0.55);
      if (d < 0.16) return tone([r < 0.5 ? 'pearl' : 'gold', 0.1 + r * 0.4]);
      if (d < 0.34) return tone(['gold', 0.4 + r * 0.6]);
      if (d < 0.52) return tone([r < 0.55 ? 'amber' : 'gold', 0.8 + r * 0.5]);
      return tone([r < 0.6 ? 'ruby' : 'amber', 1 + r * 0.5]);
    }
    case 'calm': {
      const d = sun(nx, ny, 0.78, 0.22);
      if (d < 0.14) return tone(['gold', 0.4 + r * 0.4]);
      if (ny > 0.78) return tone([r < 0.6 ? 'emerald' : 'amber', 1 + r * 0.5]);
      if (ny > 0.55) return tone([r < 0.5 ? 'emerald' : 'cobalt', 0.8 + r * 0.6]);
      return tone([r < 0.25 ? 'amber' : 'cobalt', 0.7 + r * 0.6]);
    }
    case 'reveal': {
      const d = sun(nx, ny, 0.5, 0.45);
      if (d < 0.36) return tone(['gold', 0.6 + r * 0.6]);
      if (d < 0.5) return tone(['amber', 1 + r * 0.4]);
      return tone([r < 0.5 ? 'ruby' : 'cobalt', 1.1 + r * 0.5]);
    }
  }
};

export const MOOD_GLOW: Record<Mood, string> = {
  dawn: '#D9A441', balance: '#D9A441', market: '#D4AF37', storm: '#3A5BA8',
  blaze: '#F2C14E', fire: '#FFB43A', calm: '#C99A3A', reveal: '#E8C15A',
};

type Props = {
  seed: number;
  mood: Mood;
  t: number; // local seconds in the scene
  T: number; // global seconds (light sweep)
  litOrigin?: [number, number]; // where the panes start lighting (0..1)
  litDur?: number;
  /** Optional second mood: panes switch to it one by one, spreading from relightOrigin from relightAt. */
  relight?: {mood: Mood; at: number; origin: [number, number]; dur: number};
  dim?: number; // 0..1 overall dimming (e.g. the 2000 slump)
  sweep?: number; // light sweep strength
};

export const GlassWindow: React.FC<Props> = ({seed, mood, t, T, litOrigin = [0.5, 0.35], litDur = 0.75, relight, dim = 0, sweep = 1}) => {
  const panes = makePanes(seed);
  const maxD = 1.25;
  // The backlight: a soft hot spot drifting across the window, looping every 6s.
  const sweepX = ((T * 260) % 1700) - 360;
  const sweepY = 260 + Math.sin(T * 0.7) * 160;
  return (
    <g>
      <defs>
        <radialGradient id={`sweep-${seed}`} cx={sweepX} cy={sweepY} r={420} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF4D2" stopOpacity={0.55 * sweep} />
          <stop offset="0.5" stopColor="#FFE6A8" stopOpacity={0.18 * sweep} />
          <stop offset="1" stopColor="#FFE6A8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={SW} height={SH} fill="#0d0c0d" />
      {panes.map((p, i) => {
        const nx = p.cx / SW, ny = p.cy / SH;
        const dist = Math.hypot(nx - litOrigin[0], ny - litOrigin[1]) / maxD;
        const start = 0.05 + (dist * 0.85 + p.r * 0.15) * litDur;
        const lit = clamp((t - start) / 0.12);
        const flash = clamp(1 - Math.abs(t - start - 0.1) / 0.16) * 0.55;
        let color = moodColor(mood, nx, ny, p.r);
        let flash2 = 0;
        if (relight) {
          const d2 = Math.hypot(nx - relight.origin[0], ny - relight.origin[1]) / maxD;
          const s2 = relight.at + (d2 * 0.85 + p.r * 0.15) * relight.dur;
          if (t >= s2) color = moodColor(relight.mood, nx, ny, p.r);
          flash2 = clamp(1 - Math.abs(t - s2 - 0.06) / 0.14) * 0.7;
        }
        // gentle per-pane shimmer, like light moving through old glass
        const shimmer = 0.9 + 0.1 * Math.sin(T * 1.7 + p.r * 40);
        const op = (0.16 + 0.84 * lit) * shimmer * (1 - dim * 0.55);
        const fl = Math.max(flash, flash2);
        return (
          <g key={i}>
            <path d={polyD(p.pts)} fill={color} opacity={op} />
            <path d={polyD(p.pts, 0.62, p.cx, p.cy)} fill={mix(color, '#FFFFFF', 0.35)} opacity={op * 0.32} />
            {fl > 0.01 && <path d={polyD(p.pts)} fill="#FFF6DA" opacity={fl} />}
          </g>
        );
      })}
      <rect width={SW} height={SH} fill={`url(#sweep-${seed})`} style={{mixBlendMode: 'screen'}} />
      {panes.map((p, i) => (
        <path key={i} d={polyD(p.pts)} fill="none" stroke={LEAD} strokeWidth={9} strokeLinejoin="round" />
      ))}
    </g>
  );
};

/** Gradient defs every stage SVG needs (glass fills for characters and props). */
export const GlassDefs: React.FC = () => (
  <defs>
    {Object.entries(GLASS).map(([k, [l, b, d]]) => (
      <linearGradient key={k} id={`g-${k}`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor={l} />
        <stop offset="0.55" stopColor={b} />
        <stop offset="1" stopColor={d} />
      </linearGradient>
    ))}
    <radialGradient id="g-coin" cx="0.4" cy="0.35" r="0.75">
      <stop offset="0" stopColor="#FFF1B8" />
      <stop offset="0.45" stopColor="#D4AF37" />
      <stop offset="1" stopColor="#7E5F10" />
    </radialGradient>
    <radialGradient id="g-flame" cx="0.5" cy="0.8" r="0.8">
      <stop offset="0" stopColor="#FFFBE6" />
      <stop offset="0.4" stopColor="#FFD45A" />
      <stop offset="1" stopColor="#E0801E" />
    </radialGradient>
    <clipPath id="window-clip">
      <path d={WINDOW_PATH} />
    </clipPath>
  </defs>
);
