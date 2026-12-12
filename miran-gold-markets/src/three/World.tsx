/** The single WebGL canvas: environment, every scene in its own <Sequence>, and the post stack. */
import React from 'react';
import {Sequence} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Effects, Environment} from './core';
import {HEIGHT, SCENES, SceneId, WIDTH} from '../timeline';
import {S1Hook, S2Grid} from '../scenes/S1Hook';
import {S3Fomc} from '../scenes/S3Fomc';
import {S4Cpi} from '../scenes/S4Cpi';
import {S5Nfp} from '../scenes/S5Nfp';
import {S6Crypto} from '../scenes/S6Crypto';
import {S7Caution} from '../scenes/S7Caution';
import {S8Cta} from '../scenes/S8Cta';

const COMPONENTS: Record<SceneId, React.FC<{hasLogo: boolean}>> = {
  hook: S1Hook,
  grid: S2Grid,
  fomc: S3Fomc,
  cpi: S4Cpi,
  nfp: S5Nfp,
  crypto: S6Crypto,
  caution: S7Caution,
  cta: S8Cta,
};

export const World: React.FC<{hasLogo: boolean}> = ({hasLogo}) => (
  <ThreeCanvas
    width={WIDTH}
    height={HEIGHT}
    camera={{fov: 30, near: 0.05, far: 400, position: [0, 0, 12]}}
    gl={{antialias: false, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping}}
    dpr={1}
  >
    <Environment />
    {SCENES.map((s) => {
      const C = COMPONENTS[s.id];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.durationInFrames} layout="none" name={s.id}>
          <C hasLogo={hasLogo} />
        </Sequence>
      );
    })}
    <Effects />
  </ThreeCanvas>
);
