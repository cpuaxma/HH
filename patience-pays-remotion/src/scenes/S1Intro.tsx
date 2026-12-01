import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, draw, ramp, rand, shake} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Digits, Label, Slam, money, slamStyle} from '../components/Text';
import {Glass, Toast} from '../components/UI';
import {Waiting} from '../components/Calendar';
import {BEAT} from '../timeline';
import {C, FONT_TITLE, HEIGHT, LINE_GLOW, TEXT_GLOW, WIDTH} from '../theme';

const L = {x: 70, w: 400};
const R = {x: 543, w: 380};
const DIV = 506;

// Toasts from the left laptop: a burst during the hook, then a steady drip
export const INTRO_TOASTS = [...BEAT.hookTrades.filter((_, i) => i % 3 === 0), 44, 58, 70, 83, 97, 108, 121, 133, 146, 158];

const BigStat: React.FC<{x: number; w: number; y: number; p: number; num: React.ReactNode; word: string; bump?: number; numStyle?: React.CSSProperties}> = ({
  x,
  w,
  y,
  p,
  num,
  word,
  bump = 0,
  numStyle,
}) => (
  <Glass x={x} y={y} w={w} h={150} p={p}>
    <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, ...numStyle}}>
      <span
        style={{
          fontFamily: FONT_TITLE,
          fontSize: 112,
          lineHeight: 1,
          color: C.white,
          textShadow: TEXT_GLOW(),
          transform: `scale(${1 + bump * 0.15})`,
          display: 'inline-block',
        }}
      >
        {num}
      </span>
      <span style={{fontFamily: FONT_TITLE, fontSize: 64, lineHeight: 1, color: C.white, opacity: 0.85, textShadow: TEXT_GLOW()}}>{word}</span>
    </div>
  </Glass>
);

// 0–5.5s: the hook ("WHO MADE MORE MONEY?") and the setup ("SAME WEEK. SAME $1,000.") on one split screen.
export const S1Intro: React.FC = () => {
  const {f} = useShot();
  const sh = shake(f, [BEAT.hookOne, BEAT.hookQ, BEAT.same1, BEAT.same2], 10);
  const done = BEAT.hookTrades.filter((t) => t <= f);
  const n = Math.max(1, done.length);
  const lastT = done[done.length - 1] ?? -99;
  const bump = interpolate(f - lastT, [0, 1, 4], [0, 1, 0], clamp);
  const flash = INTRO_TOASTS.some((a) => f - a >= 0 && f - a < 3) ? 1 : 0;
  const balP = ramp(f, BEAT.same2 - 2, BEAT.same2 + 12);

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={0.45}>
        <FloorGrid y={1420} opacity={0.06} />
      </Depth>
      <Depth z={0.9}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, filter: LINE_GLOW}}>
          <path d={`M${DIV} 590 L${DIV} 1470`} stroke={C.white} strokeOpacity={0.28} strokeWidth={2} {...draw(ramp(f, 0, 14))} />
        </svg>
      </Depth>
      <Depth z={0.92}>
        <Desk x={150} y={1335} s={0.95} d={ramp(f, 0, 12)} flash={flash} flashColor={C.cyan} />
        <Desk x={600} y={1335} s={0.95} d={ramp(f, 0, 12)} screen={0.55} />
      </Depth>
      <Depth z={1}>
        <Figure x={150} y={1335} s={0.95} d={ramp(f, 0, 10)} pose={typingPose(f * 1.3 + 30, 1.3)} />
        <Figure x={600} y={1335} s={0.95} d={ramp(f, 0, 10)} pose={relaxedPose(f + 40)} />
      </Depth>
      <Depth z={1.35}>
        {/* the question */}
        <Slam f={f} at={BEAT.hookQ} y={262} size={136} out={BEAT.same1 - 6}>
          WHO MADE
        </Slam>
        <Slam f={f} at={BEAT.hookQ + 3} y={400} size={136} out={BEAT.same1 - 6}>
          MORE MONEY?
        </Slam>
        {/* the setup */}
        <Slam f={f} at={BEAT.same1} y={262} size={136}>
          SAME WEEK.
        </Slam>
        <Slam f={f} at={BEAT.same2} y={400} size={136}>
          SAME $1,000.
        </Slam>

        <BigStat x={L.x} w={L.w} y={600} p={ramp(f, 0, 8)} num={<Digits text={String(n)} dw={0.5} />} word={n === 1 ? 'TRADE' : 'TRADES'} bump={bump} numStyle={{opacity: done.length ? 1 : 0}} />
        <BigStat x={R.x} w={R.w} y={600} p={ramp(f, 2, 10)} num="1" word="TRADE" numStyle={slamStyle(f, BEAT.hookOne, 1.6)} />

        {/* starting balance, shown with "SAME $1,000." */}
        {[L, R].map((c, i) => (
          <Glass key={i} x={c.x} y={778} w={c.w} h={112} p={balP} r={18}>
            <div style={{position: 'absolute', left: 24, top: 42}}>
              <Label size={30} opacity={0.7}>
                START
              </Label>
            </div>
            <div style={{position: 'absolute', right: 24, top: 12, fontFamily: FONT_TITLE, fontSize: 74, lineHeight: '88px', color: C.white, textShadow: TEXT_GLOW()}}>
              <Digits text={money(1000)} />
            </div>
          </Glass>
        ))}

        {INTRO_TOASTS.map((a, i) => (
          <Toast key={i} age={f - a} x={262 + (rand(i * 4.1) - 0.5) * 70} y={1150} side={rand(i * 9.3) > 0.5 ? 'BUY' : 'SELL'} rise={180} life={28} scale={0.78} />
        ))}
        <div style={{position: 'absolute', left: R.x, width: R.w, top: 1010, textAlign: 'center', opacity: ramp(f, 30, 40)}}>
          <span style={{opacity: 0.9}}>
            <Waiting f={f} size={46} />
          </span>
        </div>
      </Depth>
    </AbsoluteFill>
  );
};
