import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SceneTiming} from '../data';
import {SourceLine, Subtitles} from '../components/Text';

/** Common overlays for every scene: subtitles + (for fact scenes) the source line. */
export const SceneShell: React.FC<{scene: SceneTiming; children: React.ReactNode; overlay?: React.ReactNode}> = ({scene, children, overlay}) => (
  <AbsoluteFill style={{backgroundColor: '#2B1A1E'}}>
    {children}
    {overlay}
    {scene.fact ? <SourceLine group={scene.fact} /> : null}
    <Subtitles scene={scene} />
  </AbsoluteFill>
);

export const CardRow: React.FC<{children: React.ReactNode; top?: number}> = ({children, top = 196}) => (
  <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 26, direction: 'rtl'}}>
    {children}
  </div>
);
