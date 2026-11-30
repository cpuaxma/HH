import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CAPTIONS, Group, Word} from '../timeline';
import {C, EASE, FONT, clamp} from '../theme';

/**
 * Kinetic captions: one short phrase at a time, words land as she says them (whole words
 * only, so Arabic letters always stay joined). English terms switch to an italic serif,
 * emphasis words sit on a wine pill.
 */
const shadowLight = '0 2px 4px rgba(24,8,12,0.55), 0 4px 18px rgba(24,8,12,0.6), 0 10px 40px rgba(24,8,12,0.45)';

const WordEl: React.FC<{w: Word; next?: number; style?: Group['style']}> = ({w, next, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < w.at) return null;
  const p = spring({frame: frame - w.at, fps, config: {damping: 14, stiffness: 170, mass: 0.7}});
  const active = frame < (next ?? Infinity);
  const dark = style === 'broll';
  const hook = style === 'hook';
  const base: React.CSSProperties = {
    display: 'inline-block',
    transform: `translateY(${(1 - p) * 38}px) scale(${w.k === 'em' ? 1.25 - 0.25 * p : 0.94 + 0.06 * p})`,
    opacity: Math.min(1, p * 1.6),
    filter: `blur(${(1 - p) * 8}px)`,
    whiteSpace: 'nowrap',
  };
  if (w.k === 'en') {
    return (
      <span
        style={{
          ...base,
          fontFamily: FONT.serif,
          fontStyle: 'italic',
          fontSize: 138,
          lineHeight: 1.0,
          letterSpacing: '-0.01em',
          color: dark ? C.wine : C.champagne,
          textShadow: dark ? 'none' : shadowLight,
          direction: 'ltr',
          padding: '0 6px',
        }}
      >
        {w.t}
      </span>
    );
  }
  if (w.k === 'pre') {
    return (
      <span style={{...base, fontFamily: FONT.ar, fontWeight: 400, fontSize: 54, color: dark ? C.ink : C.ivory, opacity: base.opacity as number * 0.9, textShadow: dark ? 'none' : shadowLight, alignSelf: 'center'}}>
        {w.t}
      </span>
    );
  }
  if (w.k === 'em') {
    const size = hook ? 168 : 100;
    return (
      <span
        style={{
          ...base,
          fontFamily: FONT.ar,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.25,
          color: hook ? C.wine : C.ivory,
          background: hook ? C.ivory : C.wine,
          padding: hook ? '0 34px 14px' : '0 24px 8px',
          borderRadius: hook ? 28 : 18,
          boxShadow: '0 14px 30px rgba(40,8,16,0.35)',
          flexBasis: hook ? '100%' : undefined,
          flexGrow: 0,
          textAlign: 'center',
        }}
      >
        {w.t}
      </span>
    );
  }
  return (
    <span
      style={{
        ...base,
        fontFamily: FONT.ar,
        fontWeight: hook ? 700 : 600,
        fontSize: hook ? 104 : 88,
        lineHeight: 1.3,
        color: dark ? C.ink : C.ivory,
        textShadow: dark ? 'none' : shadowLight,
        position: 'relative',
      }}
    >
      {w.t}
      {!hook && (
        <span
          style={{
            position: 'absolute',
            left: '8%',
            right: '8%',
            bottom: 6,
            height: 6,
            borderRadius: 3,
            background: dark ? C.wine : C.champagne,
            transform: `scaleX(${active ? p : 0})`,
            transformOrigin: 'right',
            boxShadow: dark ? 'none' : '0 2px 8px rgba(24,8,12,0.5)',
          }}
        />
      )}
    </span>
  );
};

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const g = CAPTIONS.find((c) => frame >= c.from - 1 && frame < c.to + (c === CAPTIONS[CAPTIONS.length - 1] ? 8 : 0));
  if (!g) return null;
  const out = interpolate(frame, [g.to - 3, g.to + 1], [0, 1], {...clamp, easing: EASE.in});
  const hook = g.style === 'hook';
  const top = hook ? 1190 : g.style === 'broll' ? 1395 : 1340;
  return (
    <div
      style={{
        position: 'absolute',
        left: 70,
        right: 70,
        top,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'baseline',
        columnGap: 20,
        rowGap: hook ? 14 : 4,
        direction: 'rtl',
        opacity: 1 - out,
        transform: `translateY(${-out * 24}px)`,
      }}
    >
      {g.words.map((w, i) => (
        <WordEl key={i} w={w} next={g.words[i + 1]?.at ?? g.to} style={g.style} />
      ))}
    </div>
  );
};
