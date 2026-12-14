// Scene 5 · Time test: a fast neon timeline sweeps from the ancient world to today's skyline while a year
// HUD races. The gold bar gathers dust but keeps shining; the Bitcoin coin appears at 2009, surrounded by
// flickering question marks that collapse into a glowing check mark.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BtcCoin} from '../components/BtcCoin';
import {Assemble, Flash, circlePts} from '../components/Fx';
import {GoldBar} from '../components/GoldBar';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_AR, FONT_EN, SCENES} from '../theme';
import {backOut, easeIn, easeOut, hash, humFlicker, lerp, powerOn, prog, punch, shake} from '../motion';

const [S0, S1] = SCENES.timeTest;
const SWEEP = [S0 + 0.05, S0 + 3.5] as const;
const LINE_Y = 1330;
const OBJ_Y = 1010;

// Eras along the world (x in px) and the year shown there.
const ERAS = [
  {x: 300, year: -3000, kind: 'pyramids'},
  {x: 1150, year: -500, kind: 'temple'},
  {x: 1950, year: 1000, kind: 'domes'},
  {x: 2750, year: 1900, kind: 'factory'},
  {x: 3400, year: 2009, kind: 'btc'},
  {x: 3950, year: 2026, kind: 'skyline'},
] as const;
const CAM0 = 300;
const CAM1 = 3950;
const sineInOut = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const camX = (t: number) => lerp(CAM0, CAM1, sineInOut(prog(t, SWEEP[0], SWEEP[1])));
const camSpeed = (t: number) => (camX(t + 1 / 60) - camX(t)) * 60;
const yearAt = (cx: number) => {
  for (let i = 0; i < ERAS.length - 1; i++) {
    const a = ERAS[i];
    const b = ERAS[i + 1];
    if (cx <= b.x) return Math.round(lerp(a.year, b.year, prog(cx, a.x, b.x)));
  }
  return 2026;
};
/** The coin materialises just before the voice says "وبيتكوين" (the 2009 marker is passing by then). */
const BTC_AT = BEATS.wBitcoin5 - 0.3;

export const TIME = {
  sweep: SWEEP,
  btcAt: BTC_AT,
  qAt: BTC_AT + 0.25,
  prove: BEATS.wProve - 0.05,
  check: BEATS.wProve + 0.15,
  goldLabel: S0 + 0.75,
  textOut: S1 - 0.42,
};

const neon = (col: string, w = 5) => ({fill: 'none', stroke: col, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});

const Silhouette: React.FC<{kind: string; x: number}> = ({kind, x}) => {
  const base = LINE_Y - 20;
  switch (kind) {
    case 'pyramids':
      return (
        <g {...neon(C.gold)} opacity={0.75}>
          <path d={`M ${x - 330} ${base} L ${x - 120} ${base - 330} L ${x + 90} ${base}`} />
          <path d={`M ${x + 20} ${base} L ${x + 180} ${base - 240} L ${x + 340} ${base}`} />
          <path d={`M ${x - 120} ${base - 330} L ${x - 60} ${base}`} opacity={0.5} />
        </g>
      );
    case 'temple':
      return (
        <g {...neon(C.violet)} opacity={0.85}>
          <path d={`M ${x - 260} ${base - 300} L ${x} ${base - 400} L ${x + 260} ${base - 300} Z`} />
          <path d={`M ${x - 280} ${base - 290} H ${x + 280}`} />
          {Array.from({length: 6}, (_, i) => (
            <path key={i} d={`M ${x - 220 + i * 88} ${base - 280} V ${base - 10}`} />
          ))}
          <path d={`M ${x - 290} ${base} H ${x + 290}`} />
        </g>
      );
    case 'domes':
      return (
        <g {...neon(C.cyan)} opacity={0.8}>
          <path d={`M ${x - 170} ${base} V ${base - 200} A 170 170 0 0 1 ${x + 170} ${base - 200} V ${base}`} />
          <path d={`M ${x} ${base - 370} V ${base - 430}`} />
          <path d={`M ${x - 290} ${base} V ${base - 430} M ${x + 290} ${base} V ${base - 430}`} />
          <path d={`M ${x - 310} ${base - 430} L ${x - 290} ${base - 480} L ${x - 270} ${base - 430} M ${x + 270} ${base - 430} L ${x + 290} ${base - 480} L ${x + 310} ${base - 430}`} />
          <path d={`M ${x - 60} ${base} V ${base - 90} A 60 60 0 0 1 ${x + 60} ${base - 90} V ${base}`} />
        </g>
      );
    case 'factory':
      return (
        <g {...neon(C.magenta)} opacity={0.75}>
          <path d={`M ${x - 300} ${base} V ${base - 160} L ${x - 200} ${base - 230} V ${base - 160} L ${x - 100} ${base - 230} V ${base - 160} L ${x} ${base - 230} V ${base}`} />
          <path d={`M ${x + 60} ${base} V ${base - 420} H ${x + 110} V ${base}`} />
          <path d={`M ${x + 170} ${base} V ${base - 340} H ${x + 215} V ${base}`} />
        </g>
      );
    case 'btc':
      return (
        <g {...neon(C.cyan, 4)} opacity={0.7}>
          <path d={`M ${x} ${base} V ${base - 300}`} strokeDasharray="12 10" />
        </g>
      );
    default:
      return (
        <g {...neon(C.cyan)} opacity={0.85}>
          {[
            [-320, 380, 90],
            [-210, 560, 110],
            [-80, 470, 80],
            [30, 700, 120],
            [170, 520, 90],
            [280, 620, 100],
          ].map(([dx, h, w], i) => (
            <path key={i} d={`M ${x + dx} ${base} V ${base - h} H ${x + dx + w} V ${base}`} stroke={i % 2 ? C.magenta : C.cyan} />
          ))}
          <path d={`M ${x + 90} ${base - 700} V ${base - 790}`} stroke={C.gold} />
        </g>
      );
  }
};

