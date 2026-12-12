// 8 · 52–57 s. Clean dark gradient, gold light sweep, logo (public/logo.png if present) and the
// "Miran Gold" wordmark in elegant English type.
import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {logoPng} from '../assets';
import {Particles, Spot} from '../components/Env';
import {SERIF} from '../fonts';
import {EASE, EASE_OUT, spr, tw, wave} from '../motion';
import {C} from '../theme';
import {ev, scene} from '../timeline';

export const Cta: React.FC<{t: number}> = ({t}) => {
  const s = scene('cta');
  const reveal = ev('logo');
  const logo = logoPng();
  const k = spr(t, reveal - 0.15, {damping: 18, stiffness: 80});
  const sweep = tw(t, reveal - 0.1, reveal + 1.3, -0.4, 1.4, EASE);
  const sweep2 = tw(t, reveal + 2.6, reveal + 3.8, -0.4, 1.4, EASE);
  const word = tw(t, reveal + 0.35, reveal + 1.2, 0, 1, EASE_OUT);
  const pulse = 0.5 + 0.5 * wave(t, 2.4);
  const zoom = tw(t, s.start, s.end, 1.0, 1.05, EASE);
  const logoY = logo ? 640 : 760;

  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #050403 0%, #0f0b05 45%, #050403 100%)', transform: `scale(${zoom})`}}>
      <Spot x={540} y={logoY + 60} w={1300} h={1100} color={`rgba(217,178,90,${0.14 + 0.1 * pulse})`} />
      <Particles t={t} seed="cta-spark" count={30} kind="spark" area={{x: 120, y: 200, w: 840, h: 1100}} intensity={0.55} />
      {logo ? (
        <div
          style={{
            position: 'absolute',
            left: 540 - 220,
            top: logoY - 220,
            width: 440,
            height: 440,
            borderRadius: '50%',
            opacity: k,
            transform: `scale(${0.82 + 0.18 * k})`,
            filter: `blur(${(1 - k) * 12}px)`,
            boxShadow: `0 0 ${50 + 40 * pulse}px rgba(217,178,90,0.45)`,
            overflow: 'hidden',
          }}
        >
          <Img src={logo} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            left: 540 - 150,
            top: logoY - 420,
            width: 300,
            height: 300,
            borderRadius: '50%',
            border: `3px solid ${C.gold}`,
            opacity: k,
            transform: `scale(${0.82 + 0.18 * k})`,
            boxShadow: `0 0 ${40 + 40 * pulse}px rgba(217,178,90,0.45), inset 0 0 40px rgba(217,178,90,0.25)`,
          }}
        />
      )}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: logo ? logoY + 260 : logoY - 50,
          textAlign: 'center',
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: logo ? 124 : 150,
          letterSpacing: 6,
          lineHeight: 1,
          backgroundImage: `linear-gradient(100deg, #8a6416 0%, #f3d68a ${30 + 40 * word}%, #fff4cf ${40 + 40 * word}%, #b8862a 100%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          opacity: word,
          transform: `translateY(${(1 - word) * 24}px)`,
          filter: `drop-shadow(0 4px 18px rgba(0,0,0,0.8)) blur(${(1 - word) * 6}px)`,
        }}
      >
        Miran Gold
      </div>
      <div
        style={{
          position: 'absolute',
          left: 540 - 220 * word,
          width: 440 * word,
          top: logo ? logoY + 410 : logoY + 130,
          height: 2,
          background: 'linear-gradient(90deg, rgba(217,178,90,0), rgba(217,178,90,0.9), rgba(217,178,90,0))',
        }}
      />
      {[sweep, sweep2].map((sw, i) =>
        sw > -0.39 && sw < 1.39 ? (
          <AbsoluteFill
            key={i}
            style={{
              background: `linear-gradient(115deg, rgba(255,231,163,0) ${sw * 100 - 14}%, rgba(255,231,163,${i ? 0.18 : 0.32}) ${sw * 100}%, rgba(255,231,163,0) ${sw * 100 + 14}%)`,
              mixBlendMode: 'screen',
            }}
          />
        ) : null,
      )}
    </AbsoluteFill>
  );
};
