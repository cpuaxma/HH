import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {clamp, draw, ramp, rand, shake, tickValue} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Digits, Label, Slam, money} from '../components/Text';
import {Arrow, Glass, Toast} from '../components/UI';
import {BEAT, CUT} from '../timeline';
import {C, FONT_TITLE, TEXT_GLOW, rgbOf} from '../theme';

export const BLEED = {tickA: 20, tickB: 100};
const CH = {x: 80, y: 505, w: 840, h: 390};
const PLOT = {x: 30, y: 70, w: 780, h: 290};

// Equity path: choppy but always bleeding lower
const N = 60;
const PTS = Array.from({length: N}, (_, i) => {
  const u = i / (N - 1);
  const trend = 0.08 + 0.8 * Math.pow(u, 0.9);
  const chop = (rand(i * 2.7) - 0.5) * 0.16 + Math.sin(i * 1.3) * 0.04;
  return [PLOT.x + u * PLOT.w, PLOT.y + (trend + chop * (0.4 + u * 0.6)) * PLOT.h * 0.92] as [number, number];
});
const LINE = PTS.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
const FEES = [9, 18, 27, 35, 44, 52];

// 7–11s: zoom on the overtrader. Balance ticks $1,000 -> $912, red equity line bleeds down.
export const S3Bleed: React.FC = () => {
  const {f} = useShot();
  const t1 = BEAT.bleed1 - CUT.left;
  const t2 = BEAT.bleed2 - CUT.left;
  const sh = shake(f, [t1, t2], 9);
  const lineP = ramp(f, 6, 104, (t) => t);
  const head = PTS[Math.min(N - 1, Math.floor(lineP * (N - 1)))];
  const bal = tickValue(f, BLEED.tickA, BLEED.tickB, 1000, 912);
  const pct = ((bal - 1000) / 1000) * 100;
  const redK = ramp(f, BLEED.tickA, BLEED.tickA + 6);
  const col = `rgb(${255}, ${Math.round(255 - (255 - 59) * redK)}, ${Math.round(255 - (255 - 59) * redK)})`;
  const toastsAt = [4, 13, 24, 33, 46, 57, 70, 81, 95];

  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <Depth z={0.45}>
        <FloorGrid y={1470} opacity={0.06} />
      </Depth>
      <Depth z={0.92}>
        <Desk x={215} y={1385} s={1.15} d={1} flash={toastsAt.some((a) => f - a >= 0 && f - a < 4) ? 1 : 0} flashColor={C.red} />
      </Depth>
      <Depth z={1}>
        <Figure x={215} y={1385} s={1.15} pose={typingPose(f * 1.2 + 90, 1.2)} />
      </Depth>
      <Depth z={1.4}>
        <Slam f={f} at={t1} y={248} size={80}>
          FEES + RANDOM ENTRIES
        </Slam>
        <Slam f={f} at={t2} y={338} size={128} color={C.red}>
          = SLOW BLEED
        </Slam>

        <Glass x={CH.x} y={CH.y + Math.sin(f / 20) * 4} w={CH.w} h={CH.h} p={ramp(f, -6, 12)} title="EQUITY · 1M" tag="20 TRADES">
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
            {/* start level */}
            <line x1={PLOT.x} x2={PLOT.x + PLOT.w} y1={PTS[0][1]} y2={PTS[0][1]} stroke={C.white} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="8 10" />
            <text x={PLOT.x + PLOT.w} y={PTS[0][1] - 10} textAnchor="end" fill={C.white} fillOpacity={0.5} style={{fontFamily: "'Bebas Neue'", fontSize: 24, letterSpacing: 2}}>
              START $1,000
            </text>
            <path d={`${LINE} L${PLOT.x + PLOT.w} ${PLOT.y + PLOT.h} L${PLOT.x} ${PLOT.y + PLOT.h} Z`} fill="url(#bleedFill)" clipPath="url(#bleedClip)" />
            <path
              d={LINE}
              fill="none"
              stroke={C.red}
              strokeWidth={4.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{filter: `drop-shadow(0 0 8px rgba(${rgbOf(C.red)},0.9))`}}
              {...draw(lineP)}
            />
            {lineP > 0.01 ? <circle cx={head[0]} cy={head[1]} r={8} fill={C.red} style={{filter: `drop-shadow(0 0 10px ${C.red})`}} /> : null}
            {/* fee chips */}
            {FEES.map((idx, i) => {
              const appear = (idx / (N - 1)) * 98 + 6;
              const a = interpolate(f - appear, [0, 4], [0, 1], clamp);
              if (a <= 0) return null;
              const [px, py] = PTS[idx];
              const up = interpolate(f - appear, [0, 30], [0, -16], clamp);
              return (
                <g key={i} opacity={a} transform={`translate(${px} ${py - 34 + up})`}>
                  <rect x={-44} y={-20} width={88} height={30} rx={8} fill="rgba(0,0,0,0.75)" stroke={C.red} strokeWidth={1.5} />
                  <text x={0} y={3} textAnchor="middle" fill={C.red} style={{fontFamily: "'Bebas Neue'", fontSize: 22, letterSpacing: 1.5}}>
                    FEE −${(2 + rand(i * 3.3) * 2.5).toFixed(2)}
                  </text>
                </g>
              );
            })}
          </svg>
        </Glass>

        <Glass x={170} y={938 + Math.sin(f / 18) * 4} w={660} h={178} p={ramp(f, 0, 16)} title="BALANCE" glow={1 + redK * 0.3}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 36,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 22,
            }}
          >
            <Arrow dir="down" color={C.red} size={84} p={ramp(f, BLEED.tickA, BLEED.tickA + 12)} />
            <span style={{fontFamily: FONT_TITLE, fontSize: 124, lineHeight: '132px', color: col, textShadow: TEXT_GLOW(rgbOf(C.red), redK)}}>
              <Digits text={money(bal)} />
            </span>
            <span style={{fontFamily: FONT_TITLE, fontSize: 48, color: C.red, opacity: redK, textShadow: TEXT_GLOW(rgbOf(C.red), 0.6)}}>
              <Digits text={`−${Math.abs(pct).toFixed(1)}%`} />
            </span>
          </div>
        </Glass>

        {toastsAt.map((a, i) => (
          <Toast key={i} age={f - a} x={640 + (rand(i * 7.7) - 0.5) * 90} y={1262} side={rand(i * 1.9) > 0.5 ? 'BUY' : 'SELL'} rise={105} life={30} scale={0.8} />
        ))}
        <div style={{position: 'absolute', left: 640, top: 1330, opacity: ramp(f, 0, 12) * 0.7}}>
          <Label size={30} tracking={0.2}>
            CLICK. CLICK. CLICK.
          </Label>
        </div>
      </Depth>
    </AbsoluteFill>
  );
};
