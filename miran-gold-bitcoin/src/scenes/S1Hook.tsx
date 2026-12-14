import React from 'react';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeOut, landSquash, lerp, prog, settle, tween} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Title} from '../components/Text';
import {GoldChar} from '../components/GoldChar';
import {BtcChar, SparkTrail} from '../components/BtcChar';
import {Dust, Glow} from '../components/Fx';
import {GoldCoin, BtcCoin} from '../components/Coins';
import {NightSky, Skyline, Hill, wavyHill, Cue} from './common';

const LEN = sceneLen('s1');
const GROUND = 1390;
const GX = 270;
const BX = 715;

export const T = {
  slam: 13,
  sky: 11,
  hills: 13,
  gold: 16,
  btcIn: 24,
  lands: [34, 45, 54],
  n5000: wordAt('s1', '5000'),
  n17: wordAt('s1', '17'),
  title: wordAt('s1', 'فهل'),
  hop: wordAt('s1', 'الصغير'),
  smile: wordAt('s1', 'ذهب'),
};

/** Bitcoin's bouncing entrance: three hops, landing points and apex heights. */
const HOPS = [
  {from: [PW + 120, 760], to: [880, GROUND], t0: T.btcIn, t1: T.lands[0], apex: 0},
  {from: [880, GROUND], to: [780, GROUND], t0: T.lands[0], t1: T.lands[1], apex: 190},
  {from: [780, GROUND], to: [BX, GROUND], t0: T.lands[1], t1: T.lands[2], apex: 90},
];

const btcPos = (f: number): [number, number] | null => {
  if (f < T.btcIn) return null;
  for (const h of HOPS) {
    if (f <= h.t1) {
      const u = (f - h.t0) / (h.t1 - h.t0);
      const x = lerp(h.from[0], h.to[0], u);
      // first segment falls in (half parabola); the others are full hops
      const y = h.apex === 0 ? lerp(h.from[1], h.to[1], u * u) - Math.sin(u * Math.PI) * 60 : lerp(h.from[1], h.to[1], u) - h.apex * 4 * u * (1 - u);
      return [x, y];
    }
  }
  // the excited hop when the narrator says "the little one"
  const hu = clamp((f - T.hop - 3) / 12);
  return [BX, GROUND - 120 * 4 * hu * (1 - hu)];
};

const counter = (f: number, at: number, target: number, dur = 14) => {
  const p = easeOut(clamp((f - at) / dur));
  return Math.round(p * target).toString();
};

