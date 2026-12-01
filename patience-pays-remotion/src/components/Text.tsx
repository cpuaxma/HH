import React from 'react';
import {interpolate, spring} from 'remotion';
import {clamp} from '../anim';
import {C, FONT_TITLE, FONT_UI, SAFE, TEXT_GLOW, rgbOf} from '../theme';

/** Blur-to-sharp + slight scale-down slam. `f` is the current frame, `at` the impact frame (same clock). */
export const slamStyle = (f: number, at: number, from = 1.32): React.CSSProperties => {
  const d = f - at;
  const s = spring({frame: d, fps: 30, config: {damping: 11, stiffness: 210, mass: 0.65}});
  return {
    opacity: interpolate(d, [-1, 3], [0, 1], clamp),
    transform: `scale(${from - (from - 1) * s})`,
    filter: d < 9 ? `blur(${interpolate(d, [0, 7], [22, 0], clamp).toFixed(2)}px)` : undefined,
  };
};

type SlamProps = {
  f: number;
  at: number;
  y: number;
  size: number;
  color?: string;
  children: React.ReactNode;
  out?: number; // frame to blur out
  x?: number;
  w?: number;
  align?: 'center' | 'left' | 'right';
  tracking?: number;
  from?: number;
  glow?: number;
};

export const Slam: React.FC<SlamProps> = ({
  f,
  at,
  y,
  size,
  color = C.white,
  children,
  out,
  x = SAFE.left,
  w = SAFE.right - SAFE.left,
  align = 'center',
  tracking = 0.01,
  from,
  glow = 1,
}) => {
  if (f < at - 1) return null;
  const st = slamStyle(f, at, from);
  let opacity = Number(st.opacity);
  let filter = st.filter;
  if (out !== undefined && f > out) {
    const k = interpolate(f, [out, out + 6], [0, 1], clamp);
    opacity *= 1 - k;
    filter = `blur(${(k * 14).toFixed(2)}px)`;
  }
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        width: w,
        top: y,
        textAlign: align,
        fontFamily: FONT_TITLE,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: `${tracking}em`,
        color,
        textTransform: 'uppercase',
        textShadow: TEXT_GLOW(rgbOf(color), glow),
        whiteSpace: 'nowrap',
        transformOrigin: `${align === 'center' ? '50%' : align === 'left' ? '0%' : '100%'} 50%`,
        ...st,
        opacity,
        filter,
      }}
    >
      {children}
    </div>
  );
};

/** Fixed-width digits so tickers never wobble while counting */
export const Digits: React.FC<{text: string; dw?: number}> = ({text, dw = 0.5}) => (
  <span style={{display: 'inline-flex', alignItems: 'baseline'}}>
    {text.split('').map((c, i) => (
      <span
        key={i}
        style={{display: 'inline-block', width: /\d/.test(c) ? `${dw}em` : undefined, textAlign: 'center'}}
      >
        {c}
      </span>
    ))}
  </span>
);

export const money = (v: number) => '$' + Math.round(v).toLocaleString('en-US');

/** Small UI label in Bebas Neue */
export const Label: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  tracking?: number;
  style?: React.CSSProperties;
}> = ({children, size = 30, color = C.white, opacity = 0.75, tracking = 0.14, style}) => (
  <div
    style={{
      fontFamily: FONT_UI,
      fontSize: size,
      letterSpacing: `${tracking}em`,
      color,
      opacity,
      lineHeight: 1,
      textShadow: `0 0 10px rgba(${rgbOf(color)},0.35)`,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Coloured word inside a caption (red = loss, green = gain) */
export const Hi: React.FC<{c: string; children: React.ReactNode}> = ({c, children}) => (
  <span style={{color: c, textShadow: TEXT_GLOW(rgbOf(c), 1.1)}}>{children}</span>
);

/**
 * Story caption: one to two big lines in the caption band at the top of the safe zone.
 * Each line slams in 3 frames after the previous one; `out` blurs it away.
 */
export const Caption: React.FC<{
  f: number;
  at: number;
  out?: number;
  lines: React.ReactNode[];
  size?: number;
  y?: number;
  gap?: number;
}> = ({f, at, out, lines, size = 124, y = 262, gap = 1.02}) => (
  <>
    {lines.map((l, i) => (
      <Slam key={i} f={f} at={at + i * 3} out={out} y={y + i * size * gap} size={size}>
        {l}
      </Slam>
    ))}
  </>
);
