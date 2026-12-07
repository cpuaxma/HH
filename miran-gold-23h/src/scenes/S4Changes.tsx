import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C} from '../theme';
import {sec, drift, pop, prog, tween, easeOut, easeInOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Trader, poseAt, PoseKey, handPos} from '../components/Trader';

const S = SCENES.changes;
const DUR = sec(S.end - S.start);
const TX = 360;
const TY = 1350;
const TS = 0.95;

const starburst = (cx: number, cy: number, r0: number, r1: number, n: number) => {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? r1 : r0;
    pts.push(`${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`);
  }
  return pts.join(' ');
};

export const S4Changes: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);

  const qT = pop(frame, sec(b.question), {damping: 12});
  // banner flips from the question to the answer
  const flip = prog(frame, sec(b.flexTag) - 5, sec(b.flexTag) + 5, easeInOut);
  const flipScale = Math.abs(Math.cos(flip * Math.PI));
  const showAnswer = flip >= 0.5;

  const newsT = pop(frame, sec(b.news), {damping: 10, stiffness: 190});
  const nowT = pop(frame, sec(b.nowTag), {damping: 9, stiffness: 220});

  const N = sec(b.news);
  const PU = sec(b.phoneUp);
  const TAP = sec(b.tap);
  const R = sec(b.react);
  const keys: PoseKey[] = [
    [0, {pupilX: 0.4, pupilY: -1, head: 6, mouth: 'flat', brow: 4}],
    [N, {}],
    [N + 5, {eye: 1.35, brow: 14, mouth: 'o', mouthOpen: 0.8, pupilX: 1, pupilY: -1, head: -6, y: -24}, 'snap'],
    [N + 14, {y: 0}],
    [PU + 12, {shR: 12, elR: 118, handR: 'phone', shL: 14, elL: 120, handL: 'point', pupilX: 0.2, pupilY: 1, head: 8, eye: 1.1, brow: 4, mouth: 'smile'}, 'back'],
    [R, {}],
    [R + 10, {mouth: 'grin', eye: 1.2, brow: 10, y: -22, squash: 1.03, head: -4, pupilX: 0.6, pupilY: -0.5}, 'snap'],
    [R + 20, {y: 0, squash: 1}],
    [DUR, {}],
  ];
  const base = poseAt(frame, keys);
  // tapping: the pointing finger dips toward the screen
  const tapping = frame >= TAP && frame < R;
  const tapPhase = tapping ? (frame - TAP) % 9 : 0;
  const tapDip = tapping ? Math.sin((tapPhase / 9) * Math.PI) * 10 : 0;
  const pose = {...base, elL: base.elL + tapDip};
  const phone = handPos(pose, 'R', TX, TY, TS);

  // ripples on each tap
  const ripples = tapping || (frame >= R && frame < R + 10)
    ? Array.from({length: 6}, (_, i) => TAP + i * 9).filter((f0) => frame >= f0 && frame < f0 + 14)
    : [];

  // connector from the news card to the phone
  const linkT = prog(frame, TAP, TAP + 14, easeOut);
  const bellSway = Math.sin(frame / 24) * 1.5;

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={4} bandY={1380} />
      {/* background: the idle opening bell */}
      <Layer cam={cam} depth={0.4}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g opacity={0.75}>
            <g filter="url(#paper)">
              <rect x={70} y={540} width={260} height={26} rx={6} fill={C.bg4} />
              <rect x={188} y={562} width={24} height={40} fill={C.bg4} />
            </g>
            <g transform={`rotate(${bellSway} 200 600)`} filter="url(#paper)">
              <path d="M 200 600 C 150 600 140 650 138 700 C 136 740 120 760 108 772 L 292 772 C 280 760 264 740 262 700 C 260 650 250 600 200 600 Z" fill="#7A6A45" />
              <rect x={100} y={768} width={200} height={20} rx={8} fill="#6A5C3C" />
              <circle cx={200} cy={800} r={16} fill="#6A5C3C" />
            </g>
            {/* cobweb: the bell is idle */}
            <path d="M 70 566 L 140 640 M 70 566 L 120 660 M 70 566 L 96 670 M 82 580 Q 92 590 104 586 M 92 600 Q 108 612 124 604 M 100 624 Q 116 638 134 628" stroke={C.creamDark} strokeWidth={2} fill="none" opacity={0.5} />
            {/* zz-free "sleep" dots */}
            {[0, 1, 2].map((i) => {
              const t = ((frame + i * 20) % 60) / 60;
              return <circle key={i} cx={290 + t * 30} cy={640 - t * 70} r={4 + t * 6} fill="none" stroke={C.creamDark} strokeWidth={3} opacity={Math.sin(t * Math.PI) * 0.6} />;
            })}
          </g>
        </svg>
        <ArText x={200} y={850} size={30} color={C.creamDark} weight={700} width={300}>
          جرس الافتتاح
        </ArText>
      </Layer>
      {/* mid: news flash */}
      <Layer cam={cam} depth={0.7}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          {newsT > 0 ? (
            <g transform={`translate(730 690) rotate(${frame * 0.6}) scale(${newsT})`}>
              <polygon points={starburst(0, 0, 230, 300, 14)} fill={C.goldDeep} opacity={0.55} filter="url(#paperFlat)" />
            </g>
          ) : null}
          {linkT > 0 ? (
            <path
              d={`M 600 820 Q ${phone.x + 160} ${phone.y - 260} ${phone.x + 20} ${phone.y - 70}`}
              stroke={C.gold}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              opacity={linkT}
              pathLength={1000}
              style={{strokeDasharray: `${linkT * 1000} 1000`}}
            />
          ) : null}
        </svg>
        {newsT > 0 ? (
          <PaperCard
            x={730}
            y={690}
            w={500}
            h={330}
            rotate={-3 + (1 - newsT) * -20}
            scale={0.3 + 0.7 * newsT}
            opacity={Math.min(1, newsT * 3)}
            style={{flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'stretch'}}
            extra={
              <g>
                <rect x={0} y={0} width={500} height={86} rx={10} fill={C.gold} />
                {[0, 1, 2].map((i) => (
                  <rect key={i} x={40 + (i === 2 ? 120 : 0)} y={128 + i * 40} width={i === 2 ? 300 : 420} height={16} rx={8} fill={C.creamDark} />
                ))}
                <g transform="translate(40 250)">
                  {[22, 38, 30, 54, 70].map((h, i) => (
                    <rect key={i} x={i * 34} y={56 - h} width={22} height={h} rx={3} fill={i === 4 ? C.goldDark : C.ink} opacity={i === 4 ? 1 : 0.75} />
                  ))}
                </g>
              </g>
            }
          >
            <div style={{height: 86, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 52, color: C.ink}}>
              عاجل
            </div>
            <div style={{position: 'absolute', left: 230, right: 30, bottom: 26, textAlign: 'center', fontWeight: 800, fontSize: 32, color: C.goldDark}}>
              تقرير اقتصادي
            </div>
          </PaperCard>
        ) : null}
      </Layer>
      {/* question / answer banner */}
      {qT > 0 ? (
        <PaperCard
          x={540}
          y={392}
          w={640}
          h={124}
          color={showAnswer ? C.gold : C.cream}
          rotate={-1.5 + (1 - qT) * 10}
          scale={0.6 + 0.4 * qT}
          opacity={Math.min(1, qT * 3)}
          style={{fontWeight: 900, fontSize: 64, color: C.ink, transform: `scaleY(${flipScale})`}}
        >
          {showAnswer ? 'مرونة أكبر' : 'ماذا يتغير؟'}
        </PaperCard>
      ) : null}
      {/* near: trader with phone */}
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <Trader pose={pose} x={TX} y={TY} scale={TS} frame={frame} id="s4" blinkOffset={10} />
          {ripples.map((f0) => {
            const t = tween(frame, f0, f0 + 14, 0, 1, easeOut);
            return <circle key={f0} cx={phone.x} cy={phone.y - 20} r={20 + t * 70} fill="none" stroke={C.goldLight} strokeWidth={6 * (1 - t)} opacity={1 - t} />;
          })}
        </svg>
      </Layer>
      {/* "as soon as it's out" stamp */}
      {nowT > 0 ? (
        <PaperCard
          x={800}
          y={1080}
          w={300}
          h={110}
          color={C.cream}
          rotate={-8 + (1 - nowT) * 25}
          scale={2 - nowT}
          opacity={Math.min(1, nowT * 2)}
          style={{fontWeight: 900, fontSize: 48, color: C.goldDark}}
          extra={<rect x={10} y={10} width={280} height={90} rx={8} fill="none" stroke={C.gold} strokeWidth={5} />}
        >
          فور صدورها
        </PaperCard>
      ) : null}
    </AbsoluteFill>
  );
};
