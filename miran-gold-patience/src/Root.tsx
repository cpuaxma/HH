import {Composition} from 'remotion';
import {Film} from './Film';
import {FPS, TOTAL_FRAMES} from './time';

export const RemotionRoot: React.FC = () => (
  <Composition id="Patience" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
);
