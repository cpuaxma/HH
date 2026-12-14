import React from 'react';
import {C, S} from '../theme';
import {blink as blinkAt} from '../motion';
import {starPath} from './Fx';

export type GoldMood = 'calm' | 'smile' | 'strain' | 'wow';

/**
 * "Gold": a wise, friendly gold bar. Kind half-lidded eyes, cream bushy brows and a little
 * moustache, an ancient meander band engraved along its base, and a dust of age that sparkles.
 * Drawn around its feet at (0, 0); about 300 px tall at scale 1.
 */
export const GoldChar: React.FC<{
  f: number;
  mood?: GoldMood;
  look?: number; // pupils: -1 left … 1 right
  lookY?: number;
  blinkOffset?: number;
  sx?: number; // squash & stretch around the feet
  sy?: number;
  glow?: number;
  arms?: number; // 0 down … 1 raised
  sitting?: boolean;
}> = ({f, mood = 'calm', look = 0, lookY = 0, blinkOffset = 0, sx = 1, sy = 1, glow = 0, arms = 0, sitting = false}) => {
  const lid = mood === 'strain' ? 1 : Math.max(blinkAt(f, blinkOffset, 83), 0.16);
  const breath = 1 + Math.sin(f / 19) * 0.012;
  const px = look * 7;
  const py = lookY * 5;
  const armA = -10 - arms * 120;
  const id = 'gb';
  return (
    <svg width={360} height={380} viewBox="-180 -330 360 380" style={{position: 'absolute', left: -180, top: -330, overflow: 'visible'}}>
      <defs>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor={S.goldPale} />
          <stop offset="0.35" stopColor={C.gold} />
          <stop offset="1" stopColor={S.goldDark} />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={S.goldLight} />
          <stop offset="0.5" stopColor={S.goldPale} />
          <stop offset="1" stopColor={S.goldLight} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={C.gold} stopOpacity="0.75" />
          <stop offset="1" stopColor={C.gold} stopOpacity="0" />
        </radialGradient>
      </defs>
      {glow > 0 && <ellipse cx={0} cy={-150} rx={230} ry={230} fill={`url(#${id}-glow)`} opacity={glow} />}
      {/* ground shadow */}
      <ellipse cx={0} cy={4} rx={128 * sx} ry={14} fill={S.indigoDeep} opacity={0.35} />
      <g transform={`scale(${sx} ${sy * breath})`}>
        {/* legs */}
        {!sitting ? (
          <g fill={S.goldDark} stroke={S.goldDeep} strokeWidth={3}>
            <rect x={-62} y={-34} width={30} height={34} rx={10} />
            <rect x={32} y={-34} width={30} height={34} rx={10} />
            <ellipse cx={-50} cy={-4} rx={26} ry={11} />
            <ellipse cx={50} cy={-4} rx={26} ry={11} />
          </g>
        ) : (
          <g fill={S.goldDark} stroke={S.goldDeep} strokeWidth={3}>
            <ellipse cx={-56} cy={-18} rx={26} ry={13} />
            <ellipse cx={56} cy={-18} rx={26} ry={13} />
          </g>
        )}
        {/* arms */}
        <g fill={S.goldDark} stroke={S.goldDeep} strokeWidth={3}>
          <g transform={`translate(-112 -120) rotate(${-armA})`}>
            <rect x={-13} y={0} width={26} height={62} rx={13} />
          </g>
          <g transform={`translate(112 -120) rotate(${armA})`}>
            <rect x={-13} y={0} width={26} height={62} rx={13} />
          </g>
        </g>
        <g transform="translate(0 -30)">
          {/* body: top face + front face of the bar */}
          <path d="M-92 -232 L92 -232 L74 -262 L-74 -262 Z" fill={`url(#${id}-top)`} stroke={S.goldDeep} strokeWidth={4} strokeLinejoin="round" />
          <path d="M-128 0 L128 0 L92 -232 L-92 -232 Z" fill={`url(#${id}-front)`} stroke={S.goldDeep} strokeWidth={4} strokeLinejoin="round" />
          {/* gold-foil inner bevel */}
          <path d="M-112 -10 L112 -10 L82 -222 L-82 -222 Z" fill="none" stroke={S.goldPale} strokeWidth={2.5} opacity={0.8} />
          <path d="M-108 -14 L108 -14 L79 -218 L-79 -218 Z" fill="none" stroke={S.goldDark} strokeWidth={2} opacity={0.6} />
          {/* engraved meander band (ancient pattern) */}
          <g fill="none" strokeLinecap="square">
            <path d={meander(-100, -48, 200, 22)} stroke={S.goldDeep} strokeWidth={4} />
            <path d={meander(-100, -47, 200, 22)} stroke={S.goldPale} strokeWidth={1.4} opacity={0.7} transform="translate(-1.5 -1.5)" />
            <line x1={-104} y1={-56} x2={104} y2={-56} stroke={S.goldDeep} strokeWidth={2.5} />
            <line x1={-106} y1={-22} x2={106} y2={-22} stroke={S.goldDeep} strokeWidth={2.5} />
          </g>
          {/* engraved sun glyph on the top-left corner and a small spiral on the right */}
          <g stroke={S.goldDeep} strokeWidth={2.5} fill="none" opacity={0.85}>
            <circle cx={-58} cy={-196} r={9} />
            {Array.from({length: 8}, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return <line key={i} x1={-58 + Math.cos(a) * 13} y1={-196 + Math.sin(a) * 13} x2={-58 + Math.cos(a) * 18} y2={-196 + Math.sin(a) * 18} />;
            })}
            <path d="M58 -196 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0" />
          </g>
          {/* face */}
          <g transform={`translate(0 -132)`}>
            {/* cheeks */}
            <ellipse cx={-66} cy={20} rx={17} ry={10} fill={C.coral} opacity={0.45} />
            <ellipse cx={66} cy={20} rx={17} ry={10} fill={C.coral} opacity={0.45} />
            {[-38, 38].map((ex, i) => (
              <g key={i} transform={`translate(${ex} 0)`}>
                <ellipse rx={19} ry={21} fill={C.cream} stroke={S.goldDeep} strokeWidth={3} />
                <g transform={`translate(${px} ${py + 3})`}>
                  <circle r={11} fill={C.indigo} />
                  <circle cx={-4} cy={-4} r={3.6} fill="#fff" />
                  <circle cx={4} cy={4} r={1.6} fill="#fff" opacity={0.8} />
                </g>
                {/* eyelid: kind half-closed; strain = squeezed shut */}
                {mood === 'strain' ? (
                  <g>
                    <ellipse rx={21} ry={23} fill={C.gold} />
                    <path d={`M-15 ${i ? 2 : 2} Q0 -8 15 2`} stroke={S.goldDeep} strokeWidth={4} fill="none" strokeLinecap="round" />
                  </g>
                ) : (
                  <g>
                    <clipPath id={`${id}-eye${i}`}>
                      <ellipse rx={20} ry={22} />
                    </clipPath>
                    <rect x={-22} y={-24} width={44} height={46 * lid} fill={C.gold} clipPath={`url(#${id}-eye${i})`} />
                    <path d={`M-19 ${-24 + 46 * lid} Q0 ${-21 + 46 * lid} 19 ${-24 + 46 * lid}`} stroke={S.goldDeep} strokeWidth={3} fill="none" strokeLinecap="round" />
                  </g>
                )}
                {/* bushy cream brows, drooping kindly at the outer ends */}
                <path
                  d={i ? 'M-20 -30 Q2 -46 26 -26' : 'M20 -30 Q-2 -46 -26 -26'}
                  stroke={C.cream}
                  strokeWidth={11}
                  fill="none"
                  strokeLinecap="round"
                  transform={mood === 'wow' ? 'translate(0 -8)' : mood === 'strain' ? `translate(0 4) rotate(${i ? -8 : 8})` : undefined}
                />
              </g>
            ))}
            {/* little cream moustache */}
            <path d="M0 26 C -10 18 -26 18 -34 30 C -24 28 -14 34 0 32 C 14 34 24 28 34 30 C 26 18 10 18 0 26 Z" fill={C.cream} stroke={S.creamShade} strokeWidth={1.5} />
            {/* mouth */}
            {mood === 'wow' ? (
              <ellipse cx={0} cy={46} rx={9} ry={11} fill={C.indigo} />
            ) : mood === 'strain' ? (
              <path d="M-16 44 Q0 38 16 44" stroke={C.indigo} strokeWidth={5} fill="none" strokeLinecap="round" />
            ) : (
              <path d={mood === 'smile' ? 'M-20 38 Q0 58 20 38' : 'M-14 40 Q0 50 14 40'} stroke={C.indigo} strokeWidth={5} fill="none" strokeLinecap="round" />
            )}
          </g>
          {/* foil glint on the front edge */}
          <path d="M-92 -232 L-128 0" stroke={S.goldPale} strokeWidth={3} opacity={0.8} />
        </g>
      </g>
      {/* dust of age: tiny sparkles that twinkle around the bar */}
      {Array.from({length: 7}, (_, i) => {
        const a = i * 2.39 + 0.7;
        const rx = 150 + (i % 3) * 22;
        const x = Math.cos(a + f / 160) * rx;
        const y = -150 + Math.sin(a + f / 160) * 150;
        const tw = Math.max(0, Math.sin(f / (7 + (i % 4) * 2) + i * 1.9));
        return <path key={i} d={starPath(4 + 7 * tw)} transform={`translate(${x} ${y}) rotate(${f * 2 + i * 30})`} fill={S.goldPale} opacity={0.25 + 0.75 * tw} />;
      })}
    </svg>
  );
};

/** Greek-key (meander) band path, starting at (x, y) baseline, width w, height h. */
function meander(x: number, y: number, w: number, h: number) {
  const n = 7;
  const u = w / n;
  let d = `M${x} ${y + h / 2}`;
  for (let i = 0; i < n; i++) {
    const x0 = x + i * u;
    d += ` L${x0 + u * 0.1} ${y + h / 2} L${x0 + u * 0.1} ${y - h / 2} L${x0 + u * 0.8} ${y - h / 2} L${x0 + u * 0.8} ${y + h * 0.15} L${x0 + u * 0.4} ${y + h * 0.15} L${x0 + u * 0.4} ${y - h * 0.15}`;
    d += ` M${x0 + u * 0.8} ${y + h / 2} L${x0 + u} ${y + h / 2}`;
  }
  return d;
}
