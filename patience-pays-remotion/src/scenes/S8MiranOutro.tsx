import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {clamp, draw, ramp} from '../anim';
import {Depth, useShot} from '../components/Shot';
import {Slam} from '../components/Text';
import {GOLD_GRADIENT, MIRAN, MIRAN_GOLD, MIRAN_GOLD_HI, useLook} from '../look';
import {MIRAN_OUTRO} from '../timeline';
import {C, CX, rgbOf} from '../theme';

// Local beats
export const OUT = {logo: 2, ring: [4, 28], brand: 16, pitch: 26, button: 46, link: 56, disclaimer: 60, shine: [70, 100]};

const LOGO = {y: 700, size: 330};
const goldText: React.CSSProperties = {backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'};

/** Telegram-style paper plane, drawn on */
const Plane: React.FC<{p: number}> = ({p}) => (
  <svg width={44} height={44} viewBox="0 0 48 48" style={{overflow: 'visible'}}>
    <path d="M5 23 L42 8 L35 41 L23 31 L18 39 L17 28 L37 13 L14 26 Z" fill="none" stroke="#0A0E18" strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" {...draw(p)} />
  </svg>
);

// Miran Gold outro: logo + halo, wordmark, one-line pitch, Telegram button, link, disclaimer.
export const S8MiranOutro: React.FC = () => {
  const {f} = useShot();
  const look = useLook();
  const logoIn = spring({frame: f - OUT.logo, fps: 30, config: {damping: 14, stiffness: 120, mass: 0.8}});
  const logoBlur = interpolate(f - OUT.logo, [0, 10], [16, 0], clamp);
  const halo = (0.5 + 0.12 * Math.sin(f * 0.12)) * ramp(f, OUT.logo, OUT.logo + 14);
  const ringP = ramp(f, OUT.ring[0], OUT.ring[1]);
  const brand = ramp(f, OUT.brand, OUT.brand + 14);
  const button = spring({frame: f - OUT.button, fps: 30, config: {damping: 12, stiffness: 160, mass: 0.7}});
  const shine = ramp(f, OUT.shine[0], OUT.shine[1], (x) => x);
  const link = ramp(f, OUT.link, OUT.link + 12);
  const disc = ramp(f, OUT.disclaimer, OUT.disclaimer + 14);

  return (
    <AbsoluteFill>
      {/* gold bloom */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 620px 520px at ${CX}px ${LOGO.y}px, rgba(${rgbOf(MIRAN_GOLD)},${0.22 * halo}) 0%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <Depth z={1.2}>
        <div
          style={{
            position: 'absolute',
            left: CX - LOGO.size / 2,
            top: LOGO.y - LOGO.size / 2,
            width: LOGO.size,
            height: LOGO.size,
            opacity: Math.min(1, logoIn * 1.4),
            transform: `scale(${0.6 + 0.4 * logoIn})`,
            filter: logoBlur > 0.2 ? `blur(${logoBlur}px)` : undefined,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: -80,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(${rgbOf(MIRAN_GOLD)},${0.35 * halo}) 0%, rgba(0,0,0,0) 68%)`,
            }}
          />
          <Img src={staticFile('miran-logo.png')} style={{position: 'absolute', inset: 0, width: LOGO.size, height: LOGO.size, borderRadius: '50%'}} />
          <svg width={LOGO.size + 60} height={LOGO.size + 60} style={{position: 'absolute', left: -30, top: -30, overflow: 'visible', filter: `drop-shadow(0 0 10px ${MIRAN_GOLD})`}}>
            <circle
              cx={LOGO.size / 2 + 30}
              cy={LOGO.size / 2 + 30}
              r={LOGO.size / 2 + 20}
              fill="none"
              stroke={MIRAN_GOLD_HI}
              strokeWidth={3}
              strokeLinecap="round"
              transform={`rotate(-90 ${LOGO.size / 2 + 30} ${LOGO.size / 2 + 30})`}
              opacity={ringP > 0.001 ? 0.9 : 0}
              {...draw(ringP)}
            />
          </svg>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: LOGO.y + LOGO.size / 2 + 48,
            textAlign: 'center',
            fontFamily: "'Anton'",
            fontSize: 58,
            letterSpacing: '0.26em',
            textIndent: '0.26em',
            opacity: brand,
            transform: `translateY(${(1 - brand) * 24}px)`,
            filter: brand < 1 ? `blur(${(1 - brand) * 8}px)` : undefined,
            ...goldText,
          }}
        >
          {MIRAN.brand}
        </div>

        <Slam f={f} at={OUT.pitch} y={1040} size={76} glow={0.8}>
          {MIRAN.pitch[0].split('ميران جولد').flatMap((part, i, arr) =>
            i < arr.length - 1
              ? [part, <span key={i} style={{color: MIRAN_GOLD_HI, textShadow: `0 0 18px rgba(${rgbOf(MIRAN_GOLD)},0.7)`}}>ميران جولد</span>]
              : [part],
          )}
        </Slam>
        <Slam f={f} at={OUT.pitch + 3} y={1040 + 76 * look.titleScale * look.lineGap} size={76} glow={0.8}>
          {MIRAN.pitch[1]}
        </Slam>

        {/* Telegram button */}
        <div
          style={{
            position: 'absolute',
            left: CX - 300,
            width: 600,
            top: 1262,
            display: 'flex',
            justifyContent: 'center',
            opacity: Math.min(1, Math.max(0, button) * 1.5),
            transform: `translateY(${(1 - Math.min(1, button)) * 30}px) scale(${0.7 + 0.3 * button})`,
          }}
        >
          <div
            dir="rtl"
            style={{
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '14px 50px 18px',
              borderRadius: 999,
              background: `linear-gradient(180deg, ${MIRAN_GOLD_HI} 0%, ${MIRAN_GOLD} 100%)`,
              boxShadow: `0 0 40px rgba(${rgbOf(MIRAN_GOLD)},0.45), inset 0 1px 0 rgba(255,255,255,0.6)`,
              fontFamily: look.fontTitle,
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.3,
              color: '#0A0E18',
              whiteSpace: 'nowrap',
            }}
          >
            <Plane p={ramp(f, OUT.button + 4, OUT.button + 20)} />
            {MIRAN.button}
            <div
              style={{
                position: 'absolute',
                top: -20,
                bottom: -20,
                width: 90,
                left: `${interpolate(shine, [0, 1], [115, -25])}%`,
                transform: 'skewX(-22deg)',
                background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 100%)',
                opacity: shine > 0 && shine < 1 ? 1 : 0,
              }}
            />
          </div>
        </div>

        <div
          dir="rtl"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 1376,
            textAlign: 'center',
            fontFamily: look.fontUI,
            fontWeight: 600,
            fontSize: 36,
            color: C.white,
            opacity: 0.85 * link,
            transform: `translateY(${(1 - link) * 16}px)`,
          }}
        >
          {MIRAN.link}
        </div>
        <div
          dir="rtl"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 1462,
            textAlign: 'center',
            fontFamily: look.fontUI,
            fontWeight: 400,
            fontSize: 24,
            color: C.white,
            opacity: 0.42 * disc,
          }}
        >
          {MIRAN.disclaimer}
        </div>
      </Depth>
    </AbsoluteFill>
  );
};

/** Small gold "MIRAN GOLD" wordmark at the top centre, as in the rest of the series. Hands over to the outro logo. */
export const MiranWordmark: React.FC = () => {
  const frame = useCurrentFrame();
  const out = ramp(frame, MIRAN_OUTRO.from - 8, MIRAN_OUTRO.from + 2);
  const inn = ramp(frame, 0, 12);
  return (
    <div
      style={{
        position: 'absolute',
        top: 66,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: "'Anton'",
        fontSize: 30,
        letterSpacing: '0.32em',
        textIndent: '0.32em',
        lineHeight: 1.4,
        opacity: 0.8 * inn * (1 - out),
      }}
    >
      <span style={goldText}>{MIRAN.brand}</span>
    </div>
  );
};
