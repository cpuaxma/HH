import React from 'react';
import {AbsoluteFill} from 'remotion';
import {LightSweep} from '../components/Background';
import {useEnter, WordLines} from '../components/ui';
import {TEXT} from '../content';
import {scene} from '../timeline';
import {GOLD_FILL} from '../theme';

export const Hook: React.FC = () => {
  const words = scene('hook').words;
  const line = useEnter(words[words.length - 1].f + 4, 22);
  return (
    <AbsoluteFill>
      <LightSweep at={0} dur={46} strength={0.38} />
      <div style={{position: 'absolute', top: 720, left: 60, right: 60}}>
        <WordLines
          lines={TEXT.hook}
          gold={TEXT.hookGold}
          size={92}
          lineHeight={1.5}
          at={(_l, _w, i) => (words[i]?.f ?? 15 + i * 6) - 2}
        />
        <div
          style={{
            margin: '34px auto 0',
            height: 4,
            width: 360 * line,
            borderRadius: 2,
            background: GOLD_FILL,
            boxShadow: '0 0 24px rgba(212,175,55,0.6)',
            opacity: line,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
