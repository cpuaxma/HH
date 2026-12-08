import {fitText} from '@remotion/layout-utils';
import React, {useMemo} from 'react';
import {COLORS, FONT, LAYOUT, MOTION} from '../config';
import {EASE_IN, msToFrames, prog} from '../lib/anim';

type Word = {text: string; hot: boolean};

// 'Most brands *waste them.*' -> words with a highlight flag.
export const parseLine = (line: string): Word[] => {
  let hot = false;
  return line.split(' ').map((raw) => {
    let t = raw;
    if (t.startsWith('*')) {
      hot = true;
      t = t.slice(1);
    }
    const word = {text: t.replace(/\*$/, ''), hot};
    if (t.endsWith('*')) hot = false;
    return word;
  });
};

export const plain = (line: string) => line.replace(/\*/g, '');

// Largest size <= maxSize at which every line fits within `width`.
export const fitHeadline = (lines: readonly string[], width: number, maxSize: number, minSize: number) => {
  const fits = lines.map(
    (l) => fitText({text: plain(l), withinWidth: width, fontFamily: FONT.family, fontWeight: FONT.headline}).fontSize,
  );
  return Math.max(minSize, Math.min(maxSize, ...fits));
};

// Two-line headline. Words rise 8px + fade with a 40ms stagger; the whole
// block lifts and fades out at `exitAt`.
export const Headline: React.FC<{
  lines: readonly string[];
  frame: number; // frame relative to when the headline starts entering
  exitAt?: number; // relative frame where exit begins
  top?: number;
  align?: 'left' | 'center';
  maxSize?: number;
  baseColor?: string;
  hotColor?: string;
}> = ({lines, frame, exitAt, top = LAYOUT.headline.y, align = 'left', maxSize = LAYOUT.headline.maxSize, baseColor = COLORS.cream, hotColor = COLORS.red}) => {
  const {safe} = LAYOUT;
  const width = safe.x1 - safe.x0;
  // 2% headroom so sub-pixel rendering differences never clip.
  const size = useMemo(() => fitHeadline(lines, width * 0.98, maxSize, LAYOUT.headline.minSize), [lines, width, maxSize]);
  const stagger = msToFrames(MOTION.wordStaggerMs);
  const exit = exitAt === undefined ? 0 : prog(frame, exitAt, MOTION.headlineExit, EASE_IN);
  let wordIndex = 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: safe.x0,
        top,
        width,
        opacity: 1 - exit,
        transform: `translateY(${-10 * exit}px)`,
        textAlign: align,
      }}
    >
      {lines.map((line, li) => (
        <div key={li} style={{height: size * LAYOUT.headline.lineHeight}}>
          <span
            data-qa={`headline-line-${li}`}
            data-qa-block=""
            style={{
              display: 'inline-block',
              whiteSpace: 'nowrap',
              fontFamily: FONT.family,
              fontWeight: FONT.headline,
              fontSize: size,
              lineHeight: LAYOUT.headline.lineHeight,
              letterSpacing: '-0.01em',
            }}
          >
            {parseLine(line).map((w, wi) => {
              const p = prog(frame, wordIndex++ * stagger, MOTION.wordDuration);
              return (
                <React.Fragment key={wi}>
                  {wi > 0 ? ' ' : null}
                  <span
                    style={{
                      display: 'inline-block',
                      color: w.hot ? hotColor : baseColor,
                      opacity: p,
                      transform: `translateY(${(1 - p) * MOTION.wordRise}px)`,
                    }}
                  >
                    {w.text}
                  </span>
                </React.Fragment>
              );
            })}
          </span>
        </div>
      ))}
    </div>
  );
};
