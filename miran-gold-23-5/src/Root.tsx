import React from 'react';
import {Composition, cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import {VIDEO} from './brand';
import {Reel, type ReelProps} from './Reel';

// Fonts ship with the bundle (@fontsource): nothing is fetched at render time.
const fontHandle = delayRender('Loading fonts');
Promise.all(
  [
    "500 40px 'IBM Plex Sans Arabic'",
    "600 40px 'IBM Plex Sans Arabic'",
    "700 40px 'IBM Plex Sans Arabic'",
    "500 40px 'Poppins'",
    "600 40px 'Poppins'",
    "700 40px 'Poppins'",
  ].map((spec) => document.fonts.load(spec, spec.includes('Arabic') ? 'ميران ٦ 23' : 'Aa 23')),
)
  .then(() => continueRender(fontHandle))
  .catch((e) => cancelRender(e));

const defaults: ReelProps = {showBackground: true};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Reel23"
    component={Reel}
    durationInFrames={VIDEO.durationInFrames}
    fps={VIDEO.fps}
    width={VIDEO.width}
    height={VIDEO.height}
    defaultProps={defaults}
  />
);
