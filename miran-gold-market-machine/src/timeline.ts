/**
 * THE TIMELINE. Every timing, camera keyframe, gauge value, machine state and
 * sound cue lives here, in seconds. Tweak numbers here; nothing else hard-codes time.
 */
import {MODULE_ACCENTS, PALETTE} from './design/palette';
import type {EaseName, Key} from './design/motion';
import {Y_ASM, Y_EXP, type AnchorId, type V3} from './machine/layout';

export const FPS = 30;
export const DURATION_S = 57;
export const DURATION_FRAMES = DURATION_S * FPS; // 1710
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Safe area: keep the bottom 15% and the right 12% free for Reels/TikTok UI. */
export const SAFE = {
  left: 56,
  right: Math.round(WIDTH * 0.88), // 950: nothing drawn to the right of this
  top: 96,
  bottom: Math.round(HEIGHT * 0.85), // 1632: nothing drawn below this
};
export const SAFE_CX = (SAFE.left + SAFE.right) / 2;

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

export const SECTIONS = {
  hook: [0, 5],
  machine: [5, 8],
  rates: [8, 18],
  inflation: [18, 28],
  jobs: [28, 39],
  crypto: [39, 46],
  together: [46, 52],
  cta: [52, 57],
} as const;

export type Banner = {n: number; label: string; t0: number; t1: number; accent: string};
/** Section banners. n = 0 draws a star in the badge (finale). The docked badge rolls to the next number in the last 0.8s. */
export const BANNERS: Banner[] = [
  {n: 1, label: 'INTEREST RATES', t0: 8.0, t1: 18.0, accent: MODULE_ACCENTS[0]},
  {n: 2, label: 'INFLATION', t0: 18.35, t1: 28.0, accent: MODULE_ACCENTS[1]},
  {n: 3, label: 'JOBS REPORT', t0: 28.2, t1: 39.0, accent: MODULE_ACCENTS[2]},
  {n: 4, label: 'CRYPTO', t0: 39.2, t1: 46.0, accent: MODULE_ACCENTS[3]},
  {n: 0, label: 'ALL TOGETHER', t0: 46.05, t1: 51.9, accent: PALETTE.gold},
];
export const BANNER_DROP_S = 1.7;
export const BANNER_TEASE_S = 0.85;

/* ------------------------------------------------------------------ */
/* Subtitles (Arabic, RTL) + English term pills                        */
/* ------------------------------------------------------------------ */

export type Chunk = {t0: number; t1: number; text: string; pill?: string};

