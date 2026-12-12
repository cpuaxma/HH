import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {SceneShell, sceneVisible} from './components/SceneShell';
import {Subtitles} from './components/Subtitles';
import {Grain, Vignette} from './components/Env';
import {LabelProvider} from './components/LabelContext';
import {Hook} from './scenes/Hook';
import {Fomc} from './scenes/Fomc';
import {Cpi} from './scenes/Cpi';
import {Nfp} from './scenes/Nfp';
import {Crypto} from './scenes/Crypto';
import {Caution} from './scenes/Caution';
import {Cta} from './scenes/Cta';
import {hasFile} from './assets';
import {tw} from './motion';
import {DURATION, FPS, SceneId} from './timeline';
import {C} from './theme';

const SCENE_COMPONENTS: [SceneId, React.FC<{t: number}>][] = [
  ['hook', Hook],
  ['fomc', Fomc],
  ['cpi', Cpi],
  ['nfp', Nfp],
  ['crypto', Crypto],
  ['caution', Caution],
  ['cta', Cta],
];

export type VideoProps = {placeholderLabels: boolean};

export const MiranGoldMarkets: React.FC<VideoProps> = ({placeholderLabels}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const fadeIn = tw(t, 0, 0.35);
  const fadeOut = tw(t, DURATION - 0.45, DURATION);
  return (
    <LabelProvider value={placeholderLabels}>
      <AbsoluteFill style={{background: C.ink}}>
        {SCENE_COMPONENTS.map(([id, Comp]) =>
          sceneVisible(id, t) ? (
            <SceneShell key={id} id={id} t={t}>
              <Comp t={t} />
            </SceneShell>
          ) : null,
        )}
        <Vignette strength={0.78} />
        <Grain frame={frame} opacity={0.07} />
        <Subtitles t={t} />
        <AbsoluteFill style={{background: '#000', opacity: Math.max(1 - fadeIn, fadeOut)}} />
        {hasFile('audio/sfx-mix.wav') ? <Audio src={staticFile('audio/sfx-mix.wav')} /> : null}
      </AbsoluteFill>
    </LabelProvider>
  );
};
