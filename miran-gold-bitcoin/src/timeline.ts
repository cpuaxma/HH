// Scene timing is driven by the voiceover (src/vo.json, written by scripts/make-voiceover.py):
// each page turn starts right after the previous line ends, and the next line starts as the
// turn finishes. Words are looked up by text so text pops and actions land on the spoken word.
import vo from './vo.json';
import {DURATION, FPS} from './theme';

export type ClipKey = 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8';
type Word = {w: string; t: number; d: number};
type Clip = {text: string; length: number; words: Word[]};
const clips = (vo as unknown as {clips: Record<ClipKey, Clip>}).clips;

export const TURN = 15; // page-turn length in frames
export const CLOSE = 22; // frames for the book to close in scene 8
const VO_AFTER_TURN = 9; // the next line starts this many frames into the turn
const GAP_AFTER_LINE = 0.04; // seconds of breath before a turn
const FIRST_LINE = 3; // frame of the first word

export const KEYS: ClipKey[] = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];

export type SceneTime = {key: ClipKey; start: number; end: number; vo: number; voEnd: number};

export const SCENES: SceneTime[] = (() => {
  const out: SceneTime[] = [];
  let start = 0;
  let voAt = FIRST_LINE;
  KEYS.forEach((key, i) => {
    const voEnd = voAt + Math.ceil(clips[key].length * FPS);
    out.push({key, start, end: 0, vo: voAt, voEnd});
    if (i < KEYS.length - 2) {
      const next = Math.ceil(voEnd + GAP_AFTER_LINE * FPS);
      out[i].end = next + TURN; // the outgoing page stays until the turn is over
      start = next;
      voAt = next + VO_AFTER_TURN;
    } else if (i === KEYS.length - 2) {
      // the book starts closing over the last words of scene 7; the end line starts as it shuts
      start = voEnd - (CLOSE - 10);
      out[i].end = start + CLOSE + 2;
      voAt = start + CLOSE;
    }
  });
  out[out.length - 1].end = DURATION;
  return out;
})();

export const sceneOf = (key: ClipKey) => SCENES[KEYS.indexOf(key)];
export const clipOf = (key: ClipKey) => clips[key];

/**
 * Frame (local to the scene) at which a word of the scene's line starts.
 * `match` is a substring of the word; `nth` picks a later occurrence.
 */
export const wordAt = (key: ClipKey, match: string, nth = 0): number => {
  const sc = sceneOf(key);
  const hits = clips[key].words.filter((w) => w.w.includes(match));
  const w = hits[Math.min(nth, hits.length - 1)];
  if (!w) throw new Error(`word "${match}" not in ${key}`);
  return sc.vo - sc.start + Math.round(Math.max(0, w.t) * FPS);
};

/** Local frame at which the scene's line ends. */
export const lineEnd = (key: ClipKey) => sceneOf(key).voEnd - sceneOf(key).start;
/** Local length of a scene (until its own page turn begins). */
export const sceneLen = (key: ClipKey) => {
  const i = KEYS.indexOf(key);
  return i < KEYS.length - 1 ? SCENES[i + 1].start - SCENES[i].start : DURATION - SCENES[i].start;
};

/** Scene 1: the cover lifts a little, then slams open onto the table at `slam`. */
export const OPEN = {lift: 4, slam: 13};
