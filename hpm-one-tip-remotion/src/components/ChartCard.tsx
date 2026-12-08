import React from 'react';
import {Easing} from 'remotion';
import {CHART, COLORS, Curve, FONT, MOTION} from '../config';
import {mix, prog} from '../lib/anim';
import {monotone} from '../lib/curve';
import {hexA} from './Background';
import {Label} from './Label';

type Series = {
  data: Curve;
  color: string;
  draw: number; // 0..1, left to right
  opacity: number;
  label: string;
  id: string;
};

const SAMPLES = 160;

// Retention chart. Curves draw left to right via a clip that tracks the
// tip; a dot rides the leading edge while drawing.
export const ChartCard: React.FC<{mode: 'drop' | 'compare'; local: number; w: number; h: number}> = ({mode, local, w, h}) => {
  const plot = {x0: 128, x1: w - 78, y0: 190, y1: h - 150};
  const X = (s: number) => mix(plot.x0, plot.x1, s / CHART.xMax);
  const Y = (v: number) => mix(plot.y1, plot.y0, v / 100);
  const axisIn = prog(local, -4, 14);

  const series: Series[] =
    mode === 'drop'
      ? [{id: 'weak', data: CHART.weak, color: COLORS.red, draw: prog(local, 10, MOTION.chartDraw, Easing.inOut(Easing.cubic)), opacity: 1, label: CHART.weakLabel}]
      : [
          {
            id: 'weak',
            data: CHART.weak,
            color: COLORS.red,
            draw: prog(local, 0, 14),
            opacity: 1 - 0.75 * prog(local, 20, 18),
            label: CHART.weakLabel,
          },
          {
            id: 'strong',
            data: CHART.strong,
            color: COLORS.peach,
            draw: prog(local, 26, MOTION.chartDraw, Easing.inOut(Easing.cubic)),
            opacity: 1,
            label: CHART.strongLabel,
          },
        ];

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0, opacity: axisIn}}>
        {/* hook zone */}
        <rect x={X(0)} y={plot.y0 - 16} width={X(CHART.hookZone) - X(0)} height={plot.y1 - plot.y0 + 16} fill={hexA(COLORS.peach, 0.09)} rx={6} />
        <line x1={X(CHART.hookZone)} y1={plot.y0 - 16} x2={X(CHART.hookZone)} y2={plot.y1} stroke={hexA(COLORS.peach, 0.45)} strokeWidth={2} strokeDasharray="6 8" />
        {CHART.yTicks.map((t) => (
          <line key={t} x1={plot.x0} x2={plot.x1} y1={Y(t)} y2={Y(t)} stroke={hexA(COLORS.grey, t === 0 ? 0.2 : 0.12)} strokeWidth={t === 0 ? 2 : 1.5} />
        ))}
        {series.map((s) => {
          const f = monotone(s.data);
          const end = s.draw * CHART.xMax;
          const pts = Array.from({length: SAMPLES + 1}, (_, i) => (i / SAMPLES) * CHART.xMax).map((x) => [X(x), Y(f(x))] as const);
          const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
          const area = `${line} L${X(CHART.xMax)} ${Y(0)} L${X(0)} ${Y(0)} Z`;
          const clipW = X(end) - X(0) + 2;
          return (
            <g key={s.id} opacity={s.opacity}>
              <defs>
                <clipPath id={`clip-${s.id}`}>
                  <rect x={X(0) - 12} y={0} width={Math.max(0, clipW + 12)} height={h} />
                </clipPath>
                <linearGradient id={`fill-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={s.color} stopOpacity={0.22} />
                  <stop offset="1" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <g clipPath={`url(#clip-${s.id})`}>
                <path d={area} fill={`url(#fill-${s.id})`} />
                <path d={line} fill="none" stroke={s.color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {s.draw > 0 && s.draw < 1 ? <circle cx={X(end)} cy={Y(f(end))} r={11} fill={COLORS.cream} stroke={s.color} strokeWidth={5} /> : null}
            </g>
          );
        })}
      </svg>
      {/* hook zone label */}
      <div style={{position: 'absolute', left: X(0), width: X(CHART.hookZone) - X(0), top: plot.y0 - 50, textAlign: 'center', opacity: axisIn}}>
        <Label size={20} qa="chart-zone" style={{marginRight: 0}}>
          {CHART.hookZoneLabel}
        </Label>
      </div>
      {CHART.yTicks.map((t) => (
        <div
          key={t}
          style={{position: 'absolute', right: w - plot.x0 + 18, top: Y(t) - 11, opacity: axisIn, fontFamily: FONT.family, fontWeight: FONT.label, fontSize: 20, color: hexA(COLORS.cream, 0.5), lineHeight: '22px'}}
        >
          {t}%
        </div>
      ))}
      {CHART.xTicks.map((t) => (
        <div
          key={t}
          style={{position: 'absolute', left: X(t), top: plot.y1 + 20, transform: 'translateX(-50%)', opacity: axisIn, fontFamily: FONT.family, fontWeight: FONT.label, fontSize: 20, color: hexA(COLORS.cream, 0.5)}}
        >
          {t}s
        </div>
      ))}
      {/* series end labels */}
      {series.map((s) => {
        const f = monotone(s.data);
        const shown = prog(s.draw, 0.9, 0.1) * s.opacity;
        return (
          <div
            key={s.id}
            style={{position: 'absolute', right: w - plot.x1, top: Y(f(CHART.xMax)) - 46, opacity: shown}}
          >
            <Label size={20} color={s.color} qa={`chart-label-${s.id}`}>
              {s.label}
            </Label>
          </div>
        );
      })}
    </div>
  );
};