export const SUBTITLES: Chunk[] = [
  // 1) Hook
  {t0: 0.12, t1: 2.55, text: 'لماذا يتحرك الذهب والعملات الرقمية والدولار'},
  {t0: 2.6, t1: 4.9, text: 'في اللحظة نفسها تقريبًا؟'},
  // 2) The machine
  {t0: 5.1, t1: 6.6, text: 'لأن هناك قرارات وأرقامًا اقتصادية'},
  {t0: 6.65, t1: 7.95, text: 'تحرّك الأسواق كلها.'},
  // 3) Interest rates
  {t0: 8.2, t1: 9.55, text: 'أولًا، أسعار الفائدة.', pill: 'Interest Rates'},
  {t0: 9.6, t1: 10.95, text: 'يجتمع البنك المركزي الأمريكي،', pill: 'FOMC'},
  {t0: 11.0, t1: 12.2, text: 'المعروف بالاحتياطي الفيدرالي،', pill: 'FOMC'},
  {t0: 12.25, t1: 13.6, text: 'ليقرر رفع الفائدة أو خفضها.', pill: 'FOMC'},
  {t0: 13.65, t1: 15.6, text: 'وعندما ترتفع الفائدة، يزداد الإقبال على الدولار،', pill: 'Interest Rates'},
  {t0: 15.65, t1: 17.85, text: 'وغالبًا يتراجع الذهب لأنه لا يمنح عائدًا.', pill: 'Interest Rates'},
  // 4) Inflation
  {t0: 18.4, t1: 19.6, text: 'ثانيًا، التضخم.', pill: 'Inflation'},
  {t0: 19.65, t1: 21.95, text: 'وتقيس أرقام مؤشر أسعار المستهلك ارتفاع الأسعار.', pill: 'CPI'},
  {t0: 22.0, t1: 23.75, text: 'فإذا جاءت أعلى من المتوقع،', pill: 'CPI'},
  {t0: 23.8, t1: 25.6, text: 'يزداد احتمال رفع الفائدة،', pill: 'CPI'},
  {t0: 25.65, t1: 27.85, text: 'فيتحرك الدولار والذهب فورًا.'},
  // 5) Jobs
  {t0: 28.25, t1: 29.4, text: 'ثالثًا، الوظائف.', pill: 'NFP'},
  {t0: 29.45, t1: 30.8, text: 'ويصدر تقرير الوظائف غير الزراعية', pill: 'NFP'},
  {t0: 30.85, t1: 32.0, text: 'في بداية كل شهر تقريبًا،', pill: 'NFP'},
  {t0: 32.05, t1: 33.65, text: 'ويبيّن عدد الوظائف الجديدة في الاقتصاد الأمريكي.', pill: 'NFP'},
  {t0: 33.7, t1: 35.25, text: 'فإذا جاء قويًا، يرتفع الدولار غالبًا.', pill: 'NFP'},
  {t0: 35.3, t1: 37.0, text: 'وإذا جاء ضعيفًا، تزداد توقعات خفض الفائدة،', pill: 'NFP'},
  {t0: 37.05, t1: 38.85, text: 'فيستفيد الذهب.'},
  // 6) Crypto
  {t0: 39.3, t1: 40.6, text: 'رابعًا، العملات الرقمية.', pill: 'Crypto'},
  {t0: 40.65, t1: 42.55, text: 'وغالبًا ما تستفيد من الفائدة المنخفضة،', pill: 'Crypto'},
  {t0: 42.6, t1: 44.25, text: 'لأن المال الرخيص يدفع المستثمرين', pill: 'Crypto'},
  {t0: 44.3, t1: 45.9, text: 'نحو الأصول الأعلى مخاطرة.', pill: 'Crypto'},
  // 7) All together
  {t0: 46.2, t1: 47.65, text: 'لكن هذه العلاقات ليست ثابتة،'},
  {t0: 47.7, t1: 49.15, text: 'فقد تتغير بحسب توقعات السوق،'},
  {t0: 49.2, t1: 50.6, text: 'والمهم هو الفرق بين الرقم الصادر'},
  {t0: 50.65, t1: 51.9, text: 'والرقم المتوقع.'},
  // 8) CTA
  {t0: 52.3, t1: 54.4, text: 'تابع Miran Gold لتفهم ما يحرّك الأسواق'},
  {t0: 54.45, t1: 56.2, text: 'قبل أن تتداول.'},
];

/* ------------------------------------------------------------------ */
/* Callouts and stat chips                                             */
/* ------------------------------------------------------------------ */

export type Callout = {label: string; anchor: AnchorId; t0: number; t1: number; side: 'left' | 'right'; dy?: number; accent: string};

export const CALLOUTS: Callout[] = [
  {label: 'FED', anchor: 'fed', t0: 9.75, t1: 11.9, side: 'left', dy: -150, accent: PALETTE.violet},
  {label: 'RATE DIAL', anchor: 'rateDial', t0: 12.75, t1: 14.9, side: 'right', dy: -170, accent: PALETTE.violet},
  {label: 'PRICE TAG', anchor: 'priceTag', t0: 19.0, t1: 22.0, side: 'left', dy: -230, accent: PALETTE.crimson},
  {label: 'JOBS GEAR', anchor: 'jobsGear', t0: 30.3, t1: 32.9, side: 'right', dy: -220, accent: PALETTE.emerald},
  {label: 'COIN CORE', anchor: 'coinCore', t0: 40.4, t1: 43.4, side: 'left', dy: -230, accent: PALETTE.cyan},
  {label: 'BALANCE', anchor: 'balance', t0: 48.9, t1: 51.8, side: 'right', dy: -190, accent: PALETTE.gold},
];

export type Chip = {text: string; anchor: AnchorId; t0: number; t1: number; dir?: 'up' | 'down'; color: string; dx?: number; dy?: number};

