import React from 'react';
import {useCurrentFrame} from 'remotion';
import {COLORS, LAYOUT} from '../brand';
import {hexA} from '../lib/anim';
import {chartCam, chartPoint, headX, LINE, lineColorAt} from '../timeline';

const STEP = 2; // sample every 2 frames of world time

/**
 * The MultiFi thread: one continuous line that keeps drawing S1-S7.
 * World time u = frame a point was drawn. Head sits at LINE.headX once the intro draw-on completes.
 */
export const RunningLine: React.FC = () => {
  const f = useCurrentFrame();
  const cam = chartCam(f);
  if (cam.opacity <= 0.001) return null;

  const hx = headX(f);
  const uMin = Math.max(0, f - (hx - 20) / LINE.speed);
  const pts: {x: number; y: number; u: number}[] = [];
  const u0 = Math.ceil(uMin / STEP) * STEP;
  for (let u = u0; u < f; u += STEP) pts.push({...chartPoint(f, u), u});
  pts.push({...chartPoint(f, f), u: f});
  if (pts.length < 2) return null;

  // Catmull-Rom -> cubic bezier
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
  }
  const floor = cam.cy + LAYOUT.bandAmp * cam.amp * 1.9;
  const area = `${d} L ${pts[pts.length - 1].x} ${floor} L ${pts[0].x} ${floor} Z`;

  // colour stops along x (path is monotonic in x)
  const x0 = pts[0].x;
  const x1 = pts[pts.length - 1].x;
  const nStops = 16;
  const gradStops = Array.from({length: nStops + 1}).map((_, i) => {
    const t = i / nStops;
    const u = pts[0].u + (f - pts[0].u) * t;
    return {offset: t, color: lineColorAt(u)};
  });
  const headColor = lineColorAt(f);
  const head = pts[pts.length - 1];
  const beatPulse = (f % 30) / 30;

  // beat nodes every 30 frames of world time
  const nodes: {x: number; y: number; age: number}[] = [];
  for (let u = Math.ceil(uMin / 30) * 30; u < f - 2; u += 30) {
    const p = chartPoint(f, u);
    nodes.push({...p, age: f - u});
  }

  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: cam.opacity}}>
      <defs>
        <linearGradient id="rl-stroke" gradientUnits="userSpaceOnUse" x1={x0} y1={0} x2={Math.max(x1, x0 + 1)} y2={0}>
          {gradStops.map((s, i) => (
            <stop key={i} offset={s.offset} stopColor={s.color} />
          ))}
        </linearGradient>
        <linearGradient id="rl-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hexA(headColor, 0.2)} />
          <stop offset="100%" stopColor={hexA(headColor, 0)} />
        </linearGradient>
        <linearGradient id="rl-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#000" />
          <stop offset="14%" stopColor="#fff" />
          <stop offset="100%" stopColor="#fff" />
        </linearGradient>
        <mask id="rl-mask">
          <rect x={0} y={0} width={1080} height={1920} fill="url(#rl-fade)" />
        </mask>
        <filter id="rl-glow" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      {/* baseline */}
      <line x1={60} x2={1020} y1={cam.cy} y2={cam.cy} stroke="rgba(138,147,173,0.16)" strokeWidth={1.5} strokeDasharray="4 10" />

      <g mask="url(#rl-mask)">
        <path d={area} fill="url(#rl-area)" />
        <path d={d} fill="none" stroke="url(#rl-stroke)" strokeWidth={12} strokeOpacity={0.45} filter="url(#rl-glow)" />
        <path d={d} fill="none" stroke="url(#rl-stroke)" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        {nodes.map((n, i) => (
          <circle key={i} cx={n.x} cy={n.y} r={Math.min(5, n.age * 0.6)} fill={COLORS.text} opacity={0.55} />
        ))}
      </g>

      {/* head */}
      <circle cx={head.x} cy={head.y} r={10 + 22 * beatPulse} fill={headColor} opacity={0.35 * (1 - beatPulse)} />
      <circle cx={head.x} cy={head.y} r={16} fill={headColor} opacity={0.35} filter="url(#rl-glow)" />
      <circle cx={head.x} cy={head.y} r={9} fill={headColor} />
      <circle cx={head.x} cy={head.y} r={4} fill="#FFFFFF" />
    </svg>
  );
};
