import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {OPEN, SCENES, TURN} from './timeline';

import {s1Cues} from './scenes/S1Hook';
import {s2Cues} from './scenes/S2Gold';
import {s3Cues} from './scenes/S3Born';
import {s4Cues} from './scenes/S4Scarcity';
import {s5Cues} from './scenes/S5Difference';
import {s6Cues} from './scenes/S6Honest';
import {s7Cues} from './scenes/S7Question';
import {s8Cues} from './scenes/S8End';
import type {Cue} from './scenes/common';

// No music: only the voiceover and effects, each effect placed on the frame of its motion.
const SFX_MASTER = 0.9;
const VO_VOLUME = 1.0;

const SCENE_CUES = [s1Cues, s2Cues, s3Cues, s4Cues, s5Cues, s6Cues, s7Cues, s8Cues];

const globalCues = (): Cue[] => {
  const out: Cue[] = [
    {at: OPEN.lift - 2, src: 'paper-pop-2', vol: 0.4},
    {at: OPEN.slam - 8, src: 'book-slam', vol: 0.95},
    {at: OPEN.slam - 2, src: 'flash', vol: 0.5},
    {at: OPEN.slam, src: 'sparkle-burst', vol: 0.6},
  ];
  SCENES.slice(1, 7).forEach((s, i) => out.push({at: s.start, src: `page-turn-${i % 2}`, vol: 0.75}));
  SCENE_CUES.forEach((cues, i) => cues.forEach((c) => out.push({...c, at: c.at + SCENES[i].start})));
  return out;
};

export const Soundtrack: React.FC = () => (
  <>
    {SCENES.map((s) => (
      <Sequence key={s.key} from={s.vo} layout="none">
        <Audio src={staticFile(`vo/${s.key}.wav`)} volume={VO_VOLUME} />
      </Sequence>
    ))}
    {globalCues().map((c, i) => (
      <Sequence key={i} from={Math.max(0, Math.round(c.at))} layout="none">
        <Audio src={staticFile(`sfx/${c.src}.wav`)} volume={(c.vol ?? 0.6) * SFX_MASTER} />
      </Sequence>
    ))}
  </>
);

export const TURN_FRAMES = TURN;
