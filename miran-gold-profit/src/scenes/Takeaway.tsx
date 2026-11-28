import React from 'react';
import {AbsoluteFill} from 'remotion';
import {WordLines} from '../components/ui';
import {TEXT} from '../content';
import {scene} from '../timeline';

export const Takeaway: React.FC = () => {
  const words = scene('takeaway').words;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 740, left: 60, right: 60}}>
        <WordLines
          lines={TEXT.takeaway}
          gold={TEXT.takeawayGold}
          size={100}
          at={(_l, _w, i) => (words[i]?.f ?? 6 + i * 6) - 3}
        />
      </div>
    </AbsoluteFill>
  );
};
