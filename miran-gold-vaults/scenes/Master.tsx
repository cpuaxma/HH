import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import '../src/lib/fonts';
import {SceneShell, PaperFinish} from '../src/lib/SceneShell';
import {Soundtrack} from '../src/lib/Soundtrack';
import {Subtitles} from '../src/lib/Subtitles';
import {SCENES, SceneId} from '../src/lib/timeline';
import {Scene1Hook} from './Scene1Hook';
import {Scene2NewYork} from './Scene2NewYork';
import {Scene3London} from './Scene3London';
import {Scene4FortKnox} from './Scene4FortKnox';
import {Scene5CTA} from './Scene5CTA';

export const SCENE_COMPONENTS: Record<SceneId, React.FC> = {
  hook: Scene1Hook,
  ny: Scene2NewYork,
  london: Scene3London,
  fortknox: Scene4FortKnox,
  cta: Scene5CTA,
};

export type MasterProps = {hasVoiceover: boolean};

/** The full reel: five scenes overlapping by the 0.5s paper wipe, karaoke subtitles, music + voice. */
export const Master: React.FC<MasterProps> = ({hasVoiceover}) => (
  <AbsoluteFill style={{backgroundColor: '#2A100C'}}>
    {SCENES.map((s, i) => {
      const Scene = SCENE_COMPONENTS[s.id];
      return (
        <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.duration}>
          <SceneShell enter={i > 0} exit={i < SCENES.length - 1}>
            <Scene />
          </SceneShell>
        </Sequence>
      );
    })}
    <PaperFinish />
    <Subtitles />
    <Soundtrack hasVoiceover={hasVoiceover} />
  </AbsoluteFill>
);

/** One scene on its own (for previewing/rendering a single scene), with its subtitles and audio. */
export const SceneStandalone: React.FC<{id: SceneId; hasVoiceover: boolean}> = ({id, hasVoiceover}) => {
  const s = SCENES.find((x) => x.id === id)!;
  const Scene = SCENE_COMPONENTS[id];
  return (
    <AbsoluteFill style={{backgroundColor: '#2A100C'}}>
      <Scene />
      <PaperFinish />
      <Sequence from={-s.from} layout="none">
        <Subtitles />
      </Sequence>
      <Soundtrack hasVoiceover={hasVoiceover} offset={s.from} />
    </AbsoluteFill>
  );
};
