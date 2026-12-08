import React from 'react';
import {Composition} from 'remotion';
import {EPISODE, VIDEO} from './config';
import {buildTimeline} from './lib/timeline';
import {OneTip, OneTipProps} from './OneTip';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="OneTip"
    component={OneTip}
    width={VIDEO.width}
    height={VIDEO.height}
    fps={VIDEO.fps}
    durationInFrames={buildTimeline(EPISODE).total}
    defaultProps={{episode: EPISODE, qa: false} as OneTipProps}
    calculateMetadata={({props}) => ({durationInFrames: buildTimeline(props.episode).total})}
  />
);
