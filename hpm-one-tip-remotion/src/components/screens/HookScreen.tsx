import {fitText} from '@remotion/layout-utils';
import React, {useMemo} from 'react';
import {COLORS, FONT, MOTION} from '../../config';
import {mix, prog, springAt} from '../../lib/anim';
import {hexA} from '../Background';

// Bold text-on-screen opener: each line slams in, then drifts gently.
export const HookScreen: React.FC<{local: number; t: number; w: number; h: number; lines: string[]}> = ({local, t, w, h, lines}) => {
  const pad = 26;
  const sizes = useMemo(
    () => lines.map((l) => Math.min(118, fitText({text: l, withinWidth: w - pad * 2, fontFamily: FONT.family, fontWeight: FONT.headline}).fontSize * 0.97)),
    [lines, w],
  );
  const total = sizes.reduce((a, s) => a + s * 0.98, 0);
  let y = (h - total) / 2 - 20;
  const lastIn = 6 + (lines.length - 1) * 7;
  const underline = prog(local, lastIn + 6, 12);
  return (
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(160deg, ${COLORS.red}, #b72a17)`}}>
      {lines.map((line, i) => {
        const at = 4 + i * 7;
        const s = springAt(local, at, MOTION.popSpring);
        const o = prog(local, at, 3);
        const drift = Math.sin((t + i * 23) / 20) * 5 * prog(local, at + 10, 20);
        const top = y;
        y += sizes[i] * 0.98;
        const last = i === lines.length - 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: pad,
              top,
              fontFamily: FONT.family,
              fontWeight: FONT.headline,
              fontSize: sizes[i],
              lineHeight: 1,
              color: last ? COLORS.charcoal : COLORS.cream,
              opacity: o,
              transform: `translateX(${drift * (i % 2 ? -1 : 1)}px) scale(${mix(1.6, 1, s)})`,
              transformOrigin: 'left center',
              whiteSpace: 'nowrap',
            }}
          >
            {line}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: pad, top: y + 8, height: 10, width: (w - pad * 2) * underline, background: COLORS.cream, borderRadius: 5}} />
      <div style={{position: 'absolute', left: 20, right: 20, bottom: 40, height: 6, borderRadius: 3, background: hexA(COLORS.cream, 0.3)}}>
        <div style={{width: `${Math.min(100, (local / 105) * 100)}%`, height: '100%', borderRadius: 3, background: COLORS.cream}} />
      </div>
    </div>
  );
};
