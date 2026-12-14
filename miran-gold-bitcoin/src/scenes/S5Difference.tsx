import React from 'react';
import {geoMercator, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Topology, GeometryCollection} from 'topojson-specification';
import landTopo from 'world-atlas/land-110m.json';
import {C, S, PW, PH} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, easeIn, easeOut, landSquash, lerp, prog, qbez, rrange, tween} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Title} from '../components/Text';
import {GoldChar} from '../components/GoldChar';
import {BtcChar} from '../components/BtcChar';
import {BtcCoin} from '../components/Coins';
import {Burst, Dust, Glow, Holo} from '../components/Fx';
import {Wash} from '../components/Paper';
import {Cue} from './common';

const LEN = sceneLen('s5');
const MID = PW / 2;
const GX = MID / 2;
const PED = 1320; // pedestal top
const RX = MID + MID / 2;

export const T = {
  gold: wordAt('s5', 'الذهب'),
  touch: wordAt('s5', 'تلمسه'),
  vault: wordAt('s5', 'خزنة'),
  btc: wordAt('s5', 'بيتكوين'),
  wallet: wordAt('s5', 'محفظة'),
  digital: wordAt('s5', 'رقمية'),
  send: wordAt('s5', 'إرساله'),
  minutes: wordAt('s5', 'دقائق'),
};
const GRAB = T.touch;
const LIFT_END = GRAB + 20;
const SET = T.vault;
const ZAP_END = T.send + 5;

// paper-cut map: Europe, Africa and the Middle East
const MAP = {x: MID + 22, y: 1200, w: MID - 48, h: 340};
const land = feature(landTopo as unknown as Topology, (landTopo as unknown as Topology).objects.land as GeometryCollection);
const proj = geoMercator().fitExtent(
  [
    [MAP.x - 40, MAP.y - 20],
    [MAP.x + MAP.w + 40, MAP.y + MAP.h + 20],
  ],
  {type: 'MultiPoint', coordinates: [[-18, 2], [72, 62]]} as GeoJSON.MultiPoint,
);
const LAND_D = geoPath(proj)(land) ?? '';
const A = proj([55.27, 25.2]) as [number, number]; // Dubai
const B = proj([-0.13, 51.5]) as [number, number]; // London
const ARC_CTRL: [number, number] = [(A[0] + B[0]) / 2 + 30, Math.min(A[1], B[1]) - 150];

const Hand: React.FC<{grip: number}> = ({grip}) => (
  <g>
    {/* sleeve from above */}
    <rect x={-36} y={-1500} width={72} height={1430} rx={30} fill={C.coral} stroke={S.coralDark} strokeWidth={4} />
    <rect x={-50} y={-96} width={100} height={34} rx={14} fill={C.cream} stroke={S.creamShade} strokeWidth={3} />
    {/* palm and fingers wrapping the bar */}
    <path d="M-44 -64 Q-56 -20 -40 10 L40 10 Q56 -20 44 -64 Z" fill={S.creamDark} stroke={S.creamShade} strokeWidth={3} />
    {[-30, -10, 10, 30].map((x, i) => (
      <rect key={i} x={x - 9} y={-4} width={18} height={26 + grip * 14} rx={9} fill={S.creamDark} stroke={S.creamShade} strokeWidth={3} />
    ))}
  </g>
);

