import React from 'react';
import {BACKGROUND, COLORS, LAYOUT} from '../config';
import {hexA} from './Background';

// Rounded hero card: #1A1A1A fill, 1px warm-grey border, soft shadow.
export const Card: React.FC<{
  scale: number;
  opacity: number;
  children?: React.ReactNode;
  rect?: {x: number; y: number; w: number; h: number};
}> = ({scale, opacity, children, rect = LAYOUT.card}) => (
  <div
    data-qa="card"
    data-qa-block=""
    style={{
      position: 'absolute',
      left: rect.x,
      top: rect.y,
      width: rect.w,
      height: rect.h,
      borderRadius: LAYOUT.card.radius,
      backgroundColor: COLORS.cardFill,
      border: `1px solid ${hexA(COLORS.grey, BACKGROUND.lineOpacity)}`,
      boxShadow: `0 40px 90px rgba(0,0,0,0.55), 0 8px 24px rgba(0,0,0,0.35), inset 0 1px 0 ${hexA(COLORS.cream, 0.04)}`,
      transform: `scale(${scale})`,
      opacity,
      overflow: 'hidden',
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
);
