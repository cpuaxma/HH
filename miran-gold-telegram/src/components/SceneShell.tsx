import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {TransitionIn} from '../config';
import {COLORS, EASE} from '../theme';
import {ramp} from '../timing';

/**
 * Wraps one scene and runs its transitions. The incoming scene animates in over its
 * first `T` frames; the outgoing scene keeps playing underneath for those same frames
 * (it is rendered `T` frames past its nominal end) and animates out in the matching style.
 */
export const SceneShell: React.FC<{
  enter: TransitionIn;
  exit?: TransitionIn;
  nominal: number; // the scene's own length in frames, without the overlap
  T: number;
  children: React.ReactNode;
}> = ({enter, exit, nominal, T, children}) => {
  const frame = useCurrentFrame();
  const pin = enter === 'none' ? 1 : ramp(frame, 0, T, [0, 1], EASE.out);
  const pout = exit && exit !== 'none' ? ramp(frame, nominal, nominal + T, [0, 1], EASE.in) : 0;

  let style: React.CSSProperties = {};
  let overlay: React.ReactNode = null;
  const filters: string[] = [];
  const transforms: string[] = [];
  let opacity = 1;

  // ----- enter -----
  if (enter === 'zoom') {
    transforms.push(`scale(${1.4 - 0.4 * pin})`);
    opacity *= ramp(pin, 0, 0.5);
    if (pin < 1) filters.push(`blur(${(1 - pin) * 16}px)`);
  } else if (enter === 'slide') {
    transforms.push(`translateX(${-(1 - pin) * 100}%)`);
  } else if (enter === 'wipe') {
    style.clipPath = `circle(${pin * 125}% at 50% 42%)`;
  } else if (enter === 'flash') {
    opacity *= frame >= Math.round(T * 0.3) ? 1 : 0;
    const flash = ramp(frame, 0, T * 0.3) * (1 - ramp(frame, T * 0.3, T * 1.4));
    overlay = (
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 45%, ${COLORS.goldPale} 0%, ${COLORS.gold} 45%, rgba(212,175,55,0) 100%)`,
          opacity: flash,
          mixBlendMode: 'screen',
        }}
      />
    );
  }

  // ----- exit (style chosen by the NEXT scene's entrance) -----
  if (pout > 0) {
    if (exit === 'zoom') {
      transforms.push(`scale(${1 + pout * 1.4})`);
      filters.push(`blur(${pout * 12}px)`);
      opacity *= 1 - ramp(pout, 0.35, 1);
    } else if (exit === 'slide') {
      transforms.push(`translateX(${pout * 38}%)`);
      filters.push(`brightness(${1 - pout * 0.6})`);
    } else if (exit === 'wipe') {
      transforms.push(`scale(${1 - pout * 0.08})`);
      filters.push(`brightness(${1 - pout * 0.7})`);
    } else if (exit === 'flash') {
      filters.push(`brightness(${1 + pout * 3})`);
      opacity *= frame >= nominal + Math.round(T * 0.3) ? 0 : 1;
    }
  }

  style = {
    ...style,
    opacity,
    transform: transforms.join(' ') || undefined,
    filter: filters.join(' ') || undefined,
    background: COLORS.night1,
  };

  return (
    <AbsoluteFill>
      <AbsoluteFill style={style}>{children}</AbsoluteFill>
      {enter === 'wipe' && pin > 0 && pin < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '42%',
            width: pin * 125 * 2 * 15.58, // clip-path % is of sqrt((w²+h²)/2) = 1558px
            height: pin * 125 * 2 * 15.58,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: `6px solid ${COLORS.goldLight}`,
            boxShadow: `0 0 40px ${COLORS.gold}, inset 0 0 40px ${COLORS.gold}`,
            opacity: 1 - pin,
          }}
        />
      ) : null}
      {overlay}
    </AbsoluteFill>
  );
};
