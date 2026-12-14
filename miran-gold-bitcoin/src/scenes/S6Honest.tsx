import React from 'react';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeIn, easeIO, easeOut, landSquash, lerp, prog, tween} from '../motion';
import {Layer, At, Cam} from '../components/Stage';
import {GoldChar} from '../components/GoldChar';
import {BtcChar, SparkTrail} from '../components/BtcChar';
import {Dust, Glow} from '../components/Fx';
import {NightSky, Skyline, Cue} from './common';

const LEN = sceneLen('s6');

export const T = {
  history: wordAt('s6', 'والتاريخ'),
  gold: wordAt('s6', 'الذهب'),
  btc: wordAt('s6', 'وبيتكوين'),
  force: wordAt('s6', 'بقوة'),
  up: wordAt('s6', 'صعود'),
  down: wordAt('s6', 'هبوط'),
};

// track keypoints: start, lift-hill top, valley, second top, big-drop valley, run-out
const K: [number, number][] = [
  [120, 960],
  [270, 560],
  [430, 1010],
  [585, 700],
  [745, 1070],
  [920, 880],
];

/** Catmull-Rom through the keypoints, sampled; `seg[i]` is the sample index of keypoint i. */
const SAMPLES = (() => {
  const pts: {x: number; y: number}[] = [];
  const seg: number[] = [0];
  const P = [K[0], ...K, K[K.length - 1]];
  const M = 60;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let j = i === 1 ? 0 : 1; j <= M; j++) {
      const t = j / M;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      pts.push({x: c(p0[0], p1[0], p2[0], p3[0]), y: c(p0[1], p1[1], p2[1], p3[1])});
    }
    seg.push(pts.length - 1);
  }
  return {pts, seg};
})();
const TRACK_D = SAMPLES.pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

// ride schedule: [frame, keypoint index, easing into it]
const LIFT_TOP = T.force - 10;
const RIDE: [number, number, (t: number) => number][] = [
  [T.btc, 0, easeIO],
  [LIFT_TOP, 1, (t) => t],
  [T.force + 4, 2, easeIn],
  [T.up + 6, 3, easeOut],
  [T.down + 6, 4, easeIn],
  [T.down + 15, 5, easeOut],
];
const DIZZY = T.down + 15;
// tiny pause on the second crest before the big drop
const CREST2 = T.down - 1;

const cartAt = (f: number) => {
  let idx = 0;
  if (f <= RIDE[0][0]) idx = 0;
  else if (f >= RIDE[RIDE.length - 1][0]) idx = SAMPLES.seg[5];
  else {
    for (let i = 1; i < RIDE.length; i++) {
      let [t0] = RIDE[i - 1];
      const [t1, k, ease] = RIDE[i];
      if (k === 4) t0 = CREST2; // dwell on the crest, then plunge
      if (f <= t1) {
        const a = SAMPLES.seg[k - 1];
        const b = SAMPLES.seg[k];
        idx = f < t0 ? a : lerp(a, b, ease(clamp((f - t0) / (t1 - t0))));
        break;
      }
    }
  }
  const i0 = Math.min(SAMPLES.pts.length - 2, Math.floor(idx));
  const u = idx - i0;
  const p = SAMPLES.pts[i0];
  const q = SAMPLES.pts[i0 + 1];
  const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  return {x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u), ang};
};

const HILL_D = 'M-40 1390 C200 1360 420 1330 620 1295 S880 1240 1020 1230';
const hillY = (x: number) => {
  // approximate the gentle hill line for placing Gold on it
  return 1390 - ((x + 40) / 1060) * 160 + Math.sin(((x + 40) / 1060) * Math.PI) * -12;
};

