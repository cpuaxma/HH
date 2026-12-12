/**
 * THE GOLDEN THREAD: the single source of truth for timing.
 *
 * Everything that moves reads from here: scene windows, story beats, scalar
 * tracks (glows, river fill, tints...), camera keyframes, subtitle and pill
 * timings, and the SFX cue list (exported to JSON for scripts/make_sfx.py).
 * All times are in SECONDS. Change a number, re-run `npm run sfx` so the audio
 * follows, and render.
 */

export type Vec3 = [number, number, number];

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_S = 57;
export const DURATION_FRAMES = DURATION_S * FPS; // 1710

/* ------------------------------------------------------------------ scenes */

export const SCENES = {
  hook: [0, 5],
  reveal: [5, 8],
  rates: [8, 18],
  cpi: [18, 28],
  jobs: [28, 39],
  crypto: [39, 46],
  payoff: [46, 52],
  cta: [52, 57],
} as const;

/* ------------------------------------------------------------------ layout */

/**
 * Screen-aligned ground coordinates for the default isometric view
 * (azimuth 45deg): u = right on screen, v = "up" on screen (away from camera).
 */
export const uv = (u: number, v: number, y = 0): Vec3 => [
  (u - v) * Math.SQRT1_2,
  y,
  -(u + v) * Math.SQRT1_2,
];

export const PLINTH = {size: 7, height: 1.1, radius: 0.42};

export const LAYOUT = {
  hub: [0, 0, 0] as Vec3,
  rates: uv(0, 14),
  cpi: uv(6.5, 0),
  jobs: uv(0, -14),
  crypto: uv(-6.5, 0),
};

/** Azimuth of the hook camera: looks across the hub between two plinths, so the backdrop is clean. */
export const HOOK_AZ = 90;

/** Hook icons, relative to the hub, in the hook camera's screen-aligned (u, y, v). */
export const HOOK_ICONS = {
  bar: {u: -1.45, y: 1.4, v: 0.2},
  btc: {u: 0.05, y: 3.15, v: -0.4},
  usd: {u: 1.48, y: 1.6, v: 0.25},
};

/* ------------------------------------------------------------------- beats */

export const BEATS = {
  // 1 HOOK
  waveImpact: 0.62,
  iconsLock: 2.55,
  whipUp: 2.9, // camera whips up into the isometric view
  // 2 REVEAL
  worldReveal: 5.0,
  skyPulse: 6.2,
  chip1: 6.9,
  // 3 RATES (FOMC)
  gavel1: 9.75,
  gavel2: 10.2,
  percentRise: 10.25,
  splash1: 11.95, // pattern interrupt #1: gold splash transition
  ratesUp: 12.35, // bigger reveal: arrow climbs, $ grows, river drains
  ratesTint: 15.3, // river turns crimson-orange and flows to CPI
  chip2: 16.8,
  // 4 CPI
  whip1: 17.65, // pattern interrupt: whip-pan
  tagsStart: 18.4,
  coinShrink: 19.6,
  macroCoin: 23.55, // pattern interrupt #2: macro zoom into the shrinking coin
  hubRipple: 25.0,
  cpiTint: 26.0, // gold turns emerald and pours to jobs
  chip3: 26.6,
  // 5 JOBS (NFP)
  macroCase: 27.95, // macro zoom into the briefcase
  caseOpen: 28.75,
  workersOut: 28.95,
  cityBuild: 29.6,
  strong: 34.6,
  whip2: 36.25, // pattern interrupt #3: whip-pan to the split moment
  weak: 36.75,
  liftOff: 38.2, // gold lifts toward the crypto plinth
  chip4: 38.3,
  // 6 CRYPTO
  coinForm: 39.55,
  percentShrink: 41.8,
  cheapGold: 42.5,
  multiply: 43.4,
  // 7 PAYOFF
  pullBack: 46.0,
  allLit: 46.35,
  scaleRise: 47.8,
  numbersIn: 48.75,
  tip: 49.75,
  question: 50.2,
  // 8 CTA
  dim: 52.0,
  markForm: 52.9,
  sweep: 54.1,
  meltBack: 56.1, // the mark melts back into the hook composition (seamless loop)
} as const;

