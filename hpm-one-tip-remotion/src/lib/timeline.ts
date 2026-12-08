import {AUDIO, Episode, VIDEO} from '../config';

export type TimedScene = {index: number; start: number; end: number; duration: number};

export type Timeline = {
  scenes: TimedScene[];
  endCard: {start: number; end: number; duration: number};
  total: number;
};

// Scene boundaries in frames. With AUDIO.music.bpm set, every cut is snapped
// to the nearest beat (durations change by at most half a beat).
export const buildTimeline = (episode: Episode): Timeline => {
  const bpm = AUDIO.music.bpm;
  const beat = bpm ? (VIDEO.fps * 60) / bpm : null;
  const snap = (f: number) => (beat ? Math.round(Math.round(f / beat) * beat) : f);

  const raw: number[] = [0];
  for (const s of episode.scenes) raw.push(raw[raw.length - 1] + s.durationInFrames);
  raw.push(raw[raw.length - 1] + episode.endCard.durationInFrames);
  const cuts = raw.map((f, i) => (i === 0 ? 0 : snap(f)));

  const scenes = episode.scenes.map((_, index) => ({
    index,
    start: cuts[index],
    end: cuts[index + 1],
    duration: cuts[index + 1] - cuts[index],
  }));
  const ecStart = cuts[episode.scenes.length];
  const total = cuts[cuts.length - 1];
  return {scenes, endCard: {start: ecStart, end: total, duration: total - ecStart}, total};
};

// Index of the scene playing at a frame (clamped to the main scenes).
export const sceneAt = (tl: Timeline, frame: number) => {
  for (const s of tl.scenes) if (frame < s.end) return s.index;
  return tl.scenes.length - 1;
};
