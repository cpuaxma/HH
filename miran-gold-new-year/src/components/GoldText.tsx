import React from 'react';
import {C} from '../theme';

export const GOLD_GRAD = `linear-gradient(180deg, #FFF3C4 0%, ${C.goldLight} 28%, ${C.gold} 55%, #A9841F 82%, #E7C766 100%)`;

/** Gold text with stacked paper layers behind it. */
export const PaperGoldText: React.FC<{
  children: React.ReactNode;
  size: number;
  font: string;
  weight?: number;
  depth?: number;
  dir?: 'rtl' | 'ltr';
  style?: React.CSSProperties;
}> = ({children, size, font, weight = 900, depth = 3, dir = 'ltr', style}) => {
  const base: React.CSSProperties = {
    fontFamily: font,
    fontWeight: weight,
    fontSize: size,
    lineHeight: 1.15,
    whiteSpace: 'nowrap',
    textAlign: 'center',
  };
  const layers = [C.goldDark, '#94741D', C.goldDeep].slice(0, depth);
  return (
    <div dir={dir} style={{position: 'relative', ...style}}>
      {layers.map((col, i) => (
        <div
          key={i}
          aria-hidden
          style={{
            ...base,
            position: 'absolute',
            inset: 0,
            color: col,
            transform: `translateY(${(layers.length - i) * size * 0.022}px)`,
            filter: i === 0 ? `drop-shadow(0 ${size * 0.06}px ${size * 0.06}px rgba(0,0,0,0.45))` : undefined,
          }}
        >
          {children}
        </div>
      ))}
      <div
        style={{
          ...base,
          position: 'relative',
          backgroundImage: GOLD_GRAD,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        {children}
      </div>
    </div>
  );
};
