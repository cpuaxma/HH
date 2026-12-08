import React from 'react';
import {COLORS, LAYOUT} from '../config';
import {hexA} from './Background';

export const PHONE_SCREEN = {
  w: LAYOUT.phone.w - LAYOUT.phone.bezel * 2,
  h: LAYOUT.phone.h - LAYOUT.phone.bezel * 2,
};

// Minimal phone: dark bezel, warm-grey edge, rounded clipped screen and a
// pill camera cut-out. `overlay` renders above the screen, unclipped.
export const PhoneMock: React.FC<{
  cx: number;
  cy: number;
  scale?: number;
  opacity?: number;
  screen: React.ReactNode;
  overlay?: React.ReactNode;
}> = ({cx, cy, scale = 1, opacity = 1, screen, overlay}) => {
  const {w, h, radius, bezel} = LAYOUT.phone;
  return (
    <div
      data-qa="phone"
      data-qa-in="card"
      style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `scale(${scale})`, opacity}}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          background: '#0A0A0A',
          border: `2px solid ${hexA(COLORS.grey, 0.2)}`,
          boxShadow: `0 30px 60px rgba(0,0,0,0.6), inset 0 0 0 2px ${hexA(COLORS.cream, 0.04)}`,
          boxSizing: 'border-box',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: bezel,
          top: bezel,
          width: PHONE_SCREEN.w,
          height: PHONE_SCREEN.h,
          borderRadius: radius - bezel,
          overflow: 'hidden',
          background: COLORS.screen,
          isolation: 'isolate',
        }}
      >
        {screen}
        <div style={{position: 'absolute', left: '50%', top: 12, width: 92, height: 26, marginLeft: -46, borderRadius: 13, background: '#050505'}} />
      </div>
      {overlay}
    </div>
  );
};

// Peach check badge pinned to the phone's top-right corner.
export const CheckBadge: React.FC<{pop: number}> = ({pop}) =>
  pop <= 0 ? null : (
    <div
      data-qa="badge"
      data-qa-in="card"
      style={{
        position: 'absolute',
        right: -30,
        top: -30,
        width: 88,
        height: 88,
        borderRadius: 44,
        background: COLORS.peach,
        boxShadow: `0 10px 30px rgba(0,0,0,0.45), 0 0 0 6px ${COLORS.cardFill}`,
        transform: `scale(${pop})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg width={48} height={48} viewBox="0 0 48 48">
        <path d="M11 25 L20 34 L37 15" fill="none" stroke={COLORS.charcoal} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
