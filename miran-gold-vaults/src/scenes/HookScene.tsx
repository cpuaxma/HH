import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {PaperStage} from '../components/Stage';
import {FadeRise, boxStyle} from '../components/Text';
import {COLORS, EASE} from '../theme';
import {FPS, getScene, localFrame, wordStart} from '../data';
import {SceneShell} from './SceneShell';

const DOLLY = 960; // canvas px: from the skyline down to the vault (layers are 1080x2880)

/** 1. Hook: Manhattan street cut open like a cake; the camera dollies down through the strata to a glowing vault. */
export const HookScene: React.FC = () => {
  const scene = getScene('hook');
  const frame = useCurrentFrame();
  // dolly starts as "تحت شوارع نيويورك" is spoken and lands as the last sentence plays
  const d0 = localFrame(scene, wordStart(scene, 'تقع')) - 0.2 * FPS;
  const d1 = localFrame(scene, wordStart(scene, 'والبنك')) + 1.6 * FPS;
  const dolly = interpolate(frame, [d0, d1], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const dollyY = dolly * DOLLY;
  const glow = interpolate(frame, [d1 - 0.6 * FPS, d1 + 0.8 * FPS], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <SceneShell
      scene={scene}
      overlay={
        // the title is pinned to the sky, so it scrolls away with the dolly
        <AbsoluteFill style={{transform: `translateY(${-dollyY * 0.9}px)`}}>
          <div style={{position: 'absolute', top: 210, left: 70, right: 70, display: 'flex', justifyContent: 'center'}}>
            <FadeRise at={4} style={{...boxStyle, padding: '18px 34px 24px', textAlign: 'center', fontSize: 66, fontWeight: 800, lineHeight: 1.35}}>
              <FadeRise at={8}>أغرب الأماكن التي</FadeRise>
              <FadeRise at={12}>
                تخفي فيها الدول <span style={{color: COLORS.gold}}>ذهبها</span>
              </FadeRise>
            </FadeRise>
          </div>
        </AbsoluteFill>
      }
    >
      <PaperStage
        scene="hook"
        canvasHeight={2880}
        pan={{x: -30, y: -10}}
        focus={{x: 540, y: 1000}}
        dollyY={dollyY}
        dollyFactor={{sky: 0.9, far: 0.95, mid: 1, hero: 1, fg: 1.06}}
        attach={{
          hero: (
            <div
              style={{
                position: 'absolute',
                left: 540 - 420,
                top: 2100 - 420,
                width: 840,
                height: 840,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255,226,150,0.55) 0%, rgba(242,178,74,0.25) 40%, rgba(242,178,74,0) 70%)',
                opacity: glow,
                mixBlendMode: 'screen',
              }}
            />
          ),
        }}
      />
    </SceneShell>
  );
};
