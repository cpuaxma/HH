import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import {Dust, LightRays} from '../components/Atmosphere';
import {Stage} from '../components/Camera';
import {LogoReveal} from '../components/Kit';
import {COLORS, EASE} from '../theme';
import {beat, FPS, ramp, sec, scene} from '../timing';
import {HookRoom} from './HookRoom';
import {hookCam} from './Scene01Hook';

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
      <AbsoluteFill style={{background: COLORS.goldPale, opacity: flash * 0.55, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};
