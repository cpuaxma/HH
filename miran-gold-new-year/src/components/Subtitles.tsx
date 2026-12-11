import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SUBS, FPS} from '../timeline';
import {AR, SUB_BOTTOM} from '../theme';
import {prog} from '../motion';

/** Burned-in Arabic subtitles for every VO line: large, high-contrast, inside the UI-safe zone. */
export const Subtitles: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const active = SUBS.filter((s) => t >= s.from - 0.01 && t < s.to + 0.2);
  return (
    <>
      {active.map((s) => {
        const handover = SUBS.some((o) => o !== s && Math.abs(o.from - s.to) < 0.05);
        const a = handover
          ? Math.min(prog(t, s.from, s.from + 0.12), t < s.to ? 1 : 0)
          : Math.min(prog(t, s.from, s.from + 0.16), 1 - prog(t, s.to, s.to + 0.2));
        if (a <= 0) return null;
        const bottom = s.scene === 's7' ? SUB_BOTTOM + 50 : SUB_BOTTOM;
        return (
          <div
            key={s.text + s.from}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom,
              display: 'flex',
              justifyContent: 'center',
              opacity: a,
              transform: `translateY(${(1 - a) * 14}px)`,
            }}
          >
            <div
              dir="rtl"
              lang="ar"
              style={{
                maxWidth: 880,
                padding: '14px 36px 20px',
                borderRadius: 24,
                background: 'rgba(11,11,15,0.88)',
                border: '2px solid rgba(212,175,55,0.65)',
                boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                color: '#FFF9EC',
                fontFamily: AR,
                fontWeight: 700,
                fontSize: 58,
                lineHeight: 1.45,
                textAlign: 'center',
                textWrap: 'balance',
                unicodeBidi: 'plaintext',
              } as React.CSSProperties}
            >
              {s.text}
            </div>
          </div>
        );
      })}
    </>
  );
};
