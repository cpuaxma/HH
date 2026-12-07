import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C} from '../theme';
import {sec, drift, pop, prog, rand, tween, easeOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.hook;
const DUR = sec(S.end - S.start);

const SKYLINE = [
  {x: -20, w: 170, h: 560},
  {x: 140, w: 150, h: 720},
  {x: 280, w: 120, h: 480},
  {x: 880, w: 130, h: 700},
  {x: 990, w: 130, h: 520},
];

const SLEEP = {lid: 1, head: 20, rot: -4, mouth: 'o' as const, mouthOpen: 0.1, shL: 6, elL: 8, shR: 6, elR: 8, eye: 1, pupilX: 0, brow: 0};

export const S1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);
  const L = sec(b.lightsOn);
  const J = sec(b.jolt);
  const Y = sec(b.yawn);
  const D = sec(b.doze);

  const keys: PoseKey[] = [
    [0, SLEEP],
    [Y, SLEEP],
    [Y + 12, {shL: 165, elL: 12, shR: 165, elR: 12, mouth: 'yawn', mouthOpen: 1, head: -6, rot: 0, squash: 1.04}],
    [Y + 24, {}],
    [D, {...SLEEP, squash: 1}],
    [J, {...SLEEP}],
    [J + 5, {y: -80, eye: 1.35, lid: 0, mouth: 'o', mouthOpen: 1, shL: 140, elL: -30, shR: 140, elR: -30, handL: 'open', handR: 'open', brow: 14, head: 0, rot: 0, pupilX: 0.6}, 'snap'],
    [J + 16, {y: 0, squash: 0.96}, 'ease'],
    [J + 22, {squash: 1, shL: 30, elL: 20, shR: 30, elR: 20, handL: 'fist', handR: 'fist', pupilX: 1, pupilY: -0.6, head: -6}, 'back'],
    [J + 46, {mouth: 'grin', pupilX: 0.2, pupilY: 0, head: 4, eye: 1.15, brow: 6}],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);

  const lit = (i: number) => (frame >= L + Math.floor(rand(i * 7.3) * 6) ? 1 : 0);
  const glow = tween(frame, L, L + 8, 0, 1, easeOut);
  const flash = frame >= L && frame < L + 6 ? tween(frame, L, L + 6, 0.35, 0) : 0;

  const bannerP = pop(frame, sec(b.banner), {damping: 11});

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={1} bandY={1350} />
      {/* far: moon + skyline */}
      <Layer cam={cam} depth={0.3}>
        <svg width={1080} height={1920}>
          <g filter="url(#paper)">
            <circle cx={140} cy={470} r={52} fill={C.goldLight} />
          </g>
          <circle cx={162} cy={455} r={46} fill={C.bg} />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.5}>
        <svg width={1080} height={1920}>
          <defs>
            <radialGradient id="s1glow">
              <stop offset="0%" stopColor={C.gold} stopOpacity={0.4} />
              <stop offset="100%" stopColor={C.gold} stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse cx={640} cy={860} rx={620} ry={520} fill="url(#s1glow)" opacity={glow} />
          {SKYLINE.map((bd, i) => (
            <g key={i}>
              <rect x={bd.x} y={1300 - bd.h} width={bd.w} height={bd.h} fill={i % 2 ? C.bg3 : C.bg4} filter="url(#paper)" />
              {Array.from({length: Math.floor(bd.h / 70)}, (_, r) =>
                Array.from({length: Math.floor((bd.w - 20) / 40)}, (_, c) => {
                  const k = i * 100 + r * 10 + c;
                  const on = lit(k) && rand(k) > 0.25;
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={bd.x + 18 + c * 40}
                      y={1300 - bd.h + 30 + r * 70}
                      width={22}
                      height={34}
                      rx={2}
                      fill={on ? (rand(k + 3) > 0.5 ? C.gold : C.goldLight) : C.bg2}
                    />
                  );
                }),
              )}
            </g>
          ))}
        </svg>
      </Layer>
      {/* mid: the Wall Street facade */}
      <Layer cam={cam} depth={0.7}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g filter="url(#paperLg)">
            <rect x={396} y={700} width={488} height={392} fill={C.bg3} />
          </g>
          {/* windows behind the columns */}
          {Array.from({length: 3}, (_, r) =>
            Array.from({length: 5}, (_, c) => {
              const k = 900 + r * 5 + c;
              const on = lit(k);
              return (
                <rect
                  key={`${r}${c}`}
                  x={453 + c * 88}
                  y={730 + r * 118}
                  width={40}
                  height={86}
                  rx={4}
                  fill={on ? C.gold : C.bg2}
                  filter="url(#paperFlat)"
                />
              );
            }),
          )}
          <g filter="url(#paper)">
            {Array.from({length: 6}, (_, k) => (
              <g key={k}>
                <rect x={404 + k * 88} y={702} width={44} height={388} fill={C.cream} />
                <rect x={396 + k * 88} y={696} width={60} height={18} fill={C.creamDark} />
                <rect x={396 + k * 88} y={1076} width={60} height={16} fill={C.creamDark} />
              </g>
            ))}
          </g>
          <g filter="url(#paperLg)">
            <polygon points="360,652 640,536 920,652" fill={C.cream} />
            <rect x={370} y={648} width={540} height={52} fill={C.creamDark} />
          </g>
          <polygon points="420,640 640,552 860,640" fill={C.bg3} opacity={0.35} />
          <g filter="url(#paper)">
            <rect x={370} y={1090} width={540} height={30} fill={C.creamDark} />
            <rect x={346} y={1118} width={588} height={30} fill={C.cream} />
            <rect x={322} y={1146} width={636} height={32} fill={C.creamDark} />
          </g>
        </svg>
        <ArText x={640} y={675} size={34} color={C.ink} weight={800} width={500}>
          وول ستريت
        </ArText>
      </Layer>
      {/* near: the trader */}
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          {/* sleep bubbles before the lights snap on */}
          {frame < J + 3
            ? [0, 1, 2].map((i) => {
                const cyc = (frame + i * 22) % 66;
                const t = cyc / 66;
                const visible = frame > D - 10 || frame < Y;
                if (!visible) return null;
                return (
                  <circle
                    key={i}
                    cx={250 + t * 70 + Math.sin(t * 6) * 8}
                    cy={880 - t * 200}
                    r={8 + t * 18}
                    fill="none"
                    stroke={C.cream}
                    strokeWidth={4}
                    opacity={Math.sin(t * Math.PI) * 0.8}
                  />
                );
              })
            : null}
          {/* surprise burst */}
          {frame >= J && frame < J + 14
            ? Array.from({length: 8}, (_, i) => {
                const a = (i / 8) * Math.PI * 2;
                const t = prog(frame, J, J + 14, easeOut);
                const r0 = 150 + t * 60;
                const cx = 220;
                const cy = 840;
                return (
                  <line
                    key={i}
                    x1={cx + Math.cos(a) * r0}
                    y1={cy + Math.sin(a) * r0}
                    x2={cx + Math.cos(a) * (r0 + 40 * (1 - t))}
                    y2={cy + Math.sin(a) * (r0 + 40 * (1 - t))}
                    stroke={C.gold}
                    strokeWidth={8}
                    strokeLinecap="round"
                    opacity={1 - t}
                  />
                );
              })
            : null}
          <Trader pose={pose} x={215} y={1335} scale={0.95} frame={frame} id="s1" />
        </svg>
      </Layer>
      {/* headline banner */}
      {bannerP > 0 ? (
        <PaperCard
          x={540}
          y={372}
          w={780}
          h={128}
          rotate={-2 + (1 - bannerP) * -8}
          scale={0.6 + 0.4 * bannerP}
          opacity={Math.min(1, bannerP * 3)}
          style={{fontWeight: 900, fontSize: 62, color: C.ink}}
        >
          <span>
            يوم تداول من <span style={{color: C.goldDark}}>23</span> ساعة
          </span>
        </PaperCard>
      ) : null}
      {flash > 0 ? <AbsoluteFill style={{backgroundColor: C.goldLight, opacity: flash}} /> : null}
    </AbsoluteFill>
  );
};
