import React from 'react';
import {useCurrentFrame} from 'remotion';
import {rise} from './motion';
import {COLORS, FONT} from './theme';

const box: React.CSSProperties = {
  background: COLORS.box,
  borderRadius: 28,
  boxShadow: '0 12px 26px rgba(20, 6, 2, 0.38), inset 0 0 0 2px rgba(246, 196, 83, 0.22)',
  color: COLORS.white,
  fontFamily: FONT,
  direction: 'rtl',
};

/** Gold span for key numbers. */
export const Gold: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{color: COLORS.gold}}>{children}</span>;

/** Latin run inside Arabic text ("Miran Gold", "NY Fed"). */
export const Ltr: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <bdi dir="ltr" style={{unicodeBidi: 'isolate', ...style}}>
    {children}
  </bdi>
);

/** Full-width row anchored at `top`, content centred. */
export const Row: React.FC<{top: number; children: React.ReactNode; gap?: number}> = ({top, children, gap = 22}) => (
  <div style={{position: 'absolute', top, left: 40, right: 40, display: 'flex', flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'stretch', gap}}>
    {children}
  </div>
);

/** White text on a dark rounded box; fades + rises 24px over 0.35s at `at`. */
export const Card: React.FC<{at: number; size?: number; weight?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  size = 46,
  weight = 800,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{...box, ...rise(frame, at), fontSize: size, fontWeight: weight, lineHeight: 1.45, padding: '14px 34px 18px', textAlign: 'center', ...style}}>
      {children}
    </div>
  );
};

/** Big gold number + white label. */
export const Stat: React.FC<{at: number; value: React.ReactNode; label: React.ReactNode; size?: number}> = ({at, value, label, size = 92}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{...box, ...rise(frame, at), padding: '6px 34px 16px', textAlign: 'center', minWidth: 300}}>
      <div style={{fontSize: size, fontWeight: 900, color: COLORS.gold, lineHeight: 1.25}}>{value}</div>
      <div style={{fontSize: 38, fontWeight: 700, lineHeight: 1.3}}>{label}</div>
    </div>
  );
};

/** Small source credit at the bottom of a fact scene. */
export const SourceLine: React.FC<{at: number; text: string}> = ({at, text}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', top: 1668, left: 0, right: 0, display: 'flex', justifyContent: 'center', ...rise(frame, at, 12)}}>
      <div
        dir="ltr"
        style={{
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: 0.3,
          color: COLORS.cream,
          background: 'rgba(16, 20, 38, 0.7)',
          borderRadius: 999,
          padding: '4px 22px 6px',
        }}
      >
        {text}
      </div>
    </div>
  );
};
