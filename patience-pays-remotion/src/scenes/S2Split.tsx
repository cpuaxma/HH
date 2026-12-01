import React from 'react';
import {AbsoluteFill, interpolate, spring} from 'remotion';
import {clamp, draw, ramp, rand} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, relaxedPose, typingPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Digits, Label, money} from '../components/Text';
import {Candles, Glass, Toast, TradeButton, candlesFrom} from '../components/UI';
import {BEAT, CUT} from '../timeline';
import {C, FONT_TITLE, HEIGHT, LINE_GLOW, TEXT_GLOW, WIDTH} from '../theme';

const L = {x: 70, w: 400, c: 270}; // left column
const R = {x: 543, w: 380, c: 733}; // right column
const DIV = 506;

// Twenty trades, as local frames, with a side for each
export const TRADES = BEAT.trades.map((g, i) => ({f: g - CUT.split, side: (rand(i * 9.3) > 0.5 ? 'BUY' : 'SELL') as 'BUY' | 'SELL'}));

const CHOP = candlesFrom(
  [50, 52, 49, 53, 51, 48, 52, 50, 54, 51, 49, 52, 48, 51, 53, 49, 50, 47, 51, 49, 52, 48].map((v, i) => v + Math.sin(i) * 0.6),
  11,
  0.9,
  50,
);

const DAYS = ['MON', 'TUE', 'WED', 'THU'];
const DAY_AT = [0, 34, 68, 102];

/** Flip calendar: the day name flips over on each change */
const Calendar: React.FC<{f: number; p: number}> = ({f, p}) => {
  let idx = 0;
  DAY_AT.forEach((a, i) => {
    if (f >= a) idx = i;
  });
  const since = f - DAY_AT[idx];
  const flipIn = idx === 0 ? 1 : spring({frame: since, fps: 30, config: {damping: 14, stiffness: 170}});
  const prev = idx > 0 ? DAYS[idx - 1] : null;
  const prevOut = interpolate(since, [0, 4], [0, 1], clamp);
  return (
    <Glass x={R.x} y={312} w={R.w} h={250} p={p} title="THIS WEEK" tag={`DAY ${idx + 1}`}>
      {/* week dots */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 210, display: 'flex', justifyContent: 'center', gap: 16}}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              border: `2px solid ${C.cyan}`,
              background: i <= idx ? C.cyan : 'transparent',
              opacity: i <= idx ? 0.95 : 0.4,
              boxShadow: i <= idx ? `0 0 10px ${C.cyan}` : undefined,
            }}
          />
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 58, height: 140, perspective: 600}}>
        {prev && prevOut < 1 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              textAlign: 'center',
              fontFamily: FONT_TITLE,
              fontSize: 128,
              lineHeight: '140px',
              color: C.white,
              textShadow: TEXT_GLOW(),
              transform: `rotateX(${prevOut * 90}deg)`,
              transformOrigin: '50% 100%',
              opacity: 1 - prevOut,
            }}
          >
            {prev}
          </div>
        ) : null}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            textAlign: 'center',
            fontFamily: FONT_TITLE,
            fontSize: 128,
            lineHeight: '140px',
            color: C.white,
            textShadow: TEXT_GLOW(),
            transform: `rotateX(${(1 - flipIn) * -90}deg)`,
            transformOrigin: '50% 0%',
            opacity: idx === 0 ? 1 : interpolate(since, [1, 4], [0, 1], clamp),
          }}
        >
          {DAYS[idx]}
        </div>
      </div>
    </Glass>
  );
};

export const Waiting: React.FC<{f: number; size?: number}> = ({f, size = 50}) => {
  const n = Math.floor(f / 9) % 4;
  return (
    <span style={{fontFamily: FONT_TITLE, fontSize: size, letterSpacing: '0.12em', color: C.white, textShadow: TEXT_GLOW()}}>
      WAITING
      {[0, 1, 2].map((i) => (
        <span key={i} style={{opacity: i < n ? 1 : 0.18}}>
          .
        </span>
      ))}
    </span>
  );
};

const StatRow: React.FC<{x: number; y: number; w: number; p: number; label: string; value: React.ReactNode; bump?: number}> = ({
  x,
  y,
  w,
  p,
  label,
  value,
  bump = 0,
}) => (
  <Glass x={x} y={y} w={w} h={112} p={p} r={18}>
    <div style={{position: 'absolute', left: 24, top: 42}}>
      <Label size={30} opacity={0.7}>
        {label}
      </Label>
    </div>
    <div
      style={{
        position: 'absolute',
        right: 24,
        top: 12,
        fontFamily: FONT_TITLE,
        fontSize: 74,
        lineHeight: '88px',
        color: C.white,
        textShadow: TEXT_GLOW(),
        transform: `scale(${1 + bump * 0.12})`,
        transformOrigin: '100% 60%',
      }}
    >
      {value}
    </div>
  </Glass>
);

