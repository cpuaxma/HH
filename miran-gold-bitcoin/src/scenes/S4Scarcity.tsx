import React from 'react';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeIn, easeOut, landSquash, lerp, prog, qbez, rnd, rrange, settle, tween} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Title} from '../components/Text';
import {InkText} from '../components/Tag';
import {BtcChar} from '../components/BtcChar';
import {BtcCoin} from '../components/Coins';
import {Burst, Dust, Glow, Vine} from '../components/Fx';
import {NightSky, Cue} from './common';

const LEN = sceneLen('s4');
const JX = 486;
const MOUTH = 655;
const BOTTOM = 1395;

export const T = {
  secret: wordAt('s4', 'السر'),
  rare: wordAt('s4', 'نادر'),
  count: wordAt('s4', 'لن'),
  number: wordAt('s4', '21,000,000'),
  lock: wordAt('s4', 'وهذا'),
  stamp: wordAt('s4', 'مكتوب'),
  coinsFrom: wordAt('s4', 'بيتكوين') - 4,
};
const N = 30;
const COIN_GAP = (T.lock - 10 - T.coinsFrom) / N;
const FLY = 14;
const DROP = 7;
const LOCK_FALL = 8;
const LAND = T.lock + LOCK_FALL;
const STAMP_HIT = T.stamp + 5;
const COUNT_END = T.number + 26;

const JAR =
  'M346 660 L346 705 Q346 735 306 765 Q268 795 268 845 L268 1345 Q268 1395 318 1395 L654 1395 Q704 1395 704 1345 L704 845 Q704 795 666 765 Q626 735 626 705 L626 660 Z';

const coinStart = (i: number): [number, number] => {
  const side = i % 3;
  if (side === 0) return [-90, rrange(`cs${i}`, 300, 900)];
  if (side === 1) return [PW + 90, rrange(`cs${i}`, 300, 900)];
  return [rrange(`cx${i}`, 100, PW - 100), -100];
};

const Padlock: React.FC<{shackle: number}> = ({shackle}) => (
  <g>
    <defs>
      <linearGradient id="lockg" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={S.goldPale} />
        <stop offset="0.45" stopColor={C.gold} />
        <stop offset="1" stopColor={S.goldDark} />
      </linearGradient>
    </defs>
    {/* lid plate over the jar mouth */}
    <rect x={-170} y={-38} width={340} height={40} rx={12} fill="url(#lockg)" stroke={S.goldDeep} strokeWidth={4} />
    <g transform={`translate(0 ${-46 * (1 - shackle)})`}>
      <path d="M-44 20 V-20 A44 44 0 0 1 44 -20 V20" fill="none" stroke={S.goldDeep} strokeWidth={24} strokeLinecap="round" />
      <path d="M-44 20 V-20 A44 44 0 0 1 44 -20 V20" fill="none" stroke={S.goldLight} strokeWidth={12} strokeLinecap="round" />
    </g>
    <rect x={-80} y={10} width={160} height={130} rx={26} fill="url(#lockg)" stroke={S.goldDeep} strokeWidth={5} />
    <rect x={-66} y={24} width={132} height={102} rx={18} fill="none" stroke={S.goldPale} strokeWidth={3} opacity={0.8} />
    <circle cx={0} cy={62} r={15} fill={C.indigo} />
    <path d="M-7 66 L7 66 L4 102 L-4 102 Z" fill={C.indigo} />
    <path d="M-60 30 Q-62 70 -48 110" stroke="#fff" strokeWidth={7} fill="none" opacity={0.4} strokeLinecap="round" />
  </g>
);

