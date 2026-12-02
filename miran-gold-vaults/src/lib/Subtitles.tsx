import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {formatNumber, getFact} from './facts';
import {ease} from './motion';
import {COLORS, EASE, FONT, FPS, TEXT_IN_FRAMES, TEXT_RISE_PX} from './theme';
import {WORDS, Word} from './timeline';

// Karaoke subtitles driven word-by-word by timings.json.
const MAX_WORDS = 5;
const MAX_CHARS = 30;
const OUT_FRAMES = 5;

type Chunk = {words: Word[]; from: number; to: number};

const breaksAfter = (w: string) => /(\.\.\.|…|[.!؟?،,])$/.test(w);

const CHUNKS: Chunk[] = (() => {
  const groups: Word[][] = [];
  let cur: Word[] = [];
  WORDS.forEach((w, i) => {
    cur.push(w);
    const next = WORDS[i + 1];
    const chars = cur.reduce((s, x) => s + x.w.length + 1, 0);
    const nextChars = next ? chars + next.w.length : 0;
    if (!next || next.section !== w.section || breaksAfter(w.w) || cur.length >= MAX_WORDS || nextChars > MAX_CHARS) {
      groups.push(cur);
      cur = [];
    }
  });
  return groups.map((ws, i) => {
    const from = Math.round(ws[0].start * FPS) - 3;
    const next = groups[i + 1];
    const lastEnd = Math.round(ws[ws.length - 1].end * FPS);
    const nextFrom = next ? Math.round(next[0].start * FPS) - 3 : Infinity;
    // Hold until the next line starts if it follows closely; otherwise clear shortly after.
    const to = nextFrom - lastEnd < 20 ? nextFrom : lastEnd + 12;
    return {words: ws, from, to};
  });
})();

/**
 * What the viewer sees for a word: numbers come from facts.json, never from the script text.
 * Trailing punctuation is dropped after numbers: in Cairo the Arabic-Indic one next to "!" reads as "!!".
 */
const display = (w: Word) => (w.fact ? formatNumber(getFact(w.fact), w.fmt) : w.w);

const WordSpan: React.FC<{w: Word; frame: number}> = ({w, frame}) => {
  const s = w.start * FPS;
  const e = w.end * FPS;
  const said = ease(frame, s - 2, s + 2); // upcoming -> spoken
  const active = Math.min(ease(frame, s - 2, s + 2), 1 - ease(frame, e, e + 4));
  const isGold = Boolean(w.fact || w.brand);
  const base = isGold ? COLORS.gold : COLORS.white;
  return (
    <span
      style={{
        display: 'inline-block',
        position: 'relative',
        padding: '0 8px',
        margin: '0 1px',
        color: base,
        opacity: interpolate(said, [0, 1], [0.48, 1]),
        transform: `scale(${1 + 0.05 * active})`,
      }}
    >
      <span
        style={{
          position: 'absolute',
          inset: '6px 0 4px',
          borderRadius: 14,
          background: 'rgba(246, 196, 83, 0.32)',
          opacity: active,
        }}
      />
      <span style={{position: 'relative'}}>{w.brand ? <bdi dir="ltr">{display(w)}</bdi> : display(w)}</span>
    </span>
  );
};

export const Subtitles: React.FC<{centerY?: number}> = ({centerY = 1505}) => {
  const frame = useCurrentFrame();
  const visible = CHUNKS.filter((c) => frame >= c.from && frame < c.to);
  return (
    <>
      {visible.map((c) => {
        const tIn = interpolate(frame, [c.from, c.from + TEXT_IN_FRAMES], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
        const tOut = interpolate(frame, [c.to - OUT_FRAMES, c.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
        return (
          <div
            key={c.from}
            style={{
              position: 'absolute',
              left: 60,
              right: 60,
              top: centerY,
              display: 'flex',
              justifyContent: 'center',
              transform: `translateY(-50%) translateY(${(1 - tIn) * TEXT_RISE_PX}px)`,
              opacity: Math.min(tIn, tOut),
            }}
          >
            <div
              dir="rtl"
              style={{
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 58,
                lineHeight: 1.5,
                textAlign: 'center',
                background: COLORS.box,
                borderRadius: 30,
                padding: '10px 26px 16px',
                maxWidth: 940,
                boxShadow: '0 14px 30px rgba(20, 6, 2, 0.4)',
              }}
            >
              {c.words.map((w, i) => (
                <WordSpan key={i} w={w} frame={frame} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
};
