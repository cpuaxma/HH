import React, {useMemo} from 'react';
import {AbsoluteFill, Easing} from 'remotion';
import {TransitionPresentation, TransitionPresentationComponentProps, linearTiming} from '@remotion/transitions';
import {COLORS} from '../theme';
import {TRANSITION_FRAMES} from '../data';

type Props = Record<string, never>;

/** Torn cream paper edge (deterministic, so it doesn't shimmer frame to frame). */
const TornEdge: React.FC = () => {
  const d = useMemo(() => {
    let s = 'M0 0';
    let seed = 9;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y <= 1920; y += 24) s += ` L${(14 + r() * 18).toFixed(1)} ${y}`;
    return s + ' L0 1920 Z';
  }, []);
  return (
    <svg width={40} height={1920} viewBox="0 0 40 1920" style={{position: 'absolute', top: 0, left: '100%', overflow: 'visible', filter: 'drop-shadow(10px 0 14px rgba(42,14,8,0.45))'}}>
      <path d={d} fill={COLORS.cream} />
    </svg>
  );
};

/**
 * Paper-slide wipe: the next scene is a sheet of paper sliding in from the left (Arabic page-turn
 * direction) with a torn cream edge that casts a soft shadow; the old scene eases away under it.
 */
const PaperSlideComponent: React.FC<TransitionPresentationComponentProps<Props>> = ({children, presentationDirection, presentationProgress}) => {
  const p = presentationProgress; // already eased by the timing
  if (presentationDirection === 'entering') {
    return (
      <AbsoluteFill style={{transform: `translateX(${(p - 1) * 112}%)`}}>
        <AbsoluteFill style={{overflow: 'hidden'}}>{children}</AbsoluteFill>
        <TornEdge />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{transform: `translateX(${p * 18}%)`, filter: `brightness(${1 - 0.25 * p})`}}>{children}</AbsoluteFill>
  );
};

export const paperSlide = (): TransitionPresentation<Props> => ({component: PaperSlideComponent, props: {}});
export const paperSlideTiming = linearTiming({durationInFrames: TRANSITION_FRAMES, easing: Easing.inOut(Easing.cubic)});
