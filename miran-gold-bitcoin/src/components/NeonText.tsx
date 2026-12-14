// Neon text: enters with a glitch + power-on flicker, glows while lit, exits with a pixel dissolve.
// Arabic is animated as whole words/lines (never letter by letter) so the letters keep joining.
import React from 'react';
import {C, FONT_AR} from '../theme';
import {hash, powerOn, prog, easeOut, humFlicker} from '../motion';

type Props = {
  t: number;
  text: string;
  at: number; // enter time (s)
  out?: number; // exit start (s); dissolve lasts `outDur`
  outDur?: number;
  size: number;
  color?: string;
  /** Second colour for a two-tone glow (outer halo). */
  color2?: string;
  font?: string;
  weight?: number;
  x: number; // centre x
  y: number; // centre y
  w: number; // box width used by the dissolve mask
  h?: number;
  dir?: 'rtl' | 'ltr';
  seed?: number;
  letterSpacing?: number;
  glitchDur?: number;
  /** extra brightness multiplier (pulses) */
  boost?: number;
  /** dark soft pad behind the text for legibility */
  backdrop?: boolean;
  style?: React.CSSProperties;
};

const COLS = 34;
const ROWS = 12;

/** SVG mask (data URI) of a grid with the cells whose threshold < p removed. */
const dissolveMask = (p: number, seed: number) => {
  let rects = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Cells go roughly right-to-left (RTL reading order) with randomness.
      const th = 0.55 * hash(r * 91 + c * 7 + seed) + 0.45 * (1 - c / COLS);
      if (th >= p) rects += `<rect x='${c}' y='${r}' width='1.04' height='1.04'/>`;
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${COLS} ${ROWS}' preserveAspectRatio='none'><g fill='white'>${rects}</g></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

export const glowShadow = (color: string, color2: string, k = 1, scale = 1) =>
  [
    `0 0 ${2 * scale}px rgba(255,255,255,${0.9 * k})`,
    `0 0 ${8 * scale}px ${color}`,
    `0 0 ${20 * scale}px ${color}`,
    `0 0 ${44 * scale}px ${color2}`,
    `0 0 ${90 * scale}px ${color2}`,
  ].join(', ');

export const NeonText: React.FC<Props> = ({
  t,
  text,
  at,
  out,
  outDur = 0.45,
  size,
  color = C.cyan,
  color2,
  font = FONT_AR,
  weight = 900,
  x,
  y,
  w,
  h,
  dir = 'rtl',
  seed = 3,
  letterSpacing = 0,
  glitchDur = 0.3,
  boost = 1,
  backdrop = true,
  style,
}) => {
  if (t < at) return null;
  const outP = out === undefined ? 0 : prog(t, out, out + outDur);
  if (outP >= 1) return null;
  const halo = color2 ?? color;
  const boxH = h ?? size * 1.7;

  const lit = powerOn(t, at, 0.42, seed) * humFlicker(t, seed) * boost;
  const g = t - at;
  const glitching = g < glitchDur;
  const gk = glitching ? 1 - g / glitchDur : 0;
  // Enter: slight scale settle with overshoot.
  const enter = easeOut(prog(t, at, at + 0.35));
  const sc = 1.18 - 0.18 * enter + (enter > 0.98 ? 0 : 0.03 * Math.sin(enter * Math.PI));

  const textStyle: React.CSSProperties = {
    fontFamily: font,
    fontWeight: weight,
    fontSize: size,
    lineHeight: 1.1,
    letterSpacing,
    whiteSpace: 'nowrap',
    direction: dir,
    color: `color-mix(in srgb, ${color} 35%, white)`,
    textShadow: glowShadow(color, halo, Math.min(1, lit), size / 90),
  };

  const stepSeed = Math.floor(t * 30);
  const slices = glitching ? 5 : 1;
  const layers: React.ReactNode[] = [];
  for (let i = 0; i < slices; i++) {
    const top = (i / slices) * 100;
    const bottom = 100 - ((i + 1) / slices) * 100;
    const dx = glitching ? (hash(stepSeed * 13 + i * 7 + seed) - 0.5) * 90 * gk : 0;
    layers.push(
      <div
        key={i}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          clipPath: glitching ? `inset(${top}% 0 ${bottom}% 0)` : undefined,
          transform: `translateX(${dx}px)`,
        }}
      >
        <span style={textStyle}>{text}</span>
      </div>,
    );
  }
  // RGB split ghosts while glitching.
  if (glitching) {
    const off = 16 * gk + 4;
    [
      [C.cyan, -off],
      [C.magenta, off],
    ].forEach(([col, dx], i) =>
      layers.unshift(
        <div
          key={`ghost${i}`}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateX(${dx}px)`,
            opacity: 0.7 * gk,
            mixBlendMode: 'screen',
          }}
        >
          <span style={{...textStyle, color: col as string, textShadow: 'none'}}>{text}</span>
        </div>,
      ),
    );
  }

  // Pixel dissolve particles: squares that just left the mask drift up and fade.
  const pixels: React.ReactNode[] = [];
  if (outP > 0) {
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const th = 0.55 * hash(r * 91 + c * 7 + seed) + 0.45 * (1 - c / COLS);
        const since = outP - th;
        if (since <= 0 || since > 0.35 || hash(r * 13 + c * 3 + seed) > 0.45) continue;
        const k = since / 0.35;
        const cw = w / COLS;
        const ch = boxH / ROWS;
        pixels.push(
          <div
            key={`${r}-${c}`}
            style={{
              position: 'absolute',
              left: c * cw + (hash(c + r * 5) - 0.5) * 40 * k,
              top: r * ch - 90 * k * (0.5 + hash(c * 3 + r)),
              width: cw * 0.8,
              height: cw * 0.8,
              background: hash(r + c * 17) > 0.5 ? color : halo,
              boxShadow: `0 0 10px ${color}`,
              opacity: (1 - k) * 0.9,
            }}
          />,
        );
      }
    }
  }

  // Steady once lit (glow carries the hum); only the power-on stutter changes the fill.
  const opacity = t - at > 0.42 ? 1 : Math.max(0.04, Math.min(1, lit));
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - boxH / 2,
        width: w,
        height: boxH,
        transform: `scale(${sc})`,
        ...style,
      }}
    >
      {backdrop && (
        <div
          style={{
            position: 'absolute',
            inset: '-10% -8%',
            background: 'radial-gradient(closest-side, rgba(2,3,12,0.78), rgba(2,3,12,0))',
            opacity: Math.min(1, (t - at) / 0.25) * (1 - outP),
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity,
          WebkitMaskImage: outP > 0 ? dissolveMask(outP, seed) : undefined,
          WebkitMaskSize: '100% 100%',
          maskImage: outP > 0 ? dissolveMask(outP, seed) : undefined,
          maskSize: '100% 100%',
        }}
      >
        {layers}
      </div>
      {pixels}
    </div>
  );
};

/** Small helper for fading a block in/out without the full neon treatment. */
export const fadeIn = (t: number, at: number, dur = 0.3) => easeOut(prog(t, at, at + dur));
