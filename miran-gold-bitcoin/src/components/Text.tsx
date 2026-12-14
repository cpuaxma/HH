import React from 'react';
import {FONT, C, S} from '../theme';
import {pop} from '../motion';

/**
 * Storybook title: bold rounded Arabic in cream with a thin gold outline and a paper-cut
 * drop shadow. Enters with the brief's pop-up (80% → 105% → 100%).
 * The outline is a separate layer under the fill, so joined Arabic letters stay clean.
 */
export const Title: React.FC<{
  text: string;
  f: number;
  at: number;
  x: number;
  y: number;
  size: number;
  outline?: number;
  glow?: string;
  fill?: string;
  stroke?: string;
  rotate?: number;
  dir?: 'rtl' | 'ltr';
  exitAt?: number;
  weight?: number;
  letterSpacing?: number;
}> = ({text, f, at, x, y, size, outline, glow, fill = C.cream, stroke = C.gold, rotate = 0, dir = 'rtl', exitAt, weight = 800, letterSpacing}) => {
  const p = pop(f, at);
  const out = exitAt === undefined ? 1 : Math.max(0, 1 - (f - exitAt) / 6);
  if (p.opacity <= 0 || out <= 0) return null;
  const w = outline ?? Math.max(4, size * 0.07);
  const base: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    whiteSpace: 'nowrap',
    fontFamily: FONT,
    fontWeight: weight,
    fontSize: size,
    lineHeight: 1.25,
    letterSpacing,
    direction: dir,
  };
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rotate}deg) scale(${p.scale * (0.9 + 0.1 * out)})`,
        opacity: p.opacity * out,
        filter: `drop-shadow(0 ${size * 0.06}px 0 rgba(10,10,40,0.45))${glow ? ` drop-shadow(0 0 ${size * 0.22}px ${glow})` : ''}`,
      }}
    >
      <div style={{position: 'relative', whiteSpace: 'nowrap', fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: 1.25, letterSpacing, direction: dir, visibility: 'hidden'}}>
        {text}
      </div>
      <div style={{...base, color: stroke, WebkitTextStroke: `${w * 2}px ${stroke}`}}>{text}</div>
      <div style={{...base, color: fill}}>{text}</div>
      {/* a faint lighter edge at the top of the letters, like foil catching light */}
      <div
        style={{
          ...base,
          color: 'transparent',
          backgroundImage: `linear-gradient(180deg, ${S.goldPale}55 0%, transparent 45%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
        }}
      >
        {text}
      </div>
    </div>
  );
};
