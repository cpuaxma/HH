import {Easing, interpolate} from 'remotion';
import {CAPTION_STYLE, SCENES, SceneConfig, VIDEO} from './config';

export const FPS = VIDEO.fps;
export const sec = (s: number) => Math.round(s * FPS);

export const TOTAL_FRAMES = (() => {
  const end = Math.max(...SCENES.map((s) => s.end));
  if (end > VIDEO.maxSeconds) {
    throw new Error(`Scenes end at ${end}s, past the ${VIDEO.maxSeconds}s limit in config.ts`);
  }
  return sec(end);
})();

export const scene = (id: string): SceneConfig => {
  const s = SCENES.find((x) => x.id === id);
  if (!s) throw new Error(`No scene "${id}" in config.ts`);
  return s;
};

/** Frame (relative to the scene start) of one of the scene's beats. */
export const beat = (id: string, name: string) => {
  const b = scene(id).beats[name];
  if (b === undefined) throw new Error(`No beat "${name}" in scene "${id}"`);
  return sec(b);
};

/** interpolate() clamped on both sides, with an optional easing. */
export const ramp = (
  frame: number,
  from: number,
  to: number,
  out: [number, number] = [0, 1],
  easing: (t: number) => number = Easing.linear,
) => interpolate(frame, [from, to], out, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

/** Smooth deterministic noise (sum of sines), -1..1. */
export const wobble = (t: number, seed = 0) =>
  (Math.sin(t * 1.7 + seed * 12.9) * 0.5 + Math.sin(t * 3.1 + seed * 7.3) * 0.3 + Math.sin(t * 5.3 + seed * 3.1) * 0.2);

// ---------- captions ----------

export type CaptionToken = {
  prefix: string;
  core: string;
  suffix: string;
  gold: boolean;
  /** Latin letters or digits: rendered in an LTR isolate so it reads correctly inside Arabic. */
  ltr: boolean;
};

/** Splits "مع {Miran Gold}، لن ..." into tokens. A {braced} phrase is one gold token. */
export const parseCaption = (text: string): CaptionToken[] => {
  const re = /(\S*)\{([^}]+)\}(\S*)|(\S+)/g;
  const out: CaptionToken[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[4] !== undefined) {
      out.push({prefix: '', core: m[4], suffix: '', gold: false, ltr: /[A-Za-z0-9]/.test(m[4])});
    } else {
      out.push({prefix: m[1], core: m[2], suffix: m[3], gold: true, ltr: /[A-Za-z0-9]/.test(m[2])});
    }
  }
  return out;
};

export const plainCaption = (text: string) => text.replace(/[{}]/g, '');

/** Time (s) each token lights up. Explicit wordTimes win; otherwise spread by word length. */
export const tokenTimes = (chunk: {start: number; end: number; text: string; wordTimes?: number[]}) => {
  const tokens = parseCaption(chunk.text);
  if (chunk.wordTimes && chunk.wordTimes.length === tokens.length) return chunk.wordTimes;
  const span = (chunk.end - chunk.start) * CAPTION_STYLE.revealShare;
  const weights = tokens.map((t) => 2 + (t.prefix + t.core + t.suffix).length);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map((w) => {
    const t = chunk.start + (acc / total) * span;
    acc += w;
    return t;
  });
};
