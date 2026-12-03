import React from 'react';
import {SceneId} from '../data';
import {HookScene} from './HookScene';
import {NewYorkScene} from './NewYorkScene';
import {LondonScene} from './LondonScene';
import {FortKnoxScene} from './FortKnoxScene';
import {CtaScene} from './CtaScene';

export const SCENE_COMPONENTS: Record<SceneId, React.FC> = {
  hook: HookScene,
  newyork: NewYorkScene,
  london: LondonScene,
  fortknox: FortKnoxScene,
  cta: CtaScene,
};

export const SCENE_IDS: Record<SceneId, string> = {
  hook: 'Scene1-Hook',
  newyork: 'Scene2-NewYork',
  london: 'Scene3-London',
  fortknox: 'Scene4-FortKnox',
  cta: 'Scene5-CTA',
};
