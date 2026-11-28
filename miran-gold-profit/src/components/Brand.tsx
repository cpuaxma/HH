import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {TEXT} from '../content';
import {scene, TOTAL_FRAMES} from '../timeline';
import {C, EASE, SAFE, W} from '../theme';

export const LOGO = staticFile('logo.png');
const SMALL = 112;

/** Small logo at the top centre of every scene; it hands over to the big logo in the end card. */
export const TopLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const end = scene('end').from;
  const opacity = interpolate(frame, [8, 30, end, end + 12], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
  const scale = interpolate(frame, [8, 34], [0.9, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  return (
    <div
      style={{
        position: 'absolute',
        top: SAFE.top + 18,
        left: (W - SMALL) / 2,
        width: SMALL,
        height: SMALL,
        opacity,
        transform: `scale(${scale})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -40,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(212,175,55,0) 65%)',
        }}
      />
      {/* The supplied logo file, unaltered. */}
      <Img src={LOGO} style={{position: 'absolute', inset: 0, width: SMALL, height: SMALL}} />
    </div>
  );
};

/** Disclaimer, always visible in the last two scenes. */
export const Footer: React.FC = () => {
  const frame = useCurrentFrame();
  const start = scene('takeaway').from;
  const opacity = interpolate(frame, [start, start + 14, TOTAL_FRAMES - 1], [0, 1, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      dir="rtl"
      style={{
        position: 'absolute',
        left: SAFE.side,
        right: SAFE.side,
        bottom: SAFE.bottom + 24,
        textAlign: 'center',
        fontSize: 30,
        fontWeight: 600,
        lineHeight: 1.55,
        color: 'rgba(255,255,255,0.62)',
        opacity,
      }}
    >
      <div style={{width: 120, height: 2, margin: '0 auto 16px', background: C.cardBorder}} />
      {TEXT.disclaimer.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  );
};