/* ------------------------------------------------------------------ tracks */

/** A scalar track: [time, value] keys, smoothstep-eased between keys. */
export type Track = ReadonlyArray<readonly [number, number]>;

export const TRACKS = {
  /** Accent glow of each plinth (edge line, beam, accent light). */
  glowRates: [[0, 0.18], [6, 0.35], [8.2, 1], [16.8, 1], [18.4, 0.3], [46.2, 0.3], [46.6, 1.25], [51.8, 1.25], [53, 0.12], [57, 0.18]],
  glowCpi: [[0, 0.18], [6, 0.35], [17.6, 0.35], [18.5, 1], [27, 1], [28.4, 0.3], [46.5, 0.3], [46.9, 1.25], [51.8, 1.25], [53, 0.12], [57, 0.18]],
  glowJobs: [[0, 0.18], [6, 0.35], [27.6, 0.35], [28.4, 1], [38.2, 1], [39.4, 0.3], [46.8, 0.3], [47.2, 1.25], [51.8, 1.25], [53, 0.12], [57, 0.18]],
  glowCrypto: [[0, 0.18], [6, 0.35], [37.9, 0.35], [39.2, 1], [45.8, 1], [46.2, 0.5], [47.1, 0.5], [47.5, 1.25], [51.8, 1.25], [53, 0.12], [57, 0.18]],

  /** Global brightness of the world (CTA dims it). 1 = normal. */
  world: [[0, 0.82], [4.5, 1], [51.9, 1], [53.2, 0.38], [55.8, 0.4], [57, 0.82]],

  /** River 0 (rates -> CPI): drains and slows when rates rise. */
  r0Fill: [[0, 1], [12.55, 1], [14.3, 0.28], [15.2, 0.3], [16.6, 1], [52, 1], [53.4, 0.6], [56.4, 1]],
  r0Speed: [[0, 1], [12.55, 1], [14.3, 0.15], [15.3, 0.2], [16.4, 1.1], [46.3, 1], [46.8, 2.2], [51.8, 2.2], [53, 0.6], [57, 1]],
  r0Tint: [[0, 0], [15.25, 0], [17.4, 1], [20.5, 1], [22.5, 0]], // tint amount (front sweeps along)
  r0Front: [[0, 0], [15.3, 0], [17.5, 1]],
  r1Tint: [[0, 0], [25.95, 0], [27.8, 1], [31, 1], [33, 0]],
  r1Front: [[0, 0], [26.0, 0], [27.9, 1]],
  r2Tint: [[0, 0], [38.1, 0], [39.6, 1], [42, 1], [44, 0]],
  r2Front: [[0, 0], [38.2, 0], [39.7, 1]],
  riverGlow: [[0, 0.15], [46.3, 0.15], [46.9, 1], [51.8, 1], [53, 0.05], [57, 0.15]],
  riverSpeed: [[0, 1], [46.3, 1], [46.9, 2.4], [51.8, 2.4], [53, 0.7], [57, 1]],

  /** Hub pool level / warmth (jobs: weak report swells the gold). */
  hubSwell: [[0, 0], [25.0, 0], [25.25, 0.5], [25.9, 0]],

  /** Tilt-shift focus band (smaller = stronger miniature effect). */
  focus: [[0, 0.32], [4.4, 0.42], [7.5, 0.5], [9, 0.36], [23.4, 0.36], [24.0, 0.16], [25.2, 0.16], [26.0, 0.38], [27.9, 0.38], [28.6, 0.14], [30.2, 0.2], [33, 0.36], [46, 0.38], [48, 0.5], [52, 0.5], [53.6, 0.36], [57, 0.32]],

  /** Exposure of the final grade. */
  exposure: [[0, 1], [57, 1]],
} satisfies Record<string, Track>;

