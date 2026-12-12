import React from 'react';
import {Composition, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/cairo/arabic-500.css';
import '@fontsource/cairo/arabic-800.css';
import '@fontsource/cairo/arabic-900.css';
import '@fontsource/cairo/latin-500.css';
import '@fontsource/cairo/latin-800.css';
import '@fontsource/cairo/latin-900.css';
import {Video} from './Video';
import {DURATION_FRAMES, FPS, W, H} from './data';

// Cairo ships in the bundle (@fontsource), so nothing is fetched at render time.
const fontHandle = delayRender('Loading Cairo');
const SAMPLE = 'الذهب يكافئ الصبر $1,000 Miran Gold';
Promise.all([500, 800, 900].map((w) => document.fonts.load(`${w} 40px "Cairo"`, SAMPLE)))
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

export const RemotionRoot: React.FC = () => (
  <Composition id="StainedGlassAR" component={Video} width={W} height={H} fps={FPS} durationInFrames={DURATION_FRAMES} />
);
