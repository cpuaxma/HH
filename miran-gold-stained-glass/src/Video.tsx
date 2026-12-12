import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {SCENES, SCENE_MOODS} from './scenes/Scenes';
import {SW, SH, WINDOW_PATH, MOOD_GLOW, makePanes, polyD, moodColor} from './glass/Window';
import {LEAD, clamp, prog, backOut, easeOut, mix} from './glass/palette';
import {Crack} from './overlay/Crack';
import {Banner, FONT} from './overlay/Banner';
import {Counter} from './overlay/Counter';
import {BANNERS, DISCLAIMER, FPS, TL} from './data';

const STAGE = {x: 50, y: 330};
const E = TL.events;
const sceneAt = (T: number) => {
  let i = 0;
  while (i < TL.scenes.length - 1 && T >= TL.scenes[i + 1][0]) i++;
  return i;
};

/** End-card contents of scene 8: the logo behind two stained-glass doors that swing open. */
const EndCard: React.FC<{T: number}> = ({T}) => {
  const open = prog(T, E.doors, E.doors + 0.85);
  const land = clamp((T - (E.logoLand - 0.35)) / 0.35);
  const after = T - E.logoLand;
  const logoScale = land < 1 ? 1.25 - 0.25 * land * land : 1 + 0.035 * Math.sin(Math.min(after, 0.5) / 0.5 * Math.PI) * Math.exp(-after * 3);
  const ring = after > 0 && after < 0.7 ? after / 0.7 : -1;
  const L = {x: 230, y: 170, s: 520};
  const door = (side: -1 | 1) => {
    const panes = makePanes(side === -1 ? 901 : 902, 3, 5);
    const w = L.s / 2 + 30;
    return (
      <div style={{position: 'absolute', left: side === -1 ? L.x - 30 : L.x + L.s / 2, top: L.y - 30, width: w, height: L.s + 60,
        transformOrigin: side === -1 ? 'left center' : 'right center', transform: `perspective(1500px) rotateY(${side * -112 * open}deg)`, opacity: 1 - clamp((open - 0.8) / 0.2)}}>
        <svg width={w} height={L.s + 60} viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="none">
          {panes.map((p, i) => <path key={i} d={polyD(p.pts)} fill={moodColor('reveal', side === -1 ? p.cx / SW * 0.5 : 0.5 + p.cx / SW * 0.5, p.cy / SH, p.r)} stroke={LEAD} strokeWidth={22} />)}
          <rect x={0} y={0} width={SW} height={SH} fill="none" stroke={LEAD} strokeWidth={50} />
        </svg>
      </div>
    );
  };
  return (
    <>
      <div style={{position: 'absolute', left: L.x - 60, top: L.y - 60, width: L.s + 120, height: L.s + 120, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,226,140,0.75) 0%, rgba(255,190,80,0.25) 45%, transparent 70%)', opacity: open}} />
      <div style={{position: 'absolute', left: L.x, top: L.y, width: L.s, height: L.s, transform: `scale(${logoScale})`, opacity: clamp(land * 1.5),
        border: `10px solid ${LEAD}`, boxShadow: `0 0 0 6px #D4AF37, 0 0 0 12px ${LEAD}, 0 0 60px rgba(255,200,90,0.6)`, boxSizing: 'content-box', marginLeft: -10, marginTop: -10}}>
        {/* the supplied logo, unaltered */}
        <Img src={staticFile('logo.png')} style={{width: L.s, height: L.s, display: 'block'}} />
      </div>
      {ring >= 0 && (
        <div style={{position: 'absolute', left: L.x + L.s / 2 - 300 * (0.6 + ring), top: L.y + L.s / 2 - 300 * (0.6 + ring), width: 600 * (0.6 + ring), height: 600 * (0.6 + ring),
          borderRadius: '50%', border: `${10 * (1 - ring)}px solid rgba(255,220,130,${1 - ring})`}} />
      )}
      {door(-1)}
      {door(1)}
    </>
  );
};

const renderScene = (i: number, T: number) => {
  const [a, b] = TL.scenes[i];
  const S = SCENES[i];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <S t={T - a} T={T} dur={b - a} />
      {i === 7 && <EndCard T={T} />}
    </div>
  );
};

