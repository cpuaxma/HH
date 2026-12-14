// Scene 4 · The difference: split screen with a lightning-bolt divider. Left: a neon hand holding a gold
// bar (warm gold). Right: a neon hand holding a phone with a floating Bitcoin hologram (cyan/magenta).
// The sides pulse in turn with the voice.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BtcCoin} from '../components/BtcCoin';
import {Assemble, Flash, circlePts} from '../components/Fx';
import {GoldBar} from '../components/GoldBar';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_EN, SCENES} from '../theme';
import {backOut, easeOut, hash, noise1, prog, punch, shake, springy} from '../motion';

const [S0, S1] = SCENES.difference;
export const DIFF = {
  strike: S0 + 0.02,
  strikeDur: 0.16,
  leftIn: S0 + 0.12,
  rightIn: S0 + 0.3,
  pulseL: BEATS.wTouch,
  pulseR: BEATS.wBitcoin4 + 0.25,
  pulseR2: BEATS.wPhone,
  holoAt: S0 + 0.35,
  textL: BEATS.wTouch - 0.12,
  textR: BEATS.wBitcoin4 + 0.15,
  textOut: S1 - 0.48,
};

const pulse = (t: number, at: number) => (t < at ? 0 : Math.exp(-(t - at) * 3.2));
/** Which side is "speaking": 0 = left, 1 = right (smooth). */
const focusR = (t: number) => easeOut(prog(t, DIFF.pulseR - 0.3, DIFF.pulseR + 0.1));

const neon = (color: string, w = 7) => ({
  fill: 'none',
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

/** Palm-up neon hand (line art) with the gold bar resting on it. Local origin = top of the palm. */
const GoldHand: React.FC<{t: number; glow: number}> = ({t, glow}) => {
  const col = C.gold;
  const g = `drop-shadow(0 0 ${6 * glow}px ${col}) drop-shadow(0 0 ${20 * glow}px ${col})`;
  const s = neon(col);
  const core = {...neon('#fff8e0', 2.5), opacity: 0.85};
  const hand = (
    <>
      {/* forearm */}
      <path d="M -150 30 L -330 420" />
      <path d="M -60 95 L -215 460" />
      <path d="M -300 360 L -190 405" />
      {/* palm underside to fingers */}
      <path d="M -60 95 C 20 110 110 100 165 70" />
      {/* palm top surface */}
      <path d="M -150 30 L 130 30" />
      {/* fingers curling up around the bar's end */}
      <path d="M 120 30 C 175 30 205 5 200 -40 C 197 -62 178 -66 170 -48" />
      <path d="M 150 52 C 205 50 232 20 226 -22 C 222 -44 204 -46 197 -30" />
      <path d="M 160 72 C 220 72 248 42 242 2 C 239 -18 222 -20 215 -6" />
      {/* thumb on the near side */}
      <path d="M -150 30 C -195 25 -215 -10 -205 -55 C -200 -75 -178 -78 -172 -58 C -168 -38 -160 -10 -128 16" />
    </>
  );
  return (
    <g style={{filter: g}}>
      <g {...s}>{hand}</g>
      <g {...core}>{hand}</g>
    </g>
  );
};

/** Neon hand gripping a phone; the phone screen glows and projects a Bitcoin hologram. */
const PhoneHand: React.FC<{t: number; glow: number}> = ({t, glow}) => {
  const g = `drop-shadow(0 0 ${6 * glow}px ${C.cyan}) drop-shadow(0 0 ${20 * glow}px ${C.magenta})`;
  const s = neon(C.cyan);
  const core = {...neon('#e8feff', 2.5), opacity: 0.85};
  const hand = (
    <>
      {/* wrist */}
      <path d="M -60 330 L -90 520" />
      <path d="M 85 300 L 110 520" />
      {/* palm edges behind the phone */}
      <path d="M -60 330 C -110 300 -120 240 -112 170" />
      <path d="M 85 300 C 120 270 128 230 122 190" />
      {/* fingers wrapping the right edge */}
      <path d="M 100 -40 C 140 -42 146 -6 112 -2" />
      <path d="M 100 20 C 145 18 152 58 112 62" />
      <path d="M 100 84 C 143 84 148 122 110 126" />
      <path d="M 100 146 C 135 148 138 180 106 184" />
      {/* thumb crossing the left edge */}
      <path d="M -112 170 C -150 110 -140 40 -104 10 C -88 -2 -70 12 -82 30 C -100 60 -98 110 -70 150" />
    </>
  );
  return (
    <g>
      {/* phone */}
      <g style={{filter: g}}>
        <rect x={-100} y={-200} width={200} height={400} rx={30} fill="#060a1e" stroke={C.cyan} strokeWidth={7} />
        <rect x={-84} y={-176} width={168} height={340} rx={16} fill={`rgba(0,240,255,${0.1 + 0.15 * glow})`} stroke={C.magenta} strokeWidth={2.5} />
        <rect x={-30} y={-192} width={60} height={8} rx={4} fill={C.cyan} />
        {/* mini wallet UI */}
        <text x={0} y={-110} textAnchor="middle" fontFamily={FONT_EN} fontWeight={800} fontSize={26} fill="#fff">
          WALLET
        </text>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={-64} y={-80 + i * 44} width={128 - i * 28} height={22} rx={6} fill={i === 0 ? C.cyan : C.violet} opacity={0.75 - i * 0.18} />
        ))}
        <circle cx={0} cy={110} r={22} fill="none" stroke={C.cyan} strokeWidth={4} />
      </g>
      <g style={{filter: g}}>
        <g {...s}>{hand}</g>
        <g {...core}>{hand}</g>
      </g>
    </g>
  );
};

