import React from 'react';
import {AbsoluteFill} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';
import {AudioTracks} from '../components/AudioTracks';
import {paperSlide, paperSlideTiming} from '../components/PaperSlide';
import {SceneId, TIMINGS} from '../data';
import {SCENE_COMPONENTS} from './index';

export type AudioProps = {hasVoice: boolean; hasMusic: boolean};

/** Master: the five scenes joined by 0.5 s paper-slide wipes that overlap the scenes. */
export const Master: React.FC<AudioProps> = ({hasVoice, hasMusic}) => (
  <AbsoluteFill style={{backgroundColor: '#2B1A1E'}}>
    <TransitionSeries>
      {TIMINGS.scenes.map((s, i) => {
        const Scene = SCENE_COMPONENTS[s.id as SceneId];
        return (
          <React.Fragment key={s.id}>
            {i > 0 ? <TransitionSeries.Transition presentation={paperSlide()} timing={paperSlideTiming} /> : null}
            <TransitionSeries.Sequence durationInFrames={s.durationInFrames}>
              <Scene />
            </TransitionSeries.Sequence>
          </React.Fragment>
        );
      })}
    </TransitionSeries>
    <AudioTracks hasVoice={hasVoice} hasMusic={hasMusic} />
  </AbsoluteFill>
);
