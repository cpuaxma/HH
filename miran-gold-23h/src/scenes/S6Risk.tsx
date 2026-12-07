import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C} from '../theme';
import {sec, drift, pop, prog, easeOut, easeInOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.risk;
const DUR = sec(S.end - S.start);

const SHIELD = 'M 300 430 Q 300 380 350 380 L 850 380 Q 900 380 900 430 L 900 770 Q 900 1010 600 1130 Q 300 1010 300 770 Z';
const SHIELD_IN = 'M 330 445 Q 330 410 365 410 L 835 410 Q 870 410 870 445 L 870 765 Q 870 985 600 1094 Q 330 985 330 765 Z';

const IconRisk: React.FC = () => (
  <g>
    <path d="M -34 12 A 34 34 0 0 1 34 12" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
    <line x1={0} y1={12} x2={20} y2={-16} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />
    <circle cx={0} cy={12} r={7} fill={C.ink} />
  </g>
);
const IconSize: React.FC = () => (
  <g>
    {[0, 1, 2].map((i) => (
      <rect key={i} x={-30 + i * 6} y={18 - i * 18} width={60 - i * 12} height={14} rx={4} fill={C.ink} />
    ))}
  </g>
);
const IconStop: React.FC = () => (
  <g>
    <polygon points="-14,-34 14,-34 34,-14 34,14 14,34 -14,34 -34,14 -34,-14" fill={C.ink} />
    <rect x={-18} y={-5} width={36} height={10} rx={3} fill={C.gold} />
  </g>
);

const SLOTS = [
  {y: 530, label: 'إدارة المخاطر', Icon: IconRisk, from: [700, -300], beat: 'icon1' as const},
  {y: 700, label: 'حجم الصفقة', Icon: IconSize, from: [1300, 700], beat: 'icon2' as const},
  {y: 870, label: 'وقف الخسارة', Icon: IconStop, from: [-300, 1100], beat: 'icon3' as const},
];

export const S6Risk: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);
  const shieldT = pop(frame, sec(b.shield) + 2, {damping: 12});
  const thumbsT = pop(frame, sec(b.thumbs), {damping: 11});

  const keys: PoseKey[] = [
    [0, {pupilX: 1, pupilY: -1, head: -4}],
    [10, {shR: 72, elR: -40, handR: 'point', mouth: 'smile', eye: 1.05}, 'back'],
    [sec(b.thumbs) - 6, {}],
    [sec(b.thumbs) + 6, {shR: 60, elR: -100, handR: 'thumb', mouth: 'grin', eye: 1.15, brow: 8, pupilX: 0, pupilY: 0, head: 4, y: -16}, 'snap'],
    [sec(b.thumbs) + 16, {y: 0}],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={6} bandY={1380} />
      <Layer cam={cam} depth={0.7}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g
            transform={`translate(600 750) scale(${0.6 + 0.4 * shieldT}) rotate(${(1 - shieldT) * 12}) translate(-600 -750)`}
            opacity={Math.min(1, shieldT * 3)}
          >
            <path d={SHIELD} fill={C.gold} filter="url(#paperLg)" />
            <path d={SHIELD_IN} fill={C.bg3} filter="url(#paperSm)" />
            {SLOTS.map((s, i) => (
              <rect key={i} x={380} y={s.y - 62} width={440} height={124} rx={62} fill={C.bg2} opacity={0.9} />
            ))}
          </g>
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.85}>
        {SLOTS.map((s, i) => {
          const f0 = sec(b[s.beat]);
          const fly = prog(frame, f0 - 10, f0, easeInOut);
          const settle = pop(frame, f0, {damping: 8, stiffness: 260});
          if (frame < f0 - 10) return null;
          const tx = 760;
          const x = fly < 1 ? s.from[0] + (tx - s.from[0]) * fly : tx;
          const y = fly < 1 ? s.from[1] + (s.y - s.from[1]) * fly : s.y;
          const sc = fly < 1 ? 0.7 : 0.85 + 0.15 * settle;
          const ring = prog(frame, f0, f0 + 12, easeOut);
          const labelT = prog(frame, f0 + 1, f0 + 9, easeOut);
          return (
            <React.Fragment key={i}>
              <PaperCard
                x={s.y > 800 ? 520 : 545}
                y={s.y}
                w={300}
                h={92}
                color={C.cream}
                filter="paperSm"
                rotate={i % 2 ? 1.5 : -1.5}
                opacity={labelT}
                style={{fontWeight: 800, fontSize: 40, color: C.ink, transform: `translateX(${(1 - labelT) * 40}px)`}}
              >
                {s.label}
              </PaperCard>
              <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
                {frame >= f0 ? (
                  <circle cx={tx} cy={s.y} r={60 + ring * 50} fill="none" stroke={C.goldLight} strokeWidth={8 * (1 - ring)} opacity={1 - ring} />
                ) : null}
                <g transform={`translate(${x} ${y}) scale(${sc}) rotate(${(1 - fly) * 180})`}>
                  <circle r={58} fill={C.gold} filter="url(#paper)" />
                  <circle r={48} fill="none" stroke={C.goldDeep} strokeWidth={3} />
                  <s.Icon />
                </g>
              </svg>
            </React.Fragment>
          );
        })}
      </Layer>
      {thumbsT > 0 ? (
        <ArText x={600} y={1235} size={54} color={C.gold} weight={900} width={760} style={{transform: `scale(${0.6 + 0.4 * thumbsT})`, opacity: Math.min(1, thumbsT * 2)}}>
          أهم من أي وقت مضى
        </ArText>
      ) : null}
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <Trader pose={pose} x={150} y={1360} scale={0.72} frame={frame} id="s6" blinkOffset={20} />
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
