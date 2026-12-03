import React from 'react';
import {Audio} from '@remotion/media';
import {interpolate, staticFile} from 'remotion';
import {EASE} from '../theme';
import {FPS, TIMINGS} from '../data';

const MUSIC_BED = 0.34; // background level between sentences (~ -29 LUFS)
const MUSIC_DUCKED = 0.14; // under the voice (~ -37 LUFS, about 20 dB below a -16 LUFS voice)
const ATTACK = 0.3; // s, dip before the voice starts
const RELEASE = 0.6; // s, swell back after it stops

// Voice spans from timings.json (phrase level, merged when the gap is short).
const VOICE_SPANS = (() => {
  const spans: [number, number][] = [];
  for (const s of TIMINGS.scenes)
    for (const p of s.phrases) {
      const last = spans[spans.length - 1];
      if (last && p.voiceStart - last[1] < ATTACK + RELEASE) last[1] = p.voiceEnd;
      else spans.push([p.voiceStart, p.voiceEnd]);
    }
  return spans;
})();

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE} as const;

/** 0 = no voice, 1 = voice: smooth envelope used to duck the music. */
export const duckAmount = (t: number) =>
  VOICE_SPANS.reduce((m, [a, b]) => Math.max(m, Math.min(interpolate(t, [a - ATTACK, a], [0, 1], clamp), interpolate(t, [b, b + RELEASE], [1, 0], clamp))), 0);

export const musicVolume = (frame: number, offsetSeconds = 0) => {
  const t = frame / FPS + offsetSeconds;
  const total = TIMINGS.totalSeconds;
  const fade = Math.min(interpolate(t, [0, 1], [0, 1], clamp), interpolate(t, [total - 1.5, total], [1, 0], clamp));
  return fade * (MUSIC_BED + (MUSIC_DUCKED - MUSIC_BED) * duckAmount(t));
};

/** Voice-over + ducked music. `offsetFrames` lets a single scene play its slice of the master audio. */
export const AudioTracks: React.FC<{hasVoice: boolean; hasMusic: boolean; offsetFrames?: number}> = ({hasVoice, hasMusic, offsetFrames = 0}) => (
  <>
    {hasVoice ? <Audio src={staticFile('voiceover.mp3')} trimBefore={offsetFrames || undefined} volume={1} /> : null}
    {hasMusic ? (
      <Audio src={staticFile('music.mp3')} trimBefore={offsetFrames || undefined} volume={(f) => musicVolume(f, offsetFrames / FPS)} />
    ) : null}
  </>
);

const exists = (file: string) =>
  fetch(staticFile(file), {method: 'HEAD'})
    .then((r) => r.ok)
    .catch(() => false);

/** Audio slots are optional: render silently (but on the same timings) until the files exist. */
export const detectAudio = async () => {
  const [hasVoice, hasMusic] = await Promise.all([exists('voiceover.mp3'), exists('music.mp3')]);
  return {hasVoice, hasMusic};
};