export const S1Hook: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN], [14, -14]), y: tween(f, [0, LEN], [8, -6]), z: 0.05 * prog(f, 0, LEN)};
  const pos = btcPos(f);
  const vy = pos && btcPos(f - 1) ? pos[1] - (btcPos(f - 1) as [number, number])[1] : 0;
  let [sx, sy] = [1, 1];
  for (const l of [...T.lands, T.hop + 15]) {
    if (f >= l && f < l + 18) [sx, sy] = landSquash(f, l, l === T.lands[0] ? 0.26 : 0.18);
  }
  if (f >= T.hop && f < T.hop + 3) [sx, sy] = [1 + 0.15 * prog(f, T.hop, 3), 1 - 0.15 * prog(f, T.hop, 3)]; // anticipation
  const inAir = pos && Math.abs(vy) > 0.5;
  if (inAir) {
    const st = clamp(Math.abs(vy) / 40, 0, 0.22);
    sx = 1 - st * 0.6;
    sy = 1 + st;
  }
  const look = tween(f, [T.btcIn + 4, T.btcIn + 14], [0, 1]);
  const goldMood = f >= T.smile ? 'smile' : 'calm';
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <NightSky f={f} seed="s1" warm={0.2} />
      <Layer cam={cam} depth={0.35} f={f} shadow={0.6}>
        <Fold f={f} at={T.sky} ox={PW / 2} oy={1240}>
          <Skyline f={f} base={1240} seed="s1city" />
        </Fold>
      </Layer>
      <Layer cam={cam} depth={0.6} f={f} bob={2}>
        <Fold f={f} at={T.hills} ox={PW / 2} oy={1330}>
          <Hill d={wavyHill([1250, 1210, 1260, 1230, 1280, 1220])} fill={S.indigoMid} />
        </Fold>
        {/* floating glowing coins */}
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {[
            [140, 820, 'g', 0],
            [860, 700, 'b', 1],
            [520, 900, 'g', 2],
            [900, 1020, 'b', 3],
            [80, 1080, 'b', 4],
          ].map(([x, y, k, i]) => {
            const o = clamp((f - 16 - (i as number) * 3) / 10);
            const by = Math.sin(f / 18 + (i as number)) * 14;
            const tilt = Math.cos(f / 22 + (i as number) * 1.3);
            return (
              <g key={i as number} transform={`translate(${x} ${(y as number) + by})`} opacity={o}>
                {k === 'g' ? <GoldCoin r={26} tilt={tilt} shine={1} /> : <BtcCoin r={24} tilt={tilt} />}
              </g>
            );
          })}
        </svg>
      </Layer>
      <Layer cam={cam} depth={1} f={f}>
        <Hill d={wavyHill([1380, 1370, 1395, 1375, 1390], PH + 40)} fill={S.indigoLight} />
        <Glow x={GX} y={GROUND - 200} r={330} color={C.gold} o={0.45 * clamp((f - T.gold) / 12)} />
        <Glow x={BX} y={GROUND - 160} r={260} color={C.teal} o={0.4 * clamp((f - T.lands[2]) / 12)} />
        <Fold f={f} at={T.gold} ox={GX} oy={GROUND}>
          <At x={GX} y={GROUND} s={1.12}>
            <GoldChar f={f} look={look} mood={goldMood} glow={0.4 + 0.3 * clamp((f - T.smile) / 10)} />
          </At>
        </Fold>
        <SparkTrail f={f} pos={(fr) => {
          const p = btcPos(fr);
          return p && fr < T.lands[2] + 4 ? [p[0], p[1] - 130] : p && fr > T.hop && fr < T.hop + 16 ? [p[0], p[1] - 130] : null;
        }} />
        {pos && (
          <At x={pos[0]} y={pos[1]} s={0.95} sx={sx} sy={sy}>
            <BtcChar
              f={f}
              mood={f > T.hop - 2 && f < T.hop + 24 ? 'laugh' : 'grin'}
              look={f < T.lands[2] + 6 ? -0.3 : f < T.title ? -1 : -0.2}
              lookY={f > T.title && f < T.hop + 20 ? -1 : 0}
              wave={tween(f, [T.lands[2] + 8, T.lands[2] + 14, T.lands[2] + 40, T.lands[2] + 46], [0, 1, 1, 0])}
              spin={f < T.lands[0] ? Math.abs(Math.cos((f - T.btcIn) / 3)) * 0.6 + 0.4 : 1}
            />
          </At>
        )}
      </Layer>
      <Dust f={f} n={30} seed="s1d" color={S.goldPale} />
      {/* the two ages */}
      <Glow x={GX} y={560} r={190} color={C.gold} o={0.6 * clamp((f - T.n5000) / 8)} />
      <Title text={counter(f, T.n5000, 5000)} f={f} at={T.n5000} x={GX} y={560} size={150} dir="ltr" glow={`${C.gold}aa`} />
      <Title text="سنة" f={f} at={T.n5000 + 4} x={GX} y={680} size={62} />
      <Glow x={BX} y={560} r={170} color={C.teal} o={0.6 * clamp((f - T.n17) / 8)} />
      <Title text={counter(f, T.n17, 17, 10)} f={f} at={T.n17} x={BX} y={560} size={150} dir="ltr" glow={`${C.teal}aa`} />
      <Title text="سنة" f={f} at={T.n17 + 4} x={BX} y={680} size={62} />
      <Title text="الذهب الرقمي؟" f={f} at={T.title} x={PW / 2} y={260} size={132} glow={`${C.coral}66`} />
      {/* coral underline flourish under the title */}
      <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
        <path
          d={`M${PW / 2 + 260} 360 Q${PW / 2} 390 ${PW / 2 - 260} 360`}
          pathLength={1}
          stroke={C.coral}
          strokeWidth={9}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${prog(f, T.title + 6, 10)} 2`}
        />
      </svg>
    </div>
  );
};

export const s1Cues: Cue[] = [
  {at: T.gold, src: 'paper-pop-0', vol: 0.5},
  {at: T.btcIn, src: 'spark-0', vol: 0.45},
  {at: T.lands[0], src: 'bounce-0', vol: 0.65},
  {at: T.lands[1], src: 'bounce-1', vol: 0.55},
  {at: T.lands[2], src: 'bounce-2', vol: 0.5},
  {at: T.n5000, src: 'ticks-fast', vol: 0.5},
  {at: T.n5000 + 14, src: 'pop-0', vol: 0.45},
  {at: T.n17, src: 'ticks-fast', vol: 0.4},
  {at: T.n17 + 10, src: 'pop-1', vol: 0.45},
  {at: T.title, src: 'pop-2', vol: 0.55},
  {at: T.title + 6, src: 'sparkle-soft', vol: 0.35},
  {at: T.hop + 3, src: 'spark-1', vol: 0.35},
  {at: T.hop + 15, src: 'bounce-2', vol: 0.4},
  {at: T.smile, src: 'chime-0', vol: 0.3},
];
