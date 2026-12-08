import React from 'react';
import {Img, staticFile} from 'remotion';
import {BRAND, COLORS, LAYOUT} from '../config';
import {Label} from './Label';

const Flame: React.FC<{size: number; color: string}> = ({size, color}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2.5c.6 3.2 4.6 5.4 4.6 10.2A4.6 4.6 0 0 1 12 17.3a4.6 4.6 0 0 1-4.6-4.6c0-2.3 1.2-3.6 2.4-4.8.2 1.6.9 2.6 2 3 0-3.2-.9-5.6.2-8.4Z"
      fill={color}
      transform="translate(0 2.4)"
    />
  </svg>
);

// Reversed logo on the left, "ONE TIP · #NN" pill on the right.
export const TopBar: React.FC<{tag: string; opacity: number; y: number}> = ({tag, opacity, y}) => {
  const {topBar, safe} = LAYOUT;
  const logoH = topBar.height;
  const pillH = topBar.pillHeight;
  return (
    <div style={{position: 'absolute', left: 0, top: topBar.y + y, width: '100%', height: logoH, opacity}}>
      <Img
        data-qa="topbar-logo"
        data-qa-block=""
        src={staticFile(BRAND.logo)}
        style={{position: 'absolute', left: safe.x0, top: 0, height: logoH, width: logoH * BRAND.logoAspect}}
      />
      <div
        data-qa="topbar-pill"
        data-qa-block=""
        style={{
          position: 'absolute',
          right: 1080 - safe.x1,
          top: (logoH - pillH) / 2,
          height: pillH,
          padding: '0 26px 0 20px',
          borderRadius: pillH / 2,
          border: `2px solid ${COLORS.peach}`,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxSizing: 'border-box',
        }}
      >
        <Flame size={26} color={COLORS.peach} />
        <Label size={topBar.pillFont}>{tag}</Label>
      </div>
    </div>
  );
};
