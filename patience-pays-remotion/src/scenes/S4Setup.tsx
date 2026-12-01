import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {clamp, draw, lerp, ramp, shake, tickValue} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Calendar, Waiting} from '../components/Calendar';
import {Desk, Figure, clickPose, mixPose, relaxedPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Caption, Digits, Hi, money} from '../components/Text';
import {Arrow, Glass, Toast, TradeButton} from '../components/UI';
import {BEAT, CUT} from '../timeline';
import {C, FONT_TITLE, TEXT_GLOW, rgbOf} from '../theme';

// Local beats (0 = 11s). The payoff (15s) is local 120 in this same shot.
const B = {
  waited: BEAT.waited - CUT.right,
  days: BEAT.days.map((d) => d - CUT.right),
  lineCap: BEAT.lineCap - CUT.right,
  touch: BEAT.touch - CUT.right,
  buy: BEAT.buy - CUT.right,
  payoff: CUT.payoff - CUT.right,
  countA: BEAT.countStart - CUT.right,
  countB: BEAT.countEnd - CUT.right,
};

const CH = {x: 80, y: 560, w: 840, h: 370};
const PL = {x: 40, y: 40, w: 760, h: 300};
const LEVEL_Y = PL.y + PL.h * 0.72; // "his line"
const TOUCH_X = PL.x + PL.w * 0.5;

// Price drifts down to his line, tags it, then (after the buy) rips higher.
const wig = (u: number) => Math.sin(u * 19) * 10 + Math.sin(u * 41) * 5;
const DOWN = Array.from({length: 40}, (_, i) => {
  const u = i / 39;
  const x = PL.x + u * (TOUCH_X - PL.x);
  const y = lerp(PL.y + PL.h * 0.18, LEVEL_Y, Math.pow(u, 1.3)) + wig(u) * (1 - u);
  return [x, y] as [number, number];
});
const UP = Array.from({length: 40}, (_, i) => {
  const u = i / 39;
  const x = TOUCH_X + u * (PL.x + PL.w - TOUCH_X);
  const y = lerp(LEVEL_Y, PL.y + 10, Math.pow(u, 0.85)) + wig(u + 0.3) * 0.6 * u;
  return [x, y] as [number, number];
});
const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
const headOf = (pts: [number, number][], p: number) => pts[Math.min(pts.length - 1, Math.floor(p * (pts.length - 1)))];

