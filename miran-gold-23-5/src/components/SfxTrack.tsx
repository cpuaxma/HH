import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import cues from '../../sfx.json';

const VOL: Record<string, number> = {'clock_tick.wav': 0.35, 'tick.wav': 0.5, 'pop.wav': 0.6, 'sheen.wav': 0.5, 'whoosh.wav': 0.7, 'riser.wav': 0.6, 'impact.wav': 0.9};

/** Placeholder SFX from sfx.json (same data as sfx_cues.csv). Off by default: final sound is done in the edit. */
export const SfxTrack: React.FC = () => (
  <>
    {cues.map((c, i) => (
      <Sequence key={i} from={c.frame} durationInFrames={120} layout="none">
        <Audio src={staticFile(`sfx/${c.file}`)} volume={(c.note === 'soft' ? 0.5 : 1) * (VOL[c.file] ?? 0.6)} />
      </Sequence>
    ))}
  </>
);