export const CHIPS: Chip[] = [
  {text: '+1 STEP', anchor: 'rateDial', t0: 13.05, t1: 14.9, dir: 'up', color: PALETTE.violet, dx: -330, dy: 40},
  {text: 'USD', anchor: 'turbine', t0: 15.0, t1: 17.1, dir: 'up', color: PALETTE.usd, dx: 70, dy: -150},
  {text: 'GOLD', anchor: 'goldPiston', t0: 15.3, t1: 17.2, dir: 'down', color: PALETTE.gold, dx: -40, dy: -210},
  {text: '+0.4%', anchor: 'vessel', t0: 21.6, t1: 23.4, dir: 'up', color: PALETTE.crimson, dx: 60, dy: -60},
  {text: 'GOLD', anchor: 'coinGear', t0: 24.2, t1: 25.7, dir: 'down', color: PALETTE.gold, dx: -120, dy: -140},
  {text: 'USD', anchor: 'turbine', t0: 26.0, t1: 27.6, dir: 'up', color: PALETTE.usd, dx: 70, dy: -150},
  {text: 'GOLD', anchor: 'goldPiston', t0: 26.15, t1: 27.7, dir: 'down', color: PALETTE.gold, dx: -40, dy: -210},
  {text: 'STRONG', anchor: 'towers', t0: 33.0, t1: 34.0, dir: 'up', color: PALETTE.emerald, dx: -30, dy: -90},
  {text: 'USD', anchor: 'turbine', t0: 34.25, t1: 35.3, dir: 'up', color: PALETTE.usd, dx: 70, dy: -150},
  {text: 'WEAK', anchor: 'towers', t0: 35.75, t1: 37.3, dir: 'down', color: PALETTE.emerald, dx: -150, dy: -20},
  {text: '-1 STEP', anchor: 'rateDial', t0: 35.95, t1: 37.3, dir: 'down', color: PALETTE.violet, dx: 40, dy: -60},
  {text: 'GOLD', anchor: 'goldPiston', t0: 36.35, t1: 38.6, dir: 'up', color: PALETTE.gold, dx: 40, dy: -120},
  {text: 'LOW RATE', anchor: 'cryptoInlet', t0: 41.35, t1: 42.9, dir: 'down', color: PALETTE.cyan, dx: 20, dy: -140},
  {text: 'BTC', anchor: 'coinCore', t0: 42.6, t1: 44.6, dir: 'up', color: PALETTE.btc, dx: 120, dy: -90},
];

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

/**
 * Camera keys: orbit around `target` at distance `dist`, azimuth `az` (deg, 0 = front, + = from the right)
 * and elevation `el` (deg). `ease` shapes the move INTO this key. `focus` overrides the focus point (rack focus).
 * `whoosh` adds a whoosh SFX over the move into this key.
 */
export type CamKey = {
  t: number;
  target: V3;
  dist: number;
  az: number;
  el: number;
  fov: number;
  ease?: EaseName;
  focus?: V3;
  /** Depth-of-field strength, 0 = sharp everywhere. */
  dof?: number;
  whoosh?: number;
};

const E = Y_EXP;
const A = Y_ASM;
/** Frame 1 and the final frame share this exact pose (seamless loop). */
export const LOOP_POSE: Omit<CamKey, 't'> = {target: [0, 0.3, 0.45], dist: 13.2, az: -7, el: 8, fov: 32, dof: 1};