export const S4Scarcity: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN], [0, 0]), y: tween(f, [0, LEN], [16, -12]), z: 0.05 * prog(f, 0, LEN)};
  const landed = Array.from({length: N}, (_, i) => T.coinsFrom + i * COIN_GAP + FLY + DROP).filter((t) => f >= t).length;
  const fill = (landed / N) * 0.86;
  const level = BOTTOM - 10 - fill * 560;
  const shake = f >= LAND ? Math.sin((f - LAND) * 2.3) * 9 * Math.exp(-(f - LAND) / 5) : 0;
  const lockY = f < T.lock ? -400 : f < LAND ? lerp(-400, MOUTH, easeIn(clamp((f - T.lock) / LOCK_FALL))) : MOUTH;
  const [lsx, lsy] = f >= LAND ? landSquash(f, LAND, 0.2) : f >= T.lock ? [0.9, 1.12] : [1, 1];
  const shackle = prog(f, LAND + 2, 4, easeIn);
  const countP = easeOut(clamp((f - T.count) / (COUNT_END - T.count)));
  const count = Math.round(countP * 21000000).toLocaleString('en-US');
  const stampS = f < T.stamp ? 0 : f < STAMP_HIT ? lerp(2.3, 1, easeIn(clamp((f - T.stamp) / 5))) : 1;
  const [ssx, ssy] = f >= STAMP_HIT ? landSquash(f, STAMP_HIT, 0.08, 10) : [1, 1];
  const ring = (r: number) => `M${JX} ${980 - r} A${r} ${r} 0 1 1 ${JX - 0.1} ${980 - r}`;
  const vaultGlow = 0.3 + 0.25 * Math.sin(f / 16) + (f >= LAND ? 0.4 * Math.exp(-(f - LAND) / 12) : 0);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <NightSky f={f} seed="s4" warm={0.05} />
      {/* vault of light, drawn by circuit lines */}
      <Layer cam={cam} depth={0.4} f={f} shadow={0}>
        <Glow x={JX} y={980} r={560} color={C.teal} o={vaultGlow} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <Vine d={ring(440)} p={prog(f, 2, 34)} f={f} width={6} glow={14} />
          <Vine d={ring(400)} p={prog(f, 8, 34)} f={f} width={3} phase={0.5} pulse={false} />
          {Array.from({length: 12}, (_, i) => {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            const x1 = JX + Math.cos(a) * 400;
            const y1 = 980 + Math.sin(a) * 400;
            const x2 = JX + Math.cos(a) * 330;
            const y2 = 980 + Math.sin(a) * 330;
            return <Vine key={i} d={`M${x1} ${y1} L${x2} ${y2}`} p={prog(f, 16 + i, 10)} f={f} width={4} pulse={false} nodes={[{x: x2, y: y2, at: 0.9}]} phase={i} />;
          })}
          <Vine d={`M90 ${PH + 20} V1500 L150 1440 V1180 L${JX - 400} 1060`} p={prog(f, 0, 30)} f={f} phase={0.3} nodes={[{x: 150, y: 1440, at: 0.4}]} />
          <Vine d={`M${PW - 90} ${PH + 20} V1460 L${PW - 160} 1390 V1160 L${JX + 400} 1060`} p={prog(f, 4, 30)} f={f} phase={0.8} nodes={[{x: PW - 160, y: 1390, at: 0.4}]} />
          <Vine d={`M${JX} ${PH + 20} V1470`} p={prog(f, 10, 16)} f={f} phase={0.2} nodes={[{x: JX, y: 1470, at: 0.95}]} />
        </svg>
      </Layer>
      <Layer cam={cam} depth={1} f={f}>
        <div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
          <Fold f={f} at={6} ox={JX} oy={BOTTOM}>
            <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <defs>
                <clipPath id="jar-in">
                  <path d={JAR} />
                </clipPath>
                <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor={C.cream} stopOpacity="0.2" />
                  <stop offset="0.25" stopColor={C.cream} stopOpacity="0.04" />
                  <stop offset="0.8" stopColor={C.cream} stopOpacity="0.06" />
                  <stop offset="1" stopColor={C.cream} stopOpacity="0.22" />
                </linearGradient>
              </defs>
              <path d={JAR} fill={S.indigoDeep} opacity={0.35} />
              {/* the pile of coins inside */}
              <g clipPath="url(#jar-in)">
                {Array.from({length: 28}, (_, r) => {
                  const y = BOTTOM - 14 - r * 21;
                  if (y < level) return null;
                  return Array.from({length: 9}, (_, c) => {
                    const x = 290 + c * 50 + (r % 2) * 25 + rrange(`p${r}${c}`, -6, 6);
                    return (
                      <g key={`${r}-${c}`} transform={`translate(${x} ${y + rrange(`py${r}${c}`, -3, 3)})`}>
                        <ellipse cx={0} cy={5} rx={27} ry={11} fill={S.orangeDark} />
                        <ellipse cx={0} cy={0} rx={27} ry={11} fill={rnd(`pc${r}${c}`) > 0.5 ? C.orange : S.orangeLight} stroke={C.teal} strokeWidth={2.5} />
                      </g>
                    );
                  });
                })}
                {/* a soft teal glow on the pile surface */}
                <rect x={260} y={level - 30} width={460} height={60} fill={C.teal} opacity={0.18} />
              </g>
              <path d={JAR} fill="url(#glass)" stroke={C.cream} strokeOpacity={0.75} strokeWidth={6} strokeLinejoin="round" />
              <rect x={330} y={636} width={312} height={30} rx={14} fill="none" stroke={C.cream} strokeOpacity={0.8} strokeWidth={6} />
              <path d="M300 880 Q296 1100 304 1330" stroke="#fff" strokeWidth={12} fill="none" strokeLinecap="round" opacity={0.28} />
              <path d="M330 860 Q328 900 330 940" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.22} />
              <path d="M672 900 Q676 1000 672 1100" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.18} />
            </svg>
          </Fold>
          {/* flying coins */}
          <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {Array.from({length: N}, (_, i) => {
              const t0 = T.coinsFrom + i * COIN_GAP;
              const t = f - t0;
              if (t < 0 || t > FLY + DROP) return null;
              const st = coinStart(i);
              let x: number;
              let y: number;
              if (t <= FLY) {
                const u = easeIn(t / FLY) * 0.6 + (t / FLY) * 0.4;
                [x, y] = qbez(st, [(st[0] + JX) / 2, Math.min(st[1], MOUTH) - 260], [JX + rrange(`mj${i}`, -40, 40), MOUTH - 10], u);
              } else {
                const u = easeIn((t - FLY) / DROP);
                x = JX + rrange(`mj${i}`, -40, 40) + rrange(`dx${i}`, -120, 120) * u;
                y = lerp(MOUTH - 10, level, u);
              }
              return (
                <g key={i} transform={`translate(${x} ${y}) rotate(${t * 14})`}>
                  <BtcCoin r={24} tilt={Math.cos(t / 2 + i)} glow={0.8} />
                </g>
              );
            })}
          </svg>
          {f >= T.lock && (
            <At x={JX} y={lockY} sx={lsx} sy={lsy}>
              <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 10px 8px rgba(8,8,30,0.5))'}}>
                <Padlock shackle={shackle} />
              </svg>
            </At>
          )}
        </div>
        <Burst f={f} at={LAND} x={JX} y={MOUTH} n={30} speed={30} life={24} seed="lock" spread={[Math.PI, Math.PI * 2]} />
      </Layer>
      <Layer cam={cam} depth={1.3} f={f}>
        <At x={150} y={1600} s={0.66}>
          <BtcChar
            f={f}
            mood={f >= LAND ? 'laugh' : 'wow'}
            look={f < T.lock ? 0.8 : 0.8}
            lookY={f < T.lock ? -1 : -0.6}
            armsUp={tween(f, [LAND, LAND + 5, STAMP_HIT + 20, STAMP_HIT + 26], [0, 1, 1, 0])}
          />
        </At>
      </Layer>
      <Dust f={f} n={26} seed="s4d" color={C.teal} opacity={0.6} />
      <Glow x={PW / 2} y={300} r={330} color={C.teal} o={0.45 * clamp((f - T.count) / 8)} />
      <Title text={count} f={f} at={T.count} x={PW / 2} y={300} size={136} dir="ltr" glow={`${C.teal}99`} />
      {f >= T.stamp && (
        <div
          style={{
            position: 'absolute',
            left: JX,
            top: 1120,
            transform: `translate(-50%, -50%) rotate(-7deg) scale(${stampS * ssx}, ${stampS * ssy})`,
            opacity: clamp((f - T.stamp) / 3),
            padding: '14px 40px 6px',
            borderRadius: 26,
            background: C.coral,
            border: `6px solid ${C.cream}`,
            boxShadow: `0 0 0 5px ${C.coral}, 0 12px 20px rgba(8,8,30,0.5)`,
          }}
        >
          <InkText text="مكتوب في الكود" size={78} />
        </div>
      )}
      <Burst f={f} at={STAMP_HIT} x={JX} y={1120} n={18} speed={26} life={16} gravity={0.6} colors={[C.coral, S.coralLight]} seed="ink" size={8} />
    </div>
  );
};

export const s4Cues: Cue[] = [
  {at: 2, src: 'circuit-grow', vol: 0.5},
  {at: 6, src: 'paper-pop-0', vol: 0.4},
  {at: T.coinsFrom + FLY, src: 'coin-cascade', vol: 0.55},
  {at: T.coinsFrom + FLY + 50, src: 'coin-cascade', vol: 0.45},
  {at: T.count, src: 'ticks-long', vol: 0.5},
  {at: COUNT_END, src: 'pop-2', vol: 0.5},
  {at: T.lock, src: 'drop-whoosh-0', vol: 0.3},
  {at: LAND - 1, src: 'lock-clank', vol: 0.62},
  {at: LAND + 2, src: 'clink-1', vol: 0.4},
  {at: STAMP_HIT - 1, src: 'stamp', vol: 0.62},
];
