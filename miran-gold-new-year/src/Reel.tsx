import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {C} from './theme';
import {TL, f, sceneFrames} from './timeline';
import {ClockStage} from './scenes/ClockStage';
import {Burst} from './scenes/Burst';
import {Celebration} from './scenes/Celebration';
import {Wishes} from './scenes/Wishes';
import {Comedy} from './scenes/Comedy';
import {Close} from './scenes/Close';
import {PaperWipe} from './components/Paper';
import {Subtitles} from './components/Subtitles';

export const Reel: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => {
  const s3 = sceneFrames('s3');
  return (
    <AbsoluteFill style={{background: C.black}}>
      <Sequence from={0} durationInFrames={s3.from} name="1-2 Hook + Countdown">
        <ClockStage />
      </Sequence>
      <Sequence from={s3.from} durationInFrames={s3.duration} name="3 Burst">
        <Burst />
      </Sequence>
      <Sequence {...sceneFrames('s4')} name="4 Celebration">
        <Celebration />
      </Sequence>
      <Sequence {...sceneFrames('s5')} name="5 Wishes">
        <Wishes />
      </Sequence>
      <Sequence {...sceneFrames('s6')} name="6 Comedy">
        <Comedy />
      </Sequence>
      <Sequence {...sceneFrames('s7')} name="7 Close">
        <Close />
      </Sequence>
      {TL.cues.wipes.map((w) => (
        <PaperWipe key={w} at={w} />
      ))}
      <Subtitles />
      {withAudio ? (
        <Sequence from={0} durationInFrames={f(TL.duration)}>
          <Audio src={staticFile('audio/mix.wav')} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
