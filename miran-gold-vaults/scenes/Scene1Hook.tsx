import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Glow, PaperScene} from '../src/lib/PaperScene';
import {ease} from '../src/lib/motion';
import {Card, Gold} from '../src/lib/Text';

// Manhattan cut open like a cake; the camera dollies down through the strata to the vault.
// Layers are 1080x3600. Street level is y=1250, the vault centre y=2690.
export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = ease(frame, 70, 125);
  const titleOut = 1 - ease(frame, 96, 112);
  return (
    <PaperScene
      dolly={{height: 3600, from: 16, to: 128}}
      layers={[
        {src: 'layers/s1/sky.png', depth: 0, speed: 0.9},
        {src: 'layers/s1/far.png', depth: 0.4, speed: 0.96},
        {src: 'layers/s1/mid.png', depth: 0.8, speed: 1},
        {
          src: 'layers/s1/hero.png',
          depth: 1,
          speed: 1,
          breathe: true,
          children: <Glow x={540} y={2690} r={460} color="rgba(255, 214, 120, 0.9)" opacity={0.25 + 0.55 * glow} />,
        },
        {src: 'layers/s1/fg.png', depth: 1.4, speed: 1.05},
      ]}
    >
      <div style={{position: 'absolute', top: 210, left: 60, right: 60, display: 'flex', justifyContent: 'center', opacity: titleOut}}>
        <Card at={4} size={74} weight={900} style={{padding: '16px 40px 26px', lineHeight: 1.4}}>
          أغرب أماكن
          <br />
          تخبّي فيها الدول <Gold>ذهبها</Gold>
        </Card>
      </div>
    </PaperScene>
  );
};
