import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SAFE, SUBTITLES} from '../config';
import {C, FONT} from '../theme';
import {FPS, easeOut, tween} from '../lib/anim';

/** Burned-in Arabic subtitles on a cream paper strip, inside the bottom safe zone. */
export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const idx = SUBTITLES.findIndex((c) => t >= c.start && t < c.end);
  if (idx < 0) return null;
  const cue = SUBTITLES[idx];
  const f0 = Math.round(cue.start * FPS);
  const f1 = Math.round(cue.end * FPS);
  // A cue that directly follows another swaps quickly; a fresh one drops in.
  const follows = idx > 0 && Math.abs(SUBTITLES[idx - 1].end - cue.start) < 0.05;
  const inDur = follows ? 5 : 8;
  const a = tween(frame, f0, f0 + inDur, 0, 1, easeOut);
  const next = SUBTITLES[idx + 1];
  const leaving = !next || Math.abs(next.start - cue.end) > 0.05;
  const out = leaving ? tween(frame, f1 - 5, f1, 1, 0) : 1;
  const y = (1 - a) * (follows ? 10 : 28);
  const rot = (1 - a) * (idx % 2 === 0 ? -1.5 : 1.5) + (idx % 2 === 0 ? -0.4 : 0.4);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: SAFE.bottom + 22,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'relative',
            maxWidth: 960,
            padding: '18px 40px 22px',
            transform: `translateY(${y}px) rotate(${rot}deg)`,
            opacity: a * out,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: C.cream,
              borderRadius: 10,
              filter: 'url(#paperLg)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -10,
              top: -12,
              width: 66,
              height: 22,
              backgroundColor: C.gold,
              opacity: 0.9,
              transform: 'rotate(6deg)',
              filter: 'url(#paperSm)',
            }}
          />
          <div
            dir="rtl"
            style={{
              position: 'relative',
              fontFamily: FONT,
              fontWeight: 700,
              fontSize: 50,
              lineHeight: 1.55,
              color: C.ink,
              textAlign: 'center',
            }}
          >
            {cue.text}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