/* ------------------------------------------------------------------ camera */

export type Ease = 'glide' | 'whip' | 'swift' | 'drift';

export type CamKey = {
  t: number;
  /** Point of interest. */
  target: Vec3;
  /** Orthographic view height in world units (smaller = closer). */
  viewH: number;
  /** Azimuth around the Y axis, degrees (45 = classic isometric). */
  az: number;
  /** Elevation, degrees (35 = isometric). */
  el: number;
  /** Where the target sits on screen: fraction of view height above centre. */
  sy?: number;
  /** Easing used to arrive at this key from the previous one. */
  ease?: Ease;
};

const P = LAYOUT;
const add = (a: Vec3, x: number, y: number, z: number): Vec3 => [a[0] + x, a[1] + y, a[2] + z];
const mid = (a: Vec3, b: Vec3, y: number, k = 0.5): Vec3 => [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k];

/** Hook composition: the first and the last frame share it (seamless loop). */
export const HOOK_CAM: CamKey = {t: 0, target: [0, 2.15, 0], viewH: 10.6, az: HOOK_AZ - 6, el: 8, sy: 0.1};

export const CAMERA: CamKey[] = [
  // 1 HOOK: low, close, already drifting; then a whip up into isometric
  HOOK_CAM,
  {t: 2.9, target: [0, 2.2, 0], viewH: 9.7, az: HOOK_AZ + 6, el: 11, sy: 0.1, ease: 'drift'},
  {t: 4.35, target: [0, 0.7, 0], viewH: 20, az: 45, el: 35, sy: 0.12, ease: 'whip'},
  // 2 REVEAL: rise and pull back over the whole world
  {t: 5.0, target: [0, 0.5, 0], viewH: 22, az: 45, el: 35, sy: 0.1, ease: 'glide'},
  {t: 7.7, target: [0, -0.5, 0], viewH: 47, az: 45, el: 35, sy: 0.13, ease: 'glide'},
  // 3 RATES: glide to the violet plinth
  {t: 9.0, target: add(P.rates, 0, 1.4, 0), viewH: 14, az: 35, el: 30, sy: 0.1, ease: 'glide'},
  {t: 11.8, target: add(P.rates, 0, 2.2, 0), viewH: 12.4, az: 42, el: 32, sy: 0.1, ease: 'drift'},
  {t: 12.3, target: add(P.rates, 0, 4.1, 0), viewH: 8.6, az: 44, el: 30, sy: 0.08, ease: 'swift'},
  {t: 14.3, target: add(P.rates, 2.0, 2.0, 1.0), viewH: 19, az: 47, el: 33, sy: 0.1, ease: 'glide'},
  {t: 16.5, target: mid(P.rates, P.cpi, 0.6, 0.5), viewH: 17, az: 50, el: 34, sy: 0.1, ease: 'glide'},
  {t: 17.6, target: mid(P.rates, P.cpi, 0.9, 0.8), viewH: 16, az: 52, el: 34, sy: 0.1, ease: 'glide'},
  // 4 CPI: whip-pan onto the crimson plinth
  {t: 18.5, target: add(P.cpi, 0, 1.2, 0), viewH: 10.5, az: 20, el: 30, sy: 0.1, ease: 'whip'},
  {t: 21.0, target: add(P.cpi, 0, 1.3, 0), viewH: 9.8, az: 27, el: 31, sy: 0.1, ease: 'drift'},
  {t: 23.5, target: add(P.cpi, 0.2, 1.3, 0.2), viewH: 9.2, az: 31, el: 31, sy: 0.1, ease: 'drift'},
  {t: 24.15, target: add(P.cpi, -1.7, 0.62, 1.7), viewH: 2.7, az: 34, el: 22, sy: 0.03, ease: 'swift'},
  {t: 25.0, target: add(P.cpi, -1.7, 0.6, 1.7), viewH: 2.5, az: 38, el: 22, sy: 0.03, ease: 'drift'},
  {t: 26.2, target: mid(P.cpi, P.hub, 1.0, 0.45), viewH: 20, az: 42, el: 34, sy: 0.1, ease: 'glide'},
  {t: 27.4, target: mid(P.cpi, P.jobs, 0.6, 0.55), viewH: 17, az: 45, el: 34, sy: 0.1, ease: 'glide'},
  // 5 JOBS: macro zoom into the briefcase, then the city grows
  {t: 28.0, target: add(P.jobs, -0.2, 0.7, 0.2), viewH: 8.5, az: 45, el: 30, sy: 0.06, ease: 'swift'},
  {t: 28.65, target: add(P.jobs, 0, 0.45, 0), viewH: 3.1, az: 47, el: 24, sy: 0.02, ease: 'swift'},
  {t: 29.6, target: add(P.jobs, 0, 0.55, 0), viewH: 3.8, az: 49, el: 26, sy: 0.04, ease: 'drift'},
  {t: 31.6, target: add(P.jobs, 0, 1.2, 0), viewH: 9.5, az: 44, el: 29, sy: 0.08, ease: 'glide'},
  {t: 34.5, target: add(P.jobs, -0.4, 1.5, -0.4), viewH: 10.5, az: 38, el: 31, sy: 0.1, ease: 'glide'},
  {t: 36.15, target: add(P.jobs, -0.4, 1.9, -0.4), viewH: 9.8, az: 36, el: 31, sy: 0.1, ease: 'drift'},
  {t: 36.75, target: add(P.jobs, -0.2, 1.5, -0.2), viewH: 10.5, az: 58, el: 30, sy: 0.1, ease: 'whip'},
  {t: 38.2, target: add(P.jobs, -0.2, 1.6, -0.2), viewH: 11.5, az: 55, el: 31, sy: 0.1, ease: 'drift'},
  // 6 CRYPTO: follow the lifted gold to the cyan plinth
  {t: 38.95, target: [3.6, 4.0, 7.0], viewH: 15.5, az: 52, el: 27, sy: 0.08, ease: 'glide'},
  {t: 39.6, target: add(P.crypto, 0, 2.2, 0), viewH: 10.5, az: 48, el: 29, sy: 0.1, ease: 'glide'},
  {t: 42.5, target: add(P.crypto, 0, 2.5, 0), viewH: 8.8, az: 40, el: 30, sy: 0.1, ease: 'drift'},
  {t: 45.6, target: add(P.crypto, 0, 2.5, 0), viewH: 10.2, az: 34, el: 31, sy: 0.1, ease: 'drift'},
  // 7 PAYOFF: pull back, the loop lights up, the scale tips, pull back again
  {t: 47.6, target: [0, -0.5, 0], viewH: 46, az: 45, el: 35, sy: 0.13, ease: 'glide'},
  {t: 49.7, target: [0, 2.7, 0], viewH: 15, az: 45, el: 28, sy: 0.06, ease: 'glide'},
  {t: 51.8, target: [0, -0.6, 0], viewH: 49, az: 45, el: 35, sy: 0.13, ease: 'glide'},
  // 8 CTA: dive to the hub, settle into the hook composition (seamless loop)
  {t: 53.6, target: [0, 2.3, 0], viewH: 12.5, az: 62, el: 16, sy: 0.12, ease: 'glide'},
  {t: 56.0, target: [0, 2.2, 0], viewH: 11.2, az: HOOK_AZ - 12, el: 10, sy: 0.11, ease: 'drift'},
  {...HOOK_CAM, t: DURATION_S, ease: 'drift'},
];

