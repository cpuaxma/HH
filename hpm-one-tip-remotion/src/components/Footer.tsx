import React from 'react';
import {BRAND, COLORS, FONT, LAYOUT} from '../config';

export const Footer: React.FC<{opacity: number}> = ({opacity}) => (
  <div style={{position: 'absolute', top: LAYOUT.footer.y, left: 0, width: '100%', display: 'flex', justifyContent: 'center', opacity}}>
    <span
      data-qa="footer"
      data-qa-block=""
      style={{
        fontFamily: FONT.family,
        fontWeight: FONT.label,
        fontSize: LAYOUT.footer.size,
        letterSpacing: '0.04em',
        color: COLORS.cream,
        opacity: LAYOUT.footer.opacity,
        textTransform: 'lowercase',
        whiteSpace: 'nowrap',
      }}
    >
      {BRAND.footer}
    </span>
  </div>
);
