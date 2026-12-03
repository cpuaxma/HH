import React from 'react';
import {AbsoluteFill, Composition, Folder, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import {Master, AudioProps} from './scenes/Master';
import {SCENE_COMPONENTS, SCENE_IDS} from './scenes';
import {AudioTracks, detectAudio} from './components/AudioTracks';
import {FPS, H, SceneId, TIMINGS, TRANSITION_FRAMES, W} from './data';

// Cairo ships with the bundle (@fontsource); hold rendering until both weights are ready.
const fontHandle = delayRender('Loading Cairo');
const SAMPLE = 'أغرب الأماكن ذهبها 507,000 Miran Gold';
Promise.all([document.fonts.load(`700 40px "Cairo"`, SAMPLE), document.fonts.load(`800 40px "Cairo"`, SAMPLE)])
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

// The master length must equal timings.json (scenes minus the overlapping wipes).
const masterFrames = TIMINGS.scenes.reduce((a, s) => a + s.durationInFrames, 0) - TRANSITION_FRAMES * (TIMINGS.scenes.length - 1);
if (masterFrames !== TIMINGS.totalFrames) {
  throw new Error(`Master is ${masterFrames} frames but timings.json says ${TIMINGS.totalFrames}`);
}
if (masterFrames / FPS > TIMINGS.rules.maxTotalSeconds) {
  throw new Error(`Master is ${(masterFrames / FPS).toFixed(2)} s, over the ${TIMINGS.rules.maxTotalSeconds} s limit`);
}

const calculateMetadata = async () => ({props: await detectAudio()});
const defaultAudio: AudioProps = {hasVoice: false, hasMusic: false};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Master"
      component={Master}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={masterFrames}
      defaultProps={defaultAudio}
      calculateMetadata={calculateMetadata}
    />
    <Folder name="Scenes">
      {TIMINGS.scenes.map((s) => {
        const Scene = SCENE_COMPONENTS[s.id as SceneId];
        // each scene on its own, with its slice of the master audio
        const Standalone: React.FC<AudioProps> = ({hasVoice, hasMusic}) => (
          <AbsoluteFill>
            <Scene />
            <AudioTracks hasVoice={hasVoice} hasMusic={hasMusic} offsetFrames={s.from} />
          </AbsoluteFill>
        );
        return (
          <Composition
            key={s.id}
            id={SCENE_IDS[s.id as SceneId]}
            component={Standalone}
            width={W}
            height={H}
            fps={FPS}
            durationInFrames={s.durationInFrames}
            defaultProps={defaultAudio}
            calculateMetadata={calculateMetadata}
          />
        );
      })}
    </Folder>
  </>
);
