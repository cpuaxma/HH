// Scene 6 · Call to action: the gold bar and the Bitcoin coin orbit each other faster and closer, merge in a
// flash, and the Miran Gold logo powers on in neon gold with the "Miran Gold" wordmark (always English).
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {BtcCoin} from '../components/BtcCoin';
import {City} from '../components/City';
import {Assemble, Flash, Shockwave, Sparks, circlePts} from '../components/Fx';
import {GoldBar} from '../components/GoldBar';
import {NeonText} from '../components/NeonText';
import {BEATS, C, FONT_EN, SCENES, VIDEO} from '../theme';
import {backOut, easeIn, easeOut, humFlicker, powerOn, prog, punch, shake} from '../motion';

const [S0, S1] = SCENES.cta;
const CX = 540;
const CY = 930;
export const CTA = {
  orbitStart: S0,
  merge: BEATS.merge,
  question: BEATS.wStronger - 0.65,
  wordmark: BEATS.merge + 0.22,
  comments: BEATS.wComments + 0.05,
};

const orbit = (t: number) => {
  const p = prog(t, CTA.orbitStart, CTA.merge);
  const theta = Math.PI * 2 * 2.3 * Math.pow(p, 1.7) + 0.6;
  const r = 340 * (1 - Math.pow(p, 2.4));
  return {theta, r, p};
};
const posAt = (t: number, phase: number) => {
  const {theta, r} = orbit(t);
  const a = theta + phase;
  return {x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * 0.42, depth: Math.sin(a)};
};

const Trails: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
    if (t >= CTA.merge) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    [
      [0, C.gold],
      [Math.PI, C.cyan],
    ].forEach(([phase, col]) => {
      const steps = 24;
      for (let i = 0; i < steps; i++) {
        const t0 = t - (i + 1) * 0.014;
        const t1 = t - i * 0.014;
        if (t0 < S0) continue;
        const a = posAt(t0, phase as number);
        const b = posAt(t1, phase as number);
        ctx.strokeStyle = col as string;
        ctx.globalAlpha = (1 - i / steps) * 0.8;
        ctx.lineWidth = 40 * (1 - i / steps);
        ctx.shadowColor = col as string;
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }, [t]);
  return <canvas ref={ref} width={VIDEO.width} height={VIDEO.height} style={{position: 'absolute', inset: 0}} />;
};

