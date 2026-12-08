// Every piece of text, colour and timing in the reel lives in this file.
// A new "One Tip" episode only needs a new EPISODE object (scenes + end card).
//
// Headline markup: wrap words in *asterisks* to set them in the highlight
// colour, e.g. 'Most brands *waste them.*'. Each headline has at most 2 lines.

// --------------------------------------------------------------------------
// Video
// --------------------------------------------------------------------------
export const VIDEO = {width: 1080, height: 1920, fps: 30} as const;

// --------------------------------------------------------------------------
// Brand
// --------------------------------------------------------------------------
export const COLORS = {
  charcoal: '#0F0F0F',
  cardFill: '#1A1A1A',
  screen: '#121212',
  cream: '#FEF9EF',
  red: '#E23B24',
  peach: '#FFD7C9',
  grey: '#E7E4DF',
} as const;

export const FONT = {
  family: 'Montserrat',
  headline: 800, // ExtraBold
  label: 600, // SemiBold
  labelTracking: '0.15em',
} as const;

export const BRAND = {
  name: 'Hot Pepper Media',
  instagram: '@hotpepper.media',
  email: 'hotpeppermedia@outlook.com',
  footer: 'hot pepper media · @hotpepper.media',
  logo: 'logo-reversed.png', // in public/, built by scripts/prepare-assets.py
  logoAspect: 753 / 521,
} as const;

// --------------------------------------------------------------------------
// Layout (px, in the 1080x1920 frame)
// --------------------------------------------------------------------------
export const LAYOUT = {
  safe: {x0: 90, x1: 990, y0: 220, y1: 1500},
  grid: 40,
  topBar: {y: 224, height: 92, pillHeight: 56, pillFont: 22},
  card: {x: 90, y: 340, w: 900, h: 760, radius: 32, labelFont: 22, padding: 44},
  divider: {y: 1124, width: 210},
  headline: {y: 1160, maxSize: 76, minSize: 58, lineHeight: 1.1},
  footer: {y: 1438, size: 26, opacity: 0.6},
  phone: {w: 340, h: 690, radius: 52, bezel: 12},
} as const;

export const BACKGROUND = {
  gridOpacity: 0.04,
  glowOpacity: 0.18,
  glowRadius: 640,
  glowCenter: {x: 540, y: 720},
  lineOpacity: 0.16, // warm-grey borders and rules (12–20%)
} as const;

// --------------------------------------------------------------------------
// Motion
// --------------------------------------------------------------------------
export const MOTION = {
  wordStaggerMs: 40,
  wordRise: 8,
  wordDuration: 14, // frames per word fade/rise
  headlineDelay: 4, // frames after a scene starts before its first word
  headlineExit: 7, // frames the outgoing headline takes to leave
  heroOut: 8, // frames for outgoing hero content (ends 2 frames after the cut)
  heroIn: 10, // frames for incoming hero content (starts 1 frame before the cut)
  cardFrom: 0.96, // first card entrance scale
  cardPulse: 0.98, // card scale when the hero type changes
  cardSpring: {damping: 15, stiffness: 120, mass: 0.9},
  popSpring: {damping: 11, stiffness: 160, mass: 0.7},
  stamp: {rotate: -8, from: 1.3, spring: {damping: 8, stiffness: 210, mass: 0.75}},
  chartDraw: 42, // frames for a curve to draw left to right
  badgeAt: 30, // frames into the scene where the peach check badge pops on
  screenMorph: 16, // frames for one phone screen to morph (circle reveal) into the next
  endCardBgShift: 18, // frames for charcoal -> red
} as const;

// --------------------------------------------------------------------------
// Audio
// --------------------------------------------------------------------------
export const AUDIO = {
  music: {
    file: 'music.mp3', // copied from ../assets/music.mp3 if present; silent if missing
    volume: 0.55,
    fadeOutSec: 0.5,
    bpm: null as number | null, // set e.g. 120 to snap scene cuts to the beat
  },
  sfx: {
    whoosh: {file: 'sfx/whoosh.wav', volume: 0.28},
    thud: {file: 'sfx/thud.wav', volume: 0.75},
    pop: {file: 'sfx/pop.wav', volume: 0.22},
  },
} as const;

export type SfxName = keyof typeof AUDIO.sfx;

// --------------------------------------------------------------------------
// Chart data (illustrative retention, % of viewers still watching)
// --------------------------------------------------------------------------
export type Curve = Array<[number, number]>; // [seconds, percent]

export const CHART = {
  xMax: 15,
  xTicks: [0, 2, 5, 10, 15],
  yTicks: [0, 50, 100],
  hookZone: 2, // seconds highlighted as the hook window
  hookZoneLabel: '0–2s',
  weak: [[0, 100], [1, 97], [2, 91], [2.7, 52], [3.6, 37], [5, 30], [7.5, 25], [10, 22], [15, 19]] as Curve,
  strong: [[0, 100], [1, 99], [2, 97], [3, 93], [5, 88], [7.5, 84], [10, 81], [15, 77]] as Curve,
  weakLabel: 'WEAK OPEN',
  strongLabel: 'HOOK FIRST',
} as const;

// --------------------------------------------------------------------------
// Scene types
// --------------------------------------------------------------------------
export type PhoneScreen =
  | {type: 'feed'}
  | {type: 'logoIntro'; logoText: string; stamp: string; stampAt: number}
  | {type: 'hook'; lines: string[]; badge: boolean}
  | {type: 'action'; badge: boolean; timecode: string; caption?: string; bubble?: string};

