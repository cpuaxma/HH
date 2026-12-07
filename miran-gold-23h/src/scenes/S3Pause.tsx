import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C, FONT} from '../theme';
import {sec, drift, pop, prog, easeOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Clock, PAUSE_HOUR} from '../components/Clock';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.pause;
const DUR = sec(S.end - S.start);
const CLK = {cx: 560, cy: 610, r: 190};

/** Hanging "closed"/"open" sign that swings and settles. */
const HangSign: React.FC<{x: number; y: number; t: number; color: string; text: string; frame: number; f0: number}> = ({
  x,
  y,
  t,
  color,
  text,
  frame,
  f0,
}) => {
  const swing = frame < f0 ? 0 : 14 * Math.exp(-(frame - f0) / 14) * Math.cos((frame - f0) / 4.2);
  return (
    <div style={{position: 'absolute', left: x - 110, top: y, width: 220, height: 120, transform: `rotate(${swing}deg) scale(${t})`, transformOrigin: '110px 0px', opacity: Math.min(1, t * 2)}}>
      <svg width={220} height={120} style={{position: 'absolute', overflow: 'visible'}}>
        <path d="M 60 0 L 40 44 M 160 0 L 180 44" stroke={C.creamDark} strokeWidth={4} />
        <circle cx={60} cy={0} r={7} fill={C.gold} />
        <circle cx={160} cy={0} r={7} fill={C.gold} />
        <g filter="url(#paper)">
          <rect x={14} y={40} width={192} height={72} rx={12} fill={C.cream} />
        </g>
        <rect x={24} y={50} width={172} height={52} rx={8} fill="none" stroke={color} strokeWidth={4} />
      </svg>
      <div dir="rtl" style={{position: 'absolute', left: 14, top: 40, width: 192, height: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 40, color}}>
        {text}
      </div>
    </div>
  );
};

const TimeCard: React.FC<{x: number; y: number; t: number; color: string; time: string; rot: number}> = ({x, y, t, color, time, rot}) => (
  <PaperCard
    x={x}
    y={y}
    w={330}
    h={190}
    color={color}
    rotate={rot + (1 - t) * 14}
    scale={0.5 + 0.5 * t}
    opacity={Math.min(1, t * 2.5)}
    style={{flexDirection: 'column', color: C.cream, lineHeight: 1}}
  >
    <div style={{direction: 'ltr', fontWeight: 900, fontSize: 100, marginTop: -6}}>{time}</div>
    <div style={{fontWeight: 800, fontSize: 38, marginTop: 6}}>مساءً</div>
  </PaperCard>
);

