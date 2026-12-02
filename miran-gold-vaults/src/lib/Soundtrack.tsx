import React from 'react';
import {Audio} from '@remotion/media';
import {interpolate, staticFile} from 'remotion';
import {EASE, FPS} from './theme';
import {SPEECH_SPANS, TOTAL_FRAMES} from './timeline';

const MUSIC_BASE = 0.2; // low-volume bed
const MUSIC_DUCKED = 0.06; // under the voice
const MUSIC_SOLO = 0.26; // no voice-over file yet

/** 0..1: how much the voice is speaking around `frame` (eased ramps, no jumps). */
const duck = (frame: number) => {
  const t = frame / FPS;
  let d = 0;
  for (const [s, e] of SPEECH_SPANS) {
    const up = interpolate(t, [s - 0.25, s], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
    const down = interpolate(t, [e, e + 0.45], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
    d = Math.max(d, Math.min(up, down));
  }
  return d;
};

const fades = (frame: number) =>
  Math.min(
    interpolate(frame, [0, 15], [0, 1], {extrapolateRight: 'clamp', easing: EASE}),
    interpolate(frame, [TOTAL_FRAMES - 45, TOTAL_FRAMES], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE}),
  );

export const Soundtrack: React.FC<{hasVoiceover: boolean; offset?: number}> = ({hasVoiceover, offset = 0}) => (
  <>
    <Audio
      src={staticFile('music.mp3')}
      trimBefore={offset || undefined}
      volume={(f) => {
        const frame = f + offset;
        const v = hasVoiceover ? interpolate(duck(frame), [0, 1], [MUSIC_BASE, MUSIC_DUCKED]) : MUSIC_SOLO;
        return v * fades(frame);
      }}
    />
    {hasVoiceover ? <Audio src={staticFile('voiceover.mp3')} trimBefore={offset || undefined} /> : null}
  </>
);
