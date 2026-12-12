import React from 'react';
import {Composition} from 'remotion';
import {MiranGoldMarkets} from './Video';
import {DURATION_FRAMES, FPS} from './timeline';
import './fonts';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MiranGoldMarkets"
    component={MiranGoldMarkets}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{placeholderLabels: true}}
  />
);
