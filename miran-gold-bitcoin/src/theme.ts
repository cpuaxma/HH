// Colours, sizes and the whole timeline (in seconds). Everything else derives from these.

export const VIDEO = {width: 1080, height: 1920, fps: 60, seconds: 35};
export const DURATION = Math.round(VIDEO.seconds * VIDEO.fps);

export const C = {
  cyan: '#00F0FF',
  magenta: '#FF2BD6',
  gold: '#FFC83D',
  violet: '#7A3CFF',
  red: '#FF2E4D',
  night: '#03040C',
  navy: '#070B1F',
  navy2: '#0C1235',
  white: '#F4FBFF',
};

export const FONT_AR = '"Cairo", sans-serif';
export const FONT_EN = '"Orbitron", sans-serif';

/** Scene windows [start, end] in seconds. A scene is drawn a little past its end while the next one transitions in. */
export const SCENES = {
  hook: [0, 9.2],
  goldRare: [9.2, 13.0],
  btcRare: [13.0, 19.6],
  difference: [19.6, 24.7],
  timeTest: [24.7, 29.8],
  cta: [29.8, 35.0],
} as const;

export type SceneKey = keyof typeof SCENES;

/** Voiceover lines: file in public/vo and the time (s) the file starts. Each file has ~0.18 s of lead-in. */
export const VO = [
  {file: 'vo/line-1.wav', at: 0.75},
  {file: 'vo/line-2.wav', at: 9.35},
  {file: 'vo/line-3.wav', at: 13.25},
  {file: 'vo/line-4.wav', at: 19.8},
  {file: 'vo/line-5.wav', at: 24.9},
  {file: 'vo/line-6.wav', at: 30.4},
];

/** Word-level beats (absolute seconds), taken from the TTS word timings. Visual and sound hits key off these. */
export const BEATS = {
  // Scene 1
  slam: 0.62,
  w5000: 0.75 + 1.07,
  wBitcoin1: 0.75 + 2.97,
  w17: 0.75 + 4.05,
  wWhy: 0.75 + 6.3,
  wDigitalGold: 0.75 + 7.42,
  // Scene 2
  wRare: 9.35 + 0.67,
  wPrint: 9.35 + 2.1,
  error: 9.35 + 2.62,
  // Scene 3
  countStart: 13.45,
  w21m: 13.25 + 3.74,
  lock: 13.25 + 5.4,
  // Scene 4
  wTouch: 19.8 + 0.66,
  wBitcoin4: 19.8 + 2.45,
  wPhone: 19.8 + 3.91,
  // Scene 5
  wBitcoin5: 24.9 + 2.67,
  wProve: 24.9 + 3.79,
  // Scene 6
  wStronger: 30.4 + 1.11,
  merge: 31.85,
  wComments: 30.4 + 2.26,
};

/** Transition INTO each scene after the first, at the scene boundary: glitch cuts and light-streak wipes, never fades. */
export const TRANSITIONS: {at: number; kind: 'glitch' | 'streak'}[] = [
  {at: SCENES.goldRare[0], kind: 'glitch'},
  {at: SCENES.btcRare[0], kind: 'streak'},
  {at: SCENES.difference[0], kind: 'glitch'},
  {at: SCENES.timeTest[0], kind: 'streak'},
  {at: SCENES.cta[0], kind: 'glitch'},
];
