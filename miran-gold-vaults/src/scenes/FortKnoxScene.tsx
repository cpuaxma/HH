import React from 'react';
import {PaperStage} from '../components/Stage';
import {NumberCard} from '../components/Text';
import {getScene} from '../data';
import {CardRow, SceneShell} from './SceneShell';

/** 4. Fort Knox: a fortress with a giant round vault door, a no-entry sign, a crowd looking up. */
export const FortKnoxScene: React.FC = () => {
  const scene = getScene('fortknox');
  return (
    <SceneShell
      scene={scene}
      overlay={
        <CardRow>
          <NumberCard scene={scene} factKey="fortknox.million_oz" unit="مليون أونصة" label="من الذهب" width={420} />
          <NumberCard scene={scene} factKey="fortknox.last_visit_year" unit="آخر زيارة" label="لنواب وصحفيين" width={420} />
        </CardRow>
      }
    >
      <PaperStage scene="fortknox" focus={{x: 540, y: 860}} pan={{x: -30, y: -14}} />
    </SceneShell>
  );
};
