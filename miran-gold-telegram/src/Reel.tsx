import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Grain, Vignette} from './components/Atmosphere';
import {Captions} from './components/Captions';
import {SceneShell} from './components/SceneShell';
import {SCENES, TRANSITION_SECONDS} from './config';
import {Scene01Hook} from './scenes/Scene01Hook';
import {Placeholder} from './scenes/Placeholder';
import {COLORS} from './theme';
import {sec, TOTAL_FRAMES} from './timing';

/** One component per scene, keyed by the scene id in config.ts. */
const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: Scene01Hook,
  snap: Placeholder,
  copy: Placeholder,
  news: Placeholder,
  reports: Placeholder,
  community: Placeholder,
  support: Placeholder,
  cta: Placeholder,
};

export const Reel: React.FC = () => {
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
      <Captions />
    </AbsoluteFill>
  );
};
