import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Grain, Vignette} from './components/Atmosphere';
import {Captions} from './components/Captions';
import {SceneShell} from './components/SceneShell';
import {SCENES, TRANSITION_SECONDS} from './config';
import {Scene01Hook} from './scenes/Scene01Hook';
import {Scene02Snap} from './scenes/Scene02Snap';
import {Scene03Copy} from './scenes/Scene03Copy';
import {Scene04News} from './scenes/Scene04News';
import {Scene05Reports} from './scenes/Scene05Reports';
import {Scene06Community} from './scenes/Scene06Community';
import {Scene07Support} from './scenes/Scene07Support';
import {RiskFooter, Scene08Cta} from './scenes/Scene08Cta';
import {Placeholder} from './scenes/Placeholder';
import {COLORS} from './theme';
import {sec, TOTAL_FRAMES} from './timing';

/** One component per scene, keyed by the scene id in config.ts. */
const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: Scene01Hook,
  snap: Scene02Snap,
  copy: Scene03Copy,
  news: Scene04News,
  reports: Scene05Reports,
  community: Scene06Community,
  support: Scene07Support,
  cta: Scene08Cta,
};

export type ReelProps = {
  /** Scene ids whose captions are shown. Leave out to show every caption. */
  captionScenes?: string[];
};

export const Reel: React.FC<ReelProps> = ({captionScenes}) => {
  const T = sec(TRANSITION_SECONDS);
  return (
    <AbsoluteFill style={{background: COLORS.night0}}>
      {SCENES.map((s, i) => {
        const next = SCENES[i + 1];
        const overlap = next && next.transitionIn !== 'none' ? T : 0;
        const from = sec(s.start);
        const nominal = sec(s.end) - from;
        const Comp = SCENE_COMPONENTS[s.id] ?? Placeholder;
        return (
          <Sequence key={s.id} from={from} durationInFrames={Math.min(nominal + overlap, TOTAL_FRAMES - from)} name={s.title}>
            <SceneShell enter={s.transitionIn} exit={next?.transitionIn} nominal={nominal} T={T}>
              <Comp />
            </SceneShell>
          </Sequence>
        );
      })}
      <Vignette />
      <Grain />
      <Sequence from={sec(SCENES[SCENES.length - 1].start)} name="Risk footer">
        <RiskFooter />
      </Sequence>
      <Captions scenes={captionScenes} />
    </AbsoluteFill>
  );
};
