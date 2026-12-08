import React from 'react';
import {Easing} from 'remotion';
import {COLORS, FONT} from '../../config';
import {prog} from '../../lib/anim';
import {hexA} from '../Background';
import {Label} from '../Label';

// A slow, generic logo-intro video: a mark fading in, a creeping progress
// bar. Dims once the stamp lands.
export const LogoIntroScreen: React.FC<{local: number; w: number; h: number; logoText: string; stampAt: number}> = ({local, w, h, logoText, stampAt}) => {
  const reveal = prog(local, 4, 110, Easing.inOut(Easing.quad));
  const dim = prog(local, stampAt, 6);
  const played = 0.02 + 0.1 * prog(local, 0, 120, Easing.linear);
  return (
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 45%, #232323, #0c0c0c 70%)'}}>
      <div style={{position: 'absolute', left: 0, top: h * 0.4 - 80, width: w, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, opacity: reveal * 0.9, transform: `scale(${0.9 + 0.1 * reveal})`}}>
        <div style={{width: 112, height: 112, borderRadius: 56, border: `4px solid ${hexA(COLORS.cream, 0.6)}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{width: 44, height: 44, transform: 'rotate(45deg)', background: hexA(COLORS.cream, 0.5), borderRadius: 6}} />
        </div>
        <Label size={18} color={hexA(COLORS.cream, 0.7)}>
          {logoText}
        </Label>
      </div>
      <div style={{position: 'absolute', left: 20, right: 20, bottom: 40}}>
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontFamily: FONT.family, fontWeight: FONT.label, fontSize: 14, color: hexA(COLORS.cream, 0.55)}}>
          <span>0:0{Math.min(2, Math.floor(local / 30) + 1)}</span>
          <span>0:15</span>
        </div>
        <div style={{height: 6, borderRadius: 3, background: hexA(COLORS.cream, 0.18)}}>
          <div style={{width: `${played * 100}%`, height: '100%', borderRadius: 3, background: hexA(COLORS.cream, 0.7)}} />
        </div>
      </div>
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 0.5 * dim}} />
    </div>
  );
};