const Lightning: React.FC<{t: number}> = ({t}) => {
  const draw = easeOut(prog(t, DIFF.strike, DIFF.strike + DIFF.strikeDur));
  const step = Math.floor(t * 20);
  const pts: string[] = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const y = (i / N) * 1920;
    const amp = i === 0 || i === N ? 0 : 34 + 20 * hash(i * 3.3);
    const x = 540 + (i % 2 ? 1 : -1) * amp + (hash(step * 7.1 + i) - 0.5) * 22;
    pts.push(`${x},${y}`);
  }
  const bright = 1 + 1.6 * Math.exp(-Math.max(0, t - DIFF.strike) * 5);
  const flick = 0.85 + 0.15 * noise1(t * 30, 4);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="boltCol" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.cyan} />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor={C.gold} />
        </linearGradient>
        <clipPath id="boltClip">
          <rect x={0} y={0} width={1080} height={1920 * draw} />
        </clipPath>
      </defs>
      <g clipPath="url(#boltClip)" opacity={flick}>
        <polyline points={pts.join(' ')} fill="none" stroke={C.violet} strokeWidth={34 * bright} opacity={0.35} strokeLinejoin="round" style={{filter: 'blur(10px)'}} />
        <polyline points={pts.join(' ')} fill="none" stroke="url(#boltCol)" strokeWidth={12} strokeLinejoin="round" style={{filter: `drop-shadow(0 0 ${12 * bright}px ${C.cyan}) drop-shadow(0 0 ${30 * bright}px ${C.magenta})`}} />
        <polyline points={pts.join(' ')} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
      </g>
    </svg>
  );
};

