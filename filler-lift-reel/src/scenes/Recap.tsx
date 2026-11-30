import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, clamp} from '../theme';

const ROWS = [
  {n: '01', ar: 'الصدغ', en: 'Temple Area', note: 'Upper Face · رفع الحاجب'},
  {n: '02', ar: 'عضمة الخد', en: 'Cheekbone', note: 'Mid Face · Smile Lines'},
  {n: '03', ar: 'البوكس', en: 'The Box', note: 'Lower Face · Jowls'},
];

/** End card: the three zones in one save-worthy frame. */
export const Recap: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from) return null;
  const veil = interpolate(frame, [from, from + 10], [0, 1], {...clamp, easing: EASE.out});
  return (
    <AbsoluteFill style={{background: `rgba(52,13,23,${0.62 * veil})`, direction: 'rtl', alignItems: 'center'}}>
      <div style={{marginTop: 330, textAlign: 'center', opacity: veil, transform: `translateY(${(1 - veil) * 30}px)`}}>
        <div style={{fontFamily: FONT.ui, fontWeight: 600, fontSize: 20, letterSpacing: '0.3em', color: C.champagne, direction: 'ltr'}}>FILLER FACE-LIFT MAP</div>
        <div style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 84, color: C.ivory, lineHeight: 1.3, marginTop: 10}}>3 مناطق بتشدّ الوجه</div>
      </div>
      <div style={{marginTop: 50, display: 'flex', flexDirection: 'column', gap: 22, width: 860}}>
        {ROWS.map((r, i) => {
          const p = spring({frame: frame - from - 6 - i * 4, fps, config: {damping: 16, stiffness: 130}});
          return (
            <div
              key={r.n}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                padding: '24px 34px',
                borderRadius: 26,
                background: 'rgba(248,243,236,0.96)',
                boxShadow: '0 20px 44px rgba(0,0,0,0.25)',
                transform: `translateX(${(1 - p) * -120}px)`,
                opacity: Math.min(1, p * 2),
              }}
            >
              <div style={{fontFamily: FONT.serif, fontSize: 96, color: C.wine, lineHeight: 0.9, direction: 'ltr'}}>{r.n}</div>
              <div style={{flex: 1}}>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
                  <span style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 46, color: C.ink}}>{r.ar}</span>
                  <span style={{fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 44, color: C.wine, direction: 'ltr'}}>{r.en}</span>
                </div>
                <div style={{fontFamily: FONT.ui, fontWeight: 500, fontSize: 22, color: 'rgba(28,19,21,0.62)', direction: 'ltr', textAlign: 'right', marginTop: 2}}>{r.note}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 44,
          fontFamily: FONT.ar,
          fontWeight: 600,
          fontSize: 36,
          color: C.champagne,
          opacity: interpolate(frame, [from + 20, from + 28], [0, 1], clamp),
        }}
      >
        احفظ الفيديو للرجوع إليه
      </div>
    </AbsoluteFill>
  );
};