export const S6Honest: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN], [-10, 10]), y: tween(f, [0, LEN], [14, -10]), z: 0.05 * prog(f, 0, LEN)};
  const draw = prog(f, 2, 24);
  const hillDraw = prog(f, 6, 26);
  const cart = cartAt(f);
  const riding = f > LIFT_TOP;
  const dizzy = f >= DIZZY;
  const goldGlow = 0.25 + 0.45 * Math.exp(-Math.max(0, f - T.gold) / 20) * (f >= T.gold ? 1 : 0);
  const GXp = 250;
  const look = clamp((cart.x - GXp) / 320, -1, 1);
  const wob = dizzy ? Math.sin((f - DIZZY) / 2.2) * 8 * Math.exp(-(f - DIZZY) / 30) : 0;
  const [csx, csy] = dizzy ? landSquash(f, DIZZY, 0.14) : [1, 1];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <NightSky f={f} seed="s6" warm={0.14} />
      <Layer cam={cam} depth={0.3} f={f} shadow={0.4}>
        <Skyline f={f} base={1320} seed="s6city" color={S.indigoMid} lit={0.5} height={0.7} />
      </Layer>
      {/* Bitcoin's timeline: a rollercoaster */}
      <Layer cam={cam} depth={0.8} f={f}>
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <g opacity={draw}>
            {SAMPLES.pts
              .filter((_, i) => i % 16 === 0)
              .map((p, i) => (
                <g key={i}>
                  <line x1={p.x} y1={p.y + 10} x2={p.x} y2={1360} stroke={S.indigoLight} strokeWidth={8} opacity={0.85} />
                  {i % 2 === 0 && <line x1={p.x} y1={Math.min(1340, p.y + 120)} x2={p.x + 40} y2={Math.min(1340, p.y + 200)} stroke={S.indigoLight} strokeWidth={4} />}
                </g>
              ))}
          </g>
          <path d={TRACK_D} pathLength={1} fill="none" stroke={S.indigoDeep} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${draw} 2`} />
          <path d={TRACK_D} fill="none" stroke={C.cream} strokeWidth={30} strokeDasharray="5 20" opacity={0.55 * draw} />
          <g style={{filter: `drop-shadow(0 0 8px ${C.teal})`}}>
            <path d={TRACK_D} pathLength={1} fill="none" stroke={C.teal} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${draw} 2`} />
            <path d={TRACK_D} pathLength={1} fill="none" stroke={C.orange} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${draw} 2`} />
          </g>
        </svg>
        <SparkTrail f={f} from={T.force - 2} n={10} pos={(fr) => (fr > T.force - 2 && fr < DIZZY + 2 ? [cartAt(fr).x, cartAt(fr).y - 60] : null)} />
        {draw > 0.95 && (
          <div style={{position: 'absolute', left: cart.x, top: cart.y, transform: `rotate(${cart.ang + wob}deg) scale(${1.22 * csx}, ${1.22 * csy})`, transformOrigin: '0 0'}}>
            <At x={0} y={-30} s={0.58}>
              <BtcChar
                f={f}
                legs={false}
                mood={dizzy ? 'dizzy' : riding ? 'laugh' : f > T.btc ? 'grin' : 'happy'}
                armsUp={riding && !dizzy ? 1 : 0}
                look={riding ? 0 : 0.6}
                lookY={!riding && f > T.btc ? -1 : 0}
              />
            </At>
            <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
              <rect x={-78} y={-86} width={156} height={70} rx={22} fill={C.coral} stroke={S.coralDark} strokeWidth={4} />
              <rect x={-66} y={-78} width={132} height={10} rx={5} fill={S.coralLight} opacity={0.8} />
              <circle cx={-46} cy={-12} r={15} fill={S.indigoDeep} stroke={C.teal} strokeWidth={4} />
              <circle cx={46} cy={-12} r={15} fill={S.indigoDeep} stroke={C.teal} strokeWidth={4} />
            </svg>
          </div>
        )}
      </Layer>
      {/* Gold's timeline: a calm, gentle hill */}
      <Layer cam={cam} depth={1.1} f={f}>
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <linearGradient id="hillg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={S.goldLight} />
              <stop offset="1" stopColor={S.goldDark} />
            </linearGradient>
            <clipPath id="hillclip">
              <rect x={-60} y={0} width={(PW + 120) * hillDraw} height={PH + 100} />
            </clipPath>
          </defs>
          <g clipPath="url(#hillclip)">
            <path d={`${HILL_D} L1020 ${PH + 40} L-40 ${PH + 40} Z`} fill="url(#hillg)" />
            <path d={HILL_D} fill="none" stroke={C.gold} strokeWidth={10} style={{filter: `drop-shadow(0 0 ${8 + 20 * goldGlow}px ${C.gold})`}} />
            <path d={HILL_D} fill="none" stroke={S.goldPale} strokeWidth={3} />
            {/* the ages, ticked off calmly along Gold's line */}
            {Array.from({length: 9}, (_, i) => {
              const x = 40 + i * 115;
              const y = hillY(x) - 4;
              const on = clamp((hillDraw * (PW + 120) - 60 - x) / 60);
              return (
                <g key={i} transform={`translate(${x} ${y})`} opacity={on}>
                  <circle r={9} fill={S.goldPale} stroke={S.goldDeep} strokeWidth={3} />
                  <line x1={0} y1={14} x2={0} y2={40} stroke={S.goldDeep} strokeWidth={3} opacity={0.5} />
                </g>
              );
            })}
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M${60 + i * 300} ${1470 + i * 30} q80 -14 160 0 t160 0`} fill="none" stroke={S.goldDeep} strokeWidth={3} opacity={0.3} />
            ))}
          </g>
        </svg>
        <At x={GXp} y={hillY(GXp) + 6} s={0.82} sx={f >= T.gold && f < T.gold + 14 ? landSquash(f, T.gold, 0.06)[0] : 1} sy={f >= T.gold && f < T.gold + 14 ? landSquash(f, T.gold, 0.06)[1] : 1}>
          <GoldChar f={f} sitting look={look} lookY={-0.8} mood={dizzy ? 'smile' : 'calm'} glow={goldGlow} />
        </At>
      </Layer>
      <Dust f={f} n={28} seed="s6d" color={S.goldPale} />
      <Glow x={GXp} y={1250} r={260} color={C.gold} o={goldGlow * 0.8} />
    </div>
  );
};

export const s6Cues: Cue[] = [
  {at: 0, src: 'wind-short', vol: 0.35},
  {at: 4, src: 'hill-draw', vol: 0.45},
  {at: T.gold, src: 'sparkle-soft', vol: 0.4},
  {at: T.gold, src: 'gold-land', vol: 0.3},
  {at: T.btc, src: 'coaster-clicks', vol: 0.5},
  {at: T.btc + 40, src: 'coaster-clicks', vol: 0.45},
  {at: LIFT_TOP + 2, src: 'drop-whoosh-0', vol: 0.65},
  {at: T.force + 4, src: 'up-whoosh-0', vol: 0.45},
  {at: CREST2, src: 'drop-whoosh-1', vol: 0.7},
  {at: DIZZY, src: 'bounce-1', vol: 0.4},
  {at: DIZZY + 2, src: 'dizzy', vol: 0.55},
];
