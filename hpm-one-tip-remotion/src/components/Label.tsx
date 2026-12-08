import React from 'react';
import {COLORS, FONT} from '../config';

// Montserrat SemiBold, uppercase, 0.15em tracking.
export const Label: React.FC<{children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties; qa?: string}> = ({
  children,
  size = 22,
  color = COLORS.peach,
  style,
  qa,
}) => (
  <span
    data-qa={qa}
    style={{
      fontFamily: FONT.family,
      fontWeight: FONT.label,
      fontSize: size,
      letterSpacing: FONT.labelTracking,
      textTransform: 'uppercase',
      color,
      whiteSpace: 'nowrap',
      lineHeight: 1,
      // trailing tracking would push the visual centre left; trim it
      marginRight: `-${FONT.labelTracking}`,
      ...style,
    }}
  >
    {children}
  </span>
);
