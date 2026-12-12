import data from './timeline.json';

export type SceneId = 'hook' | 'fomc' | 'cpi' | 'nfp' | 'crypto' | 'caution' | 'cta';
export type SceneDef = {id: SceneId; start: number; end: number; enter: 'none' | 'whip' | 'fade'};
export type Chunk = {from: number; to: number; text: string};
export type Pill = {from: number; to: number; label: string};
export type Ev = {id: string; t: number; sfx: string; gain: number};

export const FPS: number = data.fps;
export const DURATION: number = data.duration;
export const DURATION_FRAMES = Math.round(DURATION * FPS);
export const TRANSITION: number = data.transition;
export const SCENES = data.scenes as SceneDef[];
export const SUBTITLES = data.subtitles as Chunk[];
export const PILLS = data.pills as Pill[];
export const EVENTS = data.events as Ev[];

/** Time (seconds) of a named event from timeline.json — visuals and sounds share it. */
export const ev = (id: string): number => {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown event ${id}`);
  return e.t;
};
export const scene = (id: SceneId): SceneDef => SCENES.find((s) => s.id === id)!;
