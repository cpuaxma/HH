import timings from '../../timings.json';
import {FPS, WIPE_FRAMES} from './theme';

export type Word = {
  w: string;
  section: string;
  start: number;
  end: number;
  fact?: string;
  fmt?: {divide?: number; round?: number};
  suffix?: string;
  brand?: boolean;
};

export const WORDS = timings.words as Word[];
export const TOTAL_FRAMES = Math.round(timings.total_seconds * FPS);

export type SceneId = 'hook' | 'ny' | 'london' | 'fortknox' | 'cta';

/** Section boundaries in frames. Each scene after the first starts WIPE_FRAMES early so the wipe overlaps. */
export const SCENES = timings.sections.map((s, i) => {
  const start = Math.round(s.start * FPS);
  const end = Math.round(s.end * FPS);
  const from = i === 0 ? 0 : start - WIPE_FRAMES;
  return {id: s.id as SceneId, start, end, from, duration: end - from};
});

export const scene = (id: SceneId) => {
  const s = SCENES.find((x) => x.id === id);
  if (!s) throw new Error(`No scene ${id}`);
  return s;
};

/** Frame (relative to a scene's own start) at which the word linked to `factPath` is spoken. */
export const factCue = (id: SceneId, factPath: string, fallback = 30) => {
  const w = WORDS.find((x) => x.fact === factPath);
  return w ? Math.round(w.start * FPS) - scene(id).from : fallback;
};

/** Frame (scene-relative) at which the first word containing `text` is spoken in a section. */
export const wordCue = (id: SceneId, text: string, fallback = 30) => {
  const w = WORDS.find((x) => x.section === id && x.w.includes(text));
  return w ? Math.round(w.start * FPS) - scene(id).from : fallback;
};

/** Speech spans (seconds) for the music ducking: words merged across short gaps. */
export const SPEECH_SPANS = WORDS.reduce<[number, number][]>((acc, w) => {
  const last = acc[acc.length - 1];
  if (last && w.start - last[1] < 0.45) last[1] = w.end;
  else acc.push([w.start, w.end]);
  return acc;
}, []);
