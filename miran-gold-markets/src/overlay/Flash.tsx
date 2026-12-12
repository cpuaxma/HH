/** White (or gold, for the CTA collapse) flash at each zoom-through cut, plus a soft lower scrim for caption legibility. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {transitionFx} from '../timeline';

export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  const {flash, gold} = transitionFx(frame);
  if (flash < 0.002) return null;
  const c = gold > 0 ? '255,236,190' : '255,255,255';
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 39%, rgba(${c},${flash}) 0%, rgba(${c},${flash * 0.92}) 45%, rgba(${c},${flash * 0.8}) 100%)`,
      }}
    />
  );
};

export const Scrim: React.FC = () => (
  <AbsoluteFill
    style={{
      background: 'linear-gradient(180deg, rgba(0,0,0,0) 56%, rgba(0,0,0,0.28) 70%, rgba(0,0,0,0.34) 80%, rgba(0,0,0,0.1) 100%)',
    }}
  />
);