/** Pane-flip transition: the window splits into lead-framed panes that flip, one diagonal at a time. */
const PaneFlip: React.FC<{from: number; to: number; p: number; T: number}> = ({from, to, p, T}) => {
  const cols = 3, rows = 4, tw = SW / cols, th = SH / rows;
  const tiles = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const delay = ((cols - 1 - c + r) / (cols + rows - 2)) * 0.5;
      const q = clamp((p - delay) / 0.5);
      const front = q < 0.5;
      const ang = front ? q * 180 : (q - 1) * 180;
      const shade = Math.sin(q * Math.PI) * 0.55;
      tiles.push(
        <div key={`${r}-${c}`} style={{position: 'absolute', left: c * tw, top: r * th, width: tw, height: th, overflow: 'hidden',
          transform: `perspective(1300px) rotateY(${ang}deg)`, transformOrigin: 'center center'}}>
          <div style={{position: 'absolute', left: -c * tw, top: -r * th, width: SW, height: SH}}>{renderScene(front ? from : to, T)}</div>
          <div style={{position: 'absolute', inset: 0, background: '#000', opacity: shade}} />
          {q > 0 && q < 1 && <div style={{position: 'absolute', inset: 0, border: `7px solid ${LEAD}`, boxShadow: 'inset 0 0 0 2px #8E6E14'}} />}
        </div>,
      );
    }
  return <>{tiles}</>;
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const T = frame / FPS;
  const i = sceneAt(T);
  // pane flip around each scene boundary
  let content: React.ReactNode = renderScene(i, T);
  const half = TL.flip / 2;
  for (let k = 1; k < TL.scenes.length; k++) {
    const bnd = TL.scenes[k][0];
    if (Math.abs(T - bnd) < half) content = <PaneFlip from={k - 1} to={k} p={(T - (bnd - half)) / TL.flip} T={T} />;
  }
  // impact shake for the 2000 crack
  const st = T - E.crack;
  const shake = st > 0 && st < 0.5 ? Math.exp(-st * 7) : 0;
  const sx = Math.sin(T * 97) * 16 * shake, sy = Math.cos(T * 83) * 12 * shake;
  const glow = MOOD_GLOW[SCENE_MOODS[i]];
  const prevGlow = i > 0 ? MOOD_GLOW[SCENE_MOODS[i - 1]] : glow;
  const g = mix(prevGlow, glow, clamp((T - TL.scenes[i][0]) / 0.6));
  const pulse = 0.75 + 0.25 * Math.sin(T * 1.9);
  const healCrack = prog(T, TL.scenes[4][0] - 0.1, TL.scenes[4][0] + 0.7);

  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #221c1a 0%, #141113 55%, #0b0a0b 100%)', overflow: 'hidden'}}>
      {/* backlit glow spilling around the window */}
      <div style={{position: 'absolute', left: STAGE.x - 160, top: STAGE.y - 160, width: SW + 320, height: SH + 320,
        background: `radial-gradient(ellipse at 50% 45%, ${g} 0%, transparent 62%)`, opacity: 0.42 * pulse}} />
      {/* wordmark */}
      <div style={{position: 'absolute', top: 54, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 40, letterSpacing: 12,
        color: '#D4AF37', textShadow: `0 2px 0 ${LEAD}, 0 0 16px rgba(212,175,55,0.45)`, opacity: 1 - prog(T, 34.9, 35.3)}}>MIRAN GOLD</div>
      <div style={{position: 'absolute', left: STAGE.x, top: STAGE.y, width: SW, height: SH, transform: `translate(${sx}px, ${sy}px)`}}>
        <div style={{position: 'absolute', inset: 0, clipPath: `path('${WINDOW_PATH}')`, background: '#0d0c0d'}}>{content}</div>
        {/* glass texture, clipped to the window */}
        <Img src={staticFile('glass-texture.png')} style={{position: 'absolute', inset: 0, width: SW, height: SH, mixBlendMode: 'overlay', opacity: 0.5,
          clipPath: `path('${WINDOW_PATH}')`}} />
        <Crack crackT={T - E.crack} shatterT={T - E.shatter} heal={healCrack} />
        {/* the stone and lead frame of the window */}
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <path d={WINDOW_PATH} fill="none" stroke="#2a2421" strokeWidth={70} />
          <path d={WINDOW_PATH} fill="none" stroke={LEAD} strokeWidth={34} />
          <path d={WINDOW_PATH} fill="none" stroke="#B8902C" strokeWidth={6} />
          <path d={WINDOW_PATH} fill="none" stroke="#F6DC86" strokeWidth={1.5} opacity={0.6} />
        </svg>
      </div>
      <Counter T={T} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', opacity: prog(T, E.logoLand + 0.05, E.logoLand + 0.45),
        transform: `translateY(${(1 - prog(T, E.logoLand, E.logoLand + 0.45)) * 20}px)`}}>
        <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 112, letterSpacing: 4,
          backgroundImage: 'linear-gradient(180deg, #FFF6D2 0%, #F3D27A 40%, #A87A22 62%, #F6DC86 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          filter: `drop-shadow(0 5px 0 ${LEAD}) drop-shadow(0 0 22px rgba(255,200,90,0.6))`}}>Miran Gold</span>
      </div>
      {BANNERS.map((b) => <Banner key={b.id} b={b} T={T} />)}
      {/* end-card disclaimer */}
      <div style={{position: 'absolute', left: 90, right: 90, top: 1530, textAlign: 'center', fontFamily: FONT, fontWeight: 500, fontSize: 32, lineHeight: 1.35,
        color: '#EADDBB', opacity: prog(T, 36.2, 36.5), transform: `translateY(${(1 - easeOut(prog(T, 36.2, 36.5))) * 12}px)`}}>{DISCLAIMER}</div>
      {/* gentle settle of the whole frame on the logo thud */}
      <div style={{position: 'absolute', inset: 0, background: '#FFF1C8', opacity: T > E.logoLand ? 0.22 * Math.exp(-(T - E.logoLand) * 8) : 0, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

export {backOut};
