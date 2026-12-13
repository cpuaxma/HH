import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame} from 'remotion';
import {CAPTION_STYLE, CaptionChunk, SCENES} from '../config';
import {COLORS, EASE, FONT, GOLD_GRADIENT} from '../theme';
import {FPS, parseCaption, ramp, tokenTimes, TOTAL_FRAMES} from '../timing';

const EXIT = 7; // frames

/**
 * Bold kinetic captions, RTL. Each word pops in at its time and carries a gold highlight
 * while it is "spoken"; key words ({braced} in config.ts) are always gold.
 * Latin/digit words sit in an LTR isolate (<bdi dir="ltr">) so "Miran Gold" and "24/7"
 * render left to right inside the Arabic sentence.
 */
const Chunk: React.FC<{chunk: CaptionChunk}> = ({chunk}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const tokens = parseCaption(chunk.text);
  const times = tokenTimes(chunk);
  const endF = chunk.end * FPS;
  // the last caption holds to the final frame instead of fading out
  const exit = endF >= TOTAL_FRAMES ? 0 : ramp(frame, endF - EXIT, endF, [0, 1], EASE.in);

  return (
    <div
      style={{
        position: 'absolute',
        top: CAPTION_STYLE.top,
        left: (1080 - CAPTION_STYLE.maxWidth) / 2,
        width: CAPTION_STYLE.maxWidth,
        direction: 'rtl',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 24,
        rowGap: 4,
        fontFamily: FONT.family,
        fontWeight: FONT.black,
        fontSize: CAPTION_STYLE.fontSize,
        lineHeight: 1.45,
        opacity: 1 - exit,
        transform: `translateY(${exit * 26}px) scale(${1 - exit * 0.04})`,
        filter: exit > 0 ? `blur(${exit * 6}px)` : undefined,
      }}
    >
      {tokens.map((tok, i) => {
        const start = times[i] * FPS;
        const next = i < tokens.length - 1 ? times[i + 1] * FPS : start + CAPTION_STYLE.lastWordHold * FPS;
        const pop = spring({frame: frame - start, fps: FPS, config: {damping: 13, stiffness: 190, mass: 0.7}});
        const appear = ramp(frame, start, start + 4);
        const active = t * FPS >= start && t * FPS < next + 2;
        const hl = Math.min(ramp(frame, start, start + 4), 1 - ramp(frame, next - 1, next + 5));
        const content = (
          <>
            {tok.prefix}
            {tok.ltr ? (
              <bdi dir="ltr" style={{unicodeBidi: 'isolate'}}>
                {tok.core}
              </bdi>
            ) : (
              tok.core
            )}
            {tok.suffix}
          </>
        );
        return (
          <span
            key={i}
            style={{
              position: 'relative',
              display: 'inline-block',
              opacity: appear,
              transform: `translateY(${(1 - pop) * 34}px) scale(${(0.55 + pop * 0.45) * (1 + hl * 0.07)})`,
              filter: appear < 1 ? `blur(${(1 - appear) * 8}px)` : undefined,
            }}
          >
            {/* highlight pill behind the active word */}
            <span
              style={{
                position: 'absolute',
                inset: '6px -14px 2px -14px',
                borderRadius: 22,
                background: 'linear-gradient(180deg, rgba(212,175,55,0.34), rgba(142,108,28,0.30))',
                border: `2px solid rgba(246,220,133,${0.7 * hl})`,
                boxShadow: `0 0 34px rgba(212,175,55,${0.55 * hl})`,
                opacity: hl,
                transform: `scaleX(${0.7 + hl * 0.3})`,
              }}
            />
            <span
              style={{
                position: 'relative',
                display: 'inline-block',
                padding: '0 4px',
                ...(tok.gold
                  ? {
                      backgroundImage: GOLD_GRADIENT,
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      color: 'transparent',
                      filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.85)) drop-shadow(0 0 ${active ? 18 : 10}px rgba(212,175,55,0.45))`,
                    }
                  : {
                      color: active ? COLORS.goldPale : COLORS.white,
                      textShadow: '0 4px 14px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.8)',
                    }),
              }}
            >
              {content}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** `scenes`: only show captions from these scene ids (default: every scene). */
export const Captions: React.FC<{scenes?: string[]}> = ({scenes}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {SCENES.filter((s) => !scenes || scenes.includes(s.id))
        .flatMap((s) => s.captions)
        .filter((c) => t >= c.start - 0.05 && (t < c.end || frame >= TOTAL_FRAMES - 1))
        .map((c) => (
          <Chunk key={`${c.start}-${c.text}`} chunk={c} />
        ))}
    </AbsoluteFill>
  );
};