export const CAMERA: CamKey[] = [
  // 1) Hook: macro on the core and outputs, shell clears, whip up to reveal the machine.
  {t: 0, ...LOOP_POSE},
  {t: 1.4, target: [0, 0.38, 0.4], dist: 12.0, az: 4, el: 6, fov: 31, dof: 1},
  {t: 2.55, target: [0, 0.55, 0.3], dist: 12.6, az: 9, el: 5, fov: 32, dof: 0.9},
  {t: 4.3, target: [0, A.inflation - 2.6, 0], dist: 26, az: 18, el: 6, fov: 38, ease: 'whip', dof: 0.15, whoosh: 1},
  {t: 5.0, target: [0, A.inflation - 2.4, 0], dist: 26.5, az: 21, el: 7, fov: 38, ease: 'out', dof: 0.15},
  // 2) Pull back while the machine explodes apart.
  {t: 6.7, target: [0, 7.9, 0], dist: 32, az: 30, el: 8, fov: 38, dof: 0.1, whoosh: 0.5},
  {t: 7.7, target: [0, 8.9, 0], dist: 30, az: 26, el: 9, fov: 38, dof: 0.15},
  // 3) Interest rates: dive into the violet module.
  {t: 9.1, target: [0.05, E.rate + 0.15, 0], dist: 15, az: 16, el: 8, fov: 32, ease: 'dive', dof: 0.6, whoosh: 0.9},
  {t: 11.45, target: [0, E.rate + 0.25, -0.2], dist: 13, az: -24, el: 12, fov: 32, dof: 0.7},
  {t: 12.1, target: [1.2, E.rate - 0.05, 0.6], dist: 6.2, az: 26, el: 9, fov: 28, ease: 'fast', dof: 1, whoosh: 0.6},
  {t: 12.65, target: [0, E.rate - 0.32, 0.95], dist: 7.8, az: 5, el: 4, fov: 30, ease: 'fast', dof: 1, whoosh: 0.5},
  {t: 13.9, target: [0, E.rate - 0.25, 0.95], dist: 7.0, az: -6, el: 3, fov: 30, dof: 1},
  {t: 15.05, target: [0, 0.1, 0.45], dist: 13.5, az: 10, el: 12, fov: 34, ease: 'fast', dof: 0.7, whoosh: 0.9},
  {t: 17.1, target: [0, 0.15, 0.4], dist: 12.5, az: -8, el: 9, fov: 34, dof: 0.7},
  {t: 18.0, target: [0, 3.4, 0.2], dist: 15, az: -12, el: 2, fov: 35, dof: 0.4},
  // 4) Inflation: whip-pan up into the crimson module, slow-motion macro on the vessel.
  {t: 18.6, target: [0, E.inflation + 0.05, 0.3], dist: 15, az: 20, el: 6, fov: 32, ease: 'whip', dof: 0.6, whoosh: 1},
  {t: 20.7, target: [0.2, E.inflation - 0.45, 0.85], dist: 11, az: -18, el: 10, fov: 30, dof: 0.9},
  {t: 23.25, target: [-0.1, E.inflation + 0.3, -0.4], dist: 9, az: 12, el: 4, fov: 30, dof: 0.9},
  {t: 25.6, target: [0.25, E.inflation + 0.32, -0.2], dist: 6.6, az: 22, el: 3, fov: 26, dof: 1.2, focus: [1.2, E.inflation + 0.35, 0.45]},
  {t: 26.9, target: [0, 0.1, 0.4], dist: 13.5, az: -12, el: 10, fov: 34, ease: 'fast', dof: 0.7, whoosh: 0.9},
  {t: 28.0, target: [0, 3.0, 0.3], dist: 15, az: -4, el: 4, fov: 35, dof: 0.4},
  // 5) Jobs: glide into the emerald module, split moment strong / weak.
  {t: 29.45, target: [0, E.jobs + 0.1, 0.3], dist: 15, az: 18, el: 10, fov: 32, ease: 'dive', dof: 0.6, whoosh: 0.7},
  {t: 31.25, target: [0.1, E.jobs + 0.3, 0], dist: 9.5, az: -10, el: 18, fov: 30, dof: 1},
  {t: 33.4, target: [-0.1, E.jobs - 0.35, 0.8], dist: 12, az: 22, el: 7, fov: 32, dof: 0.9},
  {t: 34.35, target: [0, 0.12, 0.5], dist: 13, az: 6, el: 9, fov: 34, ease: 'fast', dof: 0.7, whoosh: 0.9},
  {t: 35.15, target: [0, 0.14, 0.5], dist: 12.4, az: -4, el: 9, fov: 34, dof: 0.7},
  {t: 36.15, target: [0, 7.6, 0], dist: 31, az: 24, el: 7, fov: 38, ease: 'whip', dof: 0.1, whoosh: 1},
  {t: 38.2, target: [-1.3, 0.05, 0.75], dist: 7.6, az: -16, el: 8, fov: 30, ease: 'dive', dof: 1, whoosh: 0.7},
  {t: 39.0, target: [-0.3, 1.9, 0.4], dist: 12, az: -8, el: 2, fov: 32, dof: 0.6},
  // 6) Crypto: glide into the cyan chamber and orbit as the core multiplies.
  {t: 40.2, target: [0, E.crypto + 0.1, 0.2], dist: 12, az: 14, el: 8, fov: 32, ease: 'dive', dof: 0.8, whoosh: 0.6},
  {t: 42.2, target: [0, E.crypto + 0.25, 0], dist: 9.5, az: -20, el: 6, fov: 30, dof: 1},
  {t: 44.4, target: [0, E.crypto + 0.3, 0], dist: 10.5, az: -52, el: 12, fov: 32, dof: 0.9},
  {t: 46.0, target: [0, 6.2, 0], dist: 20, az: -30, el: 10, fov: 36, dof: 0.4},
  // 7) All together: reassemble wide, then frame the balance scale.
  {t: 47.4, target: [0, A.jobs - 0.2, 0], dist: 26, az: -12, el: 8, fov: 38, dof: 0.15, whoosh: 0.6},
  {t: 49.0, target: [0, 4.6, 1.8], dist: 18.5, az: 0, el: 6, fov: 36, dof: 0.5},
  {t: 51.8, target: [0, 4.7, 2.2], dist: 15.5, az: 8, el: 5, fov: 34, dof: 0.6},
  // 8) CTA: silhouette, then glide back into the opening macro pose.
  {t: 54.0, target: [0, 4.0, 0], dist: 26, az: 4, el: 6, fov: 38, dof: 0.2},
  {t: 55.6, target: [0, 2.2, 0.1], dist: 19, az: -4, el: 7, fov: 36, dof: 0.3},
  {t: DURATION_S, ...LOOP_POSE, ease: 'inOutSoft', whoosh: 0.5},
];

