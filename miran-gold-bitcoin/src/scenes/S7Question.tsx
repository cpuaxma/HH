import React from 'react';
import {C, S, PW, PH, FONT} from '../theme';
import {wordAt, sceneLen} from '../timeline';
import {clamp, prog, settle, tween} from '../motion';
import {Layer, Fold, At, Cam} from '../components/Stage';
import {Title} from '../components/Text';
import {GoldChar} from '../components/GoldChar';
import {BtcChar} from '../components/BtcChar';
import {Burst, Dust, Glow, Vine} from '../components/Fx';
import {Wash} from '../components/Paper';
import {NightSky, Skyline, Hill, wavyHill, Cue} from './common';

const LEN = sceneLen('s7');
const LX = PW / 2;
const HANG = 470;
const BENCH = 1400;

export const T = {
  q: wordAt('s7', 'فهل'),
  really: wordAt('s7', 'حق'),
  answer: wordAt('s7', 'الجواب'),
  differs: wordAt('s7', 'يختلف'),
  most: wordAt('s7', 'والأهم'),
  understand: wordAt('s7', 'تفهم'),
};

const Lantern: React.FC<{f: number; lit: number}> = ({f, lit}) => {
  const flick = 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37);
  return (
    <g>
      <line x1={0} y1={0} x2={0} y2={90} stroke={S.goldDeep} strokeWidth={4} />
      <path d="M-34 90 H34 L44 108 H-44 Z" fill={C.gold} stroke={S.goldDeep} strokeWidth={3} />
      <path d="M-50 108 L50 108 L62 200 L50 290 L-50 290 L-62 200 Z" fill={C.cream} stroke={C.gold} strokeWidth={5} />
      <path d="M-50 108 L50 108 L62 200 L50 290 L-50 290 L-62 200 Z" fill={C.gold} opacity={0.75 * lit * flick} />
      <path d="M-50 108 L-62 200 L-50 290 M50 108 L62 200 L50 290 M0 108 V290" fill="none" stroke={S.goldDark} strokeWidth={3} opacity={0.7} />
      {/* teal filament */}
      <path d="M-14 240 Q-20 210 0 196 Q22 182 12 160 Q4 146 -8 152" fill="none" stroke={C.teal} strokeWidth={4} strokeLinecap="round" opacity={0.4 + 0.6 * lit} style={{filter: `drop-shadow(0 0 6px ${C.teal})`}} />
      <ellipse cx={0} cy={200} rx={26 * lit} ry={34 * lit} fill="#fff" opacity={0.7 * lit * flick} />
      <path d="M-44 290 H44 L34 306 H-34 Z" fill={C.gold} stroke={S.goldDeep} strokeWidth={3} />
      <path d="M0 306 V330" stroke={C.coral} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

export const S7Question: React.FC<{f: number}> = ({f}) => {
  const cam: Cam = {x: tween(f, [0, LEN], [8, -8]), y: tween(f, [0, LEN], [12, -6]), z: 0.05 * prog(f, 0, LEN)};
  const lit = prog(f, 2, 10);
  const swing = Math.sin(f / 22) * 4;
  const qIn = settle(f, T.q + 2, 1.4, 5);
  const qAng = Math.sin(f / 26) * 38;
  const bob = Math.sin(f / 15) * 12;
  const gLook = f < T.answer ? 0.8 : f < T.most ? 1 : 0;
  const bLook = f < T.answer ? -0.8 : f < T.most ? -1 : 0;
  const lookY = f < T.answer ? -1 : 0;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <NightSky f={f} seed="s7" warm={0.12} />
      <Layer cam={cam} depth={0.3} f={f} shadow={0.4}>
        <Skyline f={f} base={1320} seed="s7city" color={S.indigoMid} lit={0.35} height={0.65} />
      </Layer>
      <Layer cam={cam} depth={0.6} f={f} bob={1.5}>
        <Hill d={wavyHill([1360, 1330, 1350, 1325, 1345])} fill={S.indigoMid} />
      </Layer>
      <Glow x={LX} y={HANG + 200} r={520} color={C.gold} o={0.55 * lit} />
      <Layer cam={cam} depth={1} f={f}>
        <Hill d={wavyHill([1440, 1430, 1450, 1435, 1445], PH + 40)} fill={S.indigoLight} />
        <Wash x={LX} y={1420} w={760} h={380} color={C.gold} opacity={0.35 * lit} n={2} blend="screen" />
        {/* lantern post: a paper-cut arch with a light circuit growing along it */}
        <svg width={PW} height={PH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <path d={`M860 1445 C860 900 820 ${HANG - 40} ${LX} ${HANG - 40}`} fill="none" stroke={S.indigoDark} strokeWidth={26} strokeLinecap="round" />
          <path d={`M860 1445 C860 900 820 ${HANG - 40} ${LX} ${HANG - 40}`} fill="none" stroke={C.gold} strokeWidth={3} opacity={0.6} />
          <Vine d={`M872 1440 C872 900 830 ${HANG - 28} ${LX} ${HANG - 28}`} p={prog(f, 0, 20)} f={f} width={4} nodes={[{x: 866, y: 1000, at: 0.4}]} />
          <line x1={LX} y1={HANG - 40} x2={LX} y2={HANG} stroke={S.indigoDark} strokeWidth={8} />
          <g transform={`translate(${LX} ${HANG}) rotate(${swing})`}>
            <Lantern f={f} lit={lit} />
          </g>
          {/* log bench */}
          <rect x={210} y={BENCH - 10} width={560} height={64} rx={32} fill={S.goldDeep} stroke={S.goldDark} strokeWidth={4} />
          <ellipse cx={240} cy={BENCH + 22} rx={22} ry={30} fill={S.goldDark} stroke={S.goldDeep} strokeWidth={3} />
          <ellipse cx={240} cy={BENCH + 22} rx={11} ry={16} fill="none" stroke={S.goldDeep} strokeWidth={3} />
          <path d="M320 1400 H460 M520 1420 H700" stroke={S.goldDark} strokeWidth={4} strokeLinecap="round" />
        </svg>
        <Fold f={f} at={1} ox={330} oy={BENCH}>
          <At x={320} y={BENCH + 4} s={0.95}>
            <GoldChar f={f} sitting look={gLook} lookY={lookY} mood={f >= T.most ? 'smile' : 'calm'} glow={0.35 * lit} blinkOffset={20} />
          </At>
        </Fold>
        <Fold f={f} at={3} ox={640} oy={BENCH}>
          <At x={655} y={BENCH + 30} s={0.9} sy={f >= T.most && f < T.most + 16 ? 1 - 0.06 * Math.sin(((f - T.most) / 16) * Math.PI * 2) : 1}>
            <BtcChar f={f} look={bLook} lookY={lookY} mood={f >= T.most ? 'happy' : f >= T.answer ? 'grin' : 'wow'} glow={0.5} />
          </At>
        </Fold>
      </Layer>
      {/* question mark made of gold and teal light, turning gently between them */}
      {qIn > 0 && (
        <div style={{position: 'absolute', left: LX, top: 1050 + bob, width: 0, height: 0}}>
          <div style={{position: 'absolute', left: -220, top: -240, width: 440, height: 440, borderRadius: '50%', background: `radial-gradient(circle, ${C.teal}55 0%, ${C.gold}22 40%, transparent 70%)`, opacity: qIn}} />
          <div
            style={{
              position: 'absolute',
              left: -200,
              top: -230,
              width: 400,
              textAlign: 'center',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 330,
              lineHeight: 1,
              direction: 'rtl',
              color: 'transparent',
              backgroundImage: `linear-gradient(180deg, ${S.goldPale} 0%, ${C.gold} 38%, ${C.teal} 72%, ${C.cream} 100%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              transform: `perspective(900px) rotateY(${qAng}deg) scale(${qIn})`,
              filter: `drop-shadow(0 0 18px ${C.gold}) drop-shadow(0 0 30px ${C.teal})`,
            }}
          >
            ؟
          </div>
          <svg width={1} height={1} style={{position: 'absolute', overflow: 'visible'}}>
            {Array.from({length: 10}, (_, i) => {
              const a = f / 18 + (i / 10) * Math.PI * 2;
              return <circle key={i} cx={Math.cos(a) * 190} cy={Math.sin(a) * 70 - 20} r={i % 2 ? 6 : 4} fill={i % 2 ? C.teal : C.gold} opacity={qIn * (Math.sin(a) > -0.2 ? 1 : 0.35)} />;
            })}
          </svg>
        </div>
      )}
      <div style={{position: 'absolute', inset: 0}}>
        <Burst f={f} at={T.q + 2} x={LX} y={1050} n={30} speed={-22} life={14} colors={[C.gold, C.teal]} seed="qin" gravity={0} />
      </div>
      <Dust f={f} n={30} seed="s7d" color={S.goldPale} />
      <Title text="افهم قبل أن تقرر" f={f} at={T.understand} x={PW / 2} y={300} size={112} glow={`${C.coral}77`} />
      <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
        <path d={`M${PW / 2 + 300} 395 Q${PW / 2} 425 ${PW / 2 - 300} 395`} pathLength={1} stroke={C.coral} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={`${prog(f, T.understand + 6, 10)} 2`} />
      </svg>
    </div>
  );
};

export const s7Cues: Cue[] = [
  {at: 2, src: 'lantern', vol: 0.5},
  {at: 5, src: 'warm-chime', vol: 0.5},
  {at: T.q + 2, src: 'sparkle-soft', vol: 0.5},
  {at: T.differs, src: 'pop-0', vol: 0.25},
  {at: T.understand, src: 'pop-2', vol: 0.5},
  {at: T.understand + 4, src: 'chime-2', vol: 0.45},
];
