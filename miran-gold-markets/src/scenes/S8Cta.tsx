/**
 * 8) CTA — the caution scene collapses into a clean dark gradient with a slow gold light
 * sweep. The Miran Gold logo (public/logo.png) spins in on a gold coin; if the file is
 * missing, "Miran Gold" is set large in elegant English type instead.
 */
import React from 'react';
import {Sequence, useCurrentFrame} from 'remotion';
import {Backdrop, Lights, V3, useStageCamera, withTransition} from '../three/core';
import {LogoDisc} from '../three/objects/props';
import {Glow, Particles, Sparkle} from '../three/fx';
import {FONTS, PALETTES, STAGE_Y} from '../design/theme';
import {EASE, bob, ease, sp} from '../design/motion';
import {scene, sceneTransition, sec} from '../timeline';

export const S8Cta: React.FC<{hasLogo: boolean}> = ({hasLogo}) => {
  const f = useCurrentFrame();
  const S = scene('cta');
  const B = S.beatFrames;
  const P = PALETTES.cta;
  const t = sceneTransition('cta', f);

  const logoIn = sp(f, B.logo, 'pop', sec(1.4));
  const spin = ease(f, [B.logo, B.logo + sec(1.3)], [-Math.PI * 1.5, 0], EASE.out);
  const sweepBg = ease(f, [B.sweep - 10, B.sweep + sec(2.4)], [-0.4, 2.0], EASE.inOut);
  const sweepDisc = ease(f, [B.sweep, B.sweep + sec(0.9)], [-0.3, 2.3], EASE.inOut);

  const base = {pos: [0, 0.2, ease(f, [0, S.durationInFrames], [15.4, 14.6], EASE.soft)] as V3, target: [0, 0.1, 0] as V3, fov: 30};
  useStageCamera(withTransition(base, [0, 0.1, 0], t));

  return (
    <>
      <Backdrop palette={P} glow={0.18 + logoIn * 0.14} rays={0.05 + logoIn * 0.06} sweep={sweepBg} raySpin={f * 0.001} />
      <Lights palette={P} env={1.0} rim={5} />
      <Particles kind="bokeh" color="#ffd98a" count={20} seed={81} center={[0, 0.5, -10]} area={[18, 22, 4]} opacity={0.28} />
      <Particles kind="motes" color="#ffe3a0" count={70} seed={82} center={[0, 0, -1]} area={[6, 8, 4]} opacity={0.45} speed={0.25} />
      {hasLogo && (
        <>
          <Glow position={[0, 0.15, -0.8]} size={4.4} color="#e9b44c" opacity={logoIn * 0.4} />
          <LogoDisc position={[0, 0.15 + bob(f, 0, 0.04), 0]} rotation={[0.05, spin, 0]} scale={0.95 * logoIn} sweep={sweepDisc} />
          <Sparkle position={[0.85, 0.95, 0.8]} at={B.logo + sec(0.9)} size={1.4} life={22} color="#fff3d1" />
          <Sparkle position={[-0.9, -0.6, 0.8]} at={B.sweep + 14} size={0.9} life={20} color="#fff3d1" />
        </>
      )}
      {!hasLogo && <Glow position={[0, 0, -0.8]} size={5} color="#e9b44c" opacity={0.4 * ease(f, [B.logo, B.logo + 20])} />}
    </>
  );
};

/** HTML layer for the English wordmark (crisp type, gold gradient with a moving sheen). */
const Wordmark: React.FC<{hasLogo: boolean}> = ({hasLogo}) => {
  const f = useCurrentFrame();
  const B = scene('cta').beatFrames;
  const at = hasLogo ? B.wordmark : B.logo;
  const p = ease(f, [at, at + sec(0.9)], [0, 1], EASE.out);
  const sheen = ease(f, [B.sweep + 6, B.sweep + sec(1.4)], [-30, 130], EASE.inOut);
  const size = hasLogo ? 92 : 150;
  const top = hasLogo ? 1920 * STAGE_Y + 335 : 1920 * STAGE_Y - size * 0.7;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: p}}>
      <div
        dir="ltr"
        style={{
          fontFamily: FONTS.wordmark,
          fontWeight: 600,
          fontSize: size,
          letterSpacing: `${0.02 + (1 - p) * 0.25}em`,
          lineHeight: 1,
          transform: `translateY(${(1 - p) * 26}px)`,
          backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) ${sheen - 12}%, rgba(255,255,255,0.95) ${sheen}%, rgba(255,255,255,0) ${sheen + 12}%), linear-gradient(180deg, #fff1c9 0%, #f3c969 45%, #c9932e 100%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          filter: `drop-shadow(0 4px 18px rgba(0,0,0,0.6))${p < 1 ? ` blur(${(1 - p) * 10}px)` : ''}`,
          paddingBottom: 12,
        }}
      >
        Miran Gold
      </div>
    </div>
  );
};

export const CtaOverlay: React.FC<{hasLogo: boolean}> = ({hasLogo}) => {
  const s = scene('cta');
  return (
    <Sequence from={s.from} durationInFrames={s.durationInFrames} name="cta-wordmark">
      <Wordmark hasLogo={hasLogo} />
    </Sequence>
  );
};