export const Cta: React.FC<{t: number}> = ({t}) => {
  const merged = t >= CTA.merge;
  const after = t - CTA.merge;
  const push = 1 + 0.07 * prog(t, S0, S1);
  const z = push + punch(t, CTA.merge, 0.14, 0.7);
  const sh = shake(t, CTA.merge, 34, 12);
  const {p} = orbit(t);
  const gold = posAt(t, 0);
  const btc = posAt(t, Math.PI);
  const objScale = (d: number) => (0.82 + 0.22 * d) * (1 - 0.35 * easeIn(p));
  const logoK = backOut(prog(t, CTA.merge, CTA.merge + 0.5), 1.8);
  const ringLit = merged ? powerOn(t, CTA.merge + 0.05, 0.4, 90) * humFlicker(t, 91) : 0;
  const coreGlow = merged ? 1 + 2 * Math.exp(-after * 3) : 0.4 + 1.2 * p;

  const objects = [
    {
      key: 'gold',
      depth: gold.depth,
      node: (
        <div key="gold" style={{position: 'absolute', left: gold.x, top: gold.y, transform: `translate(-50%,-50%) scale(${objScale(gold.depth)})`}}>
          <GoldBar id="cta-bar" size={150} yaw={t * 2.4} pitch={0.45} sheen={(t * 0.8) % 1.4 - 0.2} glow={1 + p} />
        </div>
      ),
    },
    {
      key: 'btc',
      depth: btc.depth,
      node: (
        <div key="btc" style={{position: 'absolute', left: btc.x, top: btc.y, transform: `translate(-50%,-50%) scale(${objScale(btc.depth)})`}}>
          <BtcCoin id="cta-coin" size={270} spin={t * 3} glow={1 + p} />
        </div>
      ),
    },
  ].sort((a, b) => a.depth - b.depth);

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) scale(${z})`, transformOrigin: '50% 48%'}}>
        <City t={t} signsAt={S0 - 6} floorY={1500} light={0.55} />
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% ${CY / 19.2}%, rgba(255,200,61,${0.12 * coreGlow}), rgba(122,60,255,${0.08 * coreGlow}) 30%, rgba(0,0,0,0) 55%)`}} />
        {!merged && <Trails t={t} />}
        {!merged && objects.map((o) => o.node)}
        <Assemble t={t} specs={[{at: CTA.merge - 0.45, dur: 0.5, targets: circlePts(CX, CY, 300, 140, 2), colors: [C.gold, '#fff', '#ffdf8a'], scatter: 650, seed: 23}]} />
        {merged && (
          <div style={{position: 'absolute', left: CX, top: CY, transform: `translate(-50%,-50%) scale(${logoK})`}}>
            <svg width={720} height={720} viewBox="-360 -360 720 720" style={{position: 'absolute', left: -360, top: -360, overflow: 'visible'}}>
              <circle r={300} fill="none" stroke={C.gold} strokeWidth={10} opacity={ringLit} style={{filter: `drop-shadow(0 0 12px ${C.gold}) drop-shadow(0 0 40px ${C.gold})`}} />
              <circle r={300} fill="none" stroke="#fff6d8" strokeWidth={3} opacity={ringLit} />
              <g transform={`rotate(${t * 25})`} opacity={0.8 * ringLit}>
                <circle r={330} fill="none" stroke={C.gold} strokeWidth={4} strokeDasharray="30 22" />
              </g>
              <g transform={`rotate(${-t * 18})`} opacity={0.6 * ringLit}>
                <circle r={352} fill="none" stroke={C.violet} strokeWidth={3} strokeDasharray="6 18" />
              </g>
            </svg>
            <Img
              src={staticFile('logo.png')}
              style={{
                width: 540,
                height: 540,
                position: 'absolute',
                left: -270,
                top: -270,
                borderRadius: '50%',
                filter: `drop-shadow(0 0 ${18 * coreGlow}px rgba(255,200,61,0.8)) brightness(${1 + 0.25 * Math.exp(-after * 4)})`,
                opacity: Math.max(0.3, Math.min(1, ringLit + 0.4)),
              }}
            />
          </div>
        )}
        <Shockwave t={t} at={CTA.merge} x={CX} y={CY} color={C.gold} dur={0.9} flat={1} maxR={900} />
        <Shockwave t={t} at={CTA.merge} x={CX} y={1520} color={C.cyan} dur={1.0} flat={0.25} maxR={1300} />
        <Sparks t={t} bursts={[{at: CTA.merge, x: CX, y: CY, count: 80, speed: 2000, colors: [C.gold, '#fff', C.cyan, C.magenta], gravity: 900, life: 1.0, seed: 31}]} />
      </AbsoluteFill>
      <NeonText t={t} text="أيهما أقوى؟" at={CTA.question} size={150} color={C.magenta} color2={C.violet} x={540} y={300} w={1000} seed={81} />
      <NeonText t={t} text="Miran Gold" at={CTA.wordmark} size={118} color={C.gold} color2="#ff9a1f" font={FONT_EN} dir="ltr" letterSpacing={4} x={540} y={1370} w={1000} seed={82} />
      <NeonText t={t} text="اكتب رأيك في التعليقات" at={CTA.comments} size={66} weight={800} color={C.cyan} color2={C.violet} x={590} y={1530} w={800} seed={83} />
      {t >= CTA.comments + 0.2 && <CommentIcon t={t} />}
      <Flash t={t} at={CTA.merge} dur={0.5} />
    </AbsoluteFill>
  );
};

const CommentIcon: React.FC<{t: number}> = ({t}) => {
  const k = backOut(prog(t, CTA.comments + 0.2, CTA.comments + 0.5), 2);
  const bob = Math.sin(t * 5) * 6 * easeOut(prog(t, CTA.comments + 0.5, CTA.comments + 0.8));
  return (
    <svg width={140} height={140} viewBox="-70 -70 140 140" style={{position: 'absolute', left: 150 - 70, top: 1530 - 70 + bob, transform: `scale(${0.75 * k})`, overflow: 'visible', filter: `drop-shadow(0 0 10px ${C.cyan}) drop-shadow(0 0 26px ${C.magenta})`}}>
      <path d="M -50 -38 H 50 A 14 14 0 0 1 64 -24 V 22 A 14 14 0 0 1 50 36 H -6 L -32 58 V 36 H -50 A 14 14 0 0 1 -64 22 V -24 A 14 14 0 0 1 -50 -38 Z" fill="#06101e" stroke={C.cyan} strokeWidth={6} strokeLinejoin="round" />
      {[-26, 0, 26].map((x) => (
        <circle key={x} cx={x} cy={0} r={7} fill="#fff" />
      ))}
    </svg>
  );
};
