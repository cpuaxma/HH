import React from 'react';
import {AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import './fonts';
import {Background, Grain} from './components/Background';
import {Footer, TopLogo} from './components/Brand';
import {SCENES, SceneId, TOTAL_FRAMES} from './timeline';
import {C, EASE, FONT, XFADE} from './theme';
import {Hook} from './scenes/Hook';
import {Formula} from './scenes/Formula';
import {Example} from './scenes/Example';
import {Move} from './scenes/Move';
import {Calc} from './scenes/Calc';
import {Takeaway} from './scenes/Takeaway';
import {EndCard} from './scenes/EndCard';

const COMPONENTS: Record<SceneId, React.FC> = {
  hook: Hook,
  formula: Formula,
  example: Example,
  move: Move,
  calc: Calc,
  takeaway: Takeaway,
  end: EndCard,
};

/** Background music level under the voice (0–1). Set to 0 to mute. */
const MUSIC_VOLUME = 0.13;

/** Fades and slides a scene in from the right and out to the left, with a slow push-in. */
const SceneFrame: React.FC<{dur: number; first: boolean; last: boolean; children: React.ReactNode}> = ({
  dur,
  first,
  last,
  children,
}) => {
  const frame = useCurrentFrame();
  const enter = first ? 1 : interpolate(frame, [3, XFADE + 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const exit = last
    ? 1
    : interpolate(frame, [dur - XFADE - 3, dur - 3], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
  const zoom = interpolate(frame, [0, dur], [1, 1.035]);
  const x = (1 - enter) * 50 - (1 - exit) * 50;
  return (
    <AbsoluteFill style={{opacity: Math.min(enter, exit), transform: `translateX(${x}px) scale(${zoom})`}}>
      {children}
    </AbsoluteFill>
  );
};

export const Reel: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg0, fontFamily: FONT, color: C.white}}>
    <Background />
    {SCENES.map((s, i) => {
      const last = i === SCENES.length - 1;
      const dur = last ? s.duration : s.duration + XFADE;
      const Comp = COMPONENTS[s.id];
      return (
        <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={dur}>
          <SceneFrame dur={dur} first={i === 0} last={last}>
            <Comp />
          </SceneFrame>
        </Sequence>
      );
    })}
    <TopLogo />
    <Footer />
    <Grain />

    {SCENES.map((s) => (
      <Sequence key={`vo-${s.id}`} name={`vo ${s.id}`} from={s.from + s.voFrom} layout="none">
        <Audio src={staticFile(`vo/${s.id}.wav`)} />
      </Sequence>
    ))}
    {MUSIC_VOLUME > 0 && (
      <Sequence durationInFrames={TOTAL_FRAMES} layout="none" name="music">
        <Audio src={staticFile('music/bed.wav')} volume={MUSIC_VOLUME} />
      </Sequence>
    )}
  </AbsoluteFill>
);
