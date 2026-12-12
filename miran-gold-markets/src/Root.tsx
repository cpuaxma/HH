import React from 'react';
import {Composition} from 'remotion';
import '@fontsource/cairo/500.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import {Main} from './Main';
import {DURATION_FRAMES, FPS, HEIGHT, WIDTH} from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="MiranGoldMarkets" component={Main} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={DURATION_FRAMES} />
);
