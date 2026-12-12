import React from 'react';
import {COUNTER, usd} from '../data';
import {clamp, ease, easeOut, LEAD} from '../glass/palette';
import {FONT} from './Banner';

/** The value, the mode ('more' adds +, 'about' adds ~), whether it is falling, and seconds since it landed. */
export const counterState = (T: number) => {
  let v = COUNTER[0].to, mode = COUNTER[0].mode, falling = false, since = T - COUNTER[0].t1, moving = false;
  for (let i = 1; i < COUNTER.length; i++) {
    const k = COUNTER[i];
    if (T < k.t0) break;
    if (T < k.t1) {
      const p = ease((T - k.t0) / (k.t1 - k.t0));
      falling = k.to < v;
      v = v + (k.to - v) * p;
      moving = true;
      since = -1;
      break;
    }
    v = k.to; mode = k.mode; since = T - k.t1;
  }
  return {v, mode, falling, since, moving};
};

export const Counter: React.FC<{T: number}> = ({T}) => {
  const vis = clamp((T - 0.15) / 0.3) * (1 - clamp((T - 34.85) / 0.3));
  if (vis <= 0) return null;
  const {v, mode, falling, since, moving} = counterState(T);
  const punch = since >= 0 && since < 0.35 ? 1 + 0.09 * Math.sin((since / 0.35) * Math.PI) : 1;
  const glow = since >= 0 ? clamp(1 - since / 0.6) : 0;
  const shown = moving ? Math.round(v) : v;
  const text = (!moving && mode === 'about' ? '~' : '') + usd(shown) + (!moving && mode === 'more' ? '+' : '');
  const numColor = falling
    ? 'linear-gradient(180deg, #FFD0C8 0%, #E0475A 55%, #7A0F20 100%)'
    : 'linear-gradient(180deg, #FFF6D2 0%, #F3D27A 38%, #B8862A 62%, #F6DC86 100%)';
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', opacity: vis, transform: `translateY(${(1 - easeOut(vis)) * -20}px)`}}>
      <div style={{position: 'relative', width: 640, height: 150, borderRadius: 22,
        background: 'radial-gradient(ellipse at 50% 30%, #3a2a0e 0%, #1a1308 70%)',
        border: `9px solid ${LEAD}`,
        boxShadow: `inset 0 0 0 6px #D4AF37, inset 0 0 0 10px ${LEAD}, inset 0 0 0 14px #8E6E14, 0 0 ${30 + glow * 60}px rgba(255,200,90,${0.3 + glow * 0.5})`}}>
        {[[18, 18], [622 - 36, 18], [18, 150 - 36 - 18], [622 - 36, 150 - 36 - 18]].map(([x, y], i) => (
          <div key={i} style={{position: 'absolute', left: x - 4, top: y - 4, width: 22, height: 22, transform: 'rotate(45deg)', background: '#D4AF37', border: `4px solid ${LEAD}`}} />
        ))}
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${punch})`}}>
          <div dir="ltr" style={{fontFamily: FONT, fontWeight: 900, fontSize: 96, lineHeight: 1, letterSpacing: 1,
            fontVariantNumeric: 'tabular-nums', backgroundImage: numColor, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            filter: `drop-shadow(0 3px 0 ${LEAD}) drop-shadow(0 0 ${8 + glow * 20}px rgba(255,210,110,${0.35 + glow * 0.5}))`}}>
            {text}
          </div>
        </div>
      </div>
    </div>
  );
};