export const S5Difference: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: 0, y: tween(f, [0, LEN], [10, -10]), z: 0.05 * prog(f, 0, LEN)};
  const seam = prog(f, 0, 16, easeOut);
  // hand: comes down, grips, lifts with effort, sets the bar down heavily, lets go
  const handY = f < GRAB ? lerp(-300, 0, easeOut(clamp((f - (T.gold - 6)) / (GRAB - T.gold + 6)))) : 0;
  const lift =
    f < GRAB + 2 ? 0 : f < LIFT_END ? -70 * easeOut((f - GRAB - 2) / (LIFT_END - GRAB - 2)) : f < SET - 4 ? -70 : -70 * (1 - easeIn(clamp((f - SET + 4) / 4)));
  const tremble = f > GRAB + 2 && f < SET ? Math.sin(f * 2.7) * 3 : 0;
  const release = f > SET + 3 ? easeIn(clamp((f - SET - 3) / 14)) : 0;
  const [gsx, gsy] = f >= SET ? landSquash(f, SET, 0.12, 9) : f > GRAB + 2 && f < SET ? [1.02, 0.98] : [1, 1];
  const goldTop = PED - 262 * 0.98;
  const shake = f >= SET && f < SET + 10 ? Math.sin((f - SET) * 3) * 6 * (1 - (f - SET) / 10) : 0;
  // beam
  const drop = prog(f, T.send, 5, easeIn);
  const arcP = prog(f, ZAP_END + 1, T.minutes - ZAP_END - 1, (t) => t * t * (3 - 2 * t));
  const head = qbez(A, ARC_CTRL, B, arcP);
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${shake}px)`}}>
      {/* LEFT: cozy stone vault */}
      <div style={{position: 'absolute', left: 0, top: 0, width: MID, height: PH, overflow: 'hidden', background: S.indigoDark}}>
        <Layer cam={cam} depth={0.5} f={f} shadow={0.6}>
          <svg width={MID} height={PH} style={{position: 'absolute', inset: 0}}>
            {Array.from({length: 26}, (_, r) =>
              Array.from({length: 5}, (_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={-50 + c * 120 + (r % 2) * 60 + 4}
                  y={r * 66 + 4}
                  width={112}
                  height={58}
                  rx={14}
                  fill={r % 3 === c % 2 ? S.indigoMid : S.indigoLight}
                  stroke={S.indigoDeep}
                  strokeWidth={3}
                  opacity={0.9}
                />
              )),
            )}
            {/* round vault door on the wall */}
            <g transform="translate(245 700)">
              <circle r={170} fill={S.indigoDeep} opacity={0.5} />
              <circle r={156} fill={S.indigoLight} stroke={C.gold} strokeWidth={6} />
              <circle r={120} fill="none" stroke={S.goldDark} strokeWidth={4} />
              {Array.from({length: 12}, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return <circle key={i} cx={Math.cos(a) * 138} cy={Math.sin(a) * 138} r={7} fill={C.gold} />;
              })}
              <g transform={`rotate(${f * 0.6})`} stroke={C.gold} strokeWidth={10} strokeLinecap="round">
                <line x1={-62} y1={0} x2={62} y2={0} />
                <line x1={0} y1={-62} x2={0} y2={62} />
                <circle r={22} fill={S.goldDark} />
              </g>
            </g>
          </svg>
          <Wash x={GX} y={1130} w={760} color={C.gold} opacity={0.4} n={2} blend="screen" />
        </Layer>
        <Layer cam={cam} depth={1} f={f}>
          <svg width={MID} height={PH} style={{position: 'absolute', inset: 0}}>
            <rect x={-20} y={1470} width={MID + 40} height={300} fill={S.indigoMid} stroke={C.gold} strokeWidth={4} />
            <path d={`M70 ${PED} H420 L440 ${PED + 150} H50 Z`} fill={S.indigoLight} stroke={C.gold} strokeWidth={4} strokeLinejoin="round" />
            <rect x={56} y={PED - 10} width={378} height={24} rx={8} fill={S.indigoMist} stroke={C.gold} strokeWidth={3} />
          </svg>
          <Glow x={GX} y={PED - 140} r={290} color={C.gold} o={0.5} />
          <At x={GX + tremble} y={PED + lift} s={0.98} sx={gsx} sy={gsy}>
            <GoldChar f={f} mood={f >= GRAB && f < SET + 4 ? 'wow' : 'smile'} look={f > T.btc ? 1 : 0} lookY={f >= T.gold - 4 && f < GRAB ? -1 : 0} glow={0.3} />
          </At>
          <Burst f={f} at={SET} x={GX} y={PED + 4} n={22} speed={22} life={20} gravity={0.3} spread={[Math.PI * 1.05, Math.PI * 1.95]} colors={[S.creamShade, S.indigoMist, C.gold]} seed="dust5" />
          {f >= T.gold - 6 && release < 1 && (
            <svg width={MID} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <g transform={`translate(${GX + tremble} ${goldTop + lift + handY - release * 900})`} style={{filter: 'drop-shadow(0 8px 6px rgba(8,8,30,0.4))'}}>
                <Hand grip={f >= GRAB ? 1 : 0} />
              </g>
            </svg>
          )}
        </Layer>
      </div>

      {/* RIGHT: digital world */}
      <div style={{position: 'absolute', left: MID, top: 0, width: MID, height: PH, overflow: 'hidden', background: `linear-gradient(180deg, ${S.indigoDeep}, ${C.indigo})`}}>
        <svg width={MID} height={PH} style={{position: 'absolute', inset: 0, opacity: 0.35}}>
          {Array.from({length: 14}, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 130 + ((f * 1.5) % 130)} x2={MID} y2={i * 130 + ((f * 1.5) % 130)} stroke={C.teal} strokeWidth={1.5} />
          ))}
          {Array.from({length: 5}, (_, i) => (
            <line key={`v${i}`} x1={i * 120 + 20} y1={0} x2={i * 120 + 20} y2={PH} stroke={C.teal} strokeWidth={1.5} />
          ))}
        </svg>
        <Wash x={MID / 2} y={820} w={620} color={C.teal} opacity={0.1} n={1} blend="screen" />
      </div>
      <Layer cam={cam} depth={1} f={f} shadow={0}>
        <Glow x={RX} y={820} r={320} color={C.teal} o={0.45 * prog(f, T.btc, 10)} />
        <Holo f={f} on={prog(f, T.btc, 10)} x={RX} y={820} w={290} h={500} radius={42}>
          <div style={{position: 'absolute', left: 110, top: 14, width: 70, height: 14, borderRadius: 7, background: `${C.teal}88`}} />
          <div style={{position: 'absolute', left: 145, top: 380}}>
            <div style={{position: 'absolute', transform: `scale(${0.8 * prog(f, T.btc + 4, 10, easeOut)})`, transformOrigin: '0 0'}}>
              <BtcChar f={f} mood="grin" wave={tween(f, [T.wallet, T.wallet + 5, T.send - 6, T.send], [0, 1, 1, 0])} armsUp={tween(f, [T.send, T.send + 4, T.minutes + 8, T.minutes + 14], [0, 1, 1, 0])} look={f > T.send ? 0.4 : 0} lookY={f > T.send ? 1 : 0} />
            </div>
          </div>
        </Holo>
        {/* the map */}
        <Fold f={f} at={T.digital + 4} ox={MAP.x + MAP.w / 2} oy={MAP.y + MAP.h}>
          <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 8px 8px rgba(8,8,30,0.5))'}}>
            <defs>
              <clipPath id="mapclip">
                <rect x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} rx={24} />
              </clipPath>
            </defs>
            <rect x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} rx={24} fill={S.indigoMid} stroke={C.teal} strokeWidth={4} />
            <g clipPath="url(#mapclip)">
              <path d={LAND_D} fill={C.cream} stroke={S.creamShade} strokeWidth={2} transform="translate(3 5)" opacity={0.25} />
              <path d={LAND_D} fill={S.creamDark} stroke={C.gold} strokeWidth={2} />
            </g>
          </svg>
        </Fold>
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {f >= T.send && (
            <g style={{filter: `drop-shadow(0 0 10px ${C.teal})`}}>
              {/* beam from the phone down to the first city */}
              <line x1={RX} y1={1070} x2={lerp(RX, A[0], drop)} y2={lerp(1070, A[1], drop)} stroke={C.teal} strokeWidth={8} strokeLinecap="round" opacity={1 - clamp((f - ZAP_END - 6) / 8)} />
              <line x1={RX} y1={1070} x2={lerp(RX, A[0], drop)} y2={lerp(1070, A[1], drop)} stroke={C.cream} strokeWidth={3} strokeLinecap="round" opacity={1 - clamp((f - ZAP_END - 6) / 8)} />
              {/* arc across the map */}
              <path d={`M${A[0]} ${A[1]} Q${ARC_CTRL[0]} ${ARC_CTRL[1]} ${B[0]} ${B[1]}`} pathLength={1} fill="none" stroke={C.teal} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${arcP} 2`} />
              <path d={`M${A[0]} ${A[1]} Q${ARC_CTRL[0]} ${ARC_CTRL[1]} ${B[0]} ${B[1]}`} pathLength={1} fill="none" stroke={C.cream} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={`${arcP} 2`} />
            </g>
          )}
          {f >= T.digital + 8 && (
            <g transform={`translate(${A[0]} ${A[1]})`}>
              <circle r={10} fill={C.teal} stroke={C.cream} strokeWidth={3} />
            </g>
          )}
          {f >= T.digital + 8 && (
            <g transform={`translate(${B[0]} ${B[1]})`}>
              <circle r={10} fill={f >= T.minutes ? C.teal : S.indigoMist} stroke={C.cream} strokeWidth={3} />
              {f >= T.minutes &&
                [0, 8].map((d) => {
                  const u = clamp((f - T.minutes - d) / 18);
                  return u > 0 && u < 1 ? <circle key={d} r={10 + 50 * u} fill="none" stroke={C.teal} strokeWidth={4} opacity={1 - u} /> : null;
                })}
            </g>
          )}
          {arcP > 0 && arcP < 1 && (
            <g transform={`translate(${head[0]} ${head[1]})`}>
              <BtcCoin r={18} glow={1.4} />
            </g>
          )}
        </svg>
      </Layer>

      {/* glowing seam down the middle of the page */}
      <div
        style={{
          position: 'absolute',
          left: MID - 4,
          top: 0,
          width: 8,
          height: PH * seam,
          borderRadius: 4,
          background: `linear-gradient(180deg, ${C.gold}, ${C.cream} 50%, ${C.teal})`,
          boxShadow: `0 0 ${18 + 8 * Math.sin(f / 7)}px ${C.cream}, 0 0 40px ${C.teal}`,
        }}
      />
      <Dust f={f} n={20} seed="s5d" color={S.goldPale} area={[0, 0, MID, PH]} />
      <Dust f={f} n={20} seed="s5t" color={C.teal} area={[MID, 0, MID, PH]} />
      <Title text="يُلمس" f={f} at={T.touch} x={GX} y={300} size={112} glow={`${C.gold}99`} />
      <Title text="رقمي" f={f} at={T.digital} x={RX} y={300} size={112} glow={`${C.teal}99`} />
    </div>
  );
};

export const s5Cues: Cue[] = [
  {at: 1, src: 'hill-draw', vol: 0.4},
  {at: GRAB, src: 'gold-land', vol: 0.35},
  {at: GRAB + 2, src: 'strain', vol: 0.55},
  {at: T.touch, src: 'pop-0', vol: 0.45},
  {at: SET - 1, src: 'heavy-thud', vol: 0.66},
  {at: T.btc, src: 'phone-on', vol: 0.5},
  {at: T.btc + 2, src: 'holo-on', vol: 0.4},
  {at: T.digital, src: 'pop-1', vol: 0.45},
  {at: T.digital + 4, src: 'paper-pop-1', vol: 0.4},
  {at: T.send, src: 'zap', vol: 0.65},
  {at: ZAP_END + 1, src: 'digital-whoosh', vol: 0.4},
  {at: T.minutes, src: 'ding', vol: 0.6},
];
