import React from 'react';
import {Composition} from 'remotion';
import {PatiencePays} from './PatiencePays';
import {DURATION, FPS, HEIGHT, WIDTH} from './theme';
import {MIRAN_OUTRO} from './timeline';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Original English reel */}
    <Composition id="PatiencePays" component={PatiencePays} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{variant: 'en' as const}} />
    {/* Arabic Miran Gold version: gold UI, Miran wordmark + badge, Miran outro */}
    <Composition
      id="PatiencePaysMiranAR"
      component={PatiencePays}
      durationInFrames={MIRAN_OUTRO.to}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{variant: 'miran-ar' as const}}
    />
  </>
);
