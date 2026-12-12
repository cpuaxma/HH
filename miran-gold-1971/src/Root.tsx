import {Composition} from 'remotion';
import {Reel} from './Reel';
import {FPS, TOTAL_FRAMES} from './timeline';

export const Root = () => (
  <Composition id="Gold1971AR" component={Reel} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
);