/* ------------------------------------------------------------------ */
/* Motion blur                                                          */
/* ------------------------------------------------------------------ */

/**
 * Frame-blended motion blur. scripts/render.mjs renders `samples - 1` extra sub-frame passes over
 * each range and averages them with the main pass (shutter = fraction of a frame).
 * Whip-pans get 4 samples, dives and fast moves 2, plus the hook's opening jolt.
 */
export const MOTION_BLUR: {t0: number; t1: number; samples: number; shutter: number}[] = [
  {t0: 0, t1: 0.8, samples: 3, shutter: 0.6},
  ...CAMERA.slice(1).flatMap((k, i) => {
    const prev = CAMERA[i];
    if (k.ease === 'whip') return [{t0: prev.t, t1: k.t, samples: 4, shutter: 0.75}];
    if (k.ease === 'fast' || k.ease === 'dive') return [{t0: prev.t, t1: k.t, samples: 2, shutter: 0.5}];
    return [];
  }),
];

/* ------------------------------------------------------------------ */
/* Slow motion                                                          */
/* ------------------------------------------------------------------ */

export const SLOWMO = {t0: 23.3, t1: 25.65, ramp: 0.3, speed: 0.25, badge: '4x SLOWER'};

/* ------------------------------------------------------------------ */
/* HUD gauges (MARKET PULSE), values 0..1                              */
/* ------------------------------------------------------------------ */

export const GAUGES: Record<'gold' | 'usd' | 'btc', Key[]> = {
  gold: [
    [0, 0.5], [0.42, 0.96, 'out'], [1.6, 0.56], [7.3, 0.56], [7.7, 0.64], [13.2, 0.62],
    [14.7, 0.3], [17.6, 0.32], [22.2, 0.3], [24.6, 0.22], [26.6, 0.18], [28.2, 0.26],
    [34.0, 0.24], [34.8, 0.2], [35.6, 0.3], [37.3, 0.8, 'out'], [39.2, 0.74], [45.8, 0.66],
    [47.3, 0.5], [55.8, 0.5], [56.6, 0.5],
  ],
  usd: [
    [0, 0.5], [0.45, 0.93, 'out'], [1.6, 0.52], [7.3, 0.52], [7.7, 0.6], [13.2, 0.58],
    [14.5, 0.86], [17.6, 0.82], [22.2, 0.78], [25.9, 0.8], [26.6, 0.92], [28.2, 0.8],
    [33.7, 0.78], [34.4, 0.97, 'out'], [35.5, 0.85], [36.4, 0.5], [39.2, 0.46], [45.8, 0.44],
    [47.3, 0.5], [56.6, 0.5],
  ],
  btc: [
    [0, 0.45], [0.48, 0.9, 'out'], [1.6, 0.5], [7.3, 0.5], [7.7, 0.56], [13.2, 0.56],
    [14.6, 0.44], [22.2, 0.42], [26.6, 0.34], [33.6, 0.36], [36.4, 0.46], [41.4, 0.48],
    [44.2, 0.95, 'out'], [45.8, 0.86], [47.3, 0.45], [56.6, 0.45],
  ],
};
/** Shudders added on top of the gauges (t0, amplitude). */
export const GAUGE_SHUDDER = [
  {t0: 25.75, amp: 0.09},
  {t0: 36.05, amp: 0.06},
];
/** Finale: all three dials move in sync. */
export const SYNC_WAVE = {t0: 47.35, t1: 52.2, amp: 0.13, freq: 0.75};

