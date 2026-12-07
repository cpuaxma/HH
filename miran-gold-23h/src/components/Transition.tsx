import React from 'react';
import {AbsoluteFill, Easing} from 'remotion';
import {TransitionKind} from '../config';
import {C} from '../theme';
import {rand, tween, easeInOut} from '../lib/anim';

const slideEase = Easing.out(Easing.back(0.9));

const tornEdge = (y: number, seed: number) => {
  const pts: [number, number][] = [];
  for (let x = -40, i = 0; x <= 1120; x += 30, i++) {
    pts.push([x, y + Math.sin(x / 120 + seed) * 16 + (rand(seed * 17 + i) - 0.5) * 22]);
  }
  return pts;
};

/** Paper-style entrance for a scene: slides, a torn-paper wipe or a fold-down. */
export const SceneEntrance: React.FC<{
  kind: TransitionKind;
  frame: number; // local scene frame
  dur: number; // transition frames
  exit: number; // 0..1 how much the next scene has covered this one
  exitKind: TransitionKind;
  children: React.ReactNode;
}> = ({kind, frame, dur, exit, exitKind, children}) => {
  const p = kind === 'none' ? 1 : Math.min(1, Math.max(0, frame / dur));
  const exitShift =
    exitKind === 'slideLeft' ? -90 * exit : exitKind === 'slideRight' ? 90 * exit : 0;
  const exitScale = exitKind === 'fold' || exitKind === 'tearUp' || exitKind === 'tearDown' ? 1 - 0.04 * exit : 1;
  const inner = (
    <AbsoluteFill style={{transform: `translateX(${exitShift}px) scale(${exitScale})`}}>
      {children}
      {exit > 0 ? <AbsoluteFill style={{backgroundColor: '#000', opacity: 0.55 * exit}} /> : null}
    </AbsoluteFill>
  );
  if (p >= 1) return inner;

  if (kind === 'slideLeft' || kind === 'slideRight') {
    const dir = kind === 'slideLeft' ? 1 : -1;
    const t = slideEase(p);
    const x = (1 - t) * 1120 * dir;
    const rot = (1 - t) * 4 * dir;
    return (
      <AbsoluteFill
        style={{
          transform: `translateX(${x}px) rotate(${rot}deg)`,
          transformOrigin: dir > 0 ? '0% 100%' : '100% 100%',
          boxShadow: `${-dir * 30}px 0 60px rgba(0,0,0,0.75)`,
        }}
      >
        {inner}
        <div
          style={{
            position: 'absolute',
            top: -40,
            bottom: -40,
            width: 10,
            [dir > 0 ? 'left' : 'right']: 0,
            backgroundColor: C.creamDark,
            opacity: 0.85,
            filter: 'url(#paperSm)',
          }}
        />
      </AbsoluteFill>
    );
  }

  if (kind === 'tearUp' || kind === 'tearDown') {
    const t = easeInOut(p);
    const up = kind === 'tearUp';
    const y = up ? tween(t, 0, 1, 1980, -80) : tween(t, 0, 1, -80, 1980);
    const edge = tornEdge(y, up ? 3 : 9);
    const poly = up
      ? [...edge.map(([x, yy]) => `${x}px ${yy}px`), '1120px 2000px', '-40px 2000px']
      : ['-40px -80px', '1120px -80px', ...edge.slice().reverse().map(([x, yy]) => `${x}px ${yy}px`)];
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{clipPath: `polygon(${poly.join(',')})`}}>{inner}</AbsoluteFill>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <polyline
            points={edge.map(([x, yy]) => `${x},${yy + (up ? -4 : 4)}`).join(' ')}
            fill="none"
            stroke={C.cream}
            strokeWidth={12}
            strokeLinejoin="round"
            filter="url(#paper)"
          />
        </svg>
      </AbsoluteFill>
    );
  }

  // fold: the new sheet swings down from a hinge at the top
  const t = Easing.out(Easing.back(1.1))(p);
  const angle = (1 - t) * -88;
  return (
    <AbsoluteFill style={{perspective: 2400}}>
      <AbsoluteFill
        style={{
          transform: `rotateX(${angle}deg)`,
          transformOrigin: '50% 0%',
          boxShadow: '0 40px 80px rgba(0,0,0,0.7)',
        }}
      >
        {inner}
        <AbsoluteFill style={{backgroundColor: '#000', opacity: 0.6 * Math.min(1, Math.abs(angle) / 88)}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