export const S3Pause: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR);

  const pulseIn = prog(frame, sec(b.darkPulse), sec(b.darkPulse) + 10);
  const pulse = pulseIn * (0.7 + 0.3 * Math.sin(frame / 5));
  const callout = pop(frame, sec(b.darkPulse) + 6, {damping: 13});
  const closeT = pop(frame, sec(b.closeCard), {damping: 11});
  const openT = pop(frame, sec(b.openCard), {damping: 11});
  const arrowT = prog(frame, sec(b.openCard) - 4, sec(b.openCard) + 8, easeOut);
  const nyT = pop(frame, sec(b.nyLabel), {damping: 13});

  const W = sec(b.watch);
  const keys: PoseKey[] = [
    [0, {pupilX: -1, pupilY: -0.3, mouth: 'smile'}],
    [W, {pupilX: -1, pupilY: -0.3}],
    [W + 12, {shL: 22, elL: 112, watch: 1, head: 12, pupilX: -0.8, pupilY: 1, mouth: 'flat', brow: 4}, 'back'],
    [W + 50, {}],
    [W + 58, {head: 14, eye: 1.25, mouth: 'o', mouthOpen: 0.4, brow: 10}],
    [sec(b.closeCard) + 2, {}],
    [sec(b.closeCard) + 12, {shL: 8, elL: 6, watch: 1, head: -4, pupilX: 0, pupilY: 1, eye: 1.05, mouth: 'worry', browTilt: 10, brow: 0}],
    [sec(b.openCard) + 2, {}],
    [sec(b.openCard) + 14, {mouth: 'grin', browTilt: 0, pupilX: -1, eye: 1.1, brow: 6, shR: 60, elR: -100, handR: 'thumb'}, 'back'],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);

  // callout anchor: middle of the dark segment
  const a = ((PAUSE_HOUR * 15 + 7.5 - 90) * Math.PI) / 180;
  const ax = CLK.cx + Math.cos(a) * CLK.r * 0.8;
  const ay = CLK.cy + Math.sin(a) * CLK.r * 0.8;

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={3} bandY={1380} />
      <Layer cam={cam} depth={0.65}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <Clock {...CLK} fill={23} pausePulse={pulse} hotLabels={[20, 21]} labels={[0, 6, 12, 18]} />
          {callout > 0 ? (
            <path
              d={`M ${ax} ${ay} Q ${ax - 40} ${ay - 90} 270 ${352}`}
              stroke={C.red}
              strokeWidth={5}
              fill="none"
              strokeDasharray="10 9"
              strokeLinecap="round"
              opacity={callout}
            />
          ) : null}
          {callout > 0 ? <circle cx={ax} cy={ay} r={10 * callout} fill={C.red} /> : null}
        </svg>
        {/* moon inside the centre disc: night */}
        <ArText x={CLK.cx} y={CLK.cy - 16} size={72} color={C.ink} weight={900} style={{direction: 'ltr'}}>
          1
        </ArText>
        <ArText x={CLK.cx} y={CLK.cy + 42} size={30} color={C.redDark} weight={800} width={150}>
          ساعة
        </ArText>
        {callout > 0 ? (
          <PaperCard
            x={170}
            y={340}
            w={250}
            h={84}
            color={C.red}
            rotate={-4}
            scale={callout}
            style={{fontWeight: 800, fontSize: 36, color: C.cream}}
          >
            توقف يومي
          </PaperCard>
        ) : null}
      </Layer>
      <Layer cam={cam} depth={0.85}>
        <TimeCard x={770} y={1015} t={closeT} color={C.red} time="8:00" rot={2} />
        <TimeCard x={310} y={1015} t={openT} color={C.green} time="9:00" rot={-2} />
        <HangSign x={770} y={1104} t={closeT} color={C.red} text="مغلق" frame={frame} f0={sec(b.closeCard)} />
        <HangSign x={310} y={1104} t={openT} color={C.green} text="مفتوح" frame={frame} f0={sec(b.openCard)} />
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {arrowT > 0 ? (
            <g opacity={arrowT} transform={`translate(${540 + (1 - arrowT) * 30} 1015)`} filter="url(#paper)">
              <path d="M 52 -14 L -8 -14 L -8 -36 L -52 0 L -8 36 L -8 14 L 52 14 Z" fill={C.gold} />
            </g>
          ) : null}
        </svg>
        {nyT > 0 ? (
          <PaperCard
            x={540}
            y={1310}
            w={390}
            h={86}
            color={C.gold}
            rotate={-1.5 + (1 - nyT) * 8}
            scale={0.6 + 0.4 * nyT}
            opacity={Math.min(1, nyT * 3)}
            style={{fontWeight: 900, fontSize: 44, color: C.ink}}
          >
            بتوقيت نيويورك
          </PaperCard>
        ) : null}
      </Layer>
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g filter="url(#paper)">
            <rect x={842} y={872} width={186} height={22} rx={4} fill={C.bg4} />
            <rect x={858} y={894} width={14} height={34} fill={C.bg3} />
            <rect x={998} y={894} width={14} height={34} fill={C.bg3} />
          </g>
          <Trader pose={pose} x={935} y={874} scale={0.6} frame={frame} id="s3" blinkOffset={60} shadow={false} />
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
