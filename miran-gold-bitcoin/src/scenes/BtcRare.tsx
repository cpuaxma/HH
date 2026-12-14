// Scene 3 · Bitcoin is rare: a scrolling cyber-grid, glowing coins stream into a holographic counter that
// races toward 21,000,000, slows, and locks under a neon padlock that slams shut.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {BTC_PATH_BOT, BTC_PATH_TOP} from '../components/BtcCoin';
import {Assemble, Flash, Shockwave, Sparks, rectPts} from '../components/Fx';
import {HoloPanel} from '../components/Holo';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_EN, SCENES, VIDEO} from '../theme';
import {backOut, easeIn, easeOut, hash, humFlicker, noise1, prog, punch, shake, wobble} from '../motion';

const [S0, S1] = SCENES.btcRare;
export const BTC = {
  panelAt: S0 + 0.15,
  countStart: BEATS.countStart,
  countEnd: BEATS.lock - 0.05,
  lockDrop: BEATS.lock - 0.32,
  lock: BEATS.lock,
  rareText: S0 + 0.95,
  textOut: S1 - 0.45,
};
export const TOTAL = 21_000_000;
/** Counter progress 0..1 (fast, then slowing: rapid ticking that slows down). */
export const counterK = (t: number) => easeOut(prog(t, BTC.countStart, BTC.countEnd));
/** Times at which the counter "ticks" (same curve, N even steps) — used by the sound. */
export const tickTimes = (n = 64): number[] => {
  const out: number[] = [];
  for (let i = 1; i <= n; i++) {
    const target = i / n;
    // invert easeOut (cubic): 1 - (1-x)^3 = target  =>  x = 1 - (1-target)^(1/3)
    const x = 1 - Math.pow(1 - target, 1 / 3);
    out.push(BTC.countStart + x * (BTC.countEnd - BTC.countStart));
  }
  return out;
};

const W = VIDEO.width;
const H = VIDEO.height;
const HORIZON = 700;
const PANEL_Y = 1010;

const Grid: React.FC<{t: number}> = ({t}) => {
  const lines: React.ReactNode[] = [];
  const speed = 1.6;
  for (let k = 0; k < 26; k++) {
    // floor rows approach the viewer
    const z = ((k - t * speed) % 26 + 26) % 26 + 0.4;
    const y = HORIZON + 900 / z;
    if (y > H + 10) continue;
    lines.push(<line key={`r${k}`} x1={0} x2={W} y1={y} y2={y} stroke={C.violet} strokeWidth={Math.max(1, 6 / z)} opacity={Math.min(0.9, 2.5 / z)} />);
    // ceiling mirror (faint)
    const yc = HORIZON - 700 / z;
    if (yc > -10) lines.push(<line key={`c${k}`} x1={0} x2={W} y1={yc} y2={yc} stroke={C.cyan} strokeWidth={Math.max(1, 4 / z)} opacity={Math.min(0.35, 1 / z)} />);
  }
  for (let i = -14; i <= 14; i++) {
    const xb = 540 + i * 170;
    lines.push(<line key={`v${i}`} x1={540 + i * 8} y1={HORIZON} x2={540 + (xb - 540) * 4} y2={H + 900} stroke={C.violet} strokeWidth={2} opacity={0.6} />);
    lines.push(<line key={`vc${i}`} x1={540 + i * 8} y1={HORIZON} x2={540 + (xb - 540) * 4} y2={-1500} stroke={C.cyan} strokeWidth={1.5} opacity={0.16} />);
  }
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="gridSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020310" />
          <stop offset={HORIZON / H} stopColor="#1a0636" />
          <stop offset="1" stopColor="#03030c" />
        </linearGradient>
        <radialGradient id="horizonGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.magenta} stopOpacity="0.7" />
          <stop offset="1" stopColor={C.magenta} stopOpacity="0" />
        </radialGradient>
        <filter id="gglow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#gridSky)" />
      <ellipse cx={540} cy={HORIZON} rx={900} ry={170} fill="url(#horizonGlow)" />
      <g filter="url(#gglow)">{lines}</g>
      <line x1={0} x2={W} y1={HORIZON} y2={HORIZON} stroke={C.magenta} strokeWidth={4} style={{filter: `drop-shadow(0 0 12px ${C.magenta})`}} />
      {/* data rain columns */}
      {Array.from({length: 18}, (_, i) => {
        const x = 30 + i * 60 + hash(i) * 20;
        const y = ((t * (200 + hash(i * 3) * 300) + hash(i * 7) * 900) % 900) - 200;
        return <rect key={`d${i}`} x={x} y={y} width={3} height={120 + hash(i * 5) * 120} fill={i % 3 ? C.cyan : C.magenta} opacity={0.18} />;
      })}
    </svg>
  );
};

