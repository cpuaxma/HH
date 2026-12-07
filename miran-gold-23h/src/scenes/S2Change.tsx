import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C} from '../theme';
import {sec, drift, pop, prog, tween, easeOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Clock} from '../components/Clock';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.change;
const DUR = sec(S.end - S.start);
export const CLOCK2 = {cx: 540, cy: 690, r: 250};

export const S2Change: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);

  const clockP = pop(frame, sec(b.clockIn), {damping: 13});
  const fill = 23 * prog(frame, sec(b.fillStart), sec(b.fillEnd));
  const p23 = pop(frame, sec(b.pop23), {damping: 9, stiffness: 200});
  const p5 = pop(frame, sec(b.pop5), {damping: 9, stiffness: 200});
  const p5card = pop(frame, sec(b.pop5) + 5, {damping: 14});
  const tagA = pop(frame, sec(b.tags), {damping: 13});
  const tagB = pop(frame, sec(b.tags) + 6, {damping: 13});
  const count = Math.min(23, Math.floor(fill + 0.0001));

  const P23 = sec(b.pop23);
  const keys: PoseKey[] = [
    [0, {pupilX: 1, pupilY: -1, head: -4, mouth: 'smile'}],
    [P23 - 4, {pupilX: 1, pupilY: -1, head: -8, mouth: 'o', mouthOpen: 0.3}],
    [P23 + 4, {eye: 1.35, brow: 14, mouth: 'o', mouthOpen: 1, y: -30, shL: 120, elL: -20, handL: 'open', shR: 120, elR: -20, handR: 'open'}, 'snap'],
    [P23 + 14, {y: 0}, 'ease'],
    [sec(b.pop5) + 6, {eye: 1.15, brow: 6, mouth: 'grin', shL: 10, elL: 6, handL: 'fist', shR: 60, elR: -100, handR: 'thumb', pupilX: 0.6, pupilY: 0}, 'back'],
    [sec(b.tags) + 4, {pupilX: 1, pupilY: 0.6, head: 6, shR: 10, elR: 6, handR: 'fist', mouth: 'smile', eye: 1.05, brow: 0}],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={2} bandY={1360} />
      <Layer cam={cam} depth={0.65}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g
            transform={`translate(${CLOCK2.cx} ${CLOCK2.cy}) rotate(${(1 - clockP) * -25}) scale(${0.5 + 0.5 * clockP}) translate(${-CLOCK2.cx} ${-CLOCK2.cy})`}
            opacity={Math.min(1, clockP * 3)}
          >
            <Clock {...CLOCK2} fill={fill} />
          </g>
        </svg>
        {/* centre: running counter, then the big 23 */}
        {frame < P23 ? (
          <ArText x={CLOCK2.cx} y={CLOCK2.cy + 8} size={120} color={C.goldDark} weight={900} style={{direction: 'ltr', opacity: clockP}}>
            {count}
          </ArText>
        ) : (
          <div style={{position: 'absolute', inset: 0, transform: `scale(${0.4 + 0.6 * p23})`, transformOrigin: `${CLOCK2.cx}px ${CLOCK2.cy}px`}}>
            <ArText x={CLOCK2.cx} y={CLOCK2.cy - 24} size={132} color={C.ink} weight={900} style={{direction: 'ltr'}}>
              23
            </ArText>
            <ArText x={CLOCK2.cx} y={CLOCK2.cy + 66} size={32} color={C.goldDark} weight={800} width={220}>
              ساعة يوميًا
            </ArText>
          </div>
        )}
      </Layer>
      {/* 5 days badge row */}
      <Layer cam={cam} depth={0.85}>
        {p5 > 0 ? (
          <>
            <PaperCard
              x={790}
              y={1110}
              w={170}
              h={170}
              radius={85}
              color={C.gold}
              rotate={(1 - p5) * 30 - 4}
              scale={p5}
              style={{direction: 'ltr', fontWeight: 900, fontSize: 120, color: C.ink, lineHeight: 1}}
            >
              <span style={{marginTop: -8}}>5</span>
            </PaperCard>
            <PaperCard
              x={540}
              y={1110}
              w={330}
              h={100}
              rotate={2}
              opacity={Math.min(1, p5card * 2)}
              scale={0.8 + 0.2 * p5card}
              style={{fontWeight: 800, fontSize: 44, color: C.ink}}
            >
              أيام أسبوعيًا
            </PaperCard>
          </>
        ) : null}
        {/* exchange tags */}
        {tagA > 0 ? (
          <PaperCard
            x={790 + (1 - tagA) * 500}
            y={1268}
            w={300}
            h={96}
            color={C.gold}
            rotate={-3 + (1 - tagA) * 12}
            style={{fontWeight: 900, fontSize: 46, color: C.ink}}
            extra={<circle cx={278} cy={48} r={9} fill={C.bg} />}
          >
            <span style={{marginLeft: 24}}>ناسداك</span>
          </PaperCard>
        ) : null}
        {tagB > 0 ? (
          <PaperCard
            x={460 - (1 - tagB) * 600}
            y={1268}
            w={300}
            h={96}
            color={C.cream}
            rotate={3 - (1 - tagB) * 12}
            style={{direction: 'ltr', fontWeight: 900, fontSize: 44, color: C.ink}}
            extra={<circle cx={22} cy={48} r={9} fill={C.bg} />}
          >
            <span style={{marginLeft: 18}}>NYSE Arca</span>
          </PaperCard>
        ) : null}
      </Layer>
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <Trader pose={pose} x={150} y={1345} scale={0.66} frame={frame} id="s2" blinkOffset={30} />
          {/* little sparkle when 23 lands */}
          {frame >= P23 && frame < P23 + 16
            ? Array.from({length: 10}, (_, i) => {
                const a = (i / 10) * Math.PI * 2;
                const t = tween(frame, P23, P23 + 16, 0, 1, easeOut);
                const r0 = 170 + t * 110;
                return (
                  <circle
                    key={i}
                    cx={CLOCK2.cx + Math.cos(a) * r0}
                    cy={CLOCK2.cy + Math.sin(a) * r0}
                    r={9 * (1 - t)}
                    fill={C.goldLight}
                  />
                );
              })
            : null}
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
