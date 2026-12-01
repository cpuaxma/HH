import React from 'react';
import {interpolate, spring} from 'remotion';
import {clamp} from '../anim';
import {useLook} from '../look';
import {C, SAFE, TEXT_GLOW, rgbOf} from '../theme';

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

/** Display-type style for the current language */
export const useTitleFont = () => {
  const look = useLook();
  return {
    fontFamily: look.fontTitle,
    fontWeight: look.titleWeight,
    direction: look.dir,
    scale: look.titleScale,
  } as const;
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
  tracking?: number;
  from?: number;
  glow?: number;
};

/** One line of headline type. Centred on the frame, kept on one line. */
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
  tracking = 0.01,
  from,
  glow = 1,
}) => {
  const look = useLook();
  if (f < at - 1) return null;
  const st = slamStyle(f, at, from);
  let opacity = Number(st.opacity);
  let filter = st.filter;
  if (out !== undefined && f > out) {
    const k = interpolate(f, [out, out + 6], [0, 1], clamp);
    opacity *= 1 - k;
    filter = `blur(${(k * 14).toFixed(2)}px)`;
  }
  const px = size * look.titleScale;
  return (
    <div
      dir={look.dir}
      style={{
        position: 'absolute',
        left: x,
        width: w,
        top: y,
        height: px * (look.lang === 'ar' ? 1.25 : 1.04),
        textAlign: 'center',
        fontFamily: look.fontTitle,
        fontWeight: look.titleWeight,
        fontSize: px,
        lineHeight: look.lang === 'ar' ? 1.25 : 1.04,
        letterSpacing: `${tracking * look.tracking}em`,
        color,
        textTransform: look.lang === 'en' ? 'uppercase' : undefined,
        textShadow: TEXT_GLOW(rgbOf(color), glow),
        whiteSpace: 'nowrap',
        transformOrigin: '50% 50%',
        ...st,
        opacity,
        filter,
      }}
    >
      {children}
    </div>
  );
};

/** Fixed-width digits (Western or Eastern Arabic) so tickers never wobble while counting */
export const Digits: React.FC<{text: string; dw?: number}> = ({text, dw = 0.5}) => {
  const look = useLook();
  const w = look.lang === 'ar' ? dw * 1.12 : dw;
  return (
    <span dir="ltr" style={{display: 'inline-flex', alignItems: 'baseline', unicodeBidi: 'isolate'}}>
      {text.split('').map((c, i) => (
        <span key={i} style={{display: 'inline-block', width: /[0-9٠-٩]/.test(c) ? `${w}em` : undefined, textAlign: 'center'}}>
          {c}
        </span>
      ))}
    </span>
  );
};

/** Small UI label (Bebas Neue / IBM Plex Sans Arabic) */
export const Label: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  tracking?: number;
  style?: React.CSSProperties;
}> = ({children, size = 30, color = C.white, opacity = 0.75, tracking = 0.14, style}) => {
  const look = useLook();
  return (
    <div
      dir={look.dir}
      style={{
        fontFamily: look.fontUI,
        fontWeight: look.uiWeight,
        fontSize: look.lang === 'ar' ? size * 0.82 : size,
        letterSpacing: `${tracking * look.tracking}em`,
        color,
        opacity,
        lineHeight: look.lang === 'ar' ? 1.3 : 1,
        textShadow: `0 0 10px rgba(${rgbOf(color)},0.35)`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Coloured word inside a caption (red = loss, green = gain) */
export const Hi: React.FC<{c: string; children: React.ReactNode}> = ({c, children}) => (
  <span style={{color: c, textShadow: TEXT_GLOW(rgbOf(c), 1.1)}}>{children}</span>
);

/**
 * Story caption: one to two big lines in the caption band (upper-middle of the frame).
 * Each line slams in 3 frames after the previous one; `out` blurs it away.
 */
export const Caption: React.FC<{
  f: number;
  at: number;
  out?: number;
  lines: React.ReactNode[];
  size?: number;
  y?: number;
}> = ({f, at, out, lines, size = 124, y = CAPTION_Y}) => {
  const look = useLook();
  const step = size * look.titleScale * look.lineGap;
  return (
    <>
      {lines.map((l, i) => (
        <Slam key={i} f={f} at={at + i * 3} out={out} y={y + i * step} size={size}>
          {l}
        </Slam>
      ))}
    </>
  );
};

/** Top of the caption band */
export const CAPTION_Y = 320;
