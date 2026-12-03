import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {PaperStage} from '../components/Stage';
import {FadeRise, Ltr, boxStyle} from '../components/Text';
import {COLORS, FONT} from '../theme';
import {getScene} from '../data';
import {SceneShell} from './SceneShell';

const LOGO = 400;
const LOGO_Y = 640; // centre, frame coords

/** The Miran Gold logo rising out of the gold stack (it sits between the mid layer and the stack). */
const RisingLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rise = spring({frame: frame - 0.35 * fps, fps, config: {damping: 200, mass: 1.4}, durationInFrames: 2.2 * fps});
  const y = interpolate(rise, [0, 1], [560, 0]);
  const opacity = interpolate(rise, [0, 0.35], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 540 - LOGO / 2, top: LOGO_Y - LOGO / 2, width: LOGO, height: LOGO, transform: `translateY(${y}px)`, opacity}}>
      <div style={{position: 'absolute', inset: -90, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,150,0.6) 0%, rgba(255,226,150,0) 68%)'}} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          overflow: 'hidden',
          boxShadow: `0 22px 36px rgba(42,14,8,0.5), 0 0 0 10px ${COLORS.cream}, 0 0 0 16px ${COLORS.goldDeep}`,
        }}
      >
        <Img src={staticFile('logo.png')} style={{width: '100%', height: '100%'}} />
      </div>
    </div>
  );
};

/** 5. CTA. "Miran Gold" stays in English. */
export const CtaScene: React.FC = () => {
  const scene = getScene('cta');
  return (
    <SceneShell
      scene={scene}
      overlay={
        <div style={{position: 'absolute', top: LOGO_Y + LOGO / 2 + 44, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
          <FadeRise
            at={1.5 * 30}
            style={{
              ...boxStyle,
              padding: '0 40px 10px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 88,
              letterSpacing: 2,
              color: COLORS.gold,
              textShadow: '0 4px 0 rgba(120,60,10,0.55)',
            }}
          >
            <Ltr>Miran Gold</Ltr>
          </FadeRise>
        </div>
      }
    >
      <PaperStage scene="cta" focus={{x: 540, y: 900}} pan={{x: 26, y: -10}} between={{mid: <RisingLogo />}} />
    </SceneShell>
  );
};
