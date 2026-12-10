import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import {Dust, LightRays} from '../components/Atmosphere';
import {Stage, Svg} from '../components/Camera';
import {LogoReveal} from '../components/Kit';
import {COLORS, EASE} from '../theme';
import {beat, FPS, ramp, sec, scene} from '../timing';
import {HookRoom} from './HookRoom';
import {hookCam} from './Scene01Hook';

type Pt = [number, number];
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// Finger poses (local coordinates, palm centre at 0,0). A = ready to snap, B = just snapped.
const POSE_A: Record<string, Pt[]> = {
  index: [[-48, -78], [-92, -150], [-58, -168]],
  middle: [[-8, -88], [10, -175], [58, -196]],
  ring: [[30, -80], [56, -118], [30, -112]],
  pinky: [[62, -62], [82, -90], [62, -92]],
  thumb: [[78, 10], [104, -90], [70, -186]],
};
const POSE_B: Record<string, Pt[]> = {
  index: [[-48, -78], [-96, -146], [-64, -160]],
  middle: [[-8, -88], [24, -120], [30, -40]],
  ring: [[30, -80], [56, -118], [30, -112]],
  pinky: [[62, -62], [82, -90], [62, -92]],
  thumb: [[78, 10], [150, -60], [190, -140]],
};

/** A faceless hand (dark silhouette, gold rim) that snaps its fingers. */
const SnapHand: React.FC<{t: number; snap: number}> = ({t, snap}) => {
  const k = ramp(t, snap - 1, snap + 2, [0, 1], EASE.out);
  const enter = spring({frame: t, fps: FPS, config: {damping: 15, stiffness: 120}});
  const exit = ramp(t, snap + 16, snap + 30, [0, 1], EASE.in);
  const recoil = Math.sin(ramp(t, snap, snap + 8) * Math.PI) * 18;
  const x = 800;
  const y = 1330 + (1 - enter) * 700 + exit * 800 + recoil;
  const limbs = Object.keys(POSE_A).map((name) => {
    const pts = POSE_A[name].map((p, i) => mix(p, POSE_B[name][i], k));
    return {name, d: `M ${pts[0][0]} ${pts[0][1]} Q ${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`};
  });
  const shape = (pad: number, fill: string) => (
    <g>
      <path d="M -70 60 L 70 60 L 92 700 L -92 700 Z" fill={fill} stroke={fill} strokeWidth={pad * 2} strokeLinejoin="round" />
      <rect x={-92 - pad} y={-112 - pad} width={184 + pad * 2} height={200 + pad * 2} rx={70 + pad} fill={fill} />
      {limbs.map((l) => (
        <path key={l.name} d={l.d} fill="none" stroke={fill} strokeWidth={(l.name === 'thumb' ? 50 : 42) + pad * 2} strokeLinecap="round" />
      ))}
    </g>
  );
  // contact point of thumb and middle finger
  const burstK = ramp(t, snap, snap + 14);
  return (
    <Svg>
      <defs>
        <filter id="snap-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={9} />
        </filter>
      </defs>
      <g transform={`translate(${x} ${y}) rotate(-18) scale(1.05)`}>
        <g filter="url(#snap-glow)" opacity={0.8}>{shape(7, COLORS.gold)}</g>
        {shape(3, COLORS.goldLight)}
        {shape(0, '#111725')}
        {/* subtle knuckle shading */}
        <path d="M -60 -70 Q 0 -96 70 -60" stroke="#1f2840" strokeWidth={6} fill="none" opacity={0.8} />
        {burstK > 0 && burstK < 1 ? (
          <g transform="translate(64 -196)">
            <circle r={20 + burstK * 260} fill="none" stroke={COLORS.goldPale} strokeWidth={14 * (1 - burstK)} opacity={1 - burstK} />
            <circle r={10 + burstK * 150} fill="none" stroke={COLORS.gold} strokeWidth={8 * (1 - burstK)} opacity={1 - burstK} />
            {new Array(10).fill(0).map((_, i) => {
              const a = (i / 10) * Math.PI * 2;
              const r0 = 30 + burstK * 120;
              const r1 = r0 + 70 * (1 - burstK);
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * r0}
                  y1={Math.sin(a) * r0}
                  x2={Math.cos(a) * r1}
                  y2={Math.sin(a) * r1}
                  stroke={COLORS.goldPale}
                  strokeWidth={7}
                  strokeLinecap="round"
                  opacity={1 - burstK}
                />
              );
            })}
          </g>
        ) : null}
      </g>
    </Svg>
  );
};

export const Scene02Snap: React.FC = () => {
  const t = useCurrentFrame();
  const snap = beat('snap', 'snap');
  const offAt = beat('snap', 'screensOff');
  const logoIn = beat('snap', 'logoIn');
  const dur = sec(scene('snap').end - scene('snap').start);
  const hookEnd = sec(scene('hook').end - scene('hook').start);

  // camera: continue the hook's push-in, then spring back out on the snap
  const startCam = hookCam(hookEnd);
  const back = spring({frame: t - snap, fps: FPS, config: {damping: 16, stiffness: 90}});
  const settle = t < snap ? 0 : back;
  const cam = {
    zoom: interpolate(settle, [0, 1], [startCam.zoom + 0.08 * ramp(t, 0, snap), 1.02]) + ramp(t, snap, dur, [0, 0.06]),
    x: startCam.x * (1 - settle),
    y: startCam.y * (1 - settle),
    rot: startCam.rot * (1 - settle),
    focusX: 540,
    focusY: 640,
  };

  const chaosT = hookEnd + Math.min(t, snap);
  const freeze = ramp(t, snap, snap + 5);
  const screensOff = ramp(t, offAt, offAt + 22);
  const dark = ramp(t, logoIn - 10, logoIn + 8, [0, 0.82]);
  const flash = ramp(t, snap - 1, snap + 1) * (1 - ramp(t, snap + 1, snap + 9));
  const logoP = spring({frame: t - logoIn, fps: FPS, config: {damping: 13, stiffness: 110}});
  const sweep = ramp(t, logoIn + 8, logoIn + 30, [0, 1], EASE.inOut);

  return (
    <AbsoluteFill style={{background: COLORS.night0}}>
      <Stage cam={cam}>
        <HookRoom t={chaosT} screensOff={screensOff} freeze={freeze} dark={dark} uid="snaproom" />
      </Stage>
      {t >= logoIn - 2 ? (
        <>
          <LightRays x={540} y={690} angle={90} spread={360} length={1100} count={18} opacity={0.22 * Math.min(1, logoP)} seed="snap-rays" />
          <LogoReveal size={480} x={540} y={690} p={Math.max(0, logoP)} sweep={sweep} t={t} />
          <Dust seed="snap-dust" count={50} area={[140, 260, 800, 900]} size={[2, 6]} opacity={0.9 * ramp(t, logoIn, logoIn + 10)} />
        </>
      ) : null}
      <SnapHand t={t} snap={snap} />
      <AbsoluteFill style={{background: COLORS.goldPale, opacity: flash * 0.55, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};
