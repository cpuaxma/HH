import React from 'react';
import {Composition, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/cairo/arabic-800.css';
import '@fontsource/cairo/arabic-900.css';
import '@fontsource/cairo/latin-900.css';
import '@fontsource/orbitron/latin-700.css';
import '@fontsource/orbitron/latin-800.css';
import '@fontsource/orbitron/latin-900.css';
import {Reel} from './Reel';
import {DURATION, VIDEO} from './theme';

// Fonts ship with the bundle (@fontsource), so nothing is fetched at render time.
const fontHandle = delayRender('Loading fonts');
Promise.all([
  document.fonts.load(`900 40px "Cairo"`, 'الذهب الرقمي؟'),
  document.fonts.load(`800 40px "Cairo"`, 'سنة'),
  document.fonts.load(`900 40px "Orbitron"`, '21,000,000 Miran Gold'),
  document.fonts.load(`800 40px "Orbitron"`, '999.9'),
  document.fonts.load(`700 40px "Orbitron"`, 'FINE GOLD'),
])
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

export const RemotionRoot: React.FC = () => (
  <Composition id="BitcoinVsGoldAR" component={Reel} width={VIDEO.width} height={VIDEO.height} fps={VIDEO.fps} durationInFrames={DURATION} />
);
