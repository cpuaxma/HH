import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile} from 'remotion';
import {clamp, draw, lerp, ramp, shake, tickValue} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Calendar, Waiting} from '../components/Calendar';
import {Desk, Figure, clickPose, mixPose, relaxedPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Caption, Digits, Hi, Label} from '../components/Text';
import {Arrow, Glass, Toast, TradeButton} from '../components/UI';
import {fmtMoney, fmtSigned, useCopy} from '../look';
import {BEAT, CUT} from '../timeline';
import {C, CX, TEXT_GLOW, rgbOf} from '../theme';
import {ZOOM_FIG} from './S3Bleed';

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

const CH = {x: 130, y: 640, w: 820, h: 330};
const PL = {x: 40, y: 64, w: 740, h: 240};
const LEVEL_Y = PL.y + PL.h * 0.74; // "his line"
const TOUCH_X = PL.x + PL.w * 0.5;
const LOW = 1000; // y of the button / balance row

// Price drifts down to his line, tags it, then (after the buy) rips higher.
const wig = (u: number) => Math.sin(u * 19) * 9 + Math.sin(u * 41) * 4;
const DOWN = Array.from({length: 40}, (_, i) => {
  const u = i / 39;
  const x = PL.x + u * (TOUCH_X - PL.x);
  const y = lerp(PL.y + PL.h * 0.14, LEVEL_Y, Math.pow(u, 1.3)) + wig(u) * (1 - u);
  return [x, y] as [number, number];
});
const UP = Array.from({length: 40}, (_, i) => {
  const u = i / 39;
  const x = TOUCH_X + u * (PL.x + PL.w - TOUCH_X);
  const y = lerp(LEVEL_Y, PL.y + 6, Math.pow(u, 0.85)) + wig(u + 0.3) * 0.6 * u;
  return [x, y] as [number, number];
});
const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
const headOf = (pts: [number, number][], p: number) => pts[Math.min(pts.length - 1, Math.floor(p * (pts.length - 1)))];

