import React from 'react';
import {C} from '../theme';
import {rng} from '../motion';

export type Emitter = {x: number; y: number; at: number; n?: number; spread?: number; power?: number};

/** Paper confetti thrown up from emitters, then fluttering down. Deterministic. */
export const Confetti: React.FC<{t: number; emitters: Emitter[]; seed?: number; colors?: string[]}> = ({
  t,
  emitters,
  seed = 5,
  colors = [C.gold, C.goldLight, C.cream, C.ink2, C.paperWhite],
}) => {
  const R = rng(seed);
  const pieces: React.ReactNode[] = [];
  emitters.forEach((e, ei) => {
    const n = e.n ?? 18;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (R() - 0.5) * (e.spread ?? 1.6);
      const v = (e.power ?? 900) * (0.55 + R() * 0.6);
      const w = 9 + R() * 8;
      const h = 14 + R() * 10;
      const spin = (R() - 0.5) * 900;
      const ph = R() * 6;
      const col = colors[Math.floor(R() * colors.length)];
      const dt = t - e.at;
      if (dt < 0 || dt > 3.2) continue;
      // fast throw, then air drag: falls slowly with a flutter
      const drag = 3.2;
      const vx = Math.cos(ang) * v;
      const vy = Math.sin(ang) * v;
      const k = (1 - Math.exp(-drag * dt)) / drag;
      const x = e.x + vx * k + Math.sin(dt * 5 + ph) * 18 * Math.min(1, dt);
      const y = e.y + vy * k + 140 * dt * dt * 0.5 + 120 * Math.max(0, dt - 0.4);
      const flutter = Math.cos(dt * 9 + ph);
      const op = Math.min(1, (3.2 - dt) / 0.5);
      pieces.push(
        <rect
          key={`${ei}-${i}`}
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={2}
          fill={col}
          opacity={op}
          transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(spin * dt).toFixed(1)}) scale(${flutter.toFixed(2)},1)`}
        />,
      );
    }
  });
  return <g style={{filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.25))'}}>{pieces}</g>;
};
