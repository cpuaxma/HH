import data from './timeline.json';

/** Scene timing, written by scripts/make_vo.py from the voice-over. Do not edit by hand. */
export type SceneId = 'hook' | 'formula' | 'example' | 'move' | 'calc' | 'takeaway' | 'end';
type Word = {f: number; w: string};
type SceneTiming = {id: SceneId; from: number; duration: number; voFrom: number; words: Word[]};

export const SCENES = data.scenes as unknown as SceneTiming[];
export const TOTAL_FRAMES: number = data.total;
export const scene = (id: SceneId) => SCENES.find((s) => s.id === id)!;

/**
 * Frame (relative to the scene start) where the voice says the n-th occurrence of `word`.
 * Lets on-screen cues follow the voice-over even after it is regenerated.
 */
export const cue = (id: SceneId, word: string, nth = 1, fallback = 0): number => {
  const hits = scene(id).words.filter((w) => w.w === word);
  return hits[nth - 1]?.f ?? fallback;
};
