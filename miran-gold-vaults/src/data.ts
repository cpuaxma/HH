import timingsJson from '../timings.json';
import factsJson from '../facts.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export type Word = {text: string; kind: 'word' | 'number' | 'latin'; punct: string; fact?: string; br?: boolean; start: number; end: number};
export type Phrase = {id: string; text: string; start: number; end: number; voiceStart: number; voiceEnd: number; words: Word[]};
export type Card = {fact: string; start: number; end: number};
export type SceneId = 'hook' | 'newyork' | 'london' | 'fortknox' | 'cta';
export type SceneTiming = {
  id: SceneId;
  label: string;
  title?: string;
  fact?: string;
  start: number;
  end: number;
  from: number;
  durationInFrames: number;
  voiceStart: number;
  voiceEnd: number;
  transitionOutStart: number;
  phrases: Phrase[];
  cards: Card[];
};
export type Timings = {
  rules: {transitionSeconds: number; holdAfterVoiceSeconds: number; minPhraseSeconds: number; minCardSeconds: number; maxTotalSeconds: number};
  totalSeconds: number;
  totalFrames: number;
  scenes: SceneTiming[];
};

export const TIMINGS = timingsJson as unknown as Timings;
export const TRANSITION_FRAMES = Math.round(TIMINGS.rules.transitionSeconds * FPS);

export const getScene = (id: SceneId): SceneTiming => {
  const s = TIMINGS.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`timings.json has no scene ${id}`);
  return s;
};

type FactNumber = {value: number; display: string; unit_ar?: string; label_ar?: string; onScreen?: boolean};
type FactGroup = {source: {name: string; short: string; url: string; asOf: string | null}; numbers: Record<string, FactNumber>};
const FACTS = factsJson as unknown as {facts: Record<string, FactGroup>};

/** Every number on screen comes through here, from facts.json only. */
export const fact = (key: string): FactNumber => {
  const [g, n] = key.split('.');
  const v = FACTS.facts[g]?.numbers?.[n];
  if (!v) throw new Error(`facts.json has no number ${key}`);
  if (v.onScreen === false) throw new Error(`${key} is not allowed on screen`);
  return v;
};
export const factSource = (group: string) => {
  const g = FACTS.facts[group];
  if (!g) throw new Error(`facts.json has no group ${group}`);
  return g.source;
};

/** Absolute start time of the first spoken word that begins with `prefix` (drives visual beats). */
export const wordStart = (scene: SceneTiming, prefix: string) => {
  const w = scene.phrases.flatMap((p) => p.words).find((x) => x.text.startsWith(prefix));
  if (!w) throw new Error(`no word "${prefix}" in scene ${scene.id}`);
  return w.start;
};

/** Absolute seconds -> frame inside a scene. */
export const localFrame = (scene: SceneTiming, t: number) => (t - scene.start) * FPS;