// 11–19s: the patient trader. Waits Mon–Thu, price hits his line, one BUY click, then the payoff.
export const S4Setup: React.FC = () => {
  const {f} = useShot();
  const {t, lang, look} = useCopy();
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
  const downP = ramp(f, B.lineCap + 2, B.touch, (x) => x);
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
  const num: React.CSSProperties = {fontFamily: look.fontTitle, fontWeight: look.titleWeight, lineHeight: 1.1};
  const start = look.dir === 'rtl' ? 'right' : 'left';
  const end = look.dir === 'rtl' ? 'left' : 'right';

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + punch * 0.04})`, transformOrigin: `${CX}px ${LOW + 100}px`}}>
      <Depth z={0.45}>
        <FloorGrid y={1500} opacity={0.06} />
      </Depth>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 520px 300px at ${CX}px ${LOW + 100}px, rgba(${rgbOf(C.green)},${0.32 * pulse}) 0%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <Depth z={0.92}>
        <Desk {...ZOOM_FIG} screen={0.7 + 0.3 * lean} flash={interpolate(f - B.buy, [0, 2, 14], [0, 1, 0], clamp)} flashColor={C.green} />
      </Depth>
      <Depth z={1}>
        <Figure {...ZOOM_FIG} pose={pose} />
      </Depth>
      <Depth z={1.4}>
        {/* captions */}
        <Caption f={f} at={B.waited} out={B.lineCap - 6} lines={[t.waited]} size={140} y={380} />
        <Caption f={f} at={B.lineCap} out={B.buy - 4} lines={t.lineCap} size={116} />
        <Caption f={f} at={B.buy} out={B.countB - 4} lines={[t.oneClick]} size={140} y={380} />
        <Caption f={f} at={B.countB} lines={[t.made[0], <Hi key="m" c={C.green}>{t.made[1]}</Hi>]} size={130} />

        {/* Mon -> Thu */}
        <div style={{opacity: 1 - calOut, transform: `scale(${1 - calOut * 0.15})`, transformOrigin: `${CX}px 800px`}}>
          <Calendar f={f} at={B.days} p={ramp(f, -6, 10)} x={CX - 250} y={620} w={500} h={320} size={170} />
          <div style={{position: 'absolute', left: CX - 250, width: 500, top: 966, textAlign: 'center'}}>
            <Waiting f={f} size={56} />
          </div>
        </div>

        {/* price hits his line */}
        <Glass x={CH.x} y={CH.y + bob(0)} w={CH.w} h={CH.h} p={chartP}>
          {look.miran ? (
            <div dir="rtl" style={{position: 'absolute', [start]: 20, top: 14, display: 'flex', alignItems: 'center', gap: 10}}>
              <Img src={staticFile('miran-logo.png')} style={{width: 52, height: 52, borderRadius: '50%'}} />
              <Label size={36} color={look.accentHi} opacity={1} tracking={0}>
                {t.chartTag}
              </Label>
            </div>
          ) : null}
          <svg width={CH.w} height={CH.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <path
              d={`M${PL.x} ${LEVEL_Y} L${PL.x + PL.w} ${LEVEL_Y}`}
              stroke={C.white}
              strokeWidth={3}
              strokeDasharray="14 12"
              style={{filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'}}
              opacity={ramp(f, B.lineCap, B.lineCap + 10)}
            />
            <path d={path(DOWN)} fill="none" stroke={C.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 7px rgba(255,255,255,0.7))'}} {...draw(downP)} />
            {upP > 0.001 ? (
              <path d={path(UP)} fill="none" stroke={C.green} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" style={{filter: `drop-shadow(0 0 10px ${C.green})`}} {...draw(upP)} />
            ) : null}
            {downP > 0.01
              ? (() => {
                  const h = upP > 0.001 ? headOf(UP, upP) : headOf(DOWN, downP);
                  const c = upP > 0.001 ? C.green : C.white;
                  return <circle cx={h[0]} cy={h[1]} r={10} fill={c} style={{filter: `drop-shadow(0 0 10px ${c})`}} />;
                })()
              : null}
            {touchAge >= 0 && touchAge < 40
              ? [0, 9].map((o) => {
                  const a = touchAge - o;
                  if (a < 0) return null;
                  return <circle key={o} cx={TOUCH_X} cy={LEVEL_Y} r={10 + a * 2.6} fill="none" stroke={C.white} strokeWidth={3} opacity={interpolate(a, [0, 26], [0.9, 0], clamp)} />;
                })
              : null}
            {f >= B.buy ? (
              <g transform={`translate(${TOUCH_X} ${LEVEL_Y})`} opacity={ramp(f, B.buy, B.buy + 6)}>
                <circle r={11} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />
              </g>
            ) : null}
          </svg>
          {/* "his line" tag (HTML so Arabic shapes correctly) */}
          <div
            style={{
              position: 'absolute',
              [end]: 34,
              top: LEVEL_Y + 14,
              padding: '4px 16px',
              borderRadius: 10,
              border: '2px solid rgba(255,255,255,0.7)',
              background: 'rgba(0,0,0,0.75)',
              opacity: ramp(f, B.lineCap + 6, B.lineCap + 14),
            }}
          >
            <Label size={30} opacity={1} tracking={0.08}>
              {t.hisLine}
            </Label>
          </div>
          {/* entry tag */}
          <div
            style={{
              position: 'absolute',
              left: TOUCH_X - 60,
              width: 120,
              top: LEVEL_Y - 74,
              textAlign: 'center',
              opacity: ramp(f, B.buy, B.buy + 6),
              transform: `scale(${interpolate(f - B.buy, [0, 3, 8], [0.6, 1.1, 1], clamp)})`,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                padding: '2px 18px',
                borderRadius: 11,
                background: C.green,
                boxShadow: `0 0 16px ${C.green}`,
                fontFamily: look.fontTitle,
                fontWeight: look.titleWeight,
                fontSize: 32 * look.titleScale,
                lineHeight: 1.35,
                color: '#000',
              }}
            >
              {t.buy}
            </span>
          </div>
        </Glass>

        {/* the one button */}
        <div style={{opacity: 1 - btnOut, transform: `translateY(${btnOut * 50}px)`}}>
          <div style={{position: 'absolute', left: CX - 250, top: LOW + 12 + bob(2), opacity: ramp(f, B.touch - 6, B.touch + 4)}}>
            <TradeButton side="BUY" w={500} h={130} size={80} press={f - B.buy} />
          </div>
          <Toast age={f - B.buy - 2} x={CX + 190} y={1230} side="BUY" rise={50} life={34} scale={1.0} />
        </div>

        {/* payoff balance */}
        <Glass
          x={CX - 370}
          y={LOW}
          w={740}
          h={196}
          p={ramp(f, B.payoff - 2, B.payoff + 14)}
          title={t.balance}
          color={pulse > 0.02 ? C.green : undefined}
          glow={1 + pulse * 2.5}
          style={{transform: `scale(${1 + cardBump * 0.05})`}}
        >
          <div style={{position: 'absolute', left: 0, right: 0, top: 40, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24, direction: 'ltr'}}>
            <Arrow dir="up" color={C.green} size={92} p={ramp(f, B.countA, B.countA + 12)} />
            <span style={{...num, fontSize: 136 * look.titleScale, color: balColor, textShadow: TEXT_GLOW(rgbOf(C.green), 0.6 + gain * 0.6 + pulse)}}>
              <Digits text={fmtMoney(lang, bal)} />
            </span>
            <span style={{...num, fontSize: 62 * look.titleScale, color: C.green, opacity: gain, textShadow: TEXT_GLOW(rgbOf(C.green), 0.6)}}>
              <Digits text={fmtSigned(lang, Math.round(bal - 1000))} />
            </span>
          </div>
        </Glass>
      </Depth>
    </AbsoluteFill>
  );
};
