import tl from '../data/timeline.json';
import captionsJson from '../data/captions.json';
import computed from '../data/computed.json';
import media from '../data/media.json';
import sceneTimes from '../data/scene-times.json';

export const FPS = tl.fps;
// hard cap 39.5s
export const TOTAL_FRAMES = Math.round(Math.min(tl.duration, 39.5) * FPS);
export const f = (sec: number) => Math.round(sec * FPS);

/* Scene boundaries come from data/scene-times.json: the plan at first, then the real voice placement
   written by scripts/make_vo.py. Sound cues keep their offset from their scene's start. */
const ST = sceneTimes.scenes as Record<string, {start: number; end: number; endcard?: number}>;
export const SCENES = tl.scenes.map((s) => {
  const t = ST[s.id];
  return {...s, start: t.start, end: t.end, endcard: t.endcard, sfx: s.sfx.map((x) => ({...x, t: x.t - s.start + t.start}))};
});
export type Scene = (typeof SCENES)[number];
export const sceneById = (id: string) => SCENES.find((s) => s.id === id)!;
export type Caption = {scene: string; text: string; start: number; end: number};
export const CAPTIONS: Caption[] = captionsJson;
export const MEDIA = media as {vo: boolean; art: string};
export const DATA = computed;

const chunk = (scene: string, i: number) => CAPTIONS.filter((c) => c.scene === scene)[i];

export const COLORS = {
  navy: '#0f1b2d', ink: '#0a1220', teal: '#2f6f73', ochre: '#c8913a', gold: '#e2b54f', goldHi: '#ffe39a',
  cream: '#f6ebd3', rust: '#b5523b',
};

/* Counter keyframes. Each move starts on a caption chunk (so it follows the voice once the VO is synced),
   eases from `from` to `to` over `dur` seconds, and can fire sounds on landing. Values come from compute.py. */
const C = DATA.counter;
export type Move = {at: number; dur: number; from: number; to: number; prefix: string; suffix: string; year: string; land?: {id: string; dt: number; vol: number}[]};
const mv = (scene: string, ci: number, delay: number, dur: number, from: number, to: number, prefix: string, suffix: string, year: string, land?: Move['land']): Move =>
  ({at: chunk(scene, ci).start + delay, dur, from, to, prefix, suffix, year, land});

export const MOVES: Move[] = [
  mv('s1', 0, 0.3, 1.1, 0, C.s1.to, '', '', '1971', [{id: 'coin-clink', dt: 0, vol: 0.45}]),
  mv('s3', 1, 0.15, 1.1, C.s3.from_, C.s3.to, '', '+', '1980', [{id: 'cha-ching', dt: -0.45, vol: 0.8}]),
  mv('s4', 2, 0.0, 1.6, C.s4.from_, C.s4.to, '~', '', '2000'),
  mv('s5', 1, 0.1, 1.0, C.s5a.from_, C.s5a.to, '', '+', '2010', [{id: 'cha-ching', dt: -0.45, vol: 0.55}]),
  mv('s5', 2, 0.1, 1.0, C.s5b.from_, C.s5b.to, '', '+', '2020', [{id: 'cha-ching', dt: -0.45, vol: 0.6}]),
  mv('s6', 1, 0.1, 1.5, C.s6.from_, C.s6.to, '', '+', '2025', [
    {id: 'cha-ching', dt: -0.9, vol: 0.5}, {id: 'cha-ching', dt: -0.55, vol: 0.6}, {id: 'cha-ching', dt: -0.2, vol: 0.75}, {id: 'coin-cascade', dt: 0, vol: 0.5}]),
  mv('s7', 1, 0.2, 1.4, C.s7.from_, C.s7.to, '~', '', '2026'),
];

/* Year label above the counter switches when the voice names the year. */
export const YEARS = [
  {t: 0, year: '1971'}, {t: chunk('s3', 0).start, year: '1980'}, {t: chunk('s4', 1).start, year: '2000'},
  {t: chunk('s5', 1).start, year: '2010'}, {t: chunk('s5', 2).start, year: '2020'}, {t: chunk('s6', 0).start, year: '2025'},
  {t: chunk('s7', 0).start, year: '2026'},
];

/* Stamped tags: scene 2's facts and scene 7's multiple. */
export const TAGS = [
  {scene: 's2', at: chunk('s2', 0).start + 0.1, text: '1971'},
  {scene: 's2', at: chunk('s2', 0).start + 1.0, text: '$37/oz'},
  {scene: 's2', at: chunk('s2', 1).start + 0.9, text: '~27 oz'},
  {scene: 's7', at: chunk('s7', 2).start + 0.1, text: C.s7.multiple},
];

/* Camera per scene on the still: scale and translate (% of frame) from -> to. */
export const CAMERA: Record<string, {s: [number, number]; x: [number, number]; y: [number, number]}> = {
  s1: {s: [1.18, 1.06], x: [0, 0], y: [-1, 1]},
  s2: {s: [1.06, 1.16], x: [-2, 1.5], y: [0, -1]},
  s3: {s: [1.08, 1.2], x: [0, 0], y: [2, -1]},
  s4: {s: [1.14, 1.06], x: [2.5, -2], y: [0, 0]},
  s5: {s: [1.06, 1.16], x: [-2, 2], y: [1, -1]},
  s6: {s: [1.2, 1.08], x: [0, 0], y: [-2, 1]},
  s7: {s: [1.06, 1.14], x: [1.5, -1], y: [0, 0]},
  s8: {s: [1.08, 1.2], x: [0, 0], y: [0, 1]},
};
export const PARTICLES: Record<string, 'dust' | 'rain' | 'glints' | 'paper' | null> = {
  s1: 'dust', s2: 'dust', s3: 'glints', s4: 'rain', s5: 'paper', s6: 'glints', s7: 'dust', s8: 'dust',
};