export const TimeTest: React.FC<{t: number}> = ({t}) => {
  const cx = camX(t);
  const off = 540 - cx;
  const speed = Math.abs(camSpeed(t));
  const blur = Math.min(26, speed / 140);
  const push = 1 + 0.06 * prog(t, S0, S1);
  const z = push + punch(t, TIME.btcAt, 0.05) + punch(t, TIME.check, 0.07);
  const sh = shake(t, TIME.check, 14, 5);
  const dust = 1.0 * easeOut(prog(t, S0 + 0.2, SWEEP[1] - 0.6));
  const year = yearAt(cx);
  const btcK = backOut(prog(t, TIME.btcAt, TIME.btcAt + 0.4), 2);
  const qCollapse = easeIn(prog(t, TIME.prove, TIME.check));
  const checkDraw = easeOut(prog(t, TIME.check, TIME.check + 0.35));
  const after = t - TIME.check;

  return (
    <AbsoluteFill style={{background: '#03030b', overflow: 'hidden'}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="timeBlur" x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} />
        </filter>
      </svg>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${z})`, transformOrigin: '50% 52%'}}>
        <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 70%, rgba(122,60,255,0.28), rgba(3,3,11,0) 60%)'}} />
        {/* world strip */}
        <AbsoluteFill style={{filter: blur > 0.6 ? 'url(#timeBlur)' : undefined}}>
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {/* far star streaks (slower parallax) */}
            {Array.from({length: 70}, (_, i) => {
              const x = ((hash(i * 3.1) * 5200 + off * 0.35) % 1400 + 1400) % 1400 - 160;
              const y = 120 + hash(i * 5.3) * 1050;
              return <rect key={i} x={x} y={y} width={3 + speed / 260} height={3} fill={i % 3 ? '#9fdcff' : C.magenta} opacity={0.35} />;
            })}
            <g transform={`translate(${off},0)`} style={{filter: `drop-shadow(0 0 8px ${C.violet})`}}>
              {ERAS.map((e) => (
                <Silhouette key={e.kind} kind={e.kind} x={e.x} />
              ))}
              {/* the timeline */}
              <line x1={-400} x2={4600} y1={LINE_Y} y2={LINE_Y} stroke={C.cyan} strokeWidth={6} />
              {Array.from({length: 48}, (_, i) => (
                <line key={i} x1={-200 + i * 100} x2={-200 + i * 100} y1={LINE_Y - (i % 5 === 0 ? 30 : 14)} y2={LINE_Y + (i % 5 === 0 ? 30 : 14)} stroke={C.cyan} strokeWidth={3} opacity={0.7} />
              ))}
              {ERAS.map((e) => (
                <g key={`m${e.kind}`}>
                  <circle cx={e.x} cy={LINE_Y} r={14} fill={e.kind === 'btc' ? C.magenta : C.gold} />
                  <text x={e.x} y={LINE_Y + 90} textAnchor="middle" fontFamily={FONT_EN} fontWeight={800} fontSize={46} fill="#fff" style={{filter: `drop-shadow(0 0 10px ${e.kind === 'btc' ? C.magenta : C.cyan})`}}>
                    {Math.abs(e.year)}
                  </text>
                  {e.year < 0 && (
                    <text x={e.x} y={LINE_Y + 150} textAnchor="middle" fontFamily={FONT_AR} fontWeight={800} fontSize={40} fill="#fff" opacity={0.85}>
                      ق.م
                    </text>
                  )}
                </g>
              ))}
            </g>
          </svg>
        </AbsoluteFill>
        {/* time-warp speed lines */}
        {speed > 300 &&
          Array.from({length: 16}, (_, i) => {
            const y = 150 + hash(i * 7.7 + Math.floor(t * 20)) * 1600;
            const len = 200 + (speed / 3000) * 700 * hash(i * 1.3);
            const x = hash(i * 2.9 + Math.floor(t * 30)) * 1080;
            return <div key={i} style={{position: 'absolute', left: x, top: y, width: len, height: 3, background: `linear-gradient(90deg, rgba(0,0,0,0), ${i % 2 ? C.cyan : C.magenta})`, opacity: Math.min(0.8, speed / 4000)}} />;
          })}

        {/* gold bar: dust builds up, sheen still sweeps */}
        <div style={{position: 'absolute', left: 300, top: OBJ_Y + Math.sin(t * 1.8) * 8, transform: 'translate(-50%,-50%)'}}>
          <GoldBar id="time-bar" size={130} yaw={0.45 + Math.sin(t * 0.7) * 0.15} pitch={0.42} sheen={((t - S0) * 0.75) % 1.4 - 0.2} dust={dust} glow={1.05} />
        </div>
        {/* dust motes settling */}
        {Array.from({length: 26}, (_, i) => {
          const life = 1.6;
          const ph = (t + hash(i) * life) % life;
          const k = ph / life;
          return <div key={`d${i}`} style={{position: 'absolute', left: 170 + hash(i * 3.3) * 260, top: OBJ_Y - 240 + k * 230, width: 5, height: 5, borderRadius: 3, background: '#b9b2a0', opacity: 0.6 * Math.sin(k * Math.PI) * (dust > 0.1 ? 1 : 0)}} />;
        })}

        {/* bitcoin */}
        <Assemble t={t} specs={[{at: TIME.btcAt - 0.3, dur: 0.4, targets: circlePts(780, OBJ_Y, 120, 90, 2), scatter: 380, seed: 17}]} />
        {t >= TIME.btcAt && (
          <div style={{position: 'absolute', left: 780, top: OBJ_Y + Math.sin(t * 2.2) * 10, transform: `translate(-50%,-50%) scale(${btcK})`}}>
            <BtcCoin id="time-coin" size={250} spin={(t - TIME.btcAt) * 2.4} glow={1 + 1.2 * Math.max(0, 1 - after * 2) * (after > 0 ? 1 : 0)} />
          </div>
        )}
        {/* question marks */}
        {t >= TIME.qAt &&
          qCollapse < 1 &&
          Array.from({length: 7}, (_, i) => {
            const a = (i / 7) * Math.PI * 2 + (t - TIME.qAt) * 0.9;
            const r = 210 * (1 - qCollapse);
            const lit = powerOn(t, TIME.qAt + i * 0.07, 0.4, i + 30) * (0.6 + 0.4 * humFlicker(t * 2, i)) * (hash(Math.floor(t * 14) + i * 5) > 0.2 ? 1 : 0.2);
            const col = i % 2 ? C.magenta : C.cyan;
            return (
              <div
                key={`q${i}`}
                style={{
                  position: 'absolute',
                  left: 780 + Math.cos(a) * r,
                  top: OBJ_Y + Math.sin(a) * r * 0.8,
                  transform: `translate(-50%,-50%) scale(${1 - 0.6 * qCollapse})`,
                  fontFamily: FONT_AR,
                  fontWeight: 900,
                  fontSize: 84,
                  color: '#fff',
                  opacity: lit,
                  textShadow: `0 0 8px ${col}, 0 0 24px ${col}, 0 0 48px ${col}`,
                }}
              >
                ؟
              </div>
            );
          })}
        {/* check mark */}
        {checkDraw > 0 && (
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <g transform={`translate(900, ${OBJ_Y - 150}) scale(${backOut(prog(t, TIME.check, TIME.check + 0.3), 2.4)})`} style={{filter: `drop-shadow(0 0 10px ${C.cyan}) drop-shadow(0 0 30px ${C.cyan})`}}>
              <circle r={78} fill="#04121c" stroke={C.cyan} strokeWidth={8} />
              <path d="M -38 2 L -10 30 L 42 -28" fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={140} strokeDashoffset={140 * (1 - checkDraw)} />
            </g>
          </svg>
        )}
      </AbsoluteFill>

      {/* year HUD */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 20, direction: 'rtl', opacity: powerOn(t, S0 + 0.05, 0.3, 70)}}>
        <span style={{fontFamily: FONT_EN, fontWeight: 900, fontSize: 150, color: '#fff', fontVariantNumeric: 'tabular-nums', textShadow: `0 0 8px #fff, 0 0 26px ${C.cyan}, 0 0 60px ${C.violet}`}}>{Math.abs(year)}</span>
        {year < 0 && <span style={{fontFamily: FONT_AR, fontWeight: 900, fontSize: 80, color: '#fff', textShadow: `0 0 20px ${C.cyan}`}}>ق.م</span>}
      </div>
      <NeonText t={t} text="آلاف السنين" at={TIME.goldLabel} out={TIME.textOut} size={68} color={C.gold} color2="#ff9a1f" x={290} y={OBJ_Y + 210} w={460} seed={71} />
      <NeonText t={t} text="يُثبت نفسه" at={TIME.check + 0.05} out={TIME.textOut + 0.04} size={68} color={C.cyan} color2={C.magenta} x={800} y={OBJ_Y + 210} w={440} seed={72} />
      <Flash t={t} at={TIME.check} color={C.cyan} dur={0.25} peak={0.4} />
    </AbsoluteFill>
  );
};
