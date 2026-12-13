import React from 'react';
import {cancelRender, Composition, continueRender, delayRender} from 'remotion';
import '@fontsource/cairo/500.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/cairo/900.css';
import {VIDEO} from './config';
import {Reel} from './Reel';
import {TOTAL_FRAMES} from './timing';

// Cairo ships inside the bundle (@fontsource), so nothing is fetched at render time.
const fontHandle = delayRender('Loading Cairo');
const SAMPLE = 'هل ما زلت تتداول Miran Gold 24/7';
Promise.all([500, 700, 800, 900].map((w) => document.fonts.load(`${w} 40px "Cairo"`, SAMPLE)))
  .then(() => continueRender(fontHandle))
  .catch((err) => cancelRender(err));

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MiranGoldTelegram"
      component={Reel}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={TOTAL_FRAMES}
    />
    {/* Voiceover version: only the opening question stays on screen, so the voice can set its own pace. */}
    <Composition
      id="MiranGoldTelegramVO"
      component={Reel}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={TOTAL_FRAMES}
      defaultProps={{captionScenes: ['hook']}}
    />
  </>
);
