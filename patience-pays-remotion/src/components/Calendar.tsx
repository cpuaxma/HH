import React from 'react';
import {interpolate, spring} from 'remotion';
import {clamp} from '../anim';
import {useCopy} from '../look';
import {C, TEXT_GLOW} from '../theme';
import {Glass} from './UI';

/** Flip calendar. `at` = the local frame each day appears. */
export const Calendar: React.FC<{f: number; at: number[]; p: number; x: number; y: number; w: number; h: number; size?: number}> = ({
  f,
  at,
  p,
  x,
  y,
  w,
  h,
  size = 150,
}) => {
  const {look, t} = useCopy();
  const DAYS = t.days;
  let idx = 0;
  at.forEach((a, i) => {
    if (f >= a) idx = i;
  });
  const since = f - at[idx];
  const flipIn = idx === 0 ? 1 : spring({frame: since, fps: 30, config: {damping: 14, stiffness: 190}});
  const prev = idx > 0 ? DAYS[idx - 1] : null;
  const prevOut = interpolate(since, [0, 4], [0, 1], clamp);
  const px = size * look.titleScale * (look.lang === 'ar' ? 0.78 : 1);
  const text: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    textAlign: 'center',
    fontFamily: look.fontTitle,
    fontWeight: look.titleWeight,
    fontSize: px,
    lineHeight: `${size * 1.1}px`,
    color: C.white,
    textShadow: TEXT_GLOW(),
    direction: look.dir,
  };
  // dots fill in reading order
  const dots = DAYS.map((d, i) => (
    <div
      key={d}
      style={{
        width: 16,
        height: 16,
        borderRadius: 8,
        border: `2px solid ${look.accent}`,
        background: i <= idx ? look.accent : 'transparent',
        opacity: i <= idx ? 0.95 : 0.4,
        boxShadow: i <= idx ? `0 0 10px ${look.accent}` : undefined,
      }}
    />
  ));
  return (
    <Glass x={x} y={y} w={w} h={h} p={p}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 30, display: 'flex', justifyContent: 'center', gap: 18, direction: look.dir}}>{dots}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: (h - 60 - size * 1.1) / 2 + 10, height: size * 1.1, perspective: 700}}>
        {prev && prevOut < 1 ? (
          <div style={{...text, transform: `rotateX(${prevOut * 90}deg)`, transformOrigin: '50% 100%', opacity: 1 - prevOut}}>{prev}</div>
        ) : null}
        <div
          style={{
            ...text,
            transform: `rotateX(${(1 - flipIn) * -90}deg)`,
            transformOrigin: '50% 0%',
            opacity: idx === 0 ? 1 : interpolate(since, [1, 4], [0, 1], clamp),
          }}
        >
          {DAYS[idx]}
        </div>
      </div>
    </Glass>
  );
};

export const Waiting: React.FC<{f: number; size?: number}> = ({f, size = 50}) => {
  const {look, t} = useCopy();
  const n = Math.floor(f / 8) % 4;
  return (
    <span
      dir={look.dir}
      style={{
        fontFamily: look.fontTitle,
        fontWeight: look.titleWeight,
        fontSize: size * look.titleScale,
        letterSpacing: `${0.12 * look.tracking}em`,
        color: C.white,
        textShadow: TEXT_GLOW(),
      }}
    >
      {t.waitingWord}
      {[0, 1, 2].map((i) => (
        <span key={i} style={{opacity: i < n ? 1 : 0.18}}>
          .
        </span>
      ))}
    </span>
  );
};
