/** Small frosted-glass label for the English market terms (Interest Rates, FOMC, CPI…). */
import React from 'react';
import {FONTS} from '../design/theme';

export const GlassPill: React.FC<{label: string; accent: string; style?: React.CSSProperties}> = ({label, accent, style}) => (
  <div
    dir="ltr"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: '10px 28px 12px 22px',
      borderRadius: 999,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0.07))',
      border: '1.5px solid rgba(255,255,255,0.38)',
      boxShadow: `0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.45), 0 0 26px ${accent}33`,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      fontFamily: FONTS.arabic,
      fontWeight: 600,
      fontSize: 34,
      letterSpacing: 1.5,
      color: '#ffffff',
      lineHeight: 1.2,
      ...style,
    }}
  >
    <span style={{width: 12, height: 12, borderRadius: 6, background: accent, boxShadow: `0 0 12px ${accent}, 0 0 4px #fff`}} />
    {label}
  </div>
);
