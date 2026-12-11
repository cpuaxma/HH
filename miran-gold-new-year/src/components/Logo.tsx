import React from 'react';
import {Img, staticFile} from 'remotion';
import {C} from '../theme';

/**
 * The supplied Miran Gold logo, shown exactly as supplied (no recolour, crop or redraw),
 * mounted on a gold papercut plaque. Set LOGO_FILE to swap the file.
 */
export const LOGO_FILE = 'logo.jpg';

export const LogoPlaque: React.FC<{cx: number; cy: number; size: number; scale?: number; opacity?: number; glow?: number; rotate?: number}> = ({
  cx,
  cy,
  size,
  scale = 1,
  opacity = 1,
  glow = 0.5,
  rotate = 0,
}) => {
  const frame = 16;
  const outer = size + frame * 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - outer / 2,
        top: cy - outer / 2,
        width: outer,
        height: outer,
        transform: `scale(${scale}) rotate(${rotate}deg)`,
        opacity,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -outer * 0.45,
          background: `radial-gradient(circle, rgba(242,217,130,${0.55 * glow}) 0%, rgba(212,175,55,${0.28 * glow}) 35%, rgba(212,175,55,0) 68%)`,
        }}
      />
      {/* stacked paper frame layers */}
      <div style={{position: 'absolute', inset: -10, borderRadius: 14, background: C.goldDeep, transform: 'translateY(10px)', boxShadow: '0 26px 40px rgba(0,0,0,0.5)'}} />
      <div
        style={{
          position: 'absolute',
          inset: -10,
          borderRadius: 14,
          background: `linear-gradient(135deg, ${C.goldLight} 0%, ${C.gold} 38%, ${C.goldDeep} 62%, ${C.goldLight} 100%)`,
        }}
      />
      <div style={{position: 'absolute', inset: frame - 4, borderRadius: 6, background: C.goldDark}} />
      <Img
        src={staticFile(LOGO_FILE)}
        style={{position: 'absolute', left: frame, top: frame, width: size, height: size, display: 'block'}}
      />
    </div>
  );
};
