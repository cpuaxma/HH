import {Composition} from 'remotion';
import {Reel} from './Reel';
import {TOTAL_FRAMES} from './timeline';

export const RemotionRoot = () => (
  <Composition
    id="ProfitReel"
    component={Reel}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
