import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, clamp} from '../theme';

/** Top-right chapter card: zone number, names, and a face-thirds glyph with the active third lit. */
export const ZoneChip: React.FC<{from: number; to: number; n: string; ar: string; en: string; third: 0 | 1 | 2}> = ({from, to, n, ar, en, third}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame > to + 8) return null;
  const p = spring({frame: frame - from, fps, config: {damping: 16, stiffness: 140}});
  const q = interpolate(frame, [to - 2, to + 8], [0, 1], {...clamp, easing: EASE.in});
  return (
    <div
      style={{
        position: 'absolute',
        top: 470,
        right: 30,
        direction: 'rtl',
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '14px 26px 14px 22px',
        borderRadius: 24,
        background: 'rgba(248,243,236,0.9)',
        boxShadow: '0 18px 40px rgba(40,10,18,0.22)',
        transform: `translateX(${(1 - p) * 140 + q * 60}px) scale(0.86)`,
        transformOrigin: 'right center',
        opacity: Math.min(1, p * 2) * (1 - q),
      }}
    >
      <div style={{fontFamily: FONT.serif, fontSize: 92, lineHeight: 0.9, color: C.wine, direction: 'ltr'}}>{n}</div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 2}}>
        <div style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 38, color: C.ink, lineHeight: 1.25}}>{ar}</div>
        <div style={{fontFamily: FONT.ui, fontWeight: 600, fontSize: 17, letterSpacing: '0.2em', color: C.wine, direction: 'ltr', textAlign: 'right'}}>{en}</div>
      </div>
      {/* face thirds: upper / mid / lower */}
      <div style={{display: 'flex', flexDirection: 'column', gap: 5, marginRight: 4}}>
        {[0, 1, 2].map((i) => {
          const on = i === third;
          const fill = on ? interpolate(frame, [from + 6, from + 14], [0, 1], clamp) : 0;
          return (
            <div key={i} style={{width: 14, height: 24, borderRadius: 4, border: `2px solid ${C.wine}`, background: `rgba(106,28,46,${fill})`, opacity: on ? 1 : 0.35}} />
          );
        })}
      </div>
    </div>
  );
};
