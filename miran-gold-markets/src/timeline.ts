/**
 * Typed access to src/timeline.json — the ONE file that holds every timing in the video
 * (scene ranges, animation beats, captions, transitions and SFX cues).
 * Edit the JSON, not this file. scripts/make_sfx.py reads the same JSON, so audio follows.
 */
import raw from './timeline.json';

export type SceneId = 'hook' | 'grid' | 'fomc' | 'cpi' | 'nfp' | 'crypto' | 'caution' | 'cta';
export type TransitionKind = 'none' | 'continuous' | 'zoom' | 'collapse';
export type PillLabel = 'Interest Rates' | 'FOMC' | 'Inflation' | 'CPI' | 'NFP' | 'Crypto';

export interface Caption {
  from: number;
  to: number;
  text: string;
  pill?: PillLabel;
}

interface RawScene {
  id: SceneId;
  start: number;
  end: number;
  transitionIn: TransitionKind;
  beats: Record<string, number>;
  captions: Caption[];
}

export interface SceneTiming extends RawScene {
  /** Global first frame. */
  from: number;
  /** Length in frames. */
  durationInFrames: number;
  /** Beats converted to LOCAL frames. */
  beatFrames: Record<string, number>;
  /** How the NEXT scene enters (so this scene knows how to leave). */
  transitionOut: TransitionKind;
}

export const FPS: number = raw.fps;
export const WIDTH: number = raw.width;
export const HEIGHT: number = raw.height;
export const sec = (s: number) => Math.round(s * FPS);

export const TRANSITION = {
  outFrames: sec(raw.transition.out),
  inFrames: sec(raw.transition.in),
};

const scenesRaw = raw.scenes as unknown as RawScene[];

export const SCENES: SceneTiming[] = scenesRaw.map((s, i) => ({
  ...s,
  from: sec(s.start),
  durationInFrames: sec(s.end) - sec(s.start),
  beatFrames: Object.fromEntries(Object.entries(s.beats).map(([k, v]) => [k, sec(v)])),
  transitionOut: (scenesRaw[i + 1]?.transitionIn ?? 'none') as TransitionKind,
}));

export const DURATION_IN_FRAMES = sec(scenesRaw[scenesRaw.length - 1].end);

export const scene = (id: SceneId): SceneTiming => {
  const s = SCENES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scene ${id}`);
  return s;
};

/** Beat of a scene, in local frames. */
export const beat = (id: SceneId, name: string): number => {
  const f = scene(id).beatFrames[name];
  if (f === undefined) throw new Error(`Unknown beat ${id}.${name}`);
  return f;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Progress of the zoom-through for a scene at a local frame:
 * `out` 0→1 over the last TRANSITION.outFrames (flying INTO the hero),
 * `in` 1→0 over the first TRANSITION.inFrames (emerging from the hero).
 */
export const sceneTransition = (id: SceneId, localFrame: number) => {
  const s = scene(id);
  const out =
    s.transitionOut === 'zoom' || s.transitionOut === 'collapse'
      ? clamp01((localFrame - (s.durationInFrames - TRANSITION.outFrames)) / TRANSITION.outFrames)
      : 0;
  const inn =
    s.transitionIn === 'zoom' || s.transitionIn === 'collapse'
      ? clamp01(1 - localFrame / TRANSITION.inFrames)
      : 0;
  return {out, in: inn, outKind: s.transitionOut, inKind: s.transitionIn};
};

/** Global post FX driven by the transitions: white flash and radial zoom-blur amount. */
export const transitionFx = (globalFrame: number) => {
  let flash = 0;
  let blur = 0;
  let gold = 0;
  for (const s of SCENES) {
    if (s.transitionIn !== 'zoom' && s.transitionIn !== 'collapse') continue;
    const d = globalFrame - s.from; // frames relative to the cut (cut = first frame of new scene)
    if (d >= -TRANSITION.outFrames && d < TRANSITION.inFrames) {
      // flash: rises over the last 45% of the out phase, holds through the cut, falls over the in phase
      const up = clamp01((d + TRANSITION.outFrames * 0.45) / (TRANSITION.outFrames * 0.45));
      const down = clamp01(1 - (d - 1) / (TRANSITION.inFrames - 1));
      const f = d < 0 ? up * up : Math.pow(down, 2.2);
      flash = Math.max(flash, s.transitionIn === 'collapse' ? f * 0.85 : f);
      if (s.transitionIn === 'collapse') gold = Math.max(gold, f);
      // blur: bell around the cut
      const x = d < 0 ? (d + TRANSITION.outFrames) / TRANSITION.outFrames : 1 - d / TRANSITION.inFrames;
      blur = Math.max(blur, Math.sin(clamp01(x) * Math.PI * 0.5) ** 2);
    }
  }
  return {flash, blur, gold};
};

/** All captions with GLOBAL frame ranges. */
export const CAPTIONS = SCENES.flatMap((s) =>
  s.captions.map((c) => ({...c, fromFrame: s.from + sec(c.from), toFrame: s.from + sec(c.to), scene: s.id})),
);
