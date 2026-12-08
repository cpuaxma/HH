import React from 'react';
import {CHECKLIST, COLORS, FONT} from '../config';
import {mix, prog} from '../lib/anim';
import {hexA} from './Background';

// Recap rows; each check ticks in sequence (ring draws, fills, tick draws).
export const Checklist: React.FC<{items: string[]; local: number; w: number; h: number}> = ({items, local, w, h}) => {
  const rowH = 150;
  const top = (h - rowH * items.length) / 2 + 30;
  const x0 = 76;
  const circle = 76;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {items.map((item, i) => {
        const tick = CHECKLIST.firstTick + i * CHECKLIST.tickGap;
        const rowIn = prog(local, 2 + i * 4, 14);
        const ring = prog(local, tick - 6, 10);
        const fill = prog(local, tick, 8);
        const check = prog(local, tick + 3, 9);
        const lit = prog(local, tick, 10);
        const y = top + i * rowH;
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: y, width: w, height: rowH, opacity: rowIn, transform: `translateX(${(1 - rowIn) * 20}px)`}}>
            {i > 0 ? <div style={{position: 'absolute', left: x0, right: x0, top: 0, height: 1, background: hexA(COLORS.grey, 0.12)}} /> : null}
            <svg width={circle} height={circle} viewBox="0 0 76 76" style={{position: 'absolute', left: x0, top: (rowH - circle) / 2, transform: `scale(${mix(0.85, 1, ring) + 0.12 * Math.sin(fill * Math.PI)})`}}>
              <circle cx={38} cy={38} r={34} fill="none" stroke={hexA(COLORS.grey, 0.2)} strokeWidth={3} />
              <circle cx={38} cy={38} r={34} fill="none" stroke={COLORS.peach} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ring} transform="rotate(-90 38 38)" />
              <circle cx={38} cy={38} r={34 * fill} fill={COLORS.peach} />
              <path d="M24 39 L34 49 L53 28" fill="none" stroke={COLORS.charcoal} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - check} />
            </svg>
            <div
              data-qa={`check-${i}`}
              data-qa-in="card"
              style={{
                position: 'absolute',
                left: x0 + circle + 36,
                top: 0,
                height: rowH,
                display: 'flex',
                alignItems: 'center',
                fontFamily: FONT.family,
                fontWeight: FONT.headline,
                fontSize: 50,
                letterSpacing: '-0.01em',
                color: COLORS.cream,
                opacity: mix(0.3, 1, lit),
                whiteSpace: 'nowrap',
              }}
            >
              {item}
            </div>
          </div>
        );
      })}
    </div>
  );
};