export type Hero =
  | {kind: 'timer'; big: string; small: string; drainFrom: number; drainSeconds: number}
  | {kind: 'phone'; screen: PhoneScreen; shiftX?: number}
  | {kind: 'chart'; mode: 'drop' | 'compare'}
  | {kind: 'checklist'; items: string[]};

export type SceneSfx = {at: number; sound: SfxName};

export type Scene = {
  id: string;
  durationInFrames: number;
  label?: string; // small peach label in the card's top-left corner
  hero: Hero;
  headline: [string, string] | [string];
  sfx?: SceneSfx[];
};

export type EndCard = {
  durationInFrames: number;
  headline: [string, string];
  cta: string;
  highlightColor: string; // headline highlight on the red ground
  stemOpacity: number;
  sfx?: SceneSfx[];
};

export type Episode = {
  id: string;
  tag: string; // pill in the top bar
  title: string;
  scenes: Scene[];
  endCard: EndCard;
};

// --------------------------------------------------------------------------
// Episode 01
// --------------------------------------------------------------------------
const FIX_STEPS = ['Start mid-action', 'Hook on screen', 'Promise a payoff'];
const CAPTION = '3 mistakes killing your reels';

export const EPISODE: Episode = {
  id: 'one-tip-01',
  tag: 'ONE TIP · #01',
  title: 'Your first 2 seconds are everything.',
  scenes: [
    {
      id: '01-two-seconds',
      durationInFrames: 120,
      label: 'REEL TIP · 01',
      hero: {kind: 'timer', big: '2', small: 's', drainFrom: 10, drainSeconds: 2},
      headline: ['You get 2 seconds.', '*Most brands waste them.*'],
      sfx: [{at: 0, sound: 'whoosh'}],
    },
    {
      id: '02-scroll',
      durationInFrames: 105,
      label: 'THE FEED',
      hero: {kind: 'phone', screen: {type: 'feed'}},
      headline: ["That's how fast", '*people scroll past.*'],
      sfx: [{at: 0, sound: 'whoosh'}],
    },
    {
      id: '03-retention',
      durationInFrames: 120,
      label: 'VIEWER RETENTION · ILLUSTRATIVE',
      hero: {kind: 'chart', mode: 'drop'},
      headline: ['Lose them early,', '*lose them for good.*'],
      sfx: [{at: 0, sound: 'whoosh'}],
    },
    {
      id: '04-logo-intro',
      durationInFrames: 120,
      label: 'THE OLD WAY',
      hero: {kind: 'phone', screen: {type: 'logoIntro', logoText: 'YOUR LOGO', stamp: 'SKIPPED', stampAt: 54}},
      headline: ['Logo intros?', '*Instant skip.*'],
      sfx: [{at: 0, sound: 'whoosh'}, {at: 54, sound: 'thud'}],
    },
    {
      id: '05-hook-first',
      durationInFrames: 120,
      label: 'THE NEW WAY',
      hero: {kind: 'phone', screen: {type: 'hook', lines: ['STOP', 'LOSING', 'VIEWERS.'], badge: true}},
      headline: ['Open with the hook.', '*Not the brand.*'],
      sfx: [{at: 0, sound: 'whoosh'}, {at: 30, sound: 'pop'}],
    },
    {
      id: '06-fix-1',
      durationInFrames: 105,
      label: 'FIX 1',
      hero: {kind: 'phone', screen: {type: 'action', badge: true, timecode: '0:00'}},
      headline: ['Fix 1:', '*Start mid-action.*'],
      sfx: [{at: 0, sound: 'whoosh'}],
    },
    {
      id: '07-fix-2',
      durationInFrames: 105,
      label: 'FIX 2',
      hero: {kind: 'phone', screen: {type: 'action', badge: true, timecode: '0:00', caption: CAPTION}},
      headline: ['Fix 2:', '*Put the hook on screen.*'],
      sfx: [{at: 8, sound: 'whoosh'}],
    },
    {
      id: '08-fix-3',
      durationInFrames: 120,
      label: 'FIX 3',
      hero: {
        kind: 'phone',
        shiftX: -140,
        screen: {type: 'action', badge: true, timecode: '0:00', caption: CAPTION, bubble: "Here's why your reels flop…"},
      },
      headline: ['Fix 3:', '*Promise a payoff.*'],
      sfx: [{at: 6, sound: 'whoosh'}],
    },
    {
      id: '09-better-curve',
      durationInFrames: 120,
      label: 'VIEWER RETENTION · ILLUSTRATIVE',
      hero: {kind: 'chart', mode: 'compare'},
      headline: ['Same content.', '*Better first 2 seconds.*'],
      sfx: [{at: 0, sound: 'whoosh'}],
    },
    {
      id: '10-recap',
      durationInFrames: 135,
      label: 'RECAP',
      hero: {kind: 'checklist', items: FIX_STEPS},
      headline: ['Hook first.', '*Logo last.*'],
      sfx: [{at: 0, sound: 'whoosh'}, {at: 14, sound: 'pop'}, {at: 36, sound: 'pop'}, {at: 58, sound: 'pop'}],
    },
  ],
  endCard: {
    durationInFrames: 150,
    headline: ['Marketing', '*with a kick.*'],
    cta: "DM us 'KICK'",
    highlightColor: COLORS.charcoal,
    stemOpacity: 0.15,
    sfx: [{at: 0, sound: 'whoosh'}, {at: 44, sound: 'pop'}],
  },
};

// Check-tick timing for the recap card (frames after the scene starts).
export const CHECKLIST = {firstTick: 14, tickGap: 22} as const;

// End-card beats (frames after the end card starts).
export const END_CARD_TIMING = {logo: 10, headline: 24, cta: 44, handle: 56, email: 64, stem: 4} as const;
