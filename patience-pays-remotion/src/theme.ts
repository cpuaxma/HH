// Canvas
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 750; // 25s

// Palette: white line art + cyan UI, red only for losses, green only for gains.
export const C = {
  bg: '#000000',
  white: '#FFFFFF',
  cyan: '#7DD3FC',
  red: '#FF3B3B',
  green: '#22C55E',
};

// Instagram safe zone: nothing important in the bottom 20% or right 12% (or under the top bar).
export const SAFE = {left: 130, right: 950, top: 210, bottom: 1536};
// Content is centred on the frame; the left edge mirrors the right 12% so everything stays symmetric
export const CX = (SAFE.left + SAFE.right) / 2;

export const FONT_TITLE = "'Anton', 'Bebas Neue', sans-serif";
export const FONT_UI = "'Bebas Neue', 'Anton', sans-serif";
export const FONT_SMALL = "'Inter', sans-serif";

export const STROKE = 4.5; // line-art stroke width
export const LINE_GLOW = 'drop-shadow(0 0 5px rgba(255,255,255,0.55)) drop-shadow(0 0 14px rgba(255,255,255,0.18))';
export const TEXT_GLOW = (rgb = '255,255,255', k = 1) =>
  `0 0 ${10 * k}px rgba(${rgb},0.55), 0 0 ${28 * k}px rgba(${rgb},0.30), 0 0 ${60 * k}px rgba(${rgb},0.15)`;
export const rgbOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};
