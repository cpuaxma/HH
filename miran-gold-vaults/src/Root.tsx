import React from 'react';
import {CalculateMetadataFunction, Composition, Folder, staticFile} from 'remotion';
import {Master, MasterProps, SceneStandalone} from '../scenes/Master';
import {FPS, H, W} from './lib/theme';
import {SCENES, SceneId, TOTAL_FRAMES} from './lib/timeline';

// The voice-over is optional: play assets/voiceover.mp3 only if it exists.
const detectVoiceover = async () => {
  try {
    const res = await fetch(staticFile('voiceover.mp3'), {method: 'HEAD'});
    return res.ok;
  } catch {
    return false;
  }
};

const masterMeta: CalculateMetadataFunction<MasterProps> = async ({props}) => ({
  props: {...props, hasVoiceover: await detectVoiceover()},
});

const NAMES: Record<SceneId, string> = {hook: 'Scene1-Hook', ny: 'Scene2-NewYork', london: 'Scene3-London', fortknox: 'Scene4-FortKnox', cta: 'Scene5-CTA'};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Master" component={Master} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} defaultProps={{hasVoiceover: false}} calculateMetadata={masterMeta} />
    <Folder name="Scenes">
      {SCENES.map((s) => (
        <Composition
          key={s.id}
          id={NAMES[s.id]}
          component={SceneStandalone}
          durationInFrames={s.duration}
          fps={FPS}
          width={W}
          height={H}
          defaultProps={{id: s.id, hasVoiceover: false}}
          calculateMetadata={async ({props}) => ({props: {...props, hasVoiceover: await detectVoiceover()}})}
        />
      ))}
    </Folder>
  </>
);