/* ------------------------------------------------------------------ */
/* Machine state tracks                                                */
/* ------------------------------------------------------------------ */

export const MACHINE = {
  /** Explode: spring apart at `apart`, snap back at `together`. */
  explode: {apart: 5.25, together: 46.7, snapAt: 47.15},
  shellOpacity: [[0, 0.34], [1.35, 0.34], [2.45, 0.1], [55.3, 0.1], [56.9, 0.34]] as Key[],
  /** Each module: standby light-up in scene 2, full on at its tease (open loop), back to standby after its section. */
  moduleStandby: [6.45, 6.7, 6.95, 7.2],
  moduleTease: [7.55, 17.25, 27.25, 38.15],
  moduleRest: [18.6, 28.6, 39.6, 46.4],
  finaleLight: [47.3, 47.45, 47.6, 47.75],
  /** Rate dial 0..1 (25% → 75% is one step up). */
  rate: [[0, 0.4], [12.65, 0.4], [13.75, 0.78, 'out'], [35.55, 0.78], [36.35, 0.55, 'out'], [41.2, 0.55], [42.1, 0.28, 'out'], [46.6, 0.3], [56.6, 0.4]] as Key[],
  /** Ratchet steps on the dial (clicks). */
  rateSteps: [{t0: 12.65, t1: 13.75, n: 7}, {t0: 35.55, t1: 36.35, n: 4}, {t0: 41.2, t1: 42.1, n: 5}],
  gavel: {lift: 11.55, strike: 12.22},
  pressure: [[0, 0.18], [18.7, 0.18], [21.0, 0.45], [23.35, 0.86], [24.7, 1.0], [26.4, 0.72], [28.6, 0.34], [46.6, 0.3], [56.6, 0.18]] as Key[],
  caseOpen: 29.5,
  jobs: [[0, 0.35], [29.6, 0.35], [31.2, 0.55], [33.0, 1.0, 'out'], [35.45, 1.0], [35.95, 0.3, 'fast'], [39.5, 0.4], [46.6, 0.55], [56.6, 0.35]] as Key[],
  /** Crypto: cheap energy in, the core multiplies, the fan spins up. */
  btcMultiply: [[0, 0], [41.9, 0], [43.6, 1, 'out'], [46.3, 1], [47.3, 0.2], [52, 0]] as Key[],
  fan: [[0, 0.35], [41.4, 0.35], [43.2, 1.6], [46.0, 1.4], [47.4, 0.6], [56.6, 0.35]] as Key[],
  energyFlow: {t0: 41.2, t1: 44.6},
  balance: {rise: 47.85, plates: 49.15, tip: 50.15, glint: 50.55, sink: 52.2},
  /** CTA: silhouette, gold flows into the logo, then everything returns to the loop pose. */
  dim: [[0, 0], [52.0, 0], [53.1, 1], [55.45, 1], [56.75, 0]] as Key[],
  goldFlow: {t0: 52.45, t1: 54.0},
  logo: {in: 53.3, sweep: 54.25, out: 55.6, gone: 56.35},
  /** Hook: ignition at t=0, recharge for the loop at the end. */
  ignite: 0,
  recharge: 55.7,
};

/** Tease links: the link pipe below each module takes the next module's colour at the end of its section. */
export const LINK_TEASE = [
  {t0: 17.1, accent: MODULE_ACCENTS[1]},
  {t0: 27.1, accent: MODULE_ACCENTS[2]},
  {t0: 38.0, accent: MODULE_ACCENTS[3]},
];

/** Spark bursts (pattern interrupts) in world space. */
export const SPARKS: {t0: number; at: 'gavel' | 'vessel' | 'goldPiston' | 'core' | 'snap'; color: string; count: number}[] = [
  {t0: 0.0, at: 'core', color: PALETTE.goldHot, count: 70},
  {t0: 12.22, at: 'gavel', color: PALETTE.goldHot, count: 60},
  {t0: 24.6, at: 'vessel', color: PALETTE.orange, count: 50},
  {t0: 36.05, at: 'goldPiston', color: PALETTE.goldHot, count: 70},
  {t0: 47.15, at: 'snap', color: PALETTE.goldHot, count: 50},
];

