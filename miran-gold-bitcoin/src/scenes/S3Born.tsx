import React from 'react';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeOut, landSquash, lerp, prog, settle, tween} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Title} from '../components/Text';
import {BtcChar, SparkTrail} from '../components/BtcChar';
import {BMark} from '../components/Coins';
import {Burst, Dust, Glow, Holo, Vine} from '../components/Fx';
import {NightSky, Skyline, Hill, wavyHill, Cue} from './common';

const LEN = sceneLen('s3');
const EX = 660; // egg
const EY = 1215; // egg base on the hill top
const HX = 250; // hologram + hooded figure

export const T = {
  year: wordAt('s3', '2009'),
  appear: wordAt('s3', 'ظهرت'),
  unknown: wordAt('s3', 'مجهول'),
  crack1: wordAt('s3', 'ساتوشي'),
  crack2: wordAt('s3', 'ناكاموتو'),
  hatch: wordAt('s3', 'عملة'),
  land: wordAt('s3', 'رقمية'),
  bank: wordAt('s3', 'بنك'),
  gov: wordAt('s3', 'حكومة'),
};

const EGG = 'M0 0 C-86 0 -96 -70 -88 -120 C-78 -190 -36 -232 0 -232 C36 -232 78 -190 88 -120 C96 -70 86 0 0 0 Z';
const EGG_CIRCUITS = [
  'M-80 -60 H-40 L-20 -80 H10',
  'M-60 -150 H-30 L-10 -130 V-100',
  'M84 -90 H50 L30 -110 H20',
  'M40 -190 V-160 L60 -140 H80',
  'M-30 -20 V-40 L-10 -50 H30 L44 -36',
];
const CRACK_TOP = 'M-90 -118 L-60 -104 L-40 -132 L-14 -106 L10 -136 L34 -108 L58 -130 L92 -112';

/** The hatching Bitcoin: jump out of the shell and land in front of it. */
const btcPos = (f: number): [number, number] => {
  const u = clamp((f - T.hatch) / 16);
  const x = lerp(EX, EX + 20, u);
  const y = lerp(EY - 40, EY + 18, u) - 260 * 4 * u * (1 - u) * (u < 0.5 ? 1 : 1);
  return [x, y];
};

const Hooded: React.FC<{rim: number}> = ({rim}) => (
  <g>
    <path
      d="M-70 0 L-58 -170 Q-60 -250 0 -280 Q60 -250 58 -170 L70 0 Z"
      fill={S.indigoDeep}
      stroke={C.teal}
      strokeWidth={4}
      strokeOpacity={rim}
    />
    <path d="M-36 -200 Q0 -250 36 -200 Q36 -160 0 -150 Q-36 -160 -36 -200 Z" fill="#07071c" />
    <circle cx={-12} cy={-190} r={4} fill={C.teal} opacity={rim} />
    <circle cx={12} cy={-190} r={4} fill={C.teal} opacity={rim} />
  </g>
);

const Bank: React.FC = () => (
  <g fill="none" stroke={C.cream} strokeWidth={5} strokeLinejoin="round">
    <path d="M-40 -14 L0 -38 L40 -14 Z" />
    <path d="M-30 -8 V26 M-10 -8 V26 M10 -8 V26 M30 -8 V26 M-44 30 H44" />
  </g>
);
const Dome: React.FC = () => (
  <g fill="none" stroke={C.cream} strokeWidth={5} strokeLinejoin="round">
    <path d="M-30 -4 Q-30 -40 0 -40 Q30 -40 30 -4 Z" />
    <path d="M0 -40 V-52 M-40 -4 H40 M-32 0 V26 M-12 0 V26 M12 0 V26 M32 0 V26 M-44 30 H44" />
  </g>
);
const Strike: React.FC<{p: number}> = ({p}) => (
  <g stroke={C.coral} strokeWidth={9} strokeLinecap="round" style={{filter: `drop-shadow(0 0 6px ${C.coral})`}}>
    <line x1={-46} y1={-46} x2={-46 + 92 * clamp(p * 2)} y2={-46 + 92 * clamp(p * 2)} />
    {p > 0.5 && <line x1={46} y1={-46} x2={46 - 92 * clamp(p * 2 - 1)} y2={-46 + 92 * clamp(p * 2 - 1)} />}
  </g>
);

