import React from 'react';

/**
 * Directional (horizontal) motion-blur filters, referenced as url(#mb-N) where N = 1..20 (stdDeviation 2N px on X).
 * Cheap alternative to multi-sample camera blur; used on whip-pans and fast slides.
 */
export const MotionBlurDefs: React.FC = () => (
  <svg width="0" height="0" style={{position: 'absolute'}}>
    <defs>
      {Array.from({length: 20}).map((_, i) => (
        <filter key={i} id={`mb-${i + 1}`} x="-30%" y="-10%" width="160%" height="120%">
          <feGaussianBlur stdDeviation={`${(i + 1) * 2} 0`} />
        </filter>
      ))}
    </defs>
  </svg>
);

/** Horizontal speed (px/frame) of a positional track, for blur amount. */
export const speedX = (fn: (f: number) => number, f: number) => Math.abs(fn(f) - fn(f - 1));
