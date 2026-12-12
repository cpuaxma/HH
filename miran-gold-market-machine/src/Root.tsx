import {Composition} from 'remotion';
import {MarketMachine, type MarketMachineProps} from './MarketMachine';
import {DURATION_S, FPS, HEIGHT, WIDTH} from './timeline';

const defaults: MarketMachineProps = {sfx: true, showSafeZones: false};

export const RemotionRoot: React.FC = () => (
  <>
    {/* Final 30fps composition (with SFX). scripts/render.mjs adds motion blur with sub-frame passes (timeOffset). */}
    <Composition id="MarketMachine" component={MarketMachine} durationInFrames={DURATION_S * FPS} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={defaults} />
  </>
);
