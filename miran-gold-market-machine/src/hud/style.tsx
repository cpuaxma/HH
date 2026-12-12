import type {CSSProperties} from 'react';
import {FONTS, PALETTE} from '../design/palette';

/** Pixel/arcade text (English labels and digits only). */
export const pixel = (size: number, color: string = PALETTE.white): CSSProperties => ({
  fontFamily: FONTS.pixel,
  fontSize: size,
  lineHeight: 1,
  color,
  letterSpacing: 0,
  whiteSpace: 'nowrap',
  direction: 'ltr',
});

/** Hard retro drop shadow + dark outline used by every HUD box. */
export const hardBox = (border: string, bg: string, shadow = 6): CSSProperties => ({
  background: bg,
  border: `4px solid ${border}`,
  boxShadow: `${shadow}px ${shadow}px 0 rgba(0,0,0,0.55)`,
  imageRendering: 'pixelated',
});

/** Chunky pixel arrow (▲ / ▼) drawn as SVG rects so it stays crisp. */
export const PixelArrow: React.FC<{dir: 'up' | 'down'; size: number; color: string}> = ({dir, size, color}) => {
  const rows = [
    [3, 1],
    [2, 3],
    [1, 5],
    [0, 7],
    [3, 1],
    [3, 1],
  ];
  const u = size / 7;
  return (
    <svg width={size} height={u * rows.length} style={{display: 'block', transform: dir === 'down' ? 'scaleY(-1)' : undefined}}>
      {rows.map(([x, w], y) => (
        <rect key={y} x={x * u} y={y * u} width={w * u} height={u + 0.5} fill={color} />
      ))}
    </svg>
  );
};
