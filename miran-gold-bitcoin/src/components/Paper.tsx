import React from 'react';
import {Img, staticFile} from 'remotion';

/** Paper grain over everything (multiply), so every layer reads as printed paper. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.55}) => (
  <Img
    src={staticFile('tex/paper.png')}
    style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'multiply', opacity, pointerEvents: 'none'}}
  />
);

/** A watercolor bloom tinted with one palette colour (the PNG is used as a mask). */
export const Wash: React.FC<{
  x: number;
  y: number;
  w: number;
  h?: number;
  color: string;
  opacity?: number;
  n?: number;
  rotate?: number;
  blend?: React.CSSProperties['mixBlendMode'];
}> = ({x, y, w, h, color, opacity = 0.5, n = 0, rotate = 0, blend}) => {
  const url = `url(${staticFile(`tex/wash-${n % 4}.png`)})`;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - (h ?? w) / 2,
        width: w,
        height: h ?? w,
        backgroundColor: color,
        opacity,
        transform: `rotate(${rotate}deg)`,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        mixBlendMode: blend,
      }}
    />
  );
};
