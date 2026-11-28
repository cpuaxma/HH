import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, GOLD_TEXT} from '../theme';

/** 0→1 progress of an entrance that starts at `at` and lasts `dur` frames. */
export const useEnter = (at: number, dur = 14, ease = EASE.out) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
};

/**
 * A number or number expression, isolated left-to-right inside the RTL layout so that dots,
 * commas, signs and operators never flip or split. "$" and "XAUUSD" go inside the same isolate.
 */
export const Num: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <bdi
    dir="ltr"
    style={{
      direction: 'ltr',
      unicodeBidi: 'isolate',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'lining-nums tabular-nums',
      ...style,
    }}
  >
    {children}
  </bdi>
);

/** Gold gradient text. */
export const Gold: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <span
    style={{
      backgroundImage: GOLD_TEXT,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      ...style,
    }}
  >
    {children}
  </span>
);

/** Formats a number with Western digits, "," thousands and "." decimals. */
export const fmt = (n: number, decimals = 2) =>
  n.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

/** One word entering from the right (RTL direction): fade, slide left, unblur. */
export const Word: React.FC<{at: number; children: React.ReactNode; gold?: boolean; dur?: number}> = ({
  at,
  children,
  gold,
  dur = 12,
}) => {
  const p = useEnter(at, dur);
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: p,
        transform: `translateX(${(1 - p) * 34}px)`,
        filter: `blur(${(1 - p) * 8}px)`,
      }}
    >
      {gold ? <Gold>{children}</Gold> : children}
    </span>
  );
};

/** Lines of words (RTL), each word appearing at its own frame. */
export const WordLines: React.FC<{
  lines: string[][];
  at: (lineIndex: number, wordIndex: number, flatIndex: number) => number;
  gold?: string[];
  size: number;
  weight?: number;
  color?: string;
  lineHeight?: number;
}> = ({lines, at, gold = [], size, weight = 800, color = C.white, lineHeight = 1.45}) => {
  let flat = 0;
  return (
    <div dir="rtl" style={{textAlign: 'center', fontSize: size, fontWeight: weight, color, lineHeight}}>
      {lines.map((line, li) => (
        <div key={li} style={{display: 'flex', justifyContent: 'center', gap: size * 0.26}}>
          {line.map((w, wi) => {
            const i = flat++;
            return (
              <Word key={wi} at={at(li, wi, i)} gold={gold.includes(w)}>
                {w}
              </Word>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Small gold-outlined label pill. */
export const Pill: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({
  children,
  size = 34,
  style,
}) => (
  <div
    dir="rtl"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: `${size * 0.22}px ${size * 0.9}px`,
      borderRadius: 999,
      border: `2px solid ${C.cardBorder}`,
      background: 'linear-gradient(180deg, rgba(212,175,55,0.16), rgba(212,175,55,0.05))',
      boxShadow: '0 0 40px rgba(212,175,55,0.18), inset 0 1px 0 rgba(255,255,255,0.08)',
      fontSize: size,
      fontWeight: 700,
      color: C.goldLight,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);
