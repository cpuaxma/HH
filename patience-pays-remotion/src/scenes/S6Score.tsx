import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, ramp, shake, tickValue} from '../anim';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Caption, Digits, Hi, slamStyle} from '../components/Text';
import {Arrow, Glass} from '../components/UI';
import {fmtMoney, useCopy} from '../look';
import {BEAT, CUT} from '../timeline';
import {C, CX, FONT_SMALL, TEXT_GLOW, rgbOf} from '../theme';
import {COL_L, COL_R} from './S1Intro';

const CARD = {y: 560, h: 720};
const FIG_S = 0.72;
const figX = (col: {x: number; w: number}) => col.x + col.w / 2 - 143 * FIG_S;

const Result: React.FC<{
  f: number;
  at: number;
  col: {x: number; w: number};
  trades: string;
  value: string;
  dir: 'up' | 'down';
  color: string;
  pulse: number;
}> = ({f, at, col, trades, value, dir, color, pulse}) => {
  const {look} = useCopy();
  const font: React.CSSProperties = {fontFamily: look.fontTitle, fontWeight: look.titleWeight};
  return (
    <div style={{position: 'absolute', left: col.x, width: col.w, top: CARD.y + 400, textAlign: 'center'}}>
      <div dir={look.dir} style={{...slamStyle(f, at), ...font, fontSize: 72 * look.titleScale, lineHeight: 1.25, color: C.white, textShadow: TEXT_GLOW()}}>
        {trades}
      </div>
      <div style={{...slamStyle(f, at + 3), marginTop: 24, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, direction: 'ltr'}}>
        <Arrow dir={dir} color={color} size={80} p={ramp(f, at + 2, at + 14)} />
        <span style={{...font, fontSize: 112 * look.titleScale, lineHeight: 1.15, color, textShadow: TEXT_GLOW(rgbOf(color), 1 + pulse)}}>
          <Digits text={value} dw={0.5} />
        </span>
      </div>
    </div>
  );
};

// 19–22s: the answer.
export const S6Score: React.FC = () => {
  const {f} = useShot();
  const {t, lang, look} = useCopy();
  const a1 = BEAT.score1 - CUT.score;
  const a2 = BEAT.score2 - CUT.score;
  const sh = shake(f, [a1, a2], 9);
  const loss = tickValue(f, a1, a1 + 22, 0, 88);
  const win = tickValue(f, a2, a2 + 22, 0, 120);
  const pulse = interpolate(f - (a2 + 22), [0, 3, 20], [0, 1, 0.3], clamp);
  const dimLeft = ramp(f, a2 + 4, a2 + 20);
  const figD = ramp(f, -2, 26);
  const figY = CARD.y + 300;

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={1.25}>
        <Caption f={f} at={-2} lines={[t.answer[0], <Hi key="l" c={C.red}>{t.answer[1]}</Hi>]} size={100} />
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Glass x={COL_L.x} y={CARD.y} w={COL_L.w} h={CARD.h} p={ramp(f, -4, 14)} title={t.impatient} />
        </div>
        <Glass x={COL_R.x} y={CARD.y} w={COL_R.w} h={CARD.h} p={ramp(f, 0, 18)} title={t.patient} color={pulse > 0.02 ? C.green : undefined} glow={1 + pulse * 1.8} />
      </Depth>
      <Depth z={0.95}>
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Desk x={figX(COL_L)} y={figY} s={FIG_S} d={figD} />
          <Figure x={figX(COL_L)} y={figY} s={FIG_S} d={figD} pose={typingPose(f * 1.25, 1.2)} />
        </div>
        <Desk x={figX(COL_R)} y={figY} s={FIG_S} d={figD} screen={0.6} />
        <Figure x={figX(COL_R)} y={figY} s={FIG_S} d={figD} pose={relaxedPose(f + 100)} />
      </Depth>
      <Depth z={1.25}>
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Result f={f} at={a1} col={COL_L} trades={t.cardTrades[0]} value={'−' + fmtMoney(lang, Math.round(loss))} dir="down" color={C.red} pulse={0} />
        </div>
        <Result f={f} at={a2} col={COL_R} trades={t.cardTrades[1]} value={'+' + fmtMoney(lang, Math.round(win))} dir="up" color={C.green} pulse={pulse} />
        <div
          dir={look.dir}
          style={{
            position: 'absolute',
            left: CX - 400,
            width: 800,
            top: 1440,
            textAlign: 'center',
            fontFamily: lang === 'ar' ? look.fontUI : FONT_SMALL,
            fontWeight: 400,
            fontSize: 26,
            color: C.white,
            opacity: 0.42 * ramp(f, a2, a2 + 14),
          }}
        >
          {t.disclaimer}
        </div>
      </Depth>
    </AbsoluteFill>
  );
};