/** Ribbon banner that unrolls from its centre, revealing the year. */
const Banner: React.FC<{f: number; at: number}> = ({f, at}) => {
  const u = easeOut(clamp((f - at) / 14));
  if (f < at) return null;
  const w = 600 * u;
  const cx = PW / 2;
  const y = 330;
  const h = 150;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 8px 6px rgba(8,8,30,0.45))'}}>
        {/* tails */}
        <path d={`M${cx - w / 2 - 10} ${y - h / 2 + 30} L${cx - w / 2 - 90 * u} ${y - h / 2 + 30} L${cx - w / 2 - 60 * u} ${y + 15} L${cx - w / 2 - 90 * u} ${y + h / 2 + 10} L${cx - w / 2 - 10} ${y + h / 2 + 10} Z`} fill={S.coralDark} />
        <path d={`M${cx + w / 2 + 10} ${y - h / 2 + 30} L${cx + w / 2 + 90 * u} ${y - h / 2 + 30} L${cx + w / 2 + 60 * u} ${y + 15} L${cx + w / 2 + 90 * u} ${y + h / 2 + 10} L${cx + w / 2 + 10} ${y + h / 2 + 10} Z`} fill={S.coralDark} />
        <rect x={cx - w / 2} y={y - h / 2} width={w} height={h} fill={C.coral} stroke={C.gold} strokeWidth={4} />
        {/* rolled ends */}
        {[-1, 1].map((k) => (
          <g key={k}>
            <rect x={cx + (k * w) / 2 - 16} y={y - h / 2 - 12} width={32} height={h + 24} rx={16} fill={S.coralLight} stroke={C.gold} strokeWidth={4} />
            <line x1={cx + (k * w) / 2} y1={y - h / 2 - 4} x2={cx + (k * w) / 2} y2={y + h / 2 + 4} stroke={S.coralDark} strokeWidth={3} />
          </g>
        ))}
      </svg>
      <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 ${PW / 2 - w / 2 + 14}px 0 ${PW / 2 - w / 2 + 14}px)`}}>
        <Title text="2009" f={f} at={at + 3} x={cx} y={y} size={128} dir="ltr" />
      </div>
    </div>
  );
};

export const S3Born: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN], [-16, 16]), y: tween(f, [0, LEN], [10, -8]), z: 0.05 * prog(f, 0, LEN)};
  const vineP = prog(f, 4, 70);
  const holo = prog(f, T.appear, 10);
  const charge = clamp((f - 10) / (T.hatch - 10));
  // egg wobbles on each crack, harder each time
  const wob = (at: number, amp: number) => (f >= at && f < at + 20 ? Math.sin((f - at) * 1.4) * amp * Math.exp(-(f - at) / 7) : 0);
  const eggRot = wob(T.crack1, 9) + wob(T.crack2, 14) + (f < T.crack1 ? Math.sin(f / 5) * 1.5 * charge : 0);
  const hatched = f >= T.hatch;
  const shellU = clamp((f - T.hatch) / 22);
  const pos = btcPos(f);
  const [sx, sy] = hatched && f >= T.hatch + 16 ? landSquash(f, T.hatch + 16, 0.26) : hatched ? [0.86, 1.18] : [1, 1];
  const btcScale = hatched ? 0.3 + 0.55 * settle(f, T.hatch, 1.6, 6) : 0;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <NightSky f={f} seed="s3" warm={0.1} />
      <Layer cam={cam} depth={0.15} f={f} shadow={0}>
        <Glow x={190} y={560} r={170} color={C.cream} o={0.25} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
          <defs>
            <mask id="moon">
              <circle cx={190} cy={560} r={74} fill="#fff" />
              <circle cx={226} cy={540} r={70} fill="#000" />
            </mask>
          </defs>
          <circle cx={190} cy={560} r={74} fill={C.cream} mask="url(#moon)" />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.3} f={f} shadow={0.5}>
        <Skyline f={f} base={1150} seed="s3city" lit={0.3 + 0.7 * clamp((f - T.hatch) / 10)} height={0.8} />
      </Layer>
      <Layer cam={cam} depth={0.55} f={f} bob={1.5}>
        <Hill d={wavyHill([1260, 1230, 1250, 1220, 1260, 1240])} fill={S.indigoMid} />
        <Fold f={f} at={T.appear - 4} ox={HX} oy={1250}>
          <At x={HX} y={1250} s={1.55}>
            <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
              <Hooded rim={holo} />
            </svg>
          </At>
        </Fold>
      </Layer>
      <Layer cam={cam} depth={0.9} f={f}>
        <Hill d={wavyHill([1360, 1300, 1225, 1205, 1290, 1340], PH + 40)} fill={S.indigoLight} />
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <Vine d={`M-20 1450 C120 1400 260 1330 380 1320 S560 1250 ${EX - 60} ${EY}`} p={vineP} f={f} nodes={[{x: 380, y: 1320, at: 0.6}]} />
          <Vine d={`M${PW + 20} 1480 C860 1420 820 1330 ${EX + 70} ${EY}`} p={prog(f, 12, 60)} f={f} phase={0.4} nodes={[{x: 860, y: 1380, at: 0.45}]} />
          <Vine d={`M500 ${PH + 20} C520 1500 600 1400 ${EX} ${EY + 4}`} p={prog(f, 20, 56)} f={f} phase={0.7} width={4} />
        </svg>
        <Glow x={EX} y={EY - 110} r={230 + 60 * charge} color={C.teal} o={0.35 + 0.45 * charge + (hatched ? 0.3 * (1 - shellU) : 0)} />
        {/* the egg of circuits */}
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <linearGradient id="egg" x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor={C.teal} stopOpacity="0.55" />
              <stop offset="1" stopColor={S.tealDeep} stopOpacity="0.85" />
            </linearGradient>
            <clipPath id="egg-top">
              <path d={`${CRACK_TOP} L92 -250 L-92 -250 Z`} />
            </clipPath>
            <clipPath id="egg-bottom">
              <path d={`${CRACK_TOP} L92 10 L-92 10 Z`} />
            </clipPath>
          </defs>
          {(() => {
            const eggBody = (
              <g>
                <path d={EGG} fill="url(#egg)" stroke={C.teal} strokeWidth={5} />
                <g fill="none" stroke={C.cream} strokeWidth={3.5} strokeLinecap="round" opacity={0.55 + 0.45 * charge} style={{filter: `drop-shadow(0 0 6px ${C.teal})`}}>
                  {EGG_CIRCUITS.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
                <g transform="translate(0 -120)" opacity={0.6 + 0.4 * Math.sin(f / 5)}>
                  <BMark s={0.9} color={C.cream} w={6} />
                </g>
                <path d="M-50 -200 Q-70 -160 -66 -120" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.35} />
                {f >= T.crack1 && (
                  <path d={CRACK_TOP} pathLength={1} fill="none" stroke={C.cream} strokeWidth={5} strokeDasharray={`${f >= T.crack2 ? 1 : 0.45} 2`} style={{filter: `drop-shadow(0 0 8px ${C.cream})`}} />
                )}
              </g>
            );
            if (!hatched)
              return (
                <g transform={`translate(${EX} ${EY}) rotate(${eggRot})`}>
                  <Fold2 f={f}>{eggBody}</Fold2>
                </g>
              );
            // shell splits: the top flies off to the left spinning, the bottom stays and sinks
            const tx = -260 * easeOut(shellU);
            const ty = -300 * shellU + 900 * shellU * shellU;
            return (
              <g>
                <g transform={`translate(${EX} ${EY + 40 * clamp((f - T.hatch - 20) / 20)})`} opacity={1 - clamp((f - T.hatch - 24) / 16)}>
                  <g clipPath="url(#egg-bottom)">{eggBody}</g>
                </g>
                <g transform={`translate(${EX + tx} ${EY + ty}) rotate(${-200 * shellU})`} opacity={1 - clamp((shellU - 0.6) / 0.4)}>
                  <g clipPath="url(#egg-top)">{eggBody}</g>
                </g>
              </g>
            );
          })()}
        </svg>
        <Burst f={f} at={T.hatch} x={EX} y={EY - 120} n={40} speed={34} life={30} colors={[C.teal, C.orange, C.cream]} seed="hatch" />
        <SparkTrail f={f} from={T.hatch} pos={(fr) => (fr >= T.hatch && fr < T.hatch + 20 ? [btcPos(fr)[0], btcPos(fr)[1] - 130] : null)} />
        {hatched && (
          <At x={pos[0]} y={pos[1]} s={btcScale} sx={sx} sy={sy}>
            <BtcChar
              f={f}
              mood={f < T.land + 4 ? 'wow' : f < T.bank ? 'laugh' : 'grin'}
              armsUp={tween(f, [T.land - 2, T.land + 4, T.bank - 4, T.bank + 2], [0, 1, 1, 0])}
              look={f > T.bank - 4 ? -1 : 0}
            />
          </At>
        )}
      </Layer>
      {/* hologram window in front of the hooded silhouette */}
      <Layer cam={cam} depth={0.7} f={f} shadow={0}>
        <Holo f={f} on={holo} x={HX + 10} y={1085} w={300} h={230}>
          <svg width={300} height={230} viewBox="-150 -115 300 230" style={{position: 'absolute', inset: 0}}>
            <g opacity={f >= T.bank ? 0.15 : 0.9}>
              {Array.from({length: 7}, (_, i) => {
                const w = 40 + ((i * 53 + Math.floor(f / 4) * 31) % 150);
                return <rect key={i} x={-120} y={-90 + i * 26} width={w} height={10} rx={5} fill={i % 3 === 0 ? C.cream : C.teal} opacity={0.8} />;
              })}
              <g transform="translate(80 0)">
                <BMark s={1.3} color={C.cream} w={6} />
              </g>
            </g>
            {f >= T.bank && (
              <g transform={`translate(-62 0) scale(${settle(f, T.bank, 2, 7)})`}>
                <Bank />
                <Strike p={prog(f, T.bank + 3, 8)} />
              </g>
            )}
            {f >= T.gov && (
              <g transform={`translate(62 0) scale(${settle(f, T.gov, 2, 7)})`}>
                <Dome />
                <Strike p={prog(f, T.gov + 3, 8)} />
              </g>
            )}
          </svg>
        </Holo>
      </Layer>
      <Dust f={f} n={26} seed="s3d" color={C.teal} opacity={0.7} />
      <Banner f={f} at={T.year} />
    </div>
  );
};

/** The egg folds up out of the page at the start. */
const Fold2: React.FC<{f: number; children: React.ReactNode}> = ({f, children}) => {
  const s = settle(f, 2, 1.6, 6.5);
  return <g transform={`scale(1 ${Math.max(0.001, s)})`}>{children}</g>;
};

export const s3Cues: Cue[] = [
  {at: 4, src: 'circuit-grow', vol: 0.35},
  {at: 2, src: 'paper-pop-2', vol: 0.35},
  {at: T.year, src: 'banner', vol: 0.6},
  {at: T.year + 14, src: 'pop-1', vol: 0.35},
  {at: T.appear - 2, src: 'digital-whoosh', vol: 0.55},
  {at: T.appear + 2, src: 'holo-on', vol: 0.45},
  {at: T.crack1, src: 'crack-0', vol: 0.6},
  {at: T.crack2, src: 'crack-1', vol: 0.65},
  {at: T.hatch, src: 'hatch', vol: 0.65},
  {at: T.hatch, src: 'crackle', vol: 0.55},
  {at: T.hatch + 16, src: 'bounce-0', vol: 0.55},
  {at: T.bank, src: 'pop-0', vol: 0.4},
  {at: T.bank + 4, src: 'spark-0', vol: 0.4},
  {at: T.gov, src: 'pop-2', vol: 0.4},
  {at: T.gov + 4, src: 'spark-2', vol: 0.4},
];