// 2.5–7s: split screen. Left clicks frantically, right waits through the week.
export const S2Split: React.FC = () => {
  const {f} = useShot();
  const done = TRADES.filter((t) => t.f <= f);
  const count = done.length;
  const last = done[done.length - 1];
  const bump = last ? interpolate(f - last.f, [0, 1, 6], [0, 1, 0], clamp) : 0;
  const lastBuy = [...done].reverse().find((t) => t.side === 'BUY');
  const lastSell = [...done].reverse().find((t) => t.side === 'SELL');
  const flash = last ? interpolate(f - last.f, [0, 1, 5], [0, 1, 0], clamp) : 0;
  const flashColor = last?.side === 'SELL' ? C.red : C.green;

  const pA = (d: number) => ramp(f, d, d + 18);
  const bob = (k: number) => Math.sin((f + k * 20) / 22) * 5;

  return (
    <AbsoluteFill>
      <Depth z={0.45}>
        <FloorGrid y={1420} opacity={0.06} />
      </Depth>
      {/* divider */}
      <Depth z={0.9}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, filter: LINE_GLOW}}>
          <path d={`M${DIV} 250 L${DIV} 1470`} stroke={C.white} strokeOpacity={0.28} strokeWidth={2} {...draw(ramp(f, -4, 22))} />
        </svg>
      </Depth>
      <Depth z={0.92}>
        <Desk x={150} y={1335} s={0.95} d={ramp(f, 0, 30)} flash={flash} flashColor={flashColor} />
        <Desk x={600} y={1335} s={0.95} d={ramp(f, 2, 32)} screen={0.55} />
      </Depth>
      <Depth z={1}>
        <Figure x={150} y={1335} s={0.95} d={ramp(f, 0, 26)} pose={typingPose(f * 1.25 + 30, 1.25)} />
        <Figure x={600} y={1335} s={0.95} d={ramp(f, 2, 28)} pose={relaxedPose(f + 40)} />
      </Depth>
      <Depth z={1.35}>
        {/* headers */}
        <div style={{position: 'absolute', left: L.x, width: L.w, top: 258, textAlign: 'center', opacity: pA(0)}}>
          <Label size={34} tracking={0.3} opacity={0.65}>
            TRADER A
          </Label>
        </div>
        <div style={{position: 'absolute', left: R.x, width: R.w, top: 258, textAlign: 'center', opacity: pA(2)}}>
          <Label size={34} tracking={0.3} opacity={0.65}>
            TRADER B
          </Label>
        </div>

        {/* LEFT: busy 1M chart with buy/sell buttons */}
        <Glass x={L.x} y={312 + bob(0)} w={L.w} h={250} p={pA(0)} title="1M CHART" tag="LIVE">
          <svg width={L.w - 30} height={110} style={{position: 'absolute', left: 15, top: 52, overflow: 'visible'}}>
            <Candles data={CHOP} w={L.w - 30} h={110} min={44} max={57} reveal={interpolate(f, [0, 128], [3, 22], clamp)} />
          </svg>
          <div style={{position: 'absolute', left: 20, right: 20, top: 178, display: 'flex', gap: 14}}>
            <TradeButton side="BUY" w={173} h={54} size={32} press={lastBuy ? f - lastBuy.f : -99} />
            <TradeButton side="SELL" w={173} h={54} size={32} press={lastSell ? f - lastSell.f : -99} />
          </div>
        </Glass>

        {/* RIGHT: calendar + waiting */}
        <Calendar f={f} p={pA(3)} />
        <div style={{position: 'absolute', left: R.x, width: R.w, top: 580, textAlign: 'center', opacity: ramp(f, 14, 24)}}>
          <Waiting f={f} />
        </div>

        <StatRow
          x={L.x}
          y={650 + bob(1)}
          w={L.w}
          p={pA(5)}
          label="TRADES"
          bump={bump}
          value={<Digits text={String(Math.max(count, 0)).padStart(2, '0')} dw={0.48} />}
        />
        <StatRow x={R.x} y={650 + bob(1)} w={R.w} p={pA(7)} label="TRADES" value={<Digits text="00" dw={0.48} />} />
        <StatRow x={L.x} y={782 + bob(2)} w={L.w} p={pA(9)} label="BALANCE" value={<Digits text={money(1000)} />} />
        <StatRow x={R.x} y={782 + bob(2)} w={R.w} p={pA(11)} label="BALANCE" value={<Digits text={money(1000)} />} />

        {/* toasts rising out of the left laptop */}
        {TRADES.map((t, i) => (
          <Toast key={i} age={f - t.f} x={262 + (rand(i * 4.1) - 0.5) * 70} y={1150} side={t.side} rise={190} life={30} scale={0.78} />
        ))}
      </Depth>
    </AbsoluteFill>
  );
};