/* --------------------------------------------------------------- subtitles */

/** Each chunk's on-screen window [start, end] in seconds, by scene, in order. */
export const SUBTITLE_TIMES: Record<keyof typeof SCENES, Array<[number, number]>> = {
  hook: [[0.22, 2.55], [2.55, 4.85]],
  reveal: [[5.0, 7.9]],
  rates: [[8.05, 9.5], [9.5, 11.7], [11.7, 13.4], [13.4, 15.6], [15.6, 17.85]],
  cpi: [[18.1, 19.5], [19.5, 22.2], [22.2, 24.0], [24.0, 25.8], [25.8, 27.85]],
  jobs: [[28.05, 29.2], [29.2, 30.95], [30.95, 32.55], [32.55, 34.6], [34.6, 36.5], [36.5, 38.85]],
  crypto: [[39.05, 40.5], [40.5, 42.5], [42.5, 44.3], [44.3, 45.85]],
  payoff: [[46.05, 47.8], [47.8, 49.5], [49.5, 51.85]],
  cta: [[52.25, 53.9], [53.9, 56.25]],
};

/** English term pills under the Arabic line. */
export const PILLS: Array<{label: string; t0: number; t1: number}> = [
  {label: 'Interest Rates', t0: 8.05, t1: 11.7},
  {label: 'FOMC', t0: 11.7, t1: 17.85},
  {label: 'Inflation', t0: 18.1, t1: 22.2},
  {label: 'CPI', t0: 22.2, t1: 27.85},
  {label: 'NFP', t0: 29.2, t1: 38.85},
  {label: 'Crypto', t0: 39.05, t1: 45.85},
];

