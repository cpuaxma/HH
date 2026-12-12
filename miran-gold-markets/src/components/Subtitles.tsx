import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ARABIC} from '../fonts';
import {EASE_OUT, tw} from '../motion';
import {C, SUB} from '../theme';
import {PILLS, SUBTITLES} from '../timeline';

const BRAND = 'Miran Gold';

/** Keeps the English brand name as an isolated LTR run inside the RTL sentence. */
const renderText = (text: string) => {
  const parts = text.split(BRAND);
  return parts.map((p, i) => (
    <React.Fragment key={i}>
      {p}
      {i < parts.length - 1 ? (
        <span dir="ltr" style={{unicodeBidi: 'isolate', color: C.goldHi, fontWeight: 800}}>
          {BRAND}
        </span>
      ) : null}
    </React.Fragment>
  ));
};

const FADE_IN = 0.32;
const FADE_OUT = 0.24;

export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const active = SUBTITLES.filter((c) => t >= c.from - 0.01 && t <= c.to + 0.01);
  const pills = PILLS.filter((p) => t >= p.from && t <= p.to);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* soft scrim behind the lower third for legibility */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1180,
          bottom: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.62) 100%)',
        }}
      />
      {active.map((c) => {
        const a = tw(t, c.from, c.from + FADE_IN, 0, 1, EASE_OUT);
        const b = tw(t, c.to - FADE_OUT, c.to);
        const o = Math.min(a, 1 - b);
        return (
          <div
            key={c.from}
            dir="rtl"
            style={{
              position: 'absolute',
              left: (1080 - SUB.maxWidth) / 2,
              width: SUB.maxWidth,
              bottom: 1920 - SUB.textBottom,
              textAlign: 'center',
              fontFamily: ARABIC,
              fontWeight: 700,
              fontSize: SUB.size,
              lineHeight: 1.45,
              color: '#ffffff',
              textShadow: '0 3px 14px rgba(0,0,0,0.85), 0 1px 3px rgba(0,0,0,0.7)',
              opacity: o,
              transform: `translateY(${(1 - a) * 22 - b * 10}px)`,
              filter: o < 0.999 ? `blur(${(1 - o) * 6}px)` : undefined,
            }}
          >
            {renderText(c.text)}
          </div>
        );
      })}
      {pills.map((p) => {
        const a = tw(t, p.from, p.from + 0.35, 0, 1, EASE_OUT);
        const b = tw(t, p.to - 0.25, p.to);
        const o = Math.min(a, 1 - b);
        return (
          <div key={p.from} style={{position: 'absolute', left: 0, right: 0, top: SUB.pillTop, display: 'flex', justifyContent: 'center', opacity: o}}>
            <div
              dir="ltr"
              style={{
                transform: `scale(${0.9 + 0.1 * a})`,
                padding: '6px 26px 8px',
                borderRadius: 999,
                border: `2px solid ${C.gold}`,
                background: 'linear-gradient(180deg, rgba(60,44,12,0.85), rgba(20,14,4,0.85))',
                boxShadow: `0 0 18px rgba(217,178,90,0.35), 0 4px 12px rgba(0,0,0,0.6)`,
                fontFamily: ARABIC,
                fontWeight: 700,
                fontSize: 34,
                letterSpacing: 1.5,
                color: C.goldHi,
              }}
            >
              {p.label}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
