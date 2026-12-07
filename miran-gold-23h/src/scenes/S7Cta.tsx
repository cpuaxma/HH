import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {SCENES} from '../config';
import {C, FONT} from '../theme';
import {sec, drift, pop, prog, easeOut, easeInOut} from '../lib/anim';
import {Backdrop, Layer} from '../components/Backdrop';
import {ArText, PaperCard} from '../components/Paper';
import {Trader, poseAt, PoseKey} from '../components/Trader';

const S = SCENES.cta;
const DUR = sec(S.end - S.start);
const LX = 540;
const LY = 760;
const LOGO = 500;

export const S7Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const b = S.beats;
  const cam = drift(frame, DUR) * 0.5;

  const ring = prog(frame, sec(b.ring), sec(b.ring) + 16, easeOut);
  const logoT = pop(frame, sec(b.logo), {damping: 11, stiffness: 150});
  const doors = prog(frame, sec(b.logo), sec(b.logo) + 14, easeInOut);
  const nameT = prog(frame, sec(b.name), sec(b.name) + 14, easeOut);
  const followT = pop(frame, sec(b.follow), {damping: 13});
  const charT = pop(frame, sec(b.name), {damping: 12});

  const keys: PoseKey[] = [
    [0, {shR: 60, elR: -100, handR: 'thumb', mouth: 'grin', eye: 1.15, brow: 6, pupilX: -0.6, pupilY: -0.4, head: -6}],
    [40, {}],
    [52, {shL: 150, elL: -10, handL: 'open', head: 4}],
    [60, {shL: 135, elL: 20}],
    [68, {shL: 150, elL: -10}],
    [76, {shL: 135, elL: 20}],
    [DUR, {}],
  ];
  const pose = poseAt(frame, keys);
  const R = LOGO / 2 + 34;
  const circ = 2 * Math.PI * R;

  return (
    <AbsoluteFill>
      <Backdrop cam={cam} frame={frame} seed={7} bandY={1420} />
      <Layer cam={cam} depth={0.6}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <defs>
            <radialGradient id="ctaGlow">
              <stop offset="0%" stopColor={C.gold} stopOpacity={0.35} />
              <stop offset="100%" stopColor={C.gold} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={LX} cy={LY} r={480} fill="url(#ctaGlow)" opacity={logoT} />
          <circle cx={LX} cy={LY} r={R + 26} fill={C.bg4} filter="url(#paperLg)" opacity={Math.min(1, ring * 2)} />
          <circle
            cx={LX}
            cy={LY}
            r={R}
            fill="none"
            stroke={C.gold}
            strokeWidth={8}
            strokeDasharray={`${circ * ring} ${circ}`}
            transform={`rotate(-90 ${LX} ${LY})`}
            strokeLinecap="round"
            filter="url(#paperSm)"
          />
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.75}>
        {/* the supplied logo, unmodified */}
        <div
          style={{
            position: 'absolute',
            left: LX - LOGO / 2,
            top: LY - LOGO / 2,
            width: LOGO,
            height: LOGO,
            transform: `scale(${0.4 + 0.6 * logoT}) rotate(${(1 - logoT) * -25}deg)`,
            opacity: Math.min(1, logoT * 2.5),
            filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.6))',
          }}
        >
          <Img src={staticFile('logo.png')} style={{width: LOGO, height: LOGO, borderRadius: '50%'}} />
        </div>
        {/* paper doors that fold open over the logo */}
        {doors < 1 ? (
          <div style={{position: 'absolute', left: LX - R, top: LY - R, width: R * 2, height: R * 2, perspective: 1400}}>
            {[0, 1].map((side) => (
              <div
                key={side}
                style={{
                  position: 'absolute',
                  top: 0,
                  [side === 0 ? 'left' : 'right']: 0,
                  width: R,
                  height: R * 2,
                  transformOrigin: side === 0 ? '0% 50%' : '100% 50%',
                  transform: `rotateY(${(side === 0 ? -1 : 1) * doors * 105}deg)`,
                  opacity: ring > 0 ? 1 : 0,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: side === 0 ? C.cream : C.creamDark,
                    borderRadius: side === 0 ? `${R}px 0 0 ${R}px` : `0 ${R}px ${R}px 0`,
                    filter: 'url(#paper)',
                  }}
                />
              </div>
            ))}
          </div>
        ) : null}
        {/* brand name: always English */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 1060,
            height: 130,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            direction: 'ltr',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 104,
            color: C.gold,
            letterSpacing: 2,
            clipPath: `inset(-20% ${(1 - nameT) * 100}% -20% 0%)`,
            textShadow: '0 6px 14px rgba(0,0,0,0.6)',
          }}
        >
          Miran Gold
        </div>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <line x1={540 - 230 * nameT} x2={540 + 230 * nameT} y1={1190} y2={1190} stroke={C.gold} strokeWidth={5} strokeLinecap="round" opacity={nameT} />
        </svg>
        {followT > 0 ? (
          <>
            <ArText x={540} y={1243} size={36} color={C.cream} weight={700} width={900} style={{opacity: Math.min(1, followT * 2)}}>
              تابعنا للمزيد من المحتوى التعليمي
            </ArText>
            <PaperCard
              x={540}
              y={1335}
              w={420}
              h={90}
              color={C.gold}
              rotate={-1.5}
              scale={0.6 + 0.4 * followT}
              opacity={Math.min(1, followT * 3)}
              style={{fontWeight: 900, fontSize: 44, color: C.ink, gap: 14}}
            >
              <span>الرابط في البايو</span>
              <svg width={34} height={40} viewBox="0 0 34 40">
                <path d="M 17 2 L 32 20 L 22 20 L 22 38 L 12 38 L 12 20 L 2 20 Z" fill={C.ink} />
              </svg>
            </PaperCard>
          </>
        ) : null}
      </Layer>
      <Layer cam={cam} depth={1}>
        <svg width={1080} height={1920} style={{overflow: 'visible'}}>
          <g transform={`translate(925 1430) scale(${charT}) translate(-925 -1430)`} opacity={Math.min(1, charT * 3)}>
            <Trader pose={pose} x={925} y={1430} scale={0.58} frame={frame} id="s7" blinkOffset={70} />
          </g>
        </svg>
      </Layer>
    </AbsoluteFill>
  );
};
