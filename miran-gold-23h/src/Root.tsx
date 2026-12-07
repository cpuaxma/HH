import React from 'react';
import {Composition} from 'remotion';
import './fonts';
import {Reel} from './Reel';
import {VIDEO, TOTAL_SEC} from './config';

export const RemotionRoot: React.FC = () => (
  <Composition
      id="TwentyThreeHourAR"
      component={Reel}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={Math.round(TOTAL_SEC * VIDEO.fps)}
    />
);
