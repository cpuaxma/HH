import React from 'react';
import {Composition} from 'remotion';
import {PatiencePays} from './PatiencePays';
import {DURATION, FPS, HEIGHT, WIDTH} from './theme';

export const RemotionRoot: React.FC = () => (
  <Composition id="PatiencePays" component={PatiencePays} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
);
