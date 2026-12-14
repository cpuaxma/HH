import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, S} from '../theme';
import {CLOSE, wordAt} from '../timeline';
import {clamp, easeIO, easeOut, settle, tween} from '../motion';
import {Title} from '../components/Text';
import {BOARD} from '../components/Book';
import {Burst, Glow} from '../components/Fx';
import {Cue} from './common';

export {CLOSE};
/** Cover angle during scene 8: swings shut slowly (180 → 0). */
export const coverAngle8 = (f: number) => tween(f, [0, CLOSE], [180, 0], easeIO);

const CX = BOARD.w / 2;
const LOGO_Y = BOARD.h * 0.385;
export const T = {
  shut: CLOSE,
  logo: CLOSE + 2,
  name: CLOSE + 9,
  line1: wordAt('s8', 'إلى'),
  plane: wordAt('s8', 'تيليجرام') - 2,
  line2: wordAt('s8', 'والرابط'),
  bio: wordAt('s8', 'البايو'),
};
const FLY = 24;

// flight path of the paper plane (cover coordinates): loops in from the left, ends heading up-right
const P = [
  [-160, 1380],
  [300, 880],
  [260, 1700],
  [CX, 1480],
] as const;
const bez = (t: number): [number, number] => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};
const planeT = (f: number) => easeOut(clamp((f - T.plane) / FLY));

const Plane: React.FC = () => (
  <g>
    <path d="M70 0 L-70 -46 L-30 4 Z" fill={C.cream} stroke={C.teal} strokeWidth={3} strokeLinejoin="round" />
    <path d="M70 0 L-30 4 L-54 40 Z" fill={S.creamDark} stroke={C.teal} strokeWidth={3} strokeLinejoin="round" />
    <path d="M-30 4 L-14 34 L-54 40 Z" fill={S.creamShade} stroke={C.teal} strokeWidth={3} strokeLinejoin="round" />
  </g>
);

export const S8End: React.FC<{f: number}> = ({f}) => {
  const sweep = tween(f, [T.shut + 1, T.shut + 26], [-0.4, 1.4], easeIO);
  const logoS = settle(f, T.logo, 1.3, 5.5);
  const pt = planeT(f);
  const flying = f >= T.plane;
  const [px, py] = bez(pt);
  const [qx, qy] = bez(Math.min(1, pt + 0.01));
  const rest = pt >= 1 ? Math.sin((f - T.plane - FLY) / 9) * 8 : 0;
  const ang = pt >= 1 ? -32 + Math.sin((f - T.plane - FLY) / 14) * 4 : (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {/* golden light sweeping across the closed cover */}
      {f > T.shut && sweep < 1.4 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(115deg, transparent ${(sweep - 0.25) * 100}%, ${C.gold}66 ${(sweep - 0.08) * 100}%, #fff6d8cc ${sweep * 100}%, ${C.gold}66 ${(sweep + 0.08) * 100}%, transparent ${(sweep + 0.25) * 100}%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {/* logo, used exactly as supplied */}
      {f >= T.logo && (
        <>
          <Glow x={CX} y={LOGO_Y} r={380} color={C.gold} o={0.55 * clamp((f - T.logo) / 10) * (0.85 + 0.15 * Math.sin(f / 10))} />
          <Img
            src={staticFile('logo.png')}
            style={{
              position: 'absolute',
              left: CX - 270,
              top: LOGO_Y - 270,
              width: 540,
              height: 540,
              borderRadius: '50%',
              transform: `scale(${0.6 + 0.4 * logoS})`,
              opacity: clamp((f - T.logo) / 5),
              boxShadow: `0 18px 40px rgba(0,0,0,0.55)`,
            }}
          />
        </>
      )}
      <Burst f={f} at={T.logo + 4} x={CX} y={LOGO_Y} n={36} speed={40} life={30} size={12} seed="logo" />
      <Title text="Miran Gold" f={f} at={T.name} x={CX} y={1035} size={104} dir="ltr" glow={`${C.gold}88`} letterSpacing={2} />
      <Title text="انضم إلى مجتمعنا على تيليجرام" f={f} at={T.line1} x={CX} y={1190} size={66} />
      {f >= T.line2 && (
        <div
          style={{
            position: 'absolute',
            left: CX - 250,
            top: 1262,
            width: 500,
            height: 104,
            borderRadius: 52,
            background: C.coral,
            border: `4px solid ${C.gold}`,
            transform: `scaleX(${easeOut(clamp((f - T.line2) / 8))})`,
            boxShadow: '0 8px 0 rgba(8,8,30,0.35)',
          }}
        />
      )}
      <Title text="الرابط في البايو" f={f} at={T.line2 + 3} x={CX} y={1312} size={68} />
      {/* paper plane with a trail of light */}
      {flying && (
        <svg width={BOARD.w} height={BOARD.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {pt > 0 && (
            <path
              d={Array.from({length: 24}, (_, i) => {
                const t = Math.max(0, pt - 0.32 + (i / 23) * 0.32);
                const [x, y] = bez(t);
                return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke={C.teal}
              strokeWidth={8}
              strokeLinecap="round"
              opacity={0.85 * (1 - clamp((f - T.plane - FLY) / 10))}
              style={{filter: `drop-shadow(0 0 10px ${C.teal}) drop-shadow(0 0 4px ${C.gold})`}}
            />
          )}
          {pt >= 1 && <circle cx={CX} cy={1480} r={70 + 4 * Math.sin(f / 8)} fill={C.teal} opacity={0.18} />}
          <g transform={`translate(${px} ${py + rest}) rotate(${ang}) scale(${0.8 + 0.2 * pt})`} style={{filter: 'drop-shadow(0 10px 8px rgba(8,8,30,0.45))'}}>
            <Plane />
          </g>
        </svg>
      )}
      <Burst f={f} at={T.bio + 6} x={CX} y={1312} n={24} speed={26} life={26} size={10} colors={[C.gold, C.teal, C.cream]} seed="end" />
    </div>
  );
};

export const s8Cues: Cue[] = [
  {at: CLOSE - 14, src: 'book-close', vol: 0.68},
  {at: T.shut + 1, src: 'shimmer', vol: 0.55},
  {at: T.logo + 4, src: 'sparkle-burst', vol: 0.35},
  {at: T.name, src: 'pop-1', vol: 0.4},
  {at: T.line1, src: 'pop-0', vol: 0.4},
  {at: T.plane - 2, src: 'plane-whoosh', vol: 0.6},
  {at: T.line2, src: 'pop-2', vol: 0.45},
  {at: T.bio + 6, src: 'final-chime', vol: 0.6},
];
