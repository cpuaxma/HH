import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, ramp, shake, tickValue} from '../anim';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Digits, Label, slamStyle} from '../components/Text';
import {Arrow, Glass} from '../components/UI';
import {BEAT, CUT} from '../timeline';
import {C, CX, FONT_SMALL, FONT_TITLE, SAFE, TEXT_GLOW, rgbOf} from '../theme';

const CARD = {y: 410, h: 800, w: 420};
const LX = 66;
const RX = 520;

const Result: React.FC<{
  f: number;
  at: number;
  x: number;
  trades: string;
  value: string;
  dir: 'up' | 'down';
  color: string;
  pulse: number;
}> = ({f, at, x, trades, value, dir, color, pulse}) => {
  const st = slamStyle(f, at);
  return (
    <div style={{position: 'absolute', left: x, width: CARD.w, top: CARD.y + 470, textAlign: 'center'}}>
      <div style={{...st, fontFamily: FONT_TITLE, fontSize: 76, lineHeight: 1, color: C.white, textShadow: TEXT_GLOW()}}>{trades}</div>
      <div
        style={{
          ...slamStyle(f, at + 3),
          marginTop: 34,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Arrow dir={dir} color={color} size={82} p={ramp(f, at + 2, at + 14)} />
        <span style={{fontFamily: FONT_TITLE, fontSize: 120, lineHeight: 1, color, textShadow: TEXT_GLOW(rgbOf(color), 1 + pulse)}}>
          <Digits text={value} dw={0.5} />
        </span>
      </div>
    </div>
  );
};

// 19–22s: the scoreboard.
export const S6Score: React.FC = () => {
  const {f} = useShot();
  const a1 = BEAT.score1 - CUT.score;
  const a2 = BEAT.score2 - CUT.score;
  const sh = shake(f, [a1, a2], 9);
  const loss = tickValue(f, a1, a1 + 22, 0, 8.8);
  const win = tickValue(f, a2, a2 + 22, 0, 12);
  const pulse = interpolate(f - (a2 + 22), [0, 3, 20], [0, 1, 0.3], clamp);
  const dimLeft = ramp(f, a2 + 4, a2 + 20);
  const figD = ramp(f, -2, 26);

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={1.25}>
        <div style={{position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: 300, textAlign: 'center', opacity: ramp(f, 0, 10)}}>
          <Label size={46} tracking={0.22} opacity={0.75}>
            SAME WEEK · SAME $1,000
          </Label>
        </div>
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Glass x={LX} y={CARD.y} w={CARD.w} h={CARD.h} p={ramp(f, -4, 14)} title="TRADER A" />
        </div>
        <Glass
          x={RX}
          y={CARD.y}
          w={CARD.w}
          h={CARD.h}
          p={ramp(f, 0, 18)}
          title="TRADER B"
          color={pulse > 0.02 ? C.green : C.cyan}
          glow={1 + pulse * 1.8}
        />
      </Depth>
      <Depth z={0.95}>
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Desk x={LX + 90} y={CARD.y + 330} s={0.72} d={figD} />
          <Figure x={LX + 90} y={CARD.y + 330} s={0.72} d={figD} pose={typingPose(f * 1.25, 1.2)} />
        </div>
        <Desk x={RX + 90} y={CARD.y + 330} s={0.72} d={figD} screen={0.6} />
        <Figure x={RX + 90} y={CARD.y + 330} s={0.72} d={figD} pose={relaxedPose(f + 100)} />
      </Depth>
      <Depth z={1.25}>
        <div style={{opacity: 1 - dimLeft * 0.35}}>
          <Result f={f} at={a1} x={LX} trades="20 TRADES" value={`−${loss.toFixed(1)}%`} dir="down" color={C.red} pulse={0} />
        </div>
        <Result f={f} at={a2} x={RX} trades="1 TRADE" value={`+${Math.round(win)}%`} dir="up" color={C.green} pulse={pulse} />
        <div
          style={{
            position: 'absolute',
            left: CX - 400,
            width: 800,
            top: 1452,
            textAlign: 'center',
            fontFamily: FONT_SMALL,
            fontSize: 26,
            letterSpacing: '0.02em',
            color: C.white,
            opacity: 0.42 * ramp(f, a2, a2 + 14),
          }}
        >
          Illustrative example. Not financial advice.
        </div>
      </Depth>
    </AbsoluteFill>
  );
};