/** Progress chip (open loop): flips to the next number as each scene teases the next. */
export const CHIPS: Array<{label: string; index: number; t0: number}> = [
  {label: '1/4', index: 1, t0: BEATS.chip1},
  {label: '2/4', index: 2, t0: BEATS.chip2},
  {label: '3/4', index: 3, t0: BEATS.chip3},
  {label: '4/4', index: 4, t0: BEATS.chip4},
];
export const CHIP_END = 46.1;

/* -------------------------------------------------------- 2D transitions */

export const SPLASHES: Array<{t: number; dur: number}> = [{t: BEATS.splash1, dur: 0.62}];

/* --------------------------------------------------------------------- SFX */

export type SfxType =
  | 'whoosh'
  | 'whip'
  | 'sub'
  | 'flow'
  | 'shimmer'
  | 'gavel'
  | 'clink'
  | 'riser'
  | 'pop'
  | 'splash'
  | 'tick'
  | 'hum'
  | 'swell';

export type SfxCue = {t: number; type: SfxType; dur?: number; gain?: number; pan?: number; pitch?: number};

export const SFX: SfxCue[] = [
  // 1 HOOK: the first frame is already loud and moving
  {t: 0.0, type: 'flow', dur: 2.4, gain: 0.9},
  {t: 0.0, type: 'whoosh', dur: 0.75, gain: 0.7, pan: -0.4},
  {t: BEATS.waveImpact, type: 'sub', gain: 1.0},
  {t: BEATS.waveImpact, type: 'splash', gain: 0.9},
  {t: BEATS.waveImpact + 0.02, type: 'clink', gain: 0.55, pan: -0.35, pitch: 0.9},
  {t: BEATS.waveImpact + 0.05, type: 'clink', gain: 0.5, pan: 0.0, pitch: 1.15},
  {t: BEATS.waveImpact + 0.08, type: 'clink', gain: 0.45, pan: 0.35, pitch: 1.3},
  {t: BEATS.waveImpact + 0.1, type: 'shimmer', dur: 1.6, gain: 0.55},
  {t: BEATS.iconsLock, type: 'tick', gain: 0.5},
  {t: BEATS.whipUp + 0.25, type: 'whip', dur: 1.1, gain: 0.85},
  // 2 REVEAL
  {t: 4.9, type: 'riser', dur: 1.4, gain: 0.35},
  {t: 5.15, type: 'whoosh', dur: 2.4, gain: 0.55},
  {t: 5.3, type: 'flow', dur: 2.8, gain: 0.55},
  {t: BEATS.skyPulse, type: 'shimmer', dur: 1.3, gain: 0.35},
  {t: 7.75, type: 'whoosh', dur: 1.3, gain: 0.55, pan: -0.2},
  // 3 RATES
  {t: 8.9, type: 'hum', dur: 3.0, gain: 0.25},
  {t: BEATS.gavel1, type: 'gavel', gain: 0.9},
  {t: BEATS.gavel2, type: 'gavel', gain: 1.0},
  {t: BEATS.percentRise + 0.1, type: 'shimmer', dur: 1.4, gain: 0.45},
  {t: 10.6, type: 'riser', dur: 1.3, gain: 0.45},
  {t: BEATS.splash1, type: 'splash', gain: 0.85},
  {t: BEATS.splash1, type: 'whoosh', dur: 0.6, gain: 0.6},
  {t: BEATS.ratesUp, type: 'sub', gain: 0.9},
  {t: 12.6, type: 'whoosh', dur: 1.6, gain: 0.45},
  {t: 12.9, type: 'flow', dur: 2.2, gain: 0.45, pitch: 0.7},
  {t: BEATS.ratesTint, type: 'swell', dur: 2.0, gain: 0.5},
  {t: 15.4, type: 'flow', dur: 2.2, gain: 0.6},
  {t: 16.3, type: 'riser', dur: 1.35, gain: 0.45},
  // 4 CPI
  {t: BEATS.whip1, type: 'whip', dur: 0.85, gain: 0.9},
  {t: 18.45, type: 'sub', gain: 0.7},
  {t: 18.6, type: 'tick', gain: 0.35},
  {t: 19.3, type: 'tick', gain: 0.35},
  {t: 20.0, type: 'tick', gain: 0.35},
  {t: 20.7, type: 'tick', gain: 0.35},
  {t: 21.4, type: 'tick', gain: 0.35},
  {t: 22.1, type: 'tick', gain: 0.35},
  {t: 22.8, type: 'tick', gain: 0.35},
  {t: 22.7, type: 'riser', dur: 0.9, gain: 0.4},
  {t: BEATS.macroCoin, type: 'whoosh', dur: 0.7, gain: 0.55},
  {t: 24.15, type: 'clink', gain: 0.5, pitch: 0.8},
  {t: 24.3, type: 'shimmer', dur: 1.0, gain: 0.3},
  {t: BEATS.hubRipple, type: 'sub', gain: 0.6},
  {t: 25.05, type: 'whoosh', dur: 1.3, gain: 0.45},
  {t: BEATS.cpiTint, type: 'swell', dur: 1.8, gain: 0.5},
  {t: 26.1, type: 'flow', dur: 2.0, gain: 0.6},
  {t: 26.9, type: 'riser', dur: 1.0, gain: 0.45},
  // 5 JOBS
  {t: BEATS.macroCase, type: 'whoosh', dur: 0.7, gain: 0.65},
  {t: BEATS.caseOpen, type: 'clink', gain: 0.45, pitch: 0.7},
  {t: BEATS.caseOpen + 0.08, type: 'pop', gain: 0.5},
  {t: 29.4, type: 'tick', gain: 0.25},
  {t: 29.9, type: 'tick', gain: 0.25},
  {t: 30.4, type: 'tick', gain: 0.25},
  {t: 31.0, type: 'tick', gain: 0.25},
  {t: 31.4, type: 'whoosh', dur: 2.0, gain: 0.4},
  {t: 32.2, type: 'tick', gain: 0.25},
  {t: 33.4, type: 'riser', dur: 1.2, gain: 0.4},
  {t: BEATS.strong, type: 'sub', gain: 0.75},
  {t: BEATS.strong + 0.1, type: 'shimmer', dur: 1.2, gain: 0.4},
  {t: BEATS.whip2, type: 'whip', dur: 0.6, gain: 0.85},
  {t: BEATS.weak, type: 'sub', gain: 0.6, pitch: 0.8},
  {t: BEATS.weak + 0.1, type: 'swell', dur: 1.4, gain: 0.55},
  {t: BEATS.liftOff, type: 'riser', dur: 1.3, gain: 0.5},
  {t: BEATS.liftOff + 0.1, type: 'flow', dur: 1.6, gain: 0.6, pitch: 1.2},
  {t: 38.4, type: 'whoosh', dur: 1.3, gain: 0.55},
  // 6 CRYPTO
  {t: 39.5, type: 'hum', dur: 3.2, gain: 0.25, pitch: 1.3},
  {t: BEATS.coinForm, type: 'flow', dur: 1.1, gain: 0.55},
  {t: BEATS.coinForm + 0.85, type: 'sub', gain: 0.65},
  {t: BEATS.coinForm + 0.9, type: 'clink', gain: 0.55, pitch: 1.1},
  {t: BEATS.coinForm + 0.95, type: 'shimmer', dur: 1.2, gain: 0.4},
  {t: BEATS.percentShrink, type: 'whoosh', dur: 0.9, gain: 0.35, pitch: 1.4},
  {t: BEATS.cheapGold, type: 'flow', dur: 1.4, gain: 0.6},
  {t: BEATS.multiply, type: 'clink', gain: 0.45, pitch: 1.25, pan: -0.3},
  {t: BEATS.multiply + 0.3, type: 'clink', gain: 0.45, pitch: 1.4, pan: 0.3},
  {t: BEATS.multiply + 0.6, type: 'clink', gain: 0.4, pitch: 1.55, pan: -0.1},
  {t: BEATS.multiply + 0.2, type: 'shimmer', dur: 1.8, gain: 0.5},
  {t: 44.7, type: 'riser', dur: 1.3, gain: 0.45},
  // 7 PAYOFF
  {t: BEATS.pullBack + 0.05, type: 'whoosh', dur: 1.6, gain: 0.6},
  {t: BEATS.allLit, type: 'sub', gain: 0.8},
  {t: BEATS.allLit + 0.1, type: 'swell', dur: 2.2, gain: 0.55},
  {t: 46.6, type: 'flow', dur: 4.8, gain: 0.55},
  {t: BEATS.scaleRise, type: 'whoosh', dur: 1.0, gain: 0.4},
  {t: BEATS.numbersIn, type: 'clink', gain: 0.4, pitch: 0.95},
  {t: BEATS.numbersIn + 0.35, type: 'clink', gain: 0.4, pitch: 1.1},
  {t: BEATS.tip, type: 'gavel', gain: 0.45, pitch: 1.4},
  {t: BEATS.question, type: 'shimmer', dur: 1.8, gain: 0.4},
  {t: 49.75, type: 'whoosh', dur: 2.0, gain: 0.45},
  // 8 CTA
  {t: BEATS.dim, type: 'sub', gain: 0.55, pitch: 0.75},
  {t: 52.1, type: 'flow', dur: 1.6, gain: 0.65},
  {t: 52.2, type: 'whoosh', dur: 1.4, gain: 0.5},
  {t: 52.4, type: 'riser', dur: 0.85, gain: 0.4},
  {t: BEATS.markForm + 0.4, type: 'sub', gain: 0.85},
  {t: BEATS.markForm + 0.45, type: 'shimmer', dur: 2.0, gain: 0.55},
  {t: BEATS.sweep, type: 'shimmer', dur: 1.5, gain: 0.35, pitch: 1.3},
  {t: BEATS.meltBack, type: 'flow', dur: 0.95, gain: 0.55},
  {t: 56.15, type: 'whoosh', dur: 0.85, gain: 0.45, pan: -0.4},
];

/** Ambient room tone gain (constant bed under everything). */
export const ROOM_TONE_GAIN = 0.22;