/** Coins streaming into the counter along curved paths (canvas). Spawn rate follows the counter speed. */
const CoinStream: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    const top = new Path2D(BTC_PATH_TOP);
    const bot = new Path2D(BTC_PATH_BOT);
    const N = 70;
    const FLY = 0.75;
    const spawns = tickTimes(N);
    for (let i = 0; i < N; i++) {
      // spawn times distributed like the counter (dense early, sparse late)
      const spawn = spawns[i] - FLY + 0.12;
      const d = t - spawn;
      if (d < 0 || d > FLY) continue;
      const k = d / FLY;
      const e = k * k;
      const side = hash(i * 3.3) > 0.5 ? 1 : -1;
      const sx = 540 + side * (650 + hash(i * 1.7) * 200);
      const sy = 150 + hash(i * 4.9) * 1400;
      const cx = 540 + side * (200 + hash(i * 6.1) * 300);
      const cy = sy < PANEL_Y ? sy - 300 : sy + 300;
      const tx = 540 + (hash(i * 2.2) - 0.5) * 200;
      const ty = PANEL_Y;
      const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * tx;
      const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * ty;
      const r = 58 * (1 - 0.55 * e);
      const spin = Math.cos(t * 9 + i);
      const alpha = Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.85) / 0.15));
      // trail
      ctx.globalAlpha = alpha * 0.5;
      ctx.strokeStyle = i % 2 ? C.magenta : C.cyan;
      ctx.lineWidth = r * 0.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = ctx.strokeStyle as string;
      ctx.shadowBlur = 20;
      const e0 = Math.max(0, e - 0.12);
      ctx.beginPath();
      ctx.moveTo((1 - e0) * (1 - e0) * sx + 2 * (1 - e0) * e0 * cx + e0 * e0 * tx, (1 - e0) * (1 - e0) * sy + 2 * (1 - e0) * e0 * cy + e0 * e0 * ty);
      ctx.lineTo(x, y);
      ctx.stroke();
      // coin
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(Math.max(0.15, Math.abs(spin)), 1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#0b1036';
      ctx.fill();
      ctx.lineWidth = r * 0.12;
      ctx.strokeStyle = i % 2 ? C.magenta : C.cyan;
      ctx.shadowColor = ctx.strokeStyle as string;
      ctx.shadowBlur = 24;
      ctx.stroke();
      ctx.scale(r / 70, r / 70);
      ctx.rotate(-0.2);
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.stroke(top);
      ctx.stroke(bot);
      ctx.beginPath();
      ctx.moveTo(-24, -46);
      ctx.lineTo(-24, 46);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }, [t]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />;
};

