import React from 'react';
import {C, FONT} from '../theme';
import {backOut} from '../lib/anim';

/** Hour (0-23) whose segment stays dark: 20:00-21:00 New York time. */
export const PAUSE_HOUR = 20;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

const wedge = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const [x0, y0] = polar(cx, cy, r1, a0);
  const [x1, y1] = polar(cx, cy, r1, a1);
  const [x2, y2] = polar(cx, cy, r0, a1);
  const [x3, y3] = polar(cx, cy, r0, a0);
  return `M ${x0} ${y0} A ${r1} ${r1} 0 0 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 0 0 ${x3} ${y3} Z`;
};

/**
 * 24-segment cutout clock. `fill` goes 0..23: segments fill in gold one by one,
 * starting at 21:00 and going clockwise, so the 20:00 slot is the one left dark.
 */
export const Clock: React.FC<{
  cx: number;
  cy: number;
  r: number;
  fill: number;
  pausePulse?: number; // 0..1 highlight of the dark segment (muted red)
  labels?: number[];
  hotLabels?: number[];
}> = ({cx, cy, r, fill, pausePulse = 0, labels = [0, 6, 12, 18], hotLabels = []}) => {
  const rOut = r;
  const rIn = r * 0.6;
  const gap = 1.3;
  const segs = Array.from({length: 24}, (_, h) => h);
  const order = Array.from({length: 23}, (_, i) => (PAUSE_HOUR + 1 + i) % 24);
  return (
    <g>
      {/* cardboard backing disc */}
      <circle cx={cx} cy={cy} r={rOut + 66} fill={C.bg4} filter="url(#paperLg)" />
      <circle cx={cx} cy={cy} r={rOut + 12} fill={C.ink} filter="url(#paperSm)" />
      {/* empty slots */}
      <g filter="url(#paperFlat)">
        {segs.map((h) => (
          <path key={h} d={wedge(cx, cy, rIn, rOut, h * 15 + gap, (h + 1) * 15 - gap)} fill={C.bg3} />
        ))}
      </g>
      {/* gold slots */}
      {order.map((h, i) => {
        const p = Math.max(0, Math.min(1, fill - i));
        if (p <= 0) return null;
        const s = 0.55 + 0.45 * backOut(p);
        const [mx, my] = polar(cx, cy, (rIn + rOut) / 2, h * 15 + 7.5);
        return (
          <g key={h} transform={`translate(${mx} ${my}) scale(${s}) translate(${-mx} ${-my})`} opacity={Math.min(1, p * 2.5)}>
            <path
              d={wedge(cx, cy, rIn, rOut, h * 15 + gap, (h + 1) * 15 - gap)}
              fill={i % 2 === 0 ? C.gold : C.goldLight}
              filter="url(#paperSm)"
            />
          </g>
        );
      })}
      {/* the dark pause slot */}
      {pausePulse > 0 ? (
        <path
          d={wedge(cx, cy, rIn - 4, rOut + 4, PAUSE_HOUR * 15 + gap - 1, (PAUSE_HOUR + 1) * 15 - gap + 1)}
          fill={C.redDark}
          fillOpacity={0.35 * pausePulse}
          stroke={C.red}
          strokeWidth={6}
          strokeOpacity={pausePulse}
          strokeLinejoin="round"
        />
      ) : null}
      {/* hour labels (English digits) */}
      {Array.from(new Set([...labels, ...hotLabels])).map((h) => {
        const hot = hotLabels.includes(h);
        const [lx, ly] = polar(cx, cy, rOut + 38, h * 15);
        return (
          <text
            key={h}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FONT}
            fontWeight={800}
            fontSize={hot ? 34 : 28}
            fill={hot ? C.cream : C.creamDark}
            direction="ltr"
          >
            {h}
          </text>
        );
      })}
      {/* centre paper disc */}
      <circle cx={cx} cy={cy} r={rIn - 14} fill={C.cream} filter="url(#paper)" />
      <circle cx={cx} cy={cy} r={rIn - 30} fill="none" stroke={C.gold} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
    </g>
  );
};
