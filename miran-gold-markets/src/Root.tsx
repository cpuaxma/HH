import React from 'react';
import {CalculateMetadataFunction, Composition, staticFile} from 'remotion';
import {Video, VideoProps} from './Video';
import {DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH} from './timeline';
import {loadAllFonts} from './design/fonts';

loadAllFonts();

const exists = async (path: string) => {
  try {
    const r = await fetch(staticFile(path), {method: 'HEAD'});
    return r.ok;
  } catch {
    return false;
  }
};

/** Detects public/logo.png (CTA logo vs. wordmark) and public/audio/sfx.wav. */
const calculateMetadata: CalculateMetadataFunction<VideoProps> = async ({props}) => ({
  props: {...props, hasLogo: await exists('logo.png'), withAudio: await exists('audio/sfx.wav')},
});

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MiranGoldMarkets"
    component={Video}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={DURATION_IN_FRAMES}
    defaultProps={{hasLogo: false, withAudio: false}}
    calculateMetadata={calculateMetadata}
  />
);