const Padlock: React.FC<{t: number}> = ({t}) => {
  if (t < BTC.lockDrop) return null;
  // Body drops in with weight (ease-in), lands, and the shackle slams down at `lock`.
  const drop = easeIn(prog(t, BTC.lockDrop, BTC.lock - 0.05));
  const land = wobble(t - (BTC.lock - 0.05), 22, 3, 7);
  const y = -500 + (PANEL_Y - 300 + 500) * drop + land;
  const shackle = t < BTC.lock ? 70 : 70 * (1 - backOut(prog(t, BTC.lock, BTC.lock + 0.12), 2.2));
  const after = t - BTC.lock;
  const glow = after > 0 ? 1 + 1.5 * Math.exp(-after * 4) : 0.8;
  const col = after > 0 ? C.gold : C.magenta;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <g transform={`translate(540, ${y})`} style={{filter: `drop-shadow(0 0 ${10 * glow}px ${col}) drop-shadow(0 0 ${30 * glow}px ${C.magenta})`}}>
        <path d={`M -70 ${-40 - shackle} L -70 ${-120 - shackle} A 70 70 0 0 1 70 ${-120 - shackle} L 70 ${-40 - (t < BTC.lock ? shackle : shackle)}`} fill="none" stroke={col} strokeWidth={22} strokeLinecap="round" />
        <path d={`M -70 ${-40 - shackle} L -70 ${-120 - shackle} A 70 70 0 0 1 70 ${-120 - shackle} L 70 ${-40 - shackle}`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
        <rect x={-120} y={-60} width={240} height={200} rx={34} fill="#14061f" stroke={col} strokeWidth={12} />
        <rect x={-120} y={-60} width={240} height={200} rx={34} fill="none" stroke="#fff" strokeWidth={3} opacity={0.8} />
        <circle cx={0} cy={20} r={22} fill={col} />
        <rect x={-9} y={26} width={18} height={60} rx={6} fill={col} />
      </g>
    </svg>
  );
};

const fmt = (n: number) => n.toLocaleString('en-US');

export const BtcRare: React.FC<{t: number}> = ({t}) => {
  const k = counterK(t);
  const value = Math.round(TOTAL * k);
  const locked = t >= BTC.lock;
  const push = 1 + 0.08 * prog(t, S0, S1);
  const z = push + punch(t, BTC.lock, 0.12, 0.6) + punch(t, BEATS.w21m, 0.04);
  const sh = shake(t, BTC.lock, 36, 9);
  const digitJitter = !locked && k < 0.995 ? noise1(t * 60, 2) * 3 : 0;
  const digitColor = locked ? C.gold : C.cyan;
  const flashK = locked ? Math.exp(-(t - BTC.lock) * 5) : 0;

  return (
    <AbsoluteFill style={{background: '#03030c', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${z})`, transformOrigin: '50% 52%'}}>
        <Grid t={t} />
        <CoinStream t={t} />
        <Assemble t={t} specs={[{at: BTC.panelAt - 0.4, dur: 0.5, targets: rectPts(540 - 470, PANEL_Y - 140, 940, 280, 160), scatter: 900, seed: 7}]} />
        <HoloPanel t={t} at={BTC.panelAt} x={540} y={PANEL_Y} w={940} h={280} color={locked ? C.gold : C.cyan} seed={41}>
          <div
            style={{
              fontFamily: FONT_EN,
              fontWeight: 900,
              fontSize: 118,
              color: '#fff',
              letterSpacing: 2,
              fontVariantNumeric: 'tabular-nums',
              transform: `translateX(${digitJitter}px) scale(${1 + 0.08 * flashK})`,
              textShadow: `0 0 6px #fff, 0 0 18px ${digitColor}, 0 0 44px ${digitColor}, 0 0 90px ${locked ? C.magenta : C.violet}`,
              opacity: humFlicker(t, 41) > 0.5 ? 1 : 0.6,
            }}
          >
            {fmt(value)}
          </div>
        </HoloPanel>
        <Padlock t={t} />
        <Shockwave t={t} at={BTC.lock} x={540} y={PANEL_Y - 300} color={C.gold} dur={0.8} flat={0.45} maxR={1000} />
        <Sparks t={t} bursts={[{at: BTC.lock, x: 540, y: PANEL_Y - 340, count: 50, speed: 1500, colors: [C.gold, C.magenta, '#fff'], gravity: 2000, life: 0.8, seed: 9}]} />
      </AbsoluteFill>
      <NeonText t={t} text="نادر أيضًا" at={BTC.rareText} out={BTC.textOut} size={150} color={C.cyan} color2={C.magenta} x={540} y={330} w={900} seed={51} />
      <NeonText t={t} text="الحد الأقصى" at={BTC.lock + 0.12} out={BTC.textOut + 0.05} size={96} color={C.gold} color2={C.magenta} x={540} y={1330} w={760} seed={52} />
      <Flash t={t} at={BTC.lock} color={C.gold} dur={0.3} peak={0.6} />
    </AbsoluteFill>
  );
};
