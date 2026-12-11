import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {AR, C, SHADOW, SHADOW_LG} from '../theme';
import {FPS, TL} from '../timeline';
import {clamp01, drift, inn, out, pop, prog, rng, shake} from '../motion';
import {Grain, Vignette, wavyTop} from '../components/Paper';
import {Candle, Trader} from '../components/Trader';
import {Confetti} from '../components/Confetti';
import {LOGO_FILE} from '../components/Logo';

const CUE = TL.cues;
const [S] = TL.scenes.s6;
const FLOOR = 1345;
const TR = {x: 800, s: 1.5};
const CANDLE = {x: 335, w: 92, h: 200};
const CANDLE_TOP = {x: CANDLE.x, y: FLOOR - CANDLE.h * 1.44 + 18};

const rot = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return {x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a)};
};

/** Bottle in the hand's frame: grip at 0,0 (low on the body), mouth at 0,-125. */
const Bottle: React.FC<{corked: boolean}> = ({corked}) => (
  <g style={{filter: SHADOW}} transform="translate(0,-30)">
    <path d="M-17,45 L-17,-22 Q-17,-40 -8,-50 L-7,-90 L7,-90 L8,-50 Q17,-40 17,-22 L17,45 Q17,50 12,50 L-12,50 Q-17,50 -17,45 Z" fill={C.ink} />
    <path d="M-7.5,-62 L7.5,-62 L7,-92 L-7,-92 Z" fill={C.gold} />
    <rect x={-17} y={-8} width={34} height={30} fill={C.cream} />
    <rect x={-17} y={-2} width={34} height={5} fill={C.gold} />
    <path d="M-12,-30 L-12,36" stroke="rgba(255,255,255,0.18)" strokeWidth={5} strokeLinecap="round" />
    {corked ? <rect x={-6} y={-104} width={12} height={14} rx={3} fill="#C9A46A" /> : null}
  </g>
);

