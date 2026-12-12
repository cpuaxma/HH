import {Audio} from '@remotion/media';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile, useVideoConfig} from 'remotion';
import {FontGate} from './design/fonts';
import {PALETTE} from './design/palette';
import {Banners} from './hud/Banners';
import {Callouts, StatChips} from './hud/Callouts';
import {Cta} from './hud/Cta';
import {Grain} from './hud/Grain';
import {Subtitles} from './hud/Subtitles';
import {TopBar} from './hud/TopBar';
import {LOOP_POSE} from './timeline';
import {Scene} from './three/Scene';

export type MarketMachineProps = {
  /** Include the mixed SFX track (public/audio/sfx.wav). */
  sfx: boolean;
  /** Draw the platform UI zones, for layout checks. */
  showSafeZones: boolean;
};

const SafeZones: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: '15%', background: 'rgba(255,0,80,0.25)'}} />
    <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: '12%', background: 'rgba(255,0,80,0.25)'}} />
  </AbsoluteFill>
);

/** "Inside the Market Machine": 3D machine layer + HUD overlay layer, both driven by timeline.ts. */
export const MarketMachine: React.FC<MarketMachineProps> = ({sfx, showSafeZones}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: PALETTE.bg}}>
      <FontGate>
        <ThreeCanvas
          width={width}
          height={height}
          gl={{antialias: false, powerPreference: 'high-performance', stencil: false}}
          camera={{fov: LOOP_POSE.fov, near: 0.1, far: 400, position: [0, 1, 5]}}
        >
          <Scene />
        </ThreeCanvas>
        <Grain />
        <Callouts />
        <StatChips />
        <Cta />
        <Subtitles />
        <TopBar />
        <Banners />
        {showSafeZones ? <SafeZones /> : null}
      </FontGate>
      {sfx ? <Audio src={staticFile('audio/sfx.wav')} /> : null}
    </AbsoluteFill>
  );
};
