import React from 'react';
import {C, S, FONT} from '../theme';

/** Inline outlined text (cream fill, thin gold outline), for use inside cards. */
export const InkText: React.FC<{text: string; size: number; fill?: string; stroke?: string; dir?: 'rtl' | 'ltr'}> = ({
  text,
  size,
  fill = C.cream,
  stroke = C.gold,
  dir = 'rtl',
}) => {
  const base: React.CSSProperties = {fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.2, whiteSpace: 'nowrap', direction: dir};
  return (
    <div style={{position: 'relative', ...base}}>
      <span style={{visibility: 'hidden'}}>{text}</span>
      <span style={{position: 'absolute', left: 0, top: 0, color: stroke, WebkitTextStroke: `${size * 0.13}px ${stroke}`}}>{text}</span>
      <span style={{position: 'absolute', left: 0, top: 0, color: fill}}>{text}</span>
    </div>
  );
};

/** Indigo paper card with a gold-foil edge holding an icon and a short label. */
export const Tag: React.FC<{icon: React.ReactNode; text: string; size?: number}> = ({icon, text, size = 64}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 2,
      padding: '18px 30px 10px',
      borderRadius: 30,
      background: `linear-gradient(180deg, ${S.indigoLight} 0%, ${S.indigoDark} 100%)`,
      border: `4px solid ${C.gold}`,
      boxShadow: `0 10px 0 rgba(8,8,30,0.35), 0 14px 26px rgba(8,8,30,0.45), inset 0 0 0 2px ${S.goldPale}44`,
      transform: 'translate(-50%, -50%)',
      position: 'absolute',
    }}
  >
    <svg width={90} height={80} viewBox="-45 -40 90 80" style={{overflow: 'visible'}}>
      {icon}
    </svg>
    <InkText text={text} size={size} />
  </div>
);
