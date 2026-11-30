import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {BEAT} from './timeline';

/** Subtle sound design (synthesised by scripts/make_sfx.py), kept well under the voice. */
type Cue = {at: number; sfx: string; vol: number};
const B = BEAT;
export const CUES: Cue[] = [
  {at: 0, sfx: 'hit', vol: 0.55},
  {at: B.hookSyringe - 2, sfx: 'whoosh', vol: 0.45},
  {at: B.hookSyringe + 8, sfx: 'paper', vol: 0.4},
  {at: B.three, sfx: 'pop', vol: 0.5},
  {at: B.map, sfx: 'whoosh_soft', vol: 0.45},
  ...B.mapDots.map((at) => ({at, sfx: 'tick', vol: 0.55})),
  {at: B.zone1 + 6, sfx: 'tick', vol: 0.45},
  {at: B.temple - 4, sfx: 'whoosh', vol: 0.42},
  {at: B.temple + 6, sfx: 'paper', vol: 0.4},
  {at: B.liftUpper, sfx: 'draw', vol: 0.55},
  {at: B.zone2 + 4, sfx: 'tick', vol: 0.45},
  {at: B.cheek - 2, sfx: 'whoosh', vol: 0.42},
  {at: B.cheek + 8, sfx: 'paper', vol: 0.38},
  {at: B.cheek + 10, sfx: 'draw', vol: 0.45},
  {at: B.liftMid, sfx: 'draw', vol: 0.5},
  {at: B.smile - 3, sfx: 'whoosh_soft', vol: 0.42},
  {at: B.smile + 5, sfx: 'paper', vol: 0.36},
  {at: B.zone3 + 4, sfx: 'tick', vol: 0.45},
  {at: B.box, sfx: 'pop', vol: 0.45},
  {at: B.box + 3, sfx: 'draw', vol: 0.45},
  {at: B.brollIn - 4, sfx: 'swoosh_big', vol: 0.4},
  {at: B.brollIn + 30, sfx: 'tick', vol: 0.35},
  {at: B.brollOut - 5, sfx: 'swoosh_big', vol: 0.35},
  {at: B.volume - 2, sfx: 'whoosh_soft', vol: 0.4},
  {at: B.cannula, sfx: 'whoosh', vol: 0.42},
  {at: B.cannula + 4, sfx: 'draw', vol: 0.5},
  {at: B.liftLower - 2, sfx: 'whoosh_soft', vol: 0.4},
  {at: B.lowerFace + 2, sfx: 'paper', vol: 0.36},
  {at: B.lowerFace + 8, sfx: 'draw', vol: 0.45},
  {at: B.jowls, sfx: 'pop', vol: 0.45},
  {at: B.recap, sfx: 'whoosh_soft', vol: 0.4},
  {at: B.recap + 6, sfx: 'chime', vol: 0.4},
];

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile('voice.wav')} />
    {CUES.map((c, i) => (
      <Sequence key={i} from={c.at} durationInFrames={60} layout="none" name={`sfx ${c.sfx}`}>
        <Audio src={staticFile(`sfx/${c.sfx}.wav`)} volume={c.vol} />
      </Sequence>
    ))}
  </>
);
