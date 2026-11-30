import React from 'react';
import {Composition, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import {Reel} from './Reel';
import {DURATION, FPS, H, W} from './theme';

// Fonts ship with the bundle (@fontsource), so nothing is fetched at render time.
const fontHandle = delayRender('Loading fonts');
const AR = 'كيف نشدّ الوجه بالفيلر؟ 0123';
Promise.all([
  ...[400, 600, 700].map((w) => document.fonts.load(`${w} 40px "IBM Plex Sans Arabic"`, AR)),
  document.fonts.load(`400 40px "Instrument Serif"`, 'TEMPLE 03'),
  document.fonts.load(`italic 400 40px "Instrument Serif"`, 'Temple Area'),
  ...[500, 600, 700].map((w) => document.fonts.load(`${w} 40px "Inter"`, 'CHEEKBONE 01')),
])
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

export const RemotionRoot: React.FC = () => (
  <Composition id="FillerLift" component={Reel} width={W} height={H} fps={FPS} durationInFrames={DURATION} />
);