/* ------------------------------------------------------------------ */
/* Sound effects                                                       */
/* ------------------------------------------------------------------ */

export type SfxType =
  | 'whoosh' | 'subhit' | 'riser' | 'click' | 'ratchet' | 'servo' | 'slide' | 'snap' | 'gavel' | 'coin'
  | 'blip' | 'pop' | 'spark' | 'steam' | 'slowdown' | 'speedup' | 'tick' | 'shimmer' | 'chime' | 'clunk' | 'hum';
export type SfxCue = {t: number; type: SfxType; gain?: number; dur?: number; pitch?: number; n?: number};

/** Hand-placed cues. Subtitle pops, banner risers/hits, callout and chip blips and camera whooshes are added automatically in sfxCues(). */
const MANUAL_SFX: SfxCue[] = [
  // Hook
  {t: 0, type: 'subhit', gain: 1.0},
  {t: 0, type: 'snap', gain: 0.7},
  {t: 0.02, type: 'coin', gain: 0.5, pitch: 1.2},
  {t: 0.05, type: 'spark', gain: 0.45},
  {t: 0.1, type: 'servo', dur: 1.1, pitch: 1.3, gain: 0.35},
  {t: 1.35, type: 'shimmer', dur: 1.1, gain: 0.35},
  // Machine explodes
  {t: 5.2, type: 'slide', dur: 1.1, gain: 0.75},
  {t: 6.3, type: 'clunk', gain: 0.6},
  ...[0, 1, 2, 3].map((i) => ({t: MACHINE.moduleStandby[i], type: 'blip' as const, pitch: 0.8 + i * 0.15, gain: 0.35})),
  {t: 7.4, type: 'hum', dur: 0.9, gain: 0.35},
  // Rates
  {t: 9.0, type: 'servo', dur: 1.4, pitch: 0.9, gain: 0.3},
  {t: 11.55, type: 'servo', dur: 0.55, pitch: 1.4, gain: 0.3},
  {t: 11.75, type: 'riser', dur: 0.47, gain: 0.45},
  {t: 12.22, type: 'gavel', gain: 1.0},
  {t: 12.22, type: 'subhit', gain: 0.75},
  {t: 12.24, type: 'spark', gain: 0.5},
  {t: 12.65, type: 'ratchet', dur: 1.1, n: 7, gain: 0.6},
  {t: 13.9, type: 'servo', dur: 2.2, pitch: 1.6, gain: 0.35},
  {t: 15.1, type: 'slowdown', dur: 1.2, gain: 0.3},
  {t: 17.15, type: 'hum', dur: 0.8, gain: 0.3},
  // Inflation
  {t: 18.7, type: 'servo', dur: 2.2, pitch: 0.7, gain: 0.3},
  ...Array.from({length: 14}, (_, i) => ({t: 19.0 + i * 0.3, type: 'tick' as const, gain: 0.35, pitch: 1 + (i % 3) * 0.08})),
  {t: 21.0, type: 'steam', dur: 2.3, gain: 0.45},
  {t: 22.6, type: 'riser', dur: 0.7, gain: 0.4},
  {t: 23.3, type: 'slowdown', dur: 0.6, gain: 0.55},
  {t: 23.4, type: 'subhit', gain: 0.85, pitch: 0.7},
  {t: 24.6, type: 'spark', gain: 0.4},
  {t: 25.45, type: 'speedup', dur: 0.4, gain: 0.45},
  {t: 25.75, type: 'clunk', gain: 0.55},
  {t: 25.8, type: 'servo', dur: 0.9, pitch: 1.5, gain: 0.3},
  {t: 27.2, type: 'hum', dur: 0.8, gain: 0.3},
  // Jobs
  {t: 29.5, type: 'slide', dur: 0.8, gain: 0.5},
  {t: 30.2, type: 'clunk', gain: 0.45},
  {t: 30.3, type: 'ratchet', dur: 2.6, n: 16, gain: 0.25},
  {t: 31.4, type: 'servo', dur: 1.8, pitch: 1.0, gain: 0.3},
  {t: 33.0, type: 'subhit', gain: 0.55},
  {t: 34.35, type: 'servo', dur: 0.9, pitch: 1.8, gain: 0.4},
  {t: 35.5, type: 'slowdown', dur: 0.6, gain: 0.4},
  {t: 35.55, type: 'ratchet', dur: 0.8, n: 4, gain: 0.5},
  {t: 35.6, type: 'riser', dur: 0.45, gain: 0.45},
  {t: 36.05, type: 'spark', gain: 0.55},
  {t: 36.05, type: 'subhit', gain: 0.9},
  {t: 36.4, type: 'shimmer', dur: 1.4, gain: 0.4},
  {t: 37.2, type: 'coin', gain: 0.4, pitch: 1.0},
  {t: 38.1, type: 'hum', dur: 0.9, gain: 0.3},
  // Crypto
  {t: 40.2, type: 'servo', dur: 1.4, pitch: 1.2, gain: 0.25},
  {t: 41.2, type: 'ratchet', dur: 0.9, n: 5, gain: 0.45},
  {t: 41.3, type: 'riser', dur: 0.6, gain: 0.35},
  ...[0, 1, 2, 3, 4, 5].map((i) => ({t: 42.0 + i * 0.26, type: 'coin' as const, gain: 0.32, pitch: 1 + i * 0.07})),
  {t: 42.0, type: 'servo', dur: 2.4, pitch: 2.0, gain: 0.3},
  // All together
  {t: 46.65, type: 'slide', dur: 0.5, gain: 0.6},
  {t: 47.15, type: 'snap', gain: 1.0},
  {t: 47.15, type: 'subhit', gain: 0.9},
  {t: 47.17, type: 'spark', gain: 0.35},
  ...[0, 1, 2, 3].map((i) => ({t: MACHINE.finaleLight[i], type: 'blip' as const, pitch: 1.0 + i * 0.2, gain: 0.4})),
  {t: 47.85, type: 'servo', dur: 1.0, pitch: 0.8, gain: 0.35},
  {t: 49.15, type: 'slide', dur: 0.6, gain: 0.35},
  {t: 49.75, type: 'click', gain: 0.5},
  {t: 50.15, type: 'clunk', gain: 0.55},
  {t: 50.55, type: 'chime', gain: 0.3, pitch: 1.5},
  // CTA
  {t: 52.0, type: 'slowdown', dur: 1.1, gain: 0.35},
  {t: 52.45, type: 'shimmer', dur: 1.6, gain: 0.5},
  {t: 53.3, type: 'subhit', gain: 0.6, pitch: 0.8},
  {t: 53.35, type: 'chime', gain: 0.55},
  {t: 54.25, type: 'shimmer', dur: 0.9, gain: 0.35},
  {t: 55.6, type: 'riser', dur: 1.4, gain: 0.35},
];

