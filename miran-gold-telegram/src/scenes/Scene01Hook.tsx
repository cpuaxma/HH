import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Stage} from '../components/Camera';
import {COLORS, EASE} from '../theme';
import {beat, ramp, sec, scene, wobble} from '../timing';
import {HookRoom} from './HookRoom';

/** Camera for the hook. Exported so scene 2 can start from exactly the same framing. */
export const hookCam = (t: number) => {
  const pushIn = beat('hook', 'pushIn');
  const end = sec(scene('hook').end - scene('hook').start);
  const amp = 3 + 5 * ramp(t, beat('hook', 'coffeeTip') - 4, beat('hook', 'coffeeTip') + 8) + 4 * ramp(t, pushIn, end);
  return {
    zoom: 1 + 0.07 * ramp(t, 0, pushIn, [0, 1], EASE.inOut) + 0.85 * ramp(t, pushIn, end, [0, 1], EASE.in),
    x: wobble(t * 1.6, 1) * amp + Math.sin(t / 30) * 10,
    y: wobble(t * 1.7, 2) * amp,
    rot: wobble(t * 1.2, 3) * 0.45 * (amp / 6),
    focusX: 540,
    focusY: 640,
  };
};

/** Radial speed streaks during the fast push-in. */
const SpeedLines: React.FC<{amount: number; t: number}> = ({amount, t}) => {
  if (amount <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: amount, mixBlendMode: 'screen'}}>
      <svg width={1080} height={1920}>
        {new Array(36).fill(0).map((_, i) => {
          const a = (i / 36) * Math.PI * 2 + random(`sl${i}`) * 0.15;
          const r0 = 380 + ((random(`slr${i}`) * 600 + t * 60) % 700);
          const len = 160 + random(`sll${i}`) * 260;
          return (
            <line
              key={i}
              x1={540 + Math.cos(a) * r0}
              y1={640 + Math.sin(a) * r0}
              x2={540 + Math.cos(a) * (r0 + len)}
              y2={640 + Math.sin(a) * (r0 + len)}
              stroke={i % 3 ? COLORS.white : COLORS.goldLight}
              strokeWidth={2 + random(`slw${i}`) * 3}
              strokeLinecap="round"
              opacity={0.35 + random(`slo${i}`) * 0.4}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const Scene01Hook: React.FC = () => {
  const t = useCurrentFrame();
  const pushIn = beat('hook', 'pushIn');
  const speed = ramp(t, pushIn + 8, pushIn + 30);
  return (
    <AbsoluteFill style={{background: COLORS.night0}}>
      <Stage cam={hookCam(t)} style={{filter: speed > 0 ? `blur(${speed * 2.5}px)` : undefined}}>
        <HookRoom t={t} />
      </Stage>
      <SpeedLines amount={speed} t={t} />
    </AbsoluteFill>
  );
};
