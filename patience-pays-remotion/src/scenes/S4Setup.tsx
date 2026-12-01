import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {clamp, draw, ramp, shake, tickValue} from '../anim';
import {FloorGrid} from '../components/Atmosphere';
import {Desk, Figure, clickPose, mixPose, relaxedPose} from '../components/Figure';
import {Depth, useShot} from '../components/Shot';
import {Digits, Slam, money} from '../components/Text';
import {Arrow, Candles, CheckRow, Glass, Toast, TradeButton, candlesFrom} from '../components/UI';
import {BEAT, CUT} from '../timeline';
import {C, FONT_TITLE, FONT_UI, TEXT_GLOW, rgbOf} from '../theme';

// Local beats (0 = 11s). The payoff (15s) is local 120 in this same shot.
const B = {
  title: BEAT.setupTitle - CUT.right,
  checks: BEAT.checks.map((c) => c - CUT.right),
  buy: BEAT.buy - CUT.right,
  payoff: CUT.payoff - CUT.right,
  countA: BEAT.countStart - CUT.right,
  countB: BEAT.countEnd - CUT.right,
};

const SUPPORT = 100;
const CLOSES = [92, 94, 93, 96, 98.5, 97, 100, 103, 105, 104, 106.5, 104, 102.2, 100.9, 103.4, 105.5, 107.5, 106.4, 109.5, 112, 111, 114.2, 116.8, 115.9, 119.2, 121.5];
const DATA = candlesFrom(CLOSES, 31, 0.5, 91);
DATA[13] = {...DATA[13], l: SUPPORT - 0.15, o: 102.2, c: 100.9}; // the retest: wick tags support exactly
DATA[14] = {...DATA[14], l: 100.4};
const RETEST = 13;
const ENTRY = 14;

const CH = {x: 80, y: 405, w: 840, h: 455};
const PL = {x: 34, y: 70, w: 772, h: 350};
const MIN = 88;
const MAX = 124;
const py = (v: number) => PL.y + PL.h - ((v - MIN) / (MAX - MIN)) * PL.h;
const cx = (i: number) => PL.x + (i + 0.5) * (PL.w / CLOSES.length);

const reveal = (f: number) => {
  if (f < B.payoff) {
    return interpolate(f, [0, 22, 58, 84], [7, 9, 14, 15], {...clamp, easing: Easing.inOut(Easing.quad)});
  }
  return interpolate(f, [B.payoff + 4, B.payoff + 96], [15, 26], clamp);
};

