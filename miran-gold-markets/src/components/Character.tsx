import React, {useId} from 'react';
import {Img} from 'remotion';
import {CHARACTERS, CharId, charPng, charTalkPng} from '../assets';
import {PLACEHOLDERS} from '../placeholders/Art';
import {Face} from '../placeholders/parts';
import {wave} from '../motion';
import {useLabels} from './LabelContext';

export type CharacterProps = {
  id: CharId;
  t: number;
  /** Bottom-centre anchor in frame pixels. */
  x: number;
  y: number;
  /** Rendered height in pixels. */
  h: number;
  scale?: number;
  /** Extra vertical squash (<1 slump, >1 stretch). */
  squash?: number;
  tilt?: number;
  dx?: number;
  dy?: number;
  talk?: number;
  smile?: number;
  anger?: number;
  glow?: number;
  look?: number;
  handL?: number;
  handR?: number;
  aura?: string;
  auraK?: number;
  blur?: number;
  brightness?: number;
  opacity?: number;
  phase?: number;
  /** Gentle float instead of planted breathing. */
  float?: boolean;
  bars?: number[];
  shadow?: boolean;
  zIndex?: number;
};

const blinkOpen = (t: number, phase: number): number => {
  const period = 3.7 + phase * 0.9;
  const local = (t + phase * 2.3) % period;
  const dur = 0.17;
  return local < dur ? 1 - Math.sin((local / dur) * Math.PI) * 0.92 : 1;
};

export const Character: React.FC<CharacterProps> = (p) => {
  const uid = 'c' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const labels = useLabels();
  const spec = CHARACTERS[p.id];
  const phase = p.phase ?? 0;
  const t = p.t;
  const w = p.h * spec.aspect;
  const breathe = wave(t, 3.4, phase);
  const sy = (p.squash ?? 1) * (1 + 0.013 * breathe);
  const sx = (2 - (p.squash ?? 1)) * (1 - 0.007 * breathe);
  const floatY = p.float ? 12 * wave(t, 4.2, phase) : 0;
  const scale = p.scale ?? 1;
  const glow = p.glow ?? 1;
  const talk = Math.max(0, Math.min(1, p.talk ?? 0));
  const open = blinkOpen(t, phase);
  const face: Face = {
    uid,
    t,
    talk,
    smile: p.smile ?? 0.25,
    anger: p.anger ?? 0,
    glow,
    look: p.look ?? 0,
    open,
    handL: p.handL ?? 0,
    handR: p.handR ?? 0,
  };

  const png = charPng(p.id);
  const talkPng = charTalkPng(p.id);
  const Art = PLACEHOLDERS[p.id];
  const pulse = 0.85 + 0.15 * wave(t, 1.6, phase);

  const imgStyle: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'};

  return (
    <div
      style={{
        position: 'absolute',
        left: p.x - w / 2 + (p.dx ?? 0),
        top: p.y - p.h + (p.dy ?? 0) + floatY,
        width: w,
        height: p.h,
        transformOrigin: '50% 100%',
        transform: `rotate(${p.tilt ?? 0}deg) scale(${scale * sx}, ${scale * sy})`,
        filter: [p.blur ? `blur(${p.blur}px)` : '', p.brightness !== undefined ? `brightness(${p.brightness})` : ''].join(' ') || undefined,
        opacity: p.opacity ?? 1,
        zIndex: p.zIndex,
      }}
    >
      {p.shadow !== false ? (
        <div
          style={{
            position: 'absolute',
            left: '8%',
            right: '8%',
            bottom: -p.h * 0.035 - floatY,
            height: p.h * 0.07,
            borderRadius: '50%',
            background: 'radial-gradient(closest-side, rgba(0,0,0,0.62), rgba(0,0,0,0))',
            transform: `scale(${1 - floatY / 120})`,
          }}
        />
      ) : null}
      {p.aura && (p.auraK ?? 0) > 0.001 ? (
        <div
          style={{
            position: 'absolute',
            left: '-35%',
            right: '-35%',
            top: '-25%',
            bottom: '-25%',
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${p.aura}, rgba(0,0,0,0))`,
            opacity: p.auraK,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}

      {png ? (
        <>
          <Img src={talk > 0.45 && talkPng ? talkPng : png} style={imgStyle} />
          {!talkPng && talk > 0.02 ? (
            // Jaw mask: the lower part of the face drops a few pixels while speaking.
            <Img
              src={png}
              style={{
                ...imgStyle,
                clipPath: `inset(${spec.mouthY * 100}% 0 0 0)`,
                transform: `translateY(${talk * p.h * 0.016}px)`,
              }}
            />
          ) : null}
        </>
      ) : (
        <div style={{position: 'absolute', inset: 0}}>
          <Art f={face} bars={p.bars} />
        </div>
      )}

      {/* Eye-glow pulse overlay (works on PNGs and placeholders alike). */}
      {spec.eyes.map(([ex, ey], i) => {
        const R = spec.eyeR * p.h * 2.6;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: ex * w - R,
              top: ey * p.h - R,
              width: R * 2,
              height: R * 2,
              borderRadius: '50%',
              background: `radial-gradient(closest-side, ${spec.eyeColor}, rgba(0,0,0,0))`,
              opacity: Math.min(1, 0.42 * glow * pulse * (0.4 + 0.6 * open)),
              mixBlendMode: 'screen',
            }}
          />
        );
      })}

      {!png && labels ? (
        <div
          style={{
            position: 'absolute',
            left: -100,
            right: -100,
            bottom: -p.h * 0.09 - 6,
            textAlign: 'center',
            fontFamily: 'monospace',
            fontSize: 17,
            letterSpacing: 1,
            color: 'rgba(255,255,255,0.38)',
            direction: 'ltr',
          }}
        >
          characters/{spec.file}.png
        </div>
      ) : null}
    </div>
  );
};
