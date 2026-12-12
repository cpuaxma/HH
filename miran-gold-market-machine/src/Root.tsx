import {Composition} from 'remotion';
import {MarketMachine, type MarketMachineProps} from './MarketMachine';
import {DURATION_S, FPS, HEIGHT, WIDTH} from './timeline';

const defaults: MarketMachineProps = {sfx: true, showSafeZones: false};

export const RemotionRoot: React.FC = () => (
  <>
    {/* Final 30fps composition (with SFX). */}
    <Composition id="MarketMachine" component={MarketMachine} durationInFrames={DURATION_S * FPS} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={defaults} />
    {/* 60fps master: scripts/render.mjs blends each pair of frames into one 30fps frame (motion blur). */}
    <Composition
      id="MarketMachine60"
      component={MarketMachine}
      durationInFrames={DURATION_S * FPS * 2}
      fps={FPS * 2}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{...defaults, sfx: false}}
    />
  </>
);
