import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile} from 'remotion';
import {clamp, draw, ramp, shake} from '../anim';
import {Depth, useShot} from '../components/Shot';
import {Slam} from '../components/Text';
import {BEAT, CUT} from '../timeline';
import {C, CX, FONT_TITLE, FONT_UI, HEIGHT, LINE_GLOW, TEXT_GLOW, WIDTH} from '../theme';

// 22–25s: end card. "PATIENCE PAYS", then "DAY n" fades up, hold.
export const S7End: React.FC<{day: number; handle: string; logo: string | null}> = ({day, handle, logo}) => {
  const {f} = useShot();
  const a = BEAT.endTitle - CUT.end;
  const dAt = BEAT.endDay - CUT.end;
  const sh = shake(f, [a], 12);
  const glow = interpolate(f - a, [0, 3, 26], [0, 1, 0.45], clamp) + Math.sin(f / 9) * 0.04;
  const dayK = ramp(f, dAt, dAt + 16);
  const lineP = ramp(f, a + 10, a + 30);
  return (
    <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 560px 360px at ${CX}px 860px, rgba(255,255,255,${0.16 * glow}) 0%, rgba(125,211,252,${0.05 * glow}) 45%, rgba(0,0,0,0) 75%)`,
        }}
      />
      <Depth z={1.3}>
        <Slam f={f} at={a} y={600} size={210} glow={1.4} tracking={0.02}>
          PATIENCE
        </Slam>
        <Slam f={f} at={a + 4} y={812} size={250} glow={1.6} tracking={0.03}>
          PAYS
        </Slam>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, filter: LINE_GLOW}}>
          <path d={`M${CX - 250} 1095 L${CX + 250} 1095`} stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.7} {...draw(lineP)} />
        </svg>
        <div
          style={{
            position: 'absolute',
            left: CX - 400,
            width: 800,
            top: 1130,
            textAlign: 'center',
            opacity: dayK,
            transform: `translateY(${(1 - dayK) * 40}px)`,
            filter: dayK < 1 ? `blur(${(1 - dayK) * 10}px)` : undefined,
            fontFamily: FONT_TITLE,
            fontSize: 104,
            letterSpacing: '0.12em',
            color: C.white,
            textShadow: TEXT_GLOW(),
          }}
        >
          DAY {day}
        </div>
        {handle ? (
          <div
            style={{
              position: 'absolute',
              left: CX - 400,
              width: 800,
              top: 1272,
              textAlign: 'center',
              opacity: ramp(f, dAt + 8, dAt + 22) * 0.8,
              fontFamily: FONT_UI,
              fontSize: 44,
              letterSpacing: '0.14em',
              color: C.white,
            }}
          >
            {handle}
          </div>
        ) : null}
        {logo ? (
          <Img
            src={staticFile(logo)}
            style={{
              position: 'absolute',
              left: CX - 60,
              top: handle ? 1340 : 1280,
              width: 120,
              height: 120,
              objectFit: 'contain',
              opacity: ramp(f, dAt + 10, dAt + 24),
            }}
          />
        ) : null}
      </Depth>
    </AbsoluteFill>
  );
};
