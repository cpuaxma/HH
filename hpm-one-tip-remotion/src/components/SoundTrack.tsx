import React from 'react';
import {Audio, getStaticFiles, interpolate, Sequence, staticFile} from 'remotion';
import {AUDIO, Episode, SceneSfx, VIDEO} from '../config';
import {Timeline} from '../lib/timeline';

const Sfx: React.FC<{at: number; cue: SceneSfx}> = ({at, cue}) => {
  const s = AUDIO.sfx[cue.sound];
  return (
    <Sequence from={at} durationInFrames={VIDEO.fps} layout="none">
      <Audio src={staticFile(s.file)} volume={s.volume} />
    </Sequence>
  );
};

// Music slot (silent if public/music.mp3 is missing) + per-scene SFX cues.
export const SoundTrack: React.FC<{episode: Episode; tl: Timeline}> = ({episode, tl}) => {
  const hasMusic = getStaticFiles().some((f) => f.name === AUDIO.music.file);
  const fade = AUDIO.music.fadeOutSec * VIDEO.fps;
  return (
    <>
      {hasMusic ? (
        <Audio
          src={staticFile(AUDIO.music.file)}
          volume={(f) => interpolate(f, [tl.total - fade, tl.total], [AUDIO.music.volume, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
        />
      ) : null}
      {episode.scenes.flatMap((s, i) => (s.sfx ?? []).map((cue, j) => <Sfx key={`${i}-${j}`} at={tl.scenes[i].start + cue.at} cue={cue} />))}
      {(episode.endCard.sfx ?? []).map((cue, j) => (
        <Sfx key={`end-${j}`} at={tl.endCard.start + cue.at} cue={cue} />
      ))}
    </>
  );
};
