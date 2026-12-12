import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {BEATS, HEIGHT, LAYOUT, WIDTH} from '../timeline';
import {ACCENT, PLINTH_IDS} from '../design/palette';
import {bump, track} from '../design/motion';
import {Stage, useT} from './Stage';
import {PostFX} from './PostFX';
import {Plinth} from './Plinth';
import {GoldRiver, Hub} from './Fluid';
import {SkyCharts} from './SkyCharts';
import {Dust} from './parts';
import {FedDiorama} from './dioramas/FedDiorama';
import {CpiDiorama} from './dioramas/CpiDiorama';
import {JobsDiorama} from './dioramas/JobsDiorama';
import {CryptoDiorama} from './dioramas/CryptoDiorama';
import {HubIcons} from './scenes/HookScene';
import {LiftStream, PayoffScene} from './scenes/PayoffScene';
import {CtaScene} from './scenes/CtaScene';

const GLOW = {rates: 'glowRates', cpi: 'glowCpi', jobs: 'glowJobs', crypto: 'glowCrypto'} as const;

const HubLive: React.FC = () => {
  const t = useT();
  const hot = 0.5 * Math.exp(-Math.max(0, t - BEATS.waveImpact) * 2.5) * (t > BEATS.waveImpact && t < 4 ? 1 : 0);
  return <Hub swell={track('hubSwell', t)} ripple={bump(t, BEATS.hubRipple + 0.4, 0.6)} hot={hot + 0.25 * bump(t, BEATS.hubRipple + 0.3, 0.5)} band={1.2 * bump(t, BEATS.hubRipple + 0.5, 0.7)} />;
};

const Plinths: React.FC = () => {
  const t = useT();
  const world = track('world', t);
  return (
    <>
      {PLINTH_IDS.map((id) => (
        <Plinth key={id} position={LAYOUT[id]} accent={ACCENT[id]} glow={track(GLOW[id], t)} world={world} />
      ))}
    </>
  );
};

export const World: React.FC = () => (
  <ThreeCanvas
    width={WIDTH}
    height={HEIGHT}
    orthographic
    flat
    dpr={1}
    shadows={{type: THREE.PCFSoftShadowMap}}
    camera={{manual: true, near: 0.5, far: 260, position: [40, 40, 40]}}
    gl={{antialias: false, stencil: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true}}
  >
    <Stage />
    <PostFX />
    <SkyCharts />
    <Dust />
    <HubLive />
    <Plinths />
    <GoldRiver index={0} />
    <GoldRiver index={1} />
    <GoldRiver index={2} />
    <GoldRiver index={3} />
    <FedDiorama />
    <CpiDiorama />
    <JobsDiorama />
    <CryptoDiorama />
    <HubIcons />
    <LiftStream />
    <PayoffScene />
    <CtaScene />
  </ThreeCanvas>
);
