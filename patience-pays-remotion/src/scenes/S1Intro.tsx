import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, draw, ramp, rand, shake} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Waiting} from '../components/Calendar';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Caption, Digits, Label, Slam, slamStyle} from '../components/Text';
import {Glass, Toast} from '../components/UI';
import {fmtMoney, fmtNum, useCopy} from '../look';
import {BEAT} from '../timeline';
import {C, CX, HEIGHT, LINE_GLOW, TEXT_GLOW, WIDTH} from '../theme';

// Two columns, mirrored about the frame centre
export const COL_L = {x: 130, w: 390};
export const COL_R = {x: 560, w: 390};
const FIG_Y = 1370;
const FIG_S = 0.95;
// the desk set spans local x -44..330, so this centres it in its column
const figX = (col: {x: number; w: number}) => col.x + col.w / 2 - 143 * FIG_S;

// Toasts from the left laptop: a burst during the hook, then a steady drip
export const INTRO_TOASTS = [...BEAT.hookTrades.filter((_, i) => i % 3 === 0), 44, 58, 70, 83, 97, 108, 121, 133, 146, 158];

const BigStat: React.FC<{col: {x: number; w: number}; y: number; p: number; num: React.ReactNode; word: string; bump?: number; contentStyle?: React.CSSProperties}> = ({
  col,
  y,
  p,
  num,
  word,
  bump = 0,
  contentStyle,
}) => {
  const {look} = useCopy();
  return (
    <Glass x={col.x} y={y} w={col.w} h={150} p={p}>
      <div dir={look.dir} style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, ...contentStyle}}>
        {num ? (
          <span
            style={{
              fontFamily: look.fontTitle,
              fontWeight: look.titleWeight,
              fontSize: 112 * look.titleScale,
              lineHeight: 1,
              color: C.white,
              textShadow: TEXT_GLOW(),
              transform: `scale(${1 + bump * 0.15})`,
              display: 'inline-block',
            }}
          >
            {num}
          </span>
        ) : null}
        <span
          style={{
            fontFamily: look.fontTitle,
            fontWeight: look.titleWeight,
            fontSize: (look.lang === 'ar' ? 70 : 64) * look.titleScale,
            lineHeight: 1.2,
            color: C.white,
            opacity: 0.88,
            textShadow: TEXT_GLOW(),
            whiteSpace: 'nowrap',
          }}
        >
          {word}
        </span>
      </div>
    </Glass>
  );
};

// 0–5.5s: the hook ("WHO MADE MORE MONEY?") and the setup ("SAME WEEK. SAME $1,000.") on one split screen.
export const S1Intro: React.FC = () => {
  const {f} = useShot();
  const {t, lang, look} = useCopy();
  const sh = shake(f, [BEAT.hookOne, BEAT.hookQ, BEAT.same1, BEAT.same2], 10);
  const done = BEAT.hookTrades.filter((x) => x <= f);
  const n = Math.max(1, done.length);
  const lastT = done[done.length - 1] ?? -99;
  const bump = interpolate(f - lastT, [0, 1, 4], [0, 1, 0], clamp);
  const flash = INTRO_TOASTS.some((a) => f - a >= 0 && f - a < 3) ? 1 : 0;
  const balP = ramp(f, BEAT.same2 - 2, BEAT.same2 + 12);
  const lx = figX(COL_L);
  const rx = figX(COL_R);

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={0.45}>
        <FloorGrid y={1450} opacity={0.06} />
      </Depth>
      <Depth z={0.9}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, filter: LINE_GLOW}}>
          <path d={`M${CX} 640 L${CX} 1490`} stroke={C.white} strokeOpacity={0.28} strokeWidth={2} {...draw(ramp(f, 0, 14))} />
        </svg>
      </Depth>
      <Depth z={0.92}>
        <Desk x={lx} y={FIG_Y} s={FIG_S} d={ramp(f, 0, 12)} flash={flash} />
        <Desk x={rx} y={FIG_Y} s={FIG_S} d={ramp(f, 0, 12)} screen={0.55} />
      </Depth>
      <Depth z={1}>
        <Figure x={lx} y={FIG_Y} s={FIG_S} d={ramp(f, 0, 10)} pose={typingPose(f * 1.3 + 30, 1.3)} />
        <Figure x={rx} y={FIG_Y} s={FIG_S} d={ramp(f, 0, 10)} pose={relaxedPose(f + 40)} />
      </Depth>
      <Depth z={1.35}>
        <Caption f={f} at={BEAT.hookQ} out={BEAT.same1 - 6} lines={t.hookQ} size={t.hookQ.length === 1 ? 168 : 136} y={t.hookQ.length === 1 ? 380 : 320} />
        <Slam f={f} at={BEAT.same1} y={320} size={136}>
          {t.same1}
        </Slam>
        <Slam f={f} at={BEAT.same2} y={320 + 136 * look.titleScale * look.lineGap} size={136}>
          {t.same2}
        </Slam>

        <BigStat
          col={COL_L}
          y={660}
          p={ramp(f, 0, 8)}
          num={<Digits text={fmtNum(lang, n)} dw={0.5} />}
          word={t.trades(n)}
          bump={bump}
          contentStyle={{opacity: done.length ? 1 : 0}}
        />
        <BigStat col={COL_R} y={660} p={ramp(f, 2, 10)} num={t.oneTrade.num} word={t.oneTrade.word} contentStyle={slamStyle(f, BEAT.hookOne, 1.6)} />

        {/* starting balance, shown with "SAME $1,000." */}
        {[COL_L, COL_R].map((c, i) => (
          <Glass key={i} x={c.x} y={836} w={c.w} h={112} p={balP} r={18}>
            <div style={{position: 'absolute', inset: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: lang === 'ar' ? 'rtl' : 'ltr'}}>
              <Label size={30} opacity={0.7}>
                {t.start}
              </Label>
              <span style={{fontFamily: look.fontTitle, fontWeight: look.titleWeight, fontSize: 74 * look.titleScale, lineHeight: '88px', color: C.white, textShadow: TEXT_GLOW()}}>
                <Digits text={fmtMoney(lang, 1000)} />
              </span>
            </div>
          </Glass>
        ))}

        {INTRO_TOASTS.map((a, i) => (
          <Toast key={i} age={f - a} x={COL_L.x + COL_L.w / 2 + (rand(i * 4.1) - 0.5) * 60} y={1185} side={rand(i * 9.3) > 0.5 ? 'BUY' : 'SELL'} rise={170} life={28} scale={0.74} />
        ))}
        <div style={{position: 'absolute', left: COL_R.x, width: COL_R.w, top: 1040, textAlign: 'center', opacity: ramp(f, 30, 40)}}>
          <Waiting f={f} size={46} />
        </div>
      </Depth>
    </AbsoluteFill>
  );
};
