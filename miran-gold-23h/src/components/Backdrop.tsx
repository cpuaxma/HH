import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {C} from '../theme';
import {BOARD_URI, tornBand} from './Paper';
import {rand} from '../lib/anim';

/** A parallax layer: shifts with the scene camera by `depth`. */
export const Layer: React.FC<{cam: number; depth: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  cam,
  depth,
  children,
  style,
}) => (
  <AbsoluteFill style={{transform: `translate(${(cam * 26 * depth).toFixed(2)}px, ${(cam * -8 * depth).toFixed(2)}px)`, ...style}}>
    {children}
  </AbsoluteFill>
);

/**
 * Charcoal cardboard background with three depth planes:
 * far gold flecks, a mid torn-paper band and a near torn band.
 */
export const Backdrop: React.FC<{cam: number; frame: number; seed?: number; bandY?: number; flecks?: boolean}> = ({
  cam,
  frame,
  seed = 1,
  bandY = 1380,
  flecks = true,
}) => {
  const flecksArr = Array.from({length: 16}, (_, i) => {
    const r = (k: number) => rand(seed * 97 + i * 13 + k);
    return {
      x: 40 + r(1) * 1000,
      y: 280 + r(2) * 1100,
      s: 5 + r(3) * 9,
      rot: r(4) * 90,
      a: 0.18 + r(5) * 0.3,
      sq: r(6) > 0.5,
      ph: r(7) * Math.PI * 2,
    };
  });
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Img src={BOARD_URI} style={{position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.09, mixBlendMode: 'screen'}} />
      {flecks ? (
        <Layer cam={cam} depth={0.35}>
          <svg width={1080} height={1920}>
            {flecksArr.map((p, i) => {
              const fy = p.y + Math.sin(frame / 50 + p.ph) * 6;
              return p.sq ? (
                <rect
                  key={i}
                  x={p.x - p.s / 2}
                  y={fy - p.s / 2}
                  width={p.s}
                  height={p.s}
                  fill={C.gold}
                  opacity={p.a}
                  transform={`rotate(${p.rot + frame * 0.2} ${p.x} ${fy})`}
                />
              ) : (
                <circle key={i} cx={p.x} cy={fy} r={p.s / 2} fill={C.gold} opacity={p.a} />
              );
            })}
          </svg>
        </Layer>
      ) : null}
      <Layer cam={cam} depth={0.55}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <path d={tornBand(bandY - 40, seed + 3, 12, 40)} fill={C.bg3} filter="url(#paper)" />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.8}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <path d={tornBand(bandY + 50, seed + 7, 10, 34)} fill={C.bg4} filter="url(#paper)" />
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
