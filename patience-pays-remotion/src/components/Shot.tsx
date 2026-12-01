import React, {createContext, useContext} from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {clamp, lerp} from '../anim';
import {TR} from '../timeline';
import {CX, HEIGHT, WIDTH} from '../theme';

export type Trans = 'zoom' | 'whip' | 'zoomOut' | 'none';

type ShotState = {f: number; dur: number; push: number; origin: [number, number]};
const ShotCtx = createContext<ShotState>({f: 0, dur: 1, push: 0, origin: [CX, 900]});

/** Local frame (0 = the shot's cut-in point) and camera push for the current shot */
export const useShot = () => useContext(ShotCtx);

const WHIP_EASE = Easing.bezier(0.75, 0, 0.25, 1);

type Props = {
  from: number;
  to: number;
  enter?: Trans;
  exit?: Trans;
  /** Where the exit zoom heads into (frame coords) */
  exitOrigin?: [number, number];
  enterOrigin?: [number, number];
  /** Total slow push-in over the shot (scale delta at depth 1) */
  push?: number;
  cameraOrigin?: [number, number];
  id: string;
  children: React.ReactNode;
};

/**
 * One shot of the reel. Renders TR frames either side of its cut points so the
 * incoming and outgoing shots overlap, and applies the zoom / whip transitions.
 */
export const Shot: React.FC<Props> = ({from, to, id, ...rest}) => (
  <Sequence from={from - TR} durationInFrames={to - from + 2 * TR} name={id}>
    <ShotInner from={from} to={to} id={id} {...rest} />
  </Sequence>
);

const ShotInner: React.FC<Props> = ({
  from,
  to,
  enter = 'none',
  exit = 'none',
  exitOrigin = [CX, 960],
  enterOrigin = [CX, 960],
  push = 0.07,
  cameraOrigin = [CX, 900],
  id,
  children,
}) => {
  const f = useCurrentFrame() - TR; // 0 = cut-in
  const dur = to - from;
  const tIn = f; // relative to the cut-in
  const tOut = f - dur; // relative to the cut-out

  let scale = 1;
  let tx = 0;
  let blur = 0;
  let hblur = 0;
  let opacity = 1;
  let origin = `${CX}px 960px`;

  // ---- enter
  if (tIn < TR) {
    const u = interpolate(tIn, [-TR, TR], [0, 1], clamp);
    if (enter === 'zoom') {
      const e = Easing.out(Easing.cubic)(u);
      scale *= lerp(0.55, 1, e);
      blur += (1 - e) * 18;
      opacity *= interpolate(tIn, [-TR, TR * 0.2], [0, 1], clamp);
      origin = `${enterOrigin[0]}px ${enterOrigin[1]}px`;
    } else if (enter === 'zoomOut') {
      const e = Easing.out(Easing.cubic)(u);
      scale *= lerp(1.7, 1, e);
      blur += (1 - e) * 18;
      opacity *= interpolate(tIn, [-TR, TR * 0.2], [0, 1], clamp);
      origin = `${enterOrigin[0]}px ${enterOrigin[1]}px`;
    } else if (enter === 'whip') {
      const s = WHIP_EASE(u);
      tx += WIDTH * 1.08 * (1 - s);
      hblur += Math.sin(Math.PI * s) * 60;
    } else if (tIn < 0) {
      opacity = 0;
    }
  }
  // ---- exit
  if (tOut > -TR) {
    const u = interpolate(tOut, [-TR, TR], [0, 1], clamp);
    if (exit === 'zoom') {
      const e = Easing.in(Easing.cubic)(u);
      scale *= lerp(1, 2.3, e);
      blur += e * 20;
      opacity *= interpolate(tOut, [-TR * 0.2, TR], [1, 0], clamp);
      origin = `${exitOrigin[0]}px ${exitOrigin[1]}px`;
    } else if (exit === 'zoomOut') {
      const e = Easing.in(Easing.cubic)(u);
      scale *= lerp(1, 0.5, e);
      blur += e * 16;
      opacity *= interpolate(tOut, [-TR * 0.2, TR], [1, 0], clamp);
      origin = `${exitOrigin[0]}px ${exitOrigin[1]}px`;
    } else if (exit === 'whip') {
      const s = WHIP_EASE(u);
      tx -= WIDTH * 1.08 * s;
      hblur += Math.sin(Math.PI * s) * 60;
    } else if (tOut > 0) {
      opacity = 0;
    }
  }

  const fid = `whip-${id}`;
  const filters: string[] = [];
  if (blur > 0.3) filters.push(`blur(${blur.toFixed(2)}px)`);
  if (hblur > 0.5) filters.push(`url(#${fid})`);

  // constant slow push-in across the shot (and a little past it, so it never stops during a transition)
  const p = interpolate(f, [-TR, dur + TR], [-TR / dur, 1 + TR / dur]);

  return (
    <ShotCtx.Provider value={{f, dur, push: p * push, origin: cameraOrigin}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id={fid} x="-20%" y="-5%" width="140%" height="110%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${hblur.toFixed(1)} 0`} />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          opacity,
          transform: `translateX(${tx}px) scale(${scale})`,
          transformOrigin: origin,
          filter: filters.length ? filters.join(' ') : undefined,
          width: WIDTH,
          height: HEIGHT,
        }}
      >
        {children}
      </AbsoluteFill>
    </ShotCtx.Provider>
  );
};

/**
 * Parallax layer. z=1 is the figure plane; floating screens sit closer (z>1),
 * the desk and grid further back (z<1). Nearer layers grow faster under the push-in.
 */
export const Depth: React.FC<{z: number; children: React.ReactNode; extra?: string; style?: React.CSSProperties}> = ({
  z,
  children,
  extra = '',
  style,
}) => {
  const {push, origin} = useShot();
  const s = 1 + push * z;
  const dy = -push * 90 * (z - 0.6);
  return (
    <AbsoluteFill
      style={{
        transform: `translateY(${dy}px) scale(${s}) ${extra}`,
        transformOrigin: `${origin[0]}px ${origin[1]}px`,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
