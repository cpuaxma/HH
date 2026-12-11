import React from 'react';
import {Composition, cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {Reel} from './Reel';
import {DURATION_FRAMES, FPS} from './timeline';
import {W, H} from './theme';

// Fonts ship with the project (public/fonts), so nothing is fetched at render time.
const handle = delayRender('Loading fonts');
const cairo = new FontFace('Cairo', `url(${staticFile('fonts/Cairo.ttf')}) format('truetype')`, {weight: '200 1000'});
const cinzel = new FontFace('Cinzel', `url(${staticFile('fonts/Cinzel.ttf')}) format('truetype')`, {weight: '400 900'});
Promise.all([cairo.load(), cinzel.load()])
  .then((faces) => {
    faces.forEach((ff) => (document.fonts as unknown as Set<FontFace>).add(ff));
    return document.fonts.ready;
  })
  .then(() => continueRender(handle))
  .catch((e) => cancelRender(e));

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MiranGoldNewYear" component={Reel} width={W} height={H} fps={FPS} durationInFrames={DURATION_FRAMES} defaultProps={{withAudio: true}} />
  </>
);