/** All SFX cues, including the ones derived from subtitles, banners, callouts, chips and camera moves. */
export const sfxCues = (): SfxCue[] => {
  const cues: SfxCue[] = [...MANUAL_SFX];
  for (const s of SUBTITLES) cues.push({t: s.t0, type: 'pop', gain: 0.22});
  for (const b of BANNERS) {
    cues.push({t: b.t0 - 0.55, type: 'riser', dur: 0.55, gain: 0.4});
    cues.push({t: b.t0 + 0.18, type: 'subhit', gain: 0.7});
    cues.push({t: b.t0 + 0.2, type: 'blip', pitch: 1.3, gain: 0.45});
    cues.push({t: b.t1 - BANNER_TEASE_S + 0.1, type: 'blip', pitch: 1.7, gain: 0.25});
  }
  for (const c of CALLOUTS) cues.push({t: c.t0 + 0.12, type: 'blip', pitch: 1.5, gain: 0.3});
  for (const c of CHIPS) cues.push({t: c.t0, type: 'blip', pitch: c.dir === 'down' ? 0.75 : 1.9, gain: 0.3});
  for (let i = 1; i < CAMERA.length; i++) {
    const k = CAMERA[i];
    if (k.whoosh) {
      const t0 = CAMERA[i - 1].t;
      cues.push({t: t0, type: 'whoosh', dur: Math.max(0.35, k.t - t0), gain: 0.55 * k.whoosh});
    }
  }
  return cues.sort((a, b) => a.t - b.t);
};
