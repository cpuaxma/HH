/**
 * EVERY timing and on-screen text for the reel lives in this file.
 *
 * Times are in SECONDS from the start of the video. Edit freely, then:
 *   npm run subs     -> rebuilds captions.srt and voiceover-script.txt from this file
 *   npm run render   -> renders out/miran-gold-telegram.mp4
 *
 * Caption syntax: words are separated by spaces. Wrap a word or phrase in {curly braces}
 * to make it a gold key word, e.g. "مع {Miran Gold}، لن ...". A braced phrase is treated as
 * one unit, so "Miran Gold" always stays together in English and reads left to right.
 * Use English digits only (0-9).
 *
 * Keep this file free of imports: scripts/build-subs.mjs reads it directly with Node.
 */

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
  /** Hard ceiling. The composition length is the end of the last scene, never more than this. */
  maxSeconds: 40,
};

export type TransitionIn =
  | 'none' // continues straight from the previous scene (same set)
  | 'zoom' // zoom-through: the old scene rushes past the camera, the new one settles in
  | 'wipe' // circular mask wipe from the centre
  | 'slide' // the new scene slides in from the left (RTL reading direction)
  | 'flash'; // gold flash cut

export type CaptionChunk = {
  start: number;
  end: number;
  text: string;
  /** Optional: when each word lights up, in seconds from the video start. One per word/phrase. */
  wordTimes?: number[];
};

export type SceneConfig = {
  id: string;
  title: string; // for the voiceover script only, not shown on screen
  start: number;
  end: number;
  transitionIn: TransitionIn;
  captions: CaptionChunk[];
  /** Key moments inside the scene, in seconds RELATIVE to the scene's own start. */
  beats: Record<string, number>;
};

/** Length of every scene-to-scene transition, in seconds. */
export const TRANSITION_SECONDS = 0.45;

export const SCENES: SceneConfig[] = [
  {
    id: 'hook',
    title: 'Hook',
    start: 0,
    end: 4,
    transitionIn: 'none',
    captions: [{start: 0.2, end: 4, text: 'هل ما زلت تتداول {وحدك}؟'}],
    beats: {
      alertsStart: 0.15, // first alert pop-ups on the screens
      coffeeTip: 1.0, // the coffee cup starts to tip over
      papersBurst: 0.55, // papers start flying off the desk
      clockFrenzy: 2.0, // the wall clock starts spinning wildly
      pushIn: 3.05, // fast camera push-in starts
    },
  },
  {
    id: 'snap',
    title: 'The snap',
    start: 4,
    end: 7,
    transitionIn: 'none',
    captions: [{start: 4.9, end: 7, text: 'مع {Miran Gold}، لن تتداول وحدك بعد اليوم'}],
    beats: {
      snap: 0.35, // fingers snap, everything freezes
      screensOff: 0.55, // screens start going dark, one by one
      logoIn: 1.2, // logo appears with the gold light sweep
    },
  },
  {
    id: 'copy',
    title: 'Copy trades',
    start: 7,
    end: 15,
    transitionIn: 'zoom',
    captions: [{start: 7.4, end: 15, text: 'انسخ صفقاتنا {تلقائيًا} أو {يدويًا}، بلا عناء'}],
    beats: {
      firstTrade: 0.6, // first trade card flies from the dashboard to the phone
      tradeEvery: 1.1, // a new trade every N seconds
      toggleManual: 4.2, // the toggle switches to manual
      toggleAuto: 6.4, // ...and back to automatic
    },
  },
  {
    id: 'news',
    title: 'Breaking news',
    start: 15,
    end: 20,
    transitionIn: 'slide',
    captions: [{start: 15.3, end: 20, text: '{أخبار عاجلة} تصلك لحظة حدوثها'}],
    beats: {
      papersIn: 0.1,
      alertsIn: 1.2,
      chartReact: 2.2,
    },
  },
  {
    id: 'reports',
    title: 'Transparency',
    start: 20,
    end: 25,
    transitionIn: 'wipe',
    captions: [{start: 20.3, end: 25, text: 'نتائج {شفافة} وتقارير {أسبوعية} عن أرباحنا'}],
    beats: {
      calendarFlip: 0.3,
      reportIn: 1.3,
      barsRise: 2.0,
    },
  },
  {
    id: 'community',
    title: 'Community and learning',
    start: 25,
    end: 30,
    transitionIn: 'zoom',
    captions: [{start: 25.3, end: 30, text: '{مجتمع متداولين} نساعد فيه كل عضو على {التعلّم} {والتطور}'}],
    beats: {
      tableGlow: 0.2,
      lightbulb: 2.0,
      icons: 2.8,
    },
  },
  {
    id: 'support',
    title: 'Support',
    start: 30,
    end: 33.5,
    transitionIn: 'slide',
    captions: [{start: 30.2, end: 33.5, text: 'دعم متواصل {24/7} لأي سؤال'}],
    beats: {
      bubblesIn: 0.2,
      clockSpin: 0.0,
    },
  },
  {
    id: 'cta',
    title: 'Offer and call to action',
    start: 33.5,
    end: 40,
    transitionIn: 'flash',
    captions: [
      {start: 33.7, end: 36.6, text: 'حاليًا، جميع صفقات النسخ {مجانية}'},
      {start: 36.6, end: 40, text: 'انضم الآن إلى قناتنا على {تيليجرام}'},
    ],
    beats: {
      giftOpen: 0.5,
      planeIn: 2.9,
      endCard: 3.1,
    },
  },
];

/** Fixed text on the end card (not captions). */
export const END_CARD = {
  url: 'https://t.me/Mirangold1',
  displayUrl: 't.me/Mirangold1',
  bioLine: 'الرابط في البايو',
  riskNote: 'التداول ينطوي على مخاطر',
  brand: 'Miran Gold',
};

/** Caption look and word timing defaults. */
export const CAPTION_STYLE = {
  fontSize: 76,
  /** Top edge of the caption block, in px from the top of the 1920px frame. */
  top: 1440,
  maxWidth: 1000,
  /** Without explicit wordTimes, words light up across this share of the chunk. */
  revealShare: 0.62,
  /** How long the last word stays highlighted, in seconds. */
  lastWordHold: 0.7,
};
