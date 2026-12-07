import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C} from '../theme';
import {sec, drift, pop, prog, rand, lerp, easeInOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.caution;
const DUR = sec(S.end - S.start);

const BOARD = {x: 90, y: 480, w: 900, h: 420};
const N = 14;

/** Candle i: calm values blend into jagged ones as `jag` goes 0 -> 1. */
const candle = (i: number, jag: number) => {
  const calmMid = 0.62 - i * 0.018 + Math.sin(i / 2.2) * 0.03;
  const calmBody = 0.035 + rand(i + 1) * 0.02;
  const calmWick = calmBody + 0.025;
  const dir = i % 2 === 0 ? -1 : 1;
  const wildMid = 0.5 + dir * (0.12 + rand(i + 7) * 0.16);
  const wildBody = 0.1 + rand(i + 3) * 0.14;
  const wildWick = wildBody + 0.08 + rand(i + 5) * 0.12;
  return {
    mid: lerp(calmMid, wildMid, jag),
    body: lerp(calmBody, wildBody, jag),
    wick: lerp(calmWick, wildWick, jag),
    up: jag > 0.5 ? dir < 0 : rand(i + 9) > 0.35,
  };
};

const Panel: React.FC<{y: number; label: string; t: number; children: React.ReactNode}> = ({y, label, t, children}) => (
  <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, t * 2), transform: `translateX(${(1 - t) * 300}px)`}}>
    <PaperCard x={705} y={y} w={570} h={120} color={C.bg4} rotate={-1} filter="paper">
      <span />
    </PaperCard>
    <ArText x={880} y={y} size={32} color={C.cream} weight={800} width={210} style={{whiteSpace: 'nowrap'}}>
      {label}
    </ArText>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {children}
    </svg>
  </div>
);

export const S5Caution: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);

  const warnT = pop(frame, sec(b.hand) + 2, {damping: 11});
  const boardT = pop(frame, 2, {damping: 14});
  const jag = prog(frame, sec(b.jagged), sec(b.jaggedFull), easeInOut);
  const liqPanel = pop(frame, sec(b.liquidity) - 8, {damping: 14});
  const liq = lerp(0.86, 0.18, prog(frame, sec(b.liquidity), sec(b.liquidity) + 30));
  const sprPanel = pop(frame, sec(b.spread) - 8, {damping: 14});
  const spr = lerp(22, 120, prog(frame, sec(b.spread), sec(b.spread) + 24));

  const H = sec(b.hand);
  const keys: PoseKey[] = [
    [0, {pupilX: 1, pupilY: -0.6, mouth: 'smile'}],
    [H, {}],
    [H + 12, {shR: 52, elR: -118, handR: 'open', mouth: 'worry', browTilt: 14, eye: 1.1, pupilX: 1, pupilY: -0.5}, 'back'],
    [sec(b.jagged), {}],
    [sec(b.jagged) + 10, {eye: 1.3, mouth: 'o', mouthOpen: 0.4, rot: 4, brow: 8, browTilt: 16, head: -6}],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);

  const cw = BOARD.w / (N + 1);
  const yOf = (v: number) => BOARD.y + 40 + (1 - v) * (BOARD.h - 80);

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={5} bandY={1390} />
      <Layer cam={cam} depth={0.65}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g opacity={Math.min(1, boardT * 2)} transform={`translate(0 ${(1 - boardT) * 60})`}>
            <g filter="url(#paperLg)">
              <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={14} fill={C.bg4} transform={`rotate(-1 540 690)`} />
            </g>
            <g transform="rotate(-1 540 690)">
              {[0.25, 0.5, 0.75].map((g) => (
                <line key={g} x1={BOARD.x + 30} x2={BOARD.x + BOARD.w - 30} y1={BOARD.y + g * BOARD.h} y2={BOARD.y + g * BOARD.h} stroke={C.cream} strokeOpacity={0.1} strokeWidth={2} />
              ))}
              {Array.from({length: N}, (_, i) => {
                const c = candle(i, jag);
                const cx = BOARD.x + cw * (i + 1);
                const col = c.up ? C.gold : C.cream;
                return (
                  <g key={i} filter="url(#paperSm)">
                    <rect x={cx - 3} y={yOf(c.mid + c.wick)} width={6} height={yOf(c.mid - c.wick) - yOf(c.mid + c.wick)} fill={col} />
                    <rect x={cx - cw * 0.3} y={yOf(c.mid + c.body)} width={cw * 0.6} height={Math.max(6, yOf(c.mid - c.body) - yOf(c.mid + c.body))} rx={3} fill={col} />
                  </g>
                );
              })}
            </g>
          </g>
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.85}>
        <Panel y={1040} label="السيولة" t={liqPanel}>
          <rect x={440} y={1022} width={290} height={36} rx={18} fill={C.bg2} />
          <rect x={440 + 290 * (1 - liq)} y={1022} width={290 * liq} height={36} rx={18} fill={C.gold} filter="url(#paperSm)" />
        </Panel>
        <Panel y={1190} label="فروق الأسعار" t={sprPanel}>
          <line x1={440} x2={730} y1={1190} y2={1190} stroke={C.bg2} strokeWidth={10} strokeLinecap="round" />
          <g filter="url(#paperSm)">
            <path d={`M ${585 - spr} 1172 l -16 -26 l 32 0 Z`} fill={C.cream} />
            <path d={`M ${585 + spr} 1172 l -16 -26 l 32 0 Z`} fill={C.cream} />
          </g>
          <line x1={585 - spr + 10} x2={585 + spr - 10} y1={1210} y2={1210} stroke={C.gold} strokeWidth={6} />
          <path d={`M ${585 - spr} 1210 l 16 -10 l 0 20 Z M ${585 + spr} 1210 l -16 -10 l 0 20 Z`} fill={C.gold} />
        </Panel>
      </Layer>
      {/* warning tag */}
      {warnT > 0 ? (
        <PaperCard
          x={540}
          y={384}
          w={360}
          h={116}
          color={C.gold}
          rotate={2 + (1 - warnT) * -14}
          scale={0.5 + 0.5 * warnT}
          opacity={Math.min(1, warnT * 3)}
          style={{fontWeight: 900, fontSize: 62, color: C.ink, gap: 18}}
        >
          <span>انتبه</span>
          <svg width={64} height={58} viewBox="0 0 64 58">
            <path d="M 32 3 L 61 54 L 3 54 Z" fill={C.ink} strokeLinejoin="round" stroke={C.ink} strokeWidth={4} />
            <rect x={29} y={20} width={6} height={20} rx={3} fill={C.gold} />
            <circle cx={32} cy={46} r={3.5} fill={C.gold} />
          </svg>
        </PaperCard>
      ) : null}
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <Trader pose={pose} x={190} y={1360} scale={0.84} frame={frame} id="s5" blinkOffset={45} />
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