export const Comedy: React.FC = () => {
  const t = useCurrentFrame() / FPS + S;
  const d = drift(t);
  const sk = shake(t, CUE.cork, 8, 0.3);
  const sk2 = shake(t, CUE.candleLand, 10, 0.35);

  // trader pose
  const jumpT = CUE.jump.map((j) => clamp01((t - j) / 0.6));
  const lift = jumpT.reduce((a, k) => a + Math.sin(k * Math.PI) * 120 * (k > 0 && k < 1 ? 1 : 0), 0);
  const cheer = prog(t, CUE.notify + 0.05, CUE.notify + 0.3);
  const armR = 70 + (155 - 70) * cheer;
  const armL = 55 + (160 - 55) * cheer;
  const bottleW = -16 + 4 * cheer; // bottle angle in world, 0 = upright
  const recoil = shake(t, CUE.cork, 5, 0.25).r * 60;
  const mouth = t < CUE.cork ? 'smile' : t < CUE.notify ? 'open' : 'open';

  // cork mouth position in world coords
  const hand = {x: 29 + rot(0, 62, -70).x, y: -130 + rot(0, 62, -70).y};
  const mouthOff = rot(0, -125, -16);
  const M = {x: TR.x + TR.s * (hand.x + mouthOff.x), y: FLOOR + TR.s * (hand.y + mouthOff.y)};

  // cork flight
  let cork: {x: number; y: number; r: number} | null = null;
  if (t >= CUE.cork) {
    if (t < CUE.corkHit) {
      const k = (t - CUE.cork) / (CUE.corkHit - CUE.cork);
      cork = {x: M.x + (CANDLE_TOP.x + 20 - M.x) * k, y: M.y + (CANDLE_TOP.y - M.y) * k - 330 * Math.sin(k * Math.PI) * (1 - 0.25 * k), r: k * 900};
    } else if (t < CUE.corkHit + 1.2) {
      const k = (t - CUE.corkHit) / 0.55;
      const kk = Math.min(1, k);
      cork = {x: CANDLE_TOP.x + 20 + 140 * kk, y: CANDLE_TOP.y - 120 * Math.sin(kk * Math.PI * 0.75) + (FLOOR - 8 - CANDLE_TOP.y) * inn(kk), r: 900 + kk * 500};
    } else {
      cork = {x: CANDLE_TOP.x + 160, y: FLOOR - 8, r: 1400};
    }
  }
  // red candle topples about its bottom-left corner
  const fallK = inn(clamp01((t - CUE.corkHit) / (CUE.candleLand - CUE.corkHit)));
  const bounce = t > CUE.candleLand ? Math.sin(clamp01((t - CUE.candleLand) / 0.35) * Math.PI) * 7 : 0;
  const candleRot = -90 * fallK + bounce;
  const greenWobble = Math.sin(clamp01((t - CUE.candleLand) / 0.8) * Math.PI * 4) * 6 * (1 - clamp01((t - CUE.candleLand) / 0.8));

  // foam
  const R = rng(3);
  const foam = Array.from({length: 26}, () => ({a: (R() - 0.5) * 0.7, v: 260 + R() * 420, r: 6 + R() * 10, dl: R() * 0.35}));
  const notifyK = pop(t, CUE.notify, 0.55, 1.3);
  const bunting = Array.from({length: 12}, (_, i) => i);

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.cream}}>
      <AbsoluteFill style={{transform: `translate(${sk.x + sk2.x}px,${sk.y + sk2.y}px) scale(1.03)`}}>
        <svg width={1080} height={1920} style={{position: 'absolute', overflow: 'visible'}}>
          {/* wall */}
          <g transform={`translate(${d.x * 0.3},${d.y * 0.3})`}>
            <rect x={-100} y={-100} width={1280} height={2200} fill={C.cream} />
            {Array.from({length: 14}, (_, i) => (
              <rect key={i} x={-60 + i * 90} y={-100} width={45} height={2200} fill="rgba(212,175,55,0.07)" />
            ))}
            <circle cx={540} cy={820} r={360} fill="rgba(255,248,230,0.8)" />
          </g>
          {/* bunting */}
          <g transform={`translate(${d.x * 0.6},${d.y * 0.6})`} style={{filter: SHADOW}}>
            <path d="M-40,520 Q540,640 1120,520" stroke={C.goldDeep} strokeWidth={4} fill="none" />
            {bunting.map((i) => {
              const x = -10 + i * 98;
              const u = (x + 40) / 1160;
              const y = 520 + 4 * 120 * u * (1 - u) * 0.98;
              const sway = Math.sin(t * 2.4 + i) * 4;
              return (
                <path key={i} d={`M${x - 34},${y} L${x + 34},${y} L${x + sway},${y + 76} Z`} fill={[C.gold, C.ink2, C.paperWhite][i % 3]} />
              );
            })}
          </g>
          {/* floor */}
          <g transform={`translate(${d.x},${d.y})`} style={{filter: SHADOW_LG}}>
            <path d={wavyTop(1080, FLOOR - 10, 4, 1, 0.3)} fill={C.goldDeep} />
            <path d={wavyTop(1080, FLOOR + 10, 6, 1.2, 1.3)} fill={C.ink2} />
            <path d={wavyTop(1080, FLOOR + 170, 8, 1.5, 2.3)} fill={C.ink} />
          </g>
          <g transform={`translate(${d.x},${d.y})`}>
            {/* candles: the red one gets knocked over */}
            <g transform={`rotate(${greenWobble} 560 ${FLOOR})`} style={{filter: SHADOW_LG}}>
              <Candle x={560} y={FLOOR} w={70} h={150} color={C.green} />
            </g>
            <g transform={`rotate(${candleRot} ${CANDLE.x - CANDLE.w / 2} ${FLOOR})`} style={{filter: SHADOW_LG}}>
              <Candle x={CANDLE.x} y={FLOOR} w={CANDLE.w} h={CANDLE.h} color={C.red} />
            </g>
            {/* cartoon impact star */}
            {t > CUE.corkHit && t < CUE.corkHit + 0.3 ? (
              <path
                d="M0,-50 L12,-14 L50,-14 L19,8 L31,45 L0,22 L-31,45 L-19,8 L-50,-14 L-12,-14 Z"
                transform={`translate(${CANDLE_TOP.x + 20},${CANDLE_TOP.y}) scale(${0.6 + (t - CUE.corkHit) * 3})`}
                fill={C.goldLight}
                opacity={1 - (t - CUE.corkHit) / 0.3}
              />
            ) : null}
            {/* trader */}
            <Trader
              x={TR.x}
              y={FLOOR}
              s={TR.s}
              lift={lift}
              armL={armL}
              armR={armR}
              tilt={recoil}
              mouth={mouth}
              suit={C.ink2}
              tie={C.gold}
              hairStyle={1}
              rightHand={
                <g transform={`rotate(${bottleW + armR})`}>
                  <Bottle corked={t < CUE.cork} />
                </g>
              }
            />
            {/* foam spray */}
            {t > CUE.cork && t < CUE.cork + 1.1
              ? foam.map((f, i) => {
                  const dt = t - CUE.cork - f.dl;
                  if (dt < 0 || dt > 0.7) return null;
                  const dir = (-16 * Math.PI) / 180 + f.a - Math.PI / 2;
                  const x = M.x + Math.cos(dir) * f.v * dt;
                  const y = M.y + Math.sin(dir) * f.v * dt + 500 * dt * dt;
                  return <circle key={i} cx={x} cy={y} r={f.r * (1 - dt)} fill={C.paperWhite} opacity={1 - dt / 0.7} />;
                })
              : null}
            {cork ? (
              <g transform={`translate(${cork.x},${cork.y}) rotate(${cork.r})`} style={{filter: SHADOW}}>
                <rect x={-9} y={-11} width={18} height={22} rx={4} fill="#C9A46A" />
              </g>
            ) : null}
            <Confetti t={t} emitters={CUE.jump.map((j) => ({x: TR.x, y: FLOOR - 330, at: j + 0.1, n: 26, power: 1000, spread: 1.8}))} seed={9} />
          </g>
        </svg>
      </AbsoluteFill>
      {/* "profit target hit" notification */}
      {notifyK > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 80,
            top: 230,
            transform: `translateY(${(1 - notifyK) * -360}px)`,
            filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.35))',
          }}
        >
          <div
            dir="rtl"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 26,
              padding: '24px 30px',
              borderRadius: 36,
              background: C.paperWhite,
              border: `3px solid ${C.gold}`,
            }}
          >
            <Img src={staticFile(LOGO_FILE)} style={{width: 104, height: 104, display: 'block', flexShrink: 0, borderRadius: 4}} />
            <div style={{flex: 1}}>
              <div dir="ltr" style={{textAlign: 'right', fontFamily: AR, fontWeight: 800, fontSize: 30, color: C.goldDeep, lineHeight: 1.2}}>
                Miran Gold
              </div>
              <div style={{fontFamily: AR, fontWeight: 800, fontSize: 46, color: C.ink, lineHeight: 1.35}}>تم الوصول إلى هدف الربح</div>
            </div>
            <svg width={84} height={104} viewBox="-42 -60 84 120" style={{flexShrink: 0}}>
              <rect x={-3} y={-56} width={6} height={112} rx={3} fill={C.green} />
              <rect x={-18} y={-38} width={36} height={70} rx={4} fill={C.green} />
              <circle cx={22} cy={-36} r={18} fill={C.green} stroke={C.paperWhite} strokeWidth={4} />
              <path d="M13,-36 L19,-30 L31,-43" stroke={C.paperWhite} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      ) : null}
      <Grain opacity={0.5} />
      <Vignette strength={0.3} />
    </AbsoluteFill>
  );
};
