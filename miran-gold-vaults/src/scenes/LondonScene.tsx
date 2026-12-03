import React from 'react';
import {PaperStage} from '../components/Stage';
import {NumberCard, Pill} from '../components/Text';
import {COLORS} from '../theme';
import {getScene, localFrame, wordStart} from '../data';
import {CardRow, SceneShell} from './SceneShell';

/** 3. London: a big paper bank, a huge stack behind, and the Bank's own two bars on a museum pedestal. */
export const LondonScene: React.FC = () => {
  const scene = getScene('london');
  const twoBarsAt = localFrame(scene, wordStart(scene, 'سبيكتين'));
  return (
    <SceneShell
      scene={scene}
      overlay={
        <CardRow>
          <NumberCard scene={scene} factKey="boe.bars" unit="سبيكة" label="في خزائن بنك إنجلترا" width={480} />
        </CardRow>
      }
    >
      <PaperStage
        scene="london"
        focus={{x: 540, y: 1150}}
        pan={{x: 34, y: -12}}
        attach={{
          hero: (
            <div style={{position: 'absolute', top: 1080, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
              <Pill at={twoBarsAt} style={{color: COLORS.gold}}>
                سبيكتان فقط
              </Pill>
            </div>
          ),
        }}
      />
    </SceneShell>
  );
};
