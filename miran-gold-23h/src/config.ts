/**
 * ALL TIMINGS LIVE HERE.
 *
 * - Scene start/end are absolute seconds on the reel timeline.
 * - `beats` are seconds measured from the start of their own scene.
 * - Subtitle cues are absolute seconds (they follow the voice-over).
 * - Total length = the end of the last scene (keep it between 43 and 50 s).
 *
 * Every number in the strings below must use English digits (0-9).
 */

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

/** Instagram UI safe zone: keep these strips free of important content. */
export const SAFE = {top: 250, bottom: 250, side: 60} as const;

/** Length of each paper transition (seconds). The new scene covers the old one. */
export const TRANSITION_SEC = 0.5;

export type TransitionKind = 'none' | 'slideLeft' | 'slideRight' | 'tearUp' | 'tearDown' | 'fold';

export const SCENES = {
  hook: {
    start: 0,
    end: 5,
    transition: 'none' as TransitionKind,
    beats: {
      yawn: 0.25, // character yawns and stretches
      doze: 1.3, // head drops back to sleep
      lightsOn: 2.05, // building windows snap on
      jolt: 2.1, // character jolts awake
      banner: 2.7, // "يوم تداول من 23 ساعة" banner drops in
    },
  },
  change: {
    start: 5,
    end: 14,
    transition: 'slideLeft' as TransitionKind,
    beats: {
      clockIn: 0.15,
      fillStart: 0.6, // first gold segment
      fillEnd: 3.4, // 23rd gold segment
      pop23: 3.3, // big "23" + "ساعة يوميًا"
      pop5: 4.9, // "5 أيام أسبوعيًا" badge
      tags: 6.3, // ناسداك + NYSE Arca paper tags
    },
  },
  pause: {
    start: 14,
    end: 21,
    transition: 'tearUp' as TransitionKind,
    beats: {
      darkPulse: 0.5, // the one dark segment pulses
      watch: 0.9, // character checks the watch
      closeCard: 2.6, // red "8:00" card + closed sign
      openCard: 3.9, // green "9:00" card + open sign
      nyLabel: 5.0, // "بتوقيت نيويورك"
    },
  },
  changes: {
    start: 21,
    end: 30,
    transition: 'fold' as TransitionKind,
    beats: {
      question: 0.2, // "ماذا يتغير؟"
      flexTag: 2.35, // banner flips to "مرونة أكبر"
      news: 2.9, // news flash pops up
      phoneUp: 3.4, // phone comes up
      tap: 3.9, // taps begin
      react: 5.5, // instant reaction (grin)
      nowTag: 6.0, // "فور صدورها" stamp
    },
  },
  caution: {
    start: 30,
    end: 38,
    transition: 'slideRight' as TransitionKind,
    beats: {
      hand: 0.25, // cautious raised hand
      liquidity: 2.0, // liquidity bar shrinks
      spread: 4.0, // spread widens
      jagged: 4.6, // chart turns jagged
      jaggedFull: 6.6,
    },
  },
  risk: {
    start: 38,
    end: 42,
    transition: 'tearDown' as TransitionKind,
    beats: {
      shield: 0.0,
      icon1: 0.55, // إدارة المخاطر
      icon2: 1.15, // حجم الصفقة
      icon3: 1.75, // وقف الخسارة
      thumbs: 2.6,
    },
  },
  cta: {
    start: 42,
    end: 45,
    transition: 'fold' as TransitionKind,
    beats: {
      ring: 0.0,
      logo: 0.2,
      name: 0.75, // "Miran Gold"
      follow: 1.2, // follow line + "الرابط في البايو"
    },
  },
} as const;

export type SceneId = keyof typeof SCENES;
export const SCENE_ORDER: SceneId[] = ['hook', 'change', 'pause', 'changes', 'caution', 'risk', 'cta'];

export const TOTAL_SEC = SCENES.cta.end;

/** Burned-in subtitles (absolute seconds). Split long lines here. */
export const SUBTITLES: {start: number; end: number; text: string}[] = [
  {start: 0.2, end: 4.9, text: 'هل تعلم أن وول ستريت لم تعد تنام؟'},

  {start: 5.15, end: 8.0, text: 'من الآن، أصبحت الأسهم الأميركية متاحة للتداول'},
  {start: 8.0, end: 11.1, text: 'لمدة 23 ساعة يوميًا، على مدار 5 أيام أسبوعيًا،'},
  {start: 11.1, end: 13.9, text: 'في بورصتي ناسداك و NYSE Arca.'},

  {start: 14.15, end: 16.6, text: 'ويتوقف التداول ساعة واحدة فقط يوميًا:'},
  {start: 16.6, end: 20.9, text: 'من الساعة 8:00 مساءً حتى 9:00 مساءً بتوقيت نيويورك.'},

  {start: 21.15, end: 23.3, text: 'فماذا يتغير بالنسبة للمتداولين؟'},
  {start: 23.3, end: 26.8, text: 'مرونة أكبر: يمكنك التفاعل مع الأخبار والتقارير الاقتصادية'},
  {start: 26.8, end: 29.9, text: 'فور صدورها، دون انتظار جرس الافتتاح.'},

  {start: 30.15, end: 33.9, text: 'لكن انتبه: ففي ساعات التداول الممتدة قد تقل السيولة،'},
  {start: 33.9, end: 37.9, text: 'وقد تتسع فروق الأسعار، وتزداد حدة التقلبات.'},

  {start: 38.1, end: 40.5, text: 'لذلك، إدارة المخاطر وحجم الصفقة ووقف الخسارة'},
  {start: 40.5, end: 41.9, text: 'أهم من أي وقت مضى.'},

  {start: 42.05, end: 43.9, text: 'تابع Miran Gold للمزيد من المحتوى التعليمي عن الأسواق المالية.'},
  {start: 43.9, end: 45.0, text: 'الرابط في البايو.'},
];

/**
 * Audio. Files go in ./public. Missing files are skipped automatically
 * (the reel then renders silent in that slot).
 */
export const AUDIO = {
  voiceover: {
    file: 'voiceover.mp3', // drop the Arabic VO here: public/voiceover.mp3
    offsetSec: 0, // where the VO file starts on the timeline
    volume: 1,
  },
  music: {
    file: 'music.mp3', // soft background bed (generated by scripts/make-audio.mjs)
    volumeAlone: 0.55, // when there is no voice-over
    volumeUnderVo: 0.14, // ducked under the voice-over
    fadeInSec: 0.8,
    fadeOutSec: 1.6,
  },
  sfx: {
    enabled: true,
    volume: 0.35,
    whoosh: 'sfx/whoosh.mp3', // every paper transition
    pop: 'sfx/pop.mp3', // pop-ins
    click: 'sfx/click.mp3', // shield icons clicking into place
  },
} as const;

/** Moments that get a soft "pop" sfx (absolute seconds). */
export const POP_SFX_AT: number[] = [
  SCENES.hook.start + SCENES.hook.beats.lightsOn,
  SCENES.change.start + SCENES.change.beats.pop23,
  SCENES.change.start + SCENES.change.beats.pop5,
  SCENES.pause.start + SCENES.pause.beats.closeCard,
  SCENES.pause.start + SCENES.pause.beats.openCard,
  SCENES.changes.start + SCENES.changes.beats.news,
  SCENES.cta.start + SCENES.cta.beats.logo,
];

export const CLICK_SFX_AT: number[] = [
  SCENES.risk.start + SCENES.risk.beats.icon1,
  SCENES.risk.start + SCENES.risk.beats.icon2,
  SCENES.risk.start + SCENES.risk.beats.icon3,
];