export const Difference: React.FC<{t: number}> = ({t}) => {
  const fR = focusR(t);
  const pL = pulse(t, DIFF.pulseL);
  const pR = Math.max(pulse(t, DIFF.pulseR), pulse(t, DIFF.pulseR2));
  const glowL = (1 - 0.55 * fR) + 0.9 * pL;
  const glowR = 0.55 + 0.45 * fR + 0.9 * pR;
  const push = 1 + 0.05 * prog(t, S0, S1);
  const z = push + punch(t, DIFF.strike, 0.07) + punch(t, DIFF.pulseL, 0.025) + punch(t, DIFF.pulseR, 0.03);
  const sh = shake(t, DIFF.strike, 18, 2);
  const inL = springy(t - DIFF.leftIn, 1.1, 5);
  const inR = springy(t - DIFF.rightIn, 1.1, 5);
  const holoK = backOut(prog(t, DIFF.holoAt + 0.4, DIFF.holoAt + 0.8));

  return (
    <AbsoluteFill style={{background: '#03040c', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${z})`, transformOrigin: '50% 55%'}}>
        {/* left half: warm */}
        <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', background: `radial-gradient(ellipse at 50% 58%, rgba(255,200,61,${0.16 + 0.22 * glowL / 1.9}), rgba(40,22,2,0.4) 45%, #050309 80%)`}}>
          <svg width={540} height={1920} style={{position: 'absolute', inset: 0}}>
            {Array.from({length: 9}, (_, i) => (
              <line key={i} x1={0} x2={540} y1={1450 + i * i * 9} y2={1450 + i * i * 9} stroke={C.gold} opacity={0.12} strokeWidth={2} />
            ))}
          </svg>
          <div style={{position: 'absolute', left: 300, top: 1040 + (1 - inL) * 700, transform: `scale(${0.95 + 0.05 * pL})`}}>
            <svg width={10} height={10} style={{overflow: 'visible', position: 'absolute'}}>
              <g transform="translate(0,0)">
                <GoldHand t={t} glow={glowL} />
              </g>
            </svg>
            <div style={{position: 'absolute', left: 10, top: -60, transform: 'translate(-50%,-50%)'}}>
              <GoldBar id="diff-bar" size={138} yaw={0.35 + Math.sin(t * 0.8) * 0.12} pitch={0.36} sheen={((t - S0) * 0.6) % 1.5 - 0.25} glow={glowL} />
            </div>
          </div>
        </div>
        {/* right half: digital */}
        <div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 1920, overflow: 'hidden', background: `radial-gradient(ellipse at 50% 48%, rgba(0,240,255,${0.1 + 0.2 * glowR / 1.9}), rgba(122,60,255,0.18) 45%, #04030d 80%)`}}>
          <svg width={540} height={1920} style={{position: 'absolute', inset: 0}}>
            {Array.from({length: 12}, (_, i) => (
              <line key={i} x1={i * 50} x2={i * 50} y1={0} y2={1920} stroke={C.cyan} opacity={0.07} strokeWidth={2} />
            ))}
            {Array.from({length: 40}, (_, i) => (
              <line key={`h${i}`} x1={0} x2={540} y1={i * 50} y2={i * 50} stroke={C.violet} opacity={0.08} strokeWidth={2} />
            ))}
          </svg>
          <div style={{position: 'absolute', left: 270, top: 1180 + (1 - inR) * 760, transform: `scale(${0.95 + 0.05 * pR})`}}>
            <svg width={10} height={10} style={{overflow: 'visible', position: 'absolute'}}>
              <PhoneHand t={t} glow={glowR} />
            </svg>
            {/* projection cone */}
            <div
              style={{
                position: 'absolute',
                left: -150,
                top: -560,
                width: 300,
                height: 370,
                clipPath: 'polygon(0 0, 100% 0, 66% 100%, 34% 100%)',
                background: `linear-gradient(0deg, rgba(0,240,255,${0.45 * holoK}), rgba(255,43,214,0.0))`,
                opacity: holoK,
              }}
            />
            <div style={{position: 'absolute', left: 0, top: -620 + Math.sin(t * 2.4) * 12, transform: `translate(-50%,-50%) scale(${holoK})`, opacity: Math.min(1, holoK) * (0.85 + 0.15 * noise1(t * 20, 6))}}>
              <BtcCoin id="diff-coin" size={250} spin={t * 2.2} glow={glowR} />
            </div>
          </div>
        </div>
        <Assemble t={t} specs={[{at: DIFF.holoAt, dur: 0.55, targets: circlePts(810, 1180 - 620, 125, 110, 2), scatter: 500, seed: 13}]} />
        {/* pulse rings */}
        {[
          [290, 980, DIFF.pulseL, C.gold],
          [810, 560, DIFF.pulseR, C.cyan],
          [810, 1180, DIFF.pulseR2, C.magenta],
        ].map(([x, y, at, col], i) => {
          const d = t - (at as number);
          if (d < 0 || d > 0.7) return null;
          const r = 80 + 380 * easeOut(d / 0.7);
          return <div key={i} style={{position: 'absolute', left: (x as number) - r, top: (y as number) - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `6px solid ${col}`, boxShadow: `0 0 30px ${col}`, opacity: 1 - d / 0.7}} />;
        })}
        <Lightning t={t} />
        {/* VS badge on the divider */}
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: 450,
            transform: `translate(-50%,-50%) scale(${backOut(prog(t, DIFF.strike + 0.15, DIFF.strike + 0.45))})`,
            fontFamily: FONT_EN,
            fontWeight: 900,
            fontSize: 64,
            color: '#fff',
            padding: '6px 22px',
            background: '#08051a',
            border: `4px solid ${C.violet}`,
            borderRadius: 18,
            textShadow: `0 0 10px ${C.violet}, 0 0 30px ${C.magenta}`,
            boxShadow: `0 0 24px ${C.violet}`,
          }}
        >
          VS
        </div>
      </AbsoluteFill>
      <NeonText t={t} text="يُلمس" at={DIFF.textL} out={DIFF.textOut} size={150} color={C.gold} color2="#ff9a1f" x={270} y={250} w={520} seed={61} boost={1 + 0.4 * pL} />
      <NeonText t={t} text="رقمي" at={DIFF.textR} out={DIFF.textOut + 0.06} size={150} color={C.cyan} color2={C.magenta} x={810} y={250} w={520} seed={62} boost={1 + 0.4 * pR} />
      <Flash t={t} at={DIFF.strike} color={C.cyan} dur={0.2} peak={0.5} />
    </AbsoluteFill>
  );
};