// 11–19s: the patient trader. Waits Mon–Thu, price hits his line, one BUY click, then the payoff.
export const S4Setup: React.FC = () => {
  const {f} = useShot();
  const sh = shake(f, [B.waited, B.lineCap, B.buy, B.payoff + 2, B.countB], 8);

  // pose: relaxed -> lean in -> press -> sit back
  let pose = relaxedPose(f + 70);
  const lean = ramp(f, B.buy - 22, B.buy - 6, Easing.inOut(Easing.cubic));
  const press = interpolate(f, [B.buy - 5, B.buy, B.buy + 6], [0, 1, 0], clamp);
  const back = ramp(f, B.buy + 12, B.buy + 38, Easing.inOut(Easing.cubic));
  pose = mixPose(pose, clickPose(press), lean * (1 - back));

  // calendar hands over to the chart
  const calOut = ramp(f, B.lineCap - 6, B.lineCap + 4, Easing.in(Easing.cubic));
  const chartP = ramp(f, B.lineCap - 4, B.lineCap + 12);
  const downP = ramp(f, B.lineCap + 2, B.touch, (t) => t);
  const upP = ramp(f, B.payoff + 2, B.payoff + 70, Easing.out(Easing.quad));
  const touchAge = f - B.touch;

  // payoff
  const punch = ramp(f, B.payoff, B.payoff + 16, Easing.out(Easing.cubic));
  const btnOut = ramp(f, B.payoff - 10, B.payoff + 2, Easing.in(Easing.cubic));
  const bal = tickValue(f, B.countA, B.countB, 1000, 1120);
  const gain = ramp(f, B.countA, B.countA + 5);
  const pulse = interpolate(f - B.countB, [0, 3, 30], [0, 1, 0.25], clamp);
  const cardBump = interpolate(f - B.countB, [0, 3, 12], [0, 1, 0], clamp);
  const balColor = `rgb(${Math.round(255 - (255 - 34) * gain)}, ${Math.round(255 - (255 - 197) * gain)}, ${Math.round(255 - (255 - 94) * gain)})`;
  const bob = (k: number) => Math.sin((f + k * 25) / 22) * 4;

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + punch * 0.04})`, transformOrigin: '500px 1060px'}}>
      <Depth z={0.45}>
        <FloorGrid y={1480} opacity={0.06} />
      </Depth>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 520px 300px at 500px 1060px, rgba(${rgbOf(C.green)},${0.32 * pulse}) 0%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <Depth z={0.92}>
        <Desk x={230} y={1398} s={1.15} screen={0.7 + 0.3 * lean} flash={interpolate(f - B.buy, [0, 2, 14], [0, 1, 0], clamp)} flashColor={C.green} />
      </Depth>
      <Depth z={1}>
        <Figure x={230} y={1398} s={1.15} pose={pose} />
      </Depth>
      <Depth z={1.4}>
        {/* captions */}
        <Caption f={f} at={B.waited} out={B.lineCap - 6} lines={['HE WAITED.']} size={150} y={300} />
        <Caption f={f} at={B.lineCap} out={B.buy - 4} lines={['UNTIL THE PRICE', 'HIT HIS LINE.']} size={116} />
        <Caption f={f} at={B.buy} out={B.countB - 4} lines={['ONE CLICK.']} size={150} y={300} />
        <Caption f={f} at={B.countB} lines={['HE MADE', <Hi key="m" c={C.green}>$120.</Hi>]} size={130} />

        {/* Mon -> Thu */}
        <div style={{opacity: 1 - calOut, transform: `scale(${1 - calOut * 0.15})`, transformOrigin: '500px 760px'}}>
          <Calendar f={f} at={B.days} p={ramp(f, -6, 10)} x={250} y={570} w={500} h={330} size={170} />
          <div style={{position: 'absolute', left: 250, width: 500, top: 930, textAlign: 'center'}}>
            <Waiting f={f} size={56} />
          </div>
        </div>

        {/* price hits his line */}
        <Glass x={CH.x} y={CH.y + bob(0)} w={CH.w} h={CH.h} p={chartP}>
          <svg width={CH.w} height={CH.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <path
              d={`M${PL.x} ${LEVEL_Y} L${PL.x + PL.w} ${LEVEL_Y}`}
              stroke={C.white}
              strokeWidth={3}
              strokeDasharray="14 12"
              style={{filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'}}
              opacity={ramp(f, B.lineCap, B.lineCap + 10)}
            />
            <g opacity={ramp(f, B.lineCap + 6, B.lineCap + 14)}>
              <rect x={PL.x + PL.w - 150} y={LEVEL_Y + 14} width={150} height={44} rx={10} fill="rgba(0,0,0,0.75)" stroke={C.white} strokeOpacity={0.7} strokeWidth={2} />
              <text x={PL.x + PL.w - 75} y={LEVEL_Y + 47} textAnchor="middle" fill={C.white} style={{fontFamily: "'Anton'", fontSize: 28, letterSpacing: 2}}>
                HIS LINE
              </text>
            </g>
            <path d={path(DOWN)} fill="none" stroke={C.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 7px rgba(255,255,255,0.7))'}} {...draw(downP)} />
            {upP > 0.001 ? (
              <path d={path(UP)} fill="none" stroke={C.green} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" style={{filter: `drop-shadow(0 0 10px ${C.green})`}} {...draw(upP)} />
            ) : null}
            {downP > 0.01 ? (
              (() => {
                const h = upP > 0.001 ? headOf(UP, upP) : headOf(DOWN, downP);
                return <circle cx={h[0]} cy={h[1]} r={10} fill={upP > 0.001 ? C.green : C.white} style={{filter: `drop-shadow(0 0 10px ${upP > 0.001 ? C.green : C.white})`}} />;
              })()
            ) : null}
            {/* the touch */}
            {touchAge >= 0 && touchAge < 40
              ? [0, 9].map((o) => {
                  const a = touchAge - o;
                  if (a < 0) return null;
                  return <circle key={o} cx={TOUCH_X} cy={LEVEL_Y} r={10 + a * 2.6} fill="none" stroke={C.white} strokeWidth={3} opacity={interpolate(a, [0, 26], [0.9, 0], clamp)} />;
                })
              : null}
            {/* entry marker */}
            {f >= B.buy ? (
              <g transform={`translate(${TOUCH_X} ${LEVEL_Y})`} opacity={ramp(f, B.buy, B.buy + 6)}>
                <circle r={11} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />
                <g transform="translate(-50 -78)">
                  <rect width={100} height={46} rx={11} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />
                  <text x={50} y={35} textAnchor="middle" fill="#000" style={{fontFamily: "'Anton'", fontSize: 32, letterSpacing: 2}}>
                    BUY
                  </text>
                </g>
              </g>
            ) : null}
          </svg>
        </Glass>

        {/* the one button */}
        <div style={{opacity: 1 - btnOut, transform: `translateY(${btnOut * 50}px)`}}>
          <div style={{position: 'absolute', left: 250, top: 972 + bob(2), opacity: ramp(f, B.touch - 6, B.touch + 4)}}>
            <TradeButton side="BUY" w={500} h={130} size={80} press={f - B.buy} />
          </div>
          <Toast age={f - B.buy - 2} x={735} y={1225} side="BUY" rise={50} life={34} scale={1.05} />
        </div>

        {/* payoff balance */}
        <Glass
          x={130}
          y={965}
          w={740}
          h={210}
          p={ramp(f, B.payoff - 2, B.payoff + 14)}
          title="BALANCE"
          color={pulse > 0.02 ? C.green : C.cyan}
          glow={1 + pulse * 2.5}
          style={{transform: `scale(${1 + cardBump * 0.05})`}}
        >
          <div style={{position: 'absolute', left: 0, right: 0, top: 40, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24}}>
            <Arrow dir="up" color={C.green} size={96} p={ramp(f, B.countA, B.countA + 12)} />
            <span style={{fontFamily: FONT_TITLE, fontSize: 140, lineHeight: '150px', color: balColor, textShadow: TEXT_GLOW(rgbOf(C.green), 0.6 + gain * 0.6 + pulse)}}>
              <Digits text={money(bal)} />
            </span>
            <span style={{fontFamily: FONT_TITLE, fontSize: 64, color: C.green, opacity: gain, textShadow: TEXT_GLOW(rgbOf(C.green), 0.6)}}>
              <Digits text={`+$${Math.round(bal - 1000)}`} />
            </span>
          </div>
        </Glass>
      </Depth>
    </AbsoluteFill>
  );
};
