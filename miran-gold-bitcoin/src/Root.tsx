import React from 'react';
import {Composition, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/baloo-bhaijaan-2/700.css';
import '@fontsource/baloo-bhaijaan-2/800.css';
import {Video} from './Video';
import {DURATION, FPS, H, W} from './theme';

// The font ships with the bundle (@fontsource), so nothing is fetched at render time.
const fontHandle = delayRender('Loading Baloo Bhaijaan 2');
const SAMPLE = 'الذهب الرقمي؟ 21,000,000 Miran Gold';
Promise.all([
  document.fonts.load(`800 40px "Baloo Bhaijaan 2"`, SAMPLE),
  document.fonts.load(`700 40px "Baloo Bhaijaan 2"`, SAMPLE),
])
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

export const RemotionRoot: React.FC = () => (
  <Composition id="BitcoinVsGoldAR" component={Video} width={W} height={H} fps={FPS} durationInFrames={DURATION} />
);