// 11–19s: zoom on the patient trader. Support + retest, checklist, one BUY click; then the payoff.
export const S4Setup: React.FC = () => {
  const {f} = useShot();
  const sh = shake(f, [B.title, B.buy, B.payoff + 2, B.countB], 8);

  // pose: relaxed -> lean in -> press -> sit back
  const t = f + 70;
  let pose = relaxedPose(t);
  const lean = ramp(f, 66, 84, Easing.inOut(Easing.cubic));
  const press = interpolate(f, [B.buy - 5, B.buy, B.buy + 6], [0, 1, 0], clamp);
  const back = ramp(f, B.buy + 12, B.buy + 38, Easing.inOut(Easing.cubic));
  pose = mixPose(pose, clickPose(press), lean * (1 - back));

  // payoff punch-in on the balance card
  const punch = ramp(f, B.payoff, B.payoff + 16, Easing.out(Easing.cubic));
  const out = ramp(f, B.payoff - 10, B.payoff + 2, Easing.in(Easing.cubic));
  const bal = tickValue(f, B.countA, B.countB, 1000, 1120);
  const gain = ramp(f, B.countA, B.countA + 5);
  const pulse = interpolate(f - B.countB, [0, 3, 30], [0, 1, 0.25], clamp);
  const cardBump = interpolate(f - B.countB, [0, 3, 12], [0, 1, 0], clamp);
  const balColor = `rgb(${Math.round(255 - (255 - 34) * gain)}, ${Math.round(255 - (255 - 197) * gain)}, ${Math.round(255 - (255 - 94) * gain)})`;
  const bob = (k: number) => Math.sin((f + k * 25) / 22) * 4;

  const rev = reveal(f);
  const supportP = ramp(f, 14, 40);
  const retestAge = f - 56;
  const entryP = ramp(f, B.buy, B.buy + 10);

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${sh.x}px, ${sh.y}px) scale(${1 + punch * 0.045})`,
        transformOrigin: '500px 1010px',
      }}
    >
      <Depth z={0.45}>
        <FloorGrid y={1480} opacity={0.06} />
      </Depth>
      {/* green bloom behind the balance at the payoff */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 520px 300px at 500px 1020px, rgba(${rgbOf(C.green)},${0.32 * pulse}) 0%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <Depth z={0.92}>
        <Desk x={230} y={1398} s={1.15} screen={0.7 + 0.3 * lean} flash={interpolate(f - B.buy, [0, 2, 14], [0, 1, 0], clamp)} flashColor={C.green} />
      </Depth>
      <Depth z={1}>
        <Figure x={230} y={1398} s={1.15} pose={pose} />
      </Depth>
      <Depth z={1.4}>
        <Slam f={f} at={B.title} y={250} size={104} out={B.payoff - 8}>
          ONE CLEAN SETUP.
        </Slam>
        <Slam f={f} at={B.payoff + 2} y={244} size={132}>
          ONE TRADE.
        </Slam>

        <Glass x={CH.x} y={CH.y + bob(0)} w={CH.w} h={CH.h} p={ramp(f, -6, 12)} title="4H CHART" tag="THURSDAY">
          <svg width={CH.w} height={CH.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {/* support */}
            <path
              d={`M${PL.x} ${py(SUPPORT)} L${PL.x + PL.w} ${py(SUPPORT)}`}
              stroke={C.white}
              strokeWidth={3}
              strokeLinecap="round"
              style={{filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'}}
              {...draw(supportP)}
            />
            <g opacity={ramp(f, 34, 44)}>
              <rect x={PL.x + PL.w - 130} y={py(SUPPORT) + 10} width={130} height={34} rx={8} fill="rgba(0,0,0,0.7)" stroke={C.white} strokeOpacity={0.6} strokeWidth={1.5} />
              <text x={PL.x + PL.w - 65} y={py(SUPPORT) + 36} textAnchor="middle" fill={C.white} style={{fontFamily: "'Bebas Neue'", fontSize: 26, letterSpacing: 2}}>
                SUPPORT
              </text>
            </g>
            <svg x={PL.x} y={PL.y} width={PL.w} height={PL.h} style={{overflow: 'visible'}}>
              <Candles data={DATA} w={PL.w} h={PL.h} min={MIN} max={MAX} reveal={rev} slots={CLOSES.length} />
            </svg>
            {/* retest ping */}
            {retestAge >= 0 && retestAge < 40 ? (
              <g transform={`translate(${cx(RETEST)} ${py(SUPPORT)})`}>
                {[0, 9].map((o) => {
                  const a = retestAge - o;
                  if (a < 0) return null;
                  return (
                    <circle key={o} r={8 + a * 2.2} fill="none" stroke={C.white} strokeWidth={2.5} opacity={interpolate(a, [0, 26], [0.9, 0], clamp)} />
                  );
                })}
                <circle r={7} fill={C.white} opacity={interpolate(retestAge, [0, 30, 40], [1, 1, 0.6], clamp)} />
              </g>
            ) : null}
            {retestAge >= 0 ? (
              <text
                x={cx(RETEST)}
                y={py(SUPPORT) + 62}
                textAnchor="middle"
                fill={C.white}
                opacity={interpolate(retestAge, [2, 8], [0, 0.9], clamp) * (1 - ramp(f, B.payoff + 10, B.payoff + 20))}
                style={{fontFamily: "'Bebas Neue'", fontSize: 28, letterSpacing: 3}}
              >
                RETEST
              </text>
            ) : null}
            {/* entry */}
            {entryP > 0 ? (
              <g transform={`translate(${cx(ENTRY)} ${py(DATA[ENTRY].c)})`} opacity={entryP}>
                <line x1={0} x2={(PL.x + PL.w - cx(ENTRY)) * entryP} y1={0} y2={0} stroke={C.green} strokeWidth={2} strokeDasharray="6 8" opacity={0.7} />
                <circle r={9} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />
                <g transform="translate(-58 -64)">
                  <rect width={84} height={36} rx={9} fill={C.green} style={{filter: `drop-shadow(0 0 10px ${C.green})`}} />
                  <text x={42} y={27} textAnchor="middle" fill="#000" style={{fontFamily: "'Anton'", fontSize: 24, letterSpacing: 2}}>
                    BUY
                  </text>
                </g>
              </g>
            ) : null}
          </svg>
        </Glass>

        {/* checklist + buttons, cleared away for the payoff */}
        <div style={{opacity: 1 - out, transform: `translateY(${out * 60}px)`}}>
          <Glass x={CH.x} y={900 + bob(1)} w={400} h={250} p={ramp(f, 30, 46)} title="CHECKLIST">
            <div style={{position: 'absolute', left: 30, top: 62, display: 'flex', flexDirection: 'column', gap: 18}}>
              <CheckRow f={f} at={B.checks[0]} label="TREND" />
              <CheckRow f={f} at={B.checks[1]} label="LEVEL" />
              <CheckRow f={f} at={B.checks[2]} label="RISK SET" />
            </div>
          </Glass>
          <Glass x={520} y={900 + bob(2)} w={400} h={250} p={ramp(f, 36, 52)} title="ORDER">
            <div style={{position: 'absolute', left: 30, top: 60, display: 'flex', flexDirection: 'column', gap: 16}}>
              <TradeButton side="BUY" w={340} h={96} size={52} press={f - B.buy} />
              <TradeButton side="SELL" w={340} h={60} size={34} dim />
            </div>
          </Glass>
          <Toast age={f - B.buy - 2} x={735} y={1225} side="BUY" rise={50} life={34} scale={1.05} />
        </div>

        {/* payoff balance */}
        <Glass
          x={130}
          y={915}
          w={740}
          h={250}
          p={ramp(f, B.payoff - 2, B.payoff + 14)}
          title="BALANCE · TRADER B"
          color={pulse > 0.02 ? C.green : C.cyan}
          glow={1 + pulse * 2.5}
          style={{transform: `scale(${1 + cardBump * 0.05})`}}
        >
          <div style={{position: 'absolute', left: 0, right: 0, top: 50, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26}}>
            <Arrow dir="up" color={C.green} size={104} p={ramp(f, B.countA, B.countA + 12)} />
            <span
              style={{
                fontFamily: FONT_TITLE,
                fontSize: 158,
                lineHeight: '170px',
                color: balColor,
                textShadow: TEXT_GLOW(rgbOf(C.green), 0.6 + gain * 0.6 + pulse),
              }}
            >
              <Digits text={money(bal)} />
            </span>
          </div>
          <div
            style={{
              position: 'absolute',
              right: 26,
              top: 18,
              fontFamily: FONT_UI,
              fontSize: 34,
              letterSpacing: '0.08em',
              color: C.green,
              opacity: gain,
              textShadow: `0 0 10px ${C.green}`,
            }}
          >
            <Digits text={`+${Math.round(((bal - 1000) / 1000) * 100)}%`} dw={0.45} />
          </div>
        </Glass>
      </Depth>
    </AbsoluteFill>
  );
};
