import React from 'react';
import {COLORS, FONT, MOTION} from '../../config';
import {mix, prog, springAt} from '../../lib/anim';
import {hexA} from '../Background';
import {Label} from '../Label';
import {LAYOUT} from '../../config';

const PERIOD = 72; // frames per loop of the subject's path

const subjectAt = (t: number, w: number, h: number) => {
  const a = (t / PERIOD) * Math.PI * 2;
  return {x: w / 2 + 92 * Math.sin(a), y: h * 0.56 + 64 * Math.sin(2 * a)};
};

// "Mid-action" footage: streaking speed lines and a play icon caught
// mid-motion with a trail. Optional caption bar on the screen.
export const ActionScreen: React.FC<{
  local: number;
  t: number;
  w: number;
  h: number;
  timecode: string;
  caption?: string;
  enterCaption: boolean;
}> = ({local, t, w, h, timecode, caption, enterCaption}) => {
  const lines = Array.from({length: 12}, (_, i) => i);
  const trail = [5, 4, 3, 2, 1];
  const capS = enterCaption ? springAt(local, 8, MOTION.popSpring) : 1;
  const capO = enterCaption ? prog(local, 8, 5) : 1;
  const p = subjectAt(t, w, h);
  return (
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(170deg, #3a120b 0%, #1a0d0a 45%, ${COLORS.screen} 100%)`}}>
      {lines.map((i) => {
        const len = 90 + (i % 4) * 40;
        const pos = ((t * 22 + i * 137) % (h + 400)) - 200;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: ((i * 71) % (w + 60)) - 30,
              top: pos,
              width: 3,
              height: len,
              borderRadius: 2,
              background: `linear-gradient(${hexA(COLORS.cream, 0)}, ${hexA(COLORS.cream, 0.08 + (i % 3) * 0.04)})`,
              transform: 'rotate(-24deg)',
            }}
          />
        );
      })}
      {trail.map((k) => {
        const q = subjectAt(t - k * 1.6, w, h);
        return <div key={k} style={{position: 'absolute', left: q.x - 56, top: q.y - 56, width: 112, height: 112, borderRadius: 56, background: hexA(COLORS.peach, 0.16 / k)}} />;
      })}
      <div style={{position: 'absolute', left: p.x - 56, top: p.y - 56, width: 112, height: 112, borderRadius: 56, background: COLORS.cream, boxShadow: `0 12px 30px rgba(0,0,0,0.45)`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width={46} height={46} viewBox="0 0 46 46">
          <path d="M14 8 L38 23 L14 38 Z" fill={COLORS.red} stroke={COLORS.red} strokeWidth={4} strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{position: 'absolute', left: 18, top: 54, display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderRadius: 16, background: 'rgba(0,0,0,0.45)'}}>
        <div style={{width: 10, height: 10, borderRadius: 5, background: COLORS.red}} />
        <Label size={15} color={COLORS.cream}>
          {timecode}
        </Label>
      </div>
      {caption ? (
        <div
          data-qa="caption-bar"
          data-qa-in="card"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: 104,
            padding: '14px 16px 14px 22px',
            borderRadius: 14,
            background: COLORS.cream,
            opacity: capO,
            transform: `scale(${mix(0.6, 1, capS)})`,
            boxShadow: '0 10px 26px rgba(0,0,0,0.4)',
            fontFamily: FONT.family,
            fontWeight: FONT.headline,
            fontSize: 27,
            lineHeight: 1.12,
            color: COLORS.charcoal,
            overflow: 'hidden',
          }}
        >
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 7, background: COLORS.red}} />
          {caption}
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 20, right: 20, bottom: 40, height: 6, borderRadius: 3, background: hexA(COLORS.cream, 0.2)}}>
        <div style={{width: `${4 + Math.min(30, local * 0.25)}%`, height: '100%', borderRadius: 3, background: COLORS.red}} />
      </div>
    </div>
  );
};

// Speech bubble beside the phone, text typed on.
export const SpeechBubble: React.FC<{text: string; local: number; enter: boolean}> = ({text, local, enter}) => {
  const s = enter ? springAt(local, 6, MOTION.popSpring) : 1;
  const o = enter ? prog(local, 6, 5) : 1;
  const chars = enter ? Math.max(0, Math.floor((local - 14) * 1.2)) : text.length;
  const shown = text.slice(0, chars);
  const style: React.CSSProperties = {fontFamily: FONT.family, fontWeight: FONT.headline, fontSize: 34, lineHeight: 1.15, letterSpacing: '-0.01em'};
  return (
    <div
      data-qa="bubble"
      data-qa-in="card"
      style={{
        position: 'absolute',
        left: LAYOUT.phone.w + 36,
        top: 150,
        width: 312,
        padding: '26px 28px',
        borderRadius: 26,
        background: COLORS.peach,
        boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
        transform: `scale(${mix(0.6, 1, s)})`,
        transformOrigin: '0% 40%',
        opacity: o,
        boxSizing: 'border-box',
      }}
    >
      <svg width={30} height={34} viewBox="0 0 30 34" style={{position: 'absolute', left: -24, top: 40}}>
        <path d="M30 0 L0 20 L30 34 Z" fill={COLORS.peach} />
      </svg>
      <div style={{...style, color: 'transparent'}}>{text}</div>
      <div style={{...style, position: 'absolute', left: 28, top: 26, right: 28, color: COLORS.charcoal}}>
        {shown}
        {enter && chars < text.length && Math.floor(local / 6) % 2 === 0 ? <span style={{color: COLORS.red}}>|</span> : null}
      </div>
    </div>
  );
};
