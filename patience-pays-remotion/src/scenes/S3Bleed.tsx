import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, draw, ramp, rand, shake, tickValue} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Caption, Digits, Hi, Label} from '../components/Text';
import {Arrow, Glass, Toast} from '../components/UI';
import {fmtMoney, fmtPad2, fmtSigned, useCopy} from '../look';
import {BEAT, CUT} from '../timeline';
import {C, CX, TEXT_GLOW, rgbOf} from '../theme';

const BLEED = {a: BEAT.bleedA - CUT.left, b: BEAT.bleedB - CUT.left};
const TRADES = BEAT.leftTrades.map((t) => t - CUT.left);
const CH = {x: 130, y: 640, w: 820, h: 300};
const PLOT = {x: 30, y: 96, w: 760, h: 180};
export const ZOOM_FIG = {x: CX - 143 * 1.15, y: 1410, s: 1.15};

// Money line: choppy, but always drifting lower
const N = 60;
const PTS = Array.from({length: N}, (_, i) => {
  const u = i / (N - 1);
  const trend = 0.06 + 0.84 * Math.pow(u, 0.9);
  const chop = (rand(i * 2.7) - 0.5) * 0.16 + Math.sin(i * 1.3) * 0.04;
  return [PLOT.x + u * PLOT.w, PLOT.y + (trend + chop * (0.4 + u * 0.6)) * PLOT.h] as [number, number];
});
const LINE = PTS.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

// 5.5–11s: zoom on the impatient trader. Twenty clicks; the balance bleeds $1,000 -> $912.
export const S3Bleed: React.FC = () => {
  const {f} = useShot();
  const {t, lang, look} = useCopy();
  const c1 = BEAT.leftCap1 - CUT.left;
  const c2 = BEAT.leftCap2 - CUT.left;
  const sh = shake(f, [c1, c2], 9);
  const lineP = ramp(f, BLEED.a - 8, BLEED.b, (x) => x);
  const head = PTS[Math.min(N - 1, Math.floor(lineP * (N - 1)))];
  const bal = tickValue(f, BLEED.a, BLEED.b, 1000, 912);
  const redK = ramp(f, BLEED.a, BLEED.a + 6);
  const col = `rgb(255, ${Math.round(255 - (255 - 59) * redK)}, ${Math.round(255 - (255 - 59) * redK)})`;
  const count = TRADES.filter((x) => x <= f).length;
  const lastT = [...TRADES].reverse().find((x) => x <= f) ?? -99;
  const bump = interpolate(f - lastT, [0, 1, 5], [0, 1, 0], clamp);
  const num: React.CSSProperties = {fontFamily: look.fontTitle, fontWeight: look.titleWeight, lineHeight: 1.1};
  const laptopTop = {x: ZOOM_FIG.x + 222 * ZOOM_FIG.s, y: ZOOM_FIG.y - 116 * ZOOM_FIG.s};

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={0.45}>
        <FloorGrid y={1500} opacity={0.06} />
      </Depth>
      <Depth z={0.92}>
        <Desk {...ZOOM_FIG} flash={f - lastT >= 0 && f - lastT < 3 ? 1 : 0} flashColor={C.red} />
      </Depth>
      <Depth z={1}>
        <Figure {...ZOOM_FIG} pose={typingPose(f * 1.25 + 90, 1.25)} />
      </Depth>
      <Depth z={1.4}>
        <Caption f={f} at={c1} out={c2 - 6} lines={t.leftCap1} />
        <Caption f={f} at={c2} lines={[t.leftCap2[0], <Hi key="c" c={C.red}>{t.leftCap2[1]}</Hi>]} />

        <Glass x={CH.x} y={CH.y + Math.sin(f / 20) * 4} w={CH.w} h={CH.h} p={ramp(f, -6, 12)}>
          <div dir={look.dir} style={{position: 'absolute', [look.dir === 'rtl' ? 'right' : 'left']: 28, top: 18, display: 'flex', alignItems: 'center', gap: 14}}>
            <Label size={36} opacity={0.75}>
              {t.tradesLabel}
            </Label>
            <span style={{...num, fontSize: 64 * look.titleScale, color: C.white, textShadow: TEXT_GLOW(), display: 'inline-block', transform: `scale(${1 + bump * 0.18})`}}>
              <Digits text={fmtPad2(lang, count)} dw={0.5} />
            </span>
          </div>
          <svg width={CH.w} height={CH.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <defs>
              <linearGradient id="bleedFill" x1="0" y1={PLOT.y} x2="0" y2={PLOT.y + PLOT.h} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor={C.red} stopOpacity={0.42} />
                <stop offset="1" stopColor={C.red} stopOpacity={0} />
              </linearGradient>
              <clipPath id="bleedClip">
                <rect x={0} y={0} width={PLOT.x + PLOT.w * lineP} height={CH.h} />
              </clipPath>
            </defs>
            <line x1={PLOT.x} x2={PLOT.x + PLOT.w} y1={PTS[0][1]} y2={PTS[0][1]} stroke={C.white} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="8 10" />
            <path d={`${LINE} L${PLOT.x + PLOT.w} ${PLOT.y + PLOT.h} L${PLOT.x} ${PLOT.y + PLOT.h} Z`} fill="url(#bleedFill)" clipPath="url(#bleedClip)" />
            <path
              d={LINE}
              fill="none"
              stroke={C.red}
              strokeWidth={5}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{filter: `drop-shadow(0 0 8px rgba(${rgbOf(C.red)},0.9))`}}
              {...draw(lineP)}
            />
            {lineP > 0.01 ? <circle cx={head[0]} cy={head[1]} r={9} fill={C.red} style={{filter: `drop-shadow(0 0 10px ${C.red})`}} /> : null}
          </svg>
        </Glass>

        <Glass x={CX - 370} y={980 + Math.sin(f / 18) * 4} w={740} h={196} p={ramp(f, 0, 16)} title={t.balance} glow={1 + redK * 0.3}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 44, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, direction: 'ltr'}}>
            <Arrow dir="down" color={C.red} size={88} p={ramp(f, BLEED.a, BLEED.a + 12)} />
            <span style={{...num, fontSize: 132 * look.titleScale, color: col, textShadow: TEXT_GLOW(rgbOf(C.red), redK)}}>
              <Digits text={fmtMoney(lang, bal)} />
            </span>
            <span style={{...num, fontSize: 64 * look.titleScale, color: C.red, opacity: redK, textShadow: TEXT_GLOW(rgbOf(C.red), 0.6)}}>
              <Digits text={fmtSigned(lang, Math.round(bal - 1000))} />
            </span>
          </div>
        </Glass>

        {TRADES.map((a, i) => (
          <Toast key={i} age={f - a} x={laptopTop.x + 40 + (rand(i * 7.7) - 0.5) * 80} y={laptopTop.y + 10} side={rand(i * 1.9) > 0.5 ? 'BUY' : 'SELL'} rise={70} life={26} scale={0.8} />
        ))}
      </Depth>
    </AbsoluteFill>
  );
};
