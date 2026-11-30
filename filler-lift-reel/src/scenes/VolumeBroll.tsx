import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, clamp} from '../theme';

/**
 * Full-screen B-roll under "اللي كتير بيخسر وزن وحجم مع الوقت": a marble diptych, youth on
 * the right (where Arabic reading starts) and age on the left, with volume meters that
 * deflate as she says "وحجم". Her voice keeps running underneath.
 */
const Frame: React.FC<{src: string; x: number; at: number; label: string; en: string; vol: number; rot: number}> = ({src, x, at, label, en, vol, rot}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - at, fps, config: {damping: 16, stiffness: 110}});
  return (
    <div style={{position: 'absolute', left: x, top: 470, width: 430, transform: `translateY(${(1 - p) * 180}px) rotate(${rot * p}deg)`, opacity: Math.min(1, p * 2)}}>
      <div style={{background: C.ivory, padding: 14, borderRadius: 6, boxShadow: '0 40px 70px rgba(48,12,22,0.28), 0 8px 16px rgba(0,0,0,0.12)'}}>
        <div style={{width: '100%', height: 520, overflow: 'hidden', borderRadius: 2}}>
          <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.08 - 0.06 * p})`}} />
        </div>
      </div>
      <div style={{marginTop: 26, direction: 'rtl', textAlign: 'center'}}>
        <div style={{fontFamily: FONT.ar, fontWeight: 700, fontSize: 40, color: C.ink}}>{label}</div>
        <div style={{fontFamily: FONT.ui, fontWeight: 600, fontSize: 16, letterSpacing: '0.24em', color: C.wine}}>{en}</div>
      </div>
      {/* volume meter */}
      <div style={{margin: '18px auto 0', width: 300, height: 16, borderRadius: 8, border: `2px solid ${C.wine}`, padding: 2, direction: 'rtl'}}>
        <div style={{width: `${vol * 100}%`, height: '100%', borderRadius: 6, background: C.wine}} />
      </div>
    </div>
  );
};

export const VolumeBroll: React.FC<{from: number; to: number}> = ({from, to}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame > to + 10) return null;
  const inP = interpolate(frame, [from, from + 11], [0, 1], {...clamp, easing: EASE.out});
  const outP = interpolate(frame, [to - 3, to + 9], [0, 1], {...clamp, easing: EASE.in});
  const y = (1 - inP) * 1920 - outP * 1920;
  const deflate = interpolate(frame, [from + 30, from + 52], [1, 0.42], {...clamp, easing: EASE.inOut});
  const arrow = interpolate(frame, [from + 14, from + 34], [0, 1], {...clamp, easing: EASE.out});
  return (
    <AbsoluteFill style={{transform: `translateY(${y}px) skewY(${(1 - inP) * -4 + outP * 4}deg)`, background: C.paper}}>
      {/* paper grain + faint grid */}
      <AbsoluteFill style={{backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`, backgroundSize: '90px 90px', opacity: 0.35}} />
      <div style={{position: 'absolute', top: 236, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: FONT.ui, fontWeight: 600, fontSize: 20, letterSpacing: '0.3em', color: C.wine}}>THE LOWER FACE · OVER TIME</div>
        <div style={{fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 150, lineHeight: 1, color: C.ink, marginTop: 6}}>Volume loss</div>
      </div>
      <Frame src="photos/marble-young.jpg" x={575} at={from + 4} label="شباب" en="YOUTH" vol={1} rot={2} />
      <Frame src="photos/marble-old.jpg" x={75} at={from + 9} label="مع الوقت" en="WITH TIME" vol={deflate} rot={-2} />
      {/* time arrow, right -> left */}
      <svg style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%'}}>
        <line x1={640} y1={1312} x2={640 - 200 * arrow} y2={1312} stroke={C.wine} strokeWidth={4} strokeLinecap="round" />
        <polyline points={`${452 + 200 * (1 - arrow)},1298 ${440 + 200 * (1 - arrow)},1312 ${452 + 200 * (1 - arrow)},1326`} fill="none" stroke={C.wine} strokeWidth={4} strokeLinecap="round" opacity={arrow} />
      </svg>
    </AbsoluteFill>
  );
};
