import React from 'react';
import {Img} from 'remotion';
import {C, FONT} from '../theme';
import {rand} from '../lib/anim';

/**
 * Shared SVG filters that give every cutout piece its paper look:
 * rough displaced edges, a fibre texture and a soft drop shadow.
 * Rendered once at the root; referenced with filter="url(#paper)" etc.
 */
const paperFilter = (id: string, shadow: {dy: number; blur: number; alpha: number} | null, roughness = 4.5) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="150%" colorInterpolationFilters="sRGB" key={id}>
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale={roughness} xChannelSelector="R" yChannelSelector="G" result="rough" />
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" result="fiber" />
    <feColorMatrix
      in="fiber"
      type="matrix"
      values="0.32 0 0 0 0.74  0.32 0 0 0 0.73  0.32 0 0 0 0.71  0 0 0 0 1"
      result="fiberGray"
    />
    <feBlend in="rough" in2="fiberGray" mode="multiply" result="texAll" />
    <feComposite in="texAll" in2="rough" operator="in" result="tex" />
    {shadow ? (
      <>
        <feGaussianBlur in="rough" stdDeviation={shadow.blur} result="blur" />
        <feOffset in="blur" dx={shadow.dy * 0.3} dy={shadow.dy} result="off" />
        <feColorMatrix in="off" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${shadow.alpha} 0`} result="shadow" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="tex" />
        </feMerge>
      </>
    ) : null}
  </filter>
);

export const PaperDefs: React.FC = () => (
  <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
    <defs>
      {paperFilter('paper', {dy: 6, blur: 5, alpha: 0.55})}
      {paperFilter('paperSm', {dy: 3, blur: 2.5, alpha: 0.5}, 3)}
      {paperFilter('paperLg', {dy: 12, blur: 10, alpha: 0.6}, 5)}
      {paperFilter('paperFlat', null, 3.5)}
    </defs>
  </svg>
);

const noiseUri = (w: number, h: number, freq: number, octaves: number, seed: number) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  );

export const GRAIN_URI = noiseUri(1080, 1920, 0.9, 2, 3);
export const BOARD_URI = noiseUri(1080, 1920, 0.012, 4, 8);

/** Static paper grain over the whole frame (does not move: no jitter). */
export const GrainOverlay: React.FC = () => (
  <>
    <Img
      src={GRAIN_URI}
      style={{position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.1, mixBlendMode: 'overlay', pointerEvents: 'none'}}
    />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)',
        pointerEvents: 'none',
      }}
    />
  </>
);

/** Jagged "torn" polyline along the top edge of a band. */
export const tornBand = (y: number, seed: number, amp = 14, step = 36, w = 1080, bottom = 1920) => {
  const pts: string[] = [];
  for (let x = -60, i = 0; x <= w + 60; x += step, i++) {
    const wave = Math.sin(x / 170 + seed) * amp * 1.6;
    const j = (rand(seed * 31 + i) - 0.5) * amp;
    pts.push(`${x},${(y + wave + j).toFixed(1)}`);
  }
  return `M -60 ${bottom + 40} L ${pts.join(' L ')} L ${w + 60} ${bottom + 40} Z`;
};

type CardProps = {
  x: number; // centre x (px)
  y: number; // centre y (px)
  w: number;
  h: number;
  color?: string;
  rotate?: number;
  scale?: number;
  opacity?: number;
  radius?: number;
  filter?: 'paper' | 'paperLg' | 'paperSm' | 'paperFlat';
  style?: React.CSSProperties;
  children?: React.ReactNode;
  transformOrigin?: string;
  extra?: React.ReactNode; // extra svg drawn on the card (card-local coordinates)
};

/** HTML paper card: rough-edged SVG paper behind crisp (un-displaced) text. */
export const PaperCard: React.FC<CardProps> = ({
  x,
  y,
  w,
  h,
  color = C.cream,
  rotate = 0,
  scale = 1,
  opacity = 1,
  radius = 10,
  filter = 'paperLg',
  style,
  children,
  transformOrigin = 'center',
  extra,
}) => {
  const pad = 40;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        transform: `rotate(${rotate}deg) scale(${scale})`,
        transformOrigin,
        opacity,
      }}
    >
      <svg
        width={w + pad * 2}
        height={h + pad * 2}
        style={{position: 'absolute', left: -pad, top: -pad, overflow: 'visible'}}
      >
        <g filter={`url(#${filter})`}>
          <rect x={pad} y={pad} width={w} height={h} rx={radius} fill={color} />
        </g>
        {extra ? <g transform={`translate(${pad},${pad})`}>{extra}</g> : null}
      </svg>
      <div
        dir="rtl"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT,
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Absolutely positioned Arabic text, centred on (x, y). */
export const ArText: React.FC<{
  x: number;
  y: number;
  size: number;
  color?: string;
  weight?: number;
  width?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({x, y, size, color = C.cream, weight = 800, width = 900, style, children}) => (
  <div
    dir="rtl"
    style={{
      position: 'absolute',
      left: x - width / 2,
      top: y - size,
      width,
      height: size * 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      fontFamily: FONT,
      fontWeight: weight,
      fontSize: size,
      lineHeight: 1.25,
      color,
      ...style,
    }}
  >
    {children}
  </div>
);
