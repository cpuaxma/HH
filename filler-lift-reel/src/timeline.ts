import {f} from './theme';

/**
 * Every on-screen word, timed to her speech. Times are seconds on the EDITED timeline
 * (Whisper word timestamps mapped through src/data/edl.json, then checked by ear/eye).
 *  k: 'en'  English medical term (serif italic), 'em' emphasis (bold, wine pill),
 *     'pre' small Arabic article that leads an English term (الـ / للـ)
 */
export type Word = {t: string; at: number; k?: 'en' | 'em' | 'pre'};
export type Group = {from: number; to: number; words: Word[]; style?: 'hook' | 'broll'};

const g = (from: number, to: number, words: [string, number, Word['k']?][], style?: Group['style']): Group => ({
  from: f(from),
  to: f(to),
  style,
  words: words.map(([t, at, k]) => ({t, at: f(at), k})),
});

export const CAPTIONS: Group[] = [
  g(0, 1.39, [['كيف', 0.0], ['نشدّ', 0.17], ['الوجه', 0.55], ['بالفيلر؟', 0.87, 'em']], 'hook'),
  g(1.39, 2.39, [['فهنا', 1.39], ['ثلاث', 1.61, 'em'], ['مناطق', 1.89, 'em']]),
  g(2.39, 3.37, [['بتشدّ', 2.39], ['الوجه', 2.73], ['كلّه', 3.05]]),
  g(3.37, 4.4, [['أول', 3.37], ['منطقة', 3.68], ['هي', 4.14]]),
  g(4.4, 4.92, [['الـ', 4.3, 'pre'], ['Temple Area', 4.46, 'en']]),
  g(4.92, 5.68, [['اللي', 4.92], ['بتعطي', 5.2], ['Lifting', 5.42, 'en']]),
  g(5.68, 6.6, [['للـ', 5.68, 'pre'], ['Upper Face', 5.8, 'en']]),
  g(6.6, 7.54, [['وبترفع', 6.6], ['الحاجب', 7.0, 'em']]),
  g(7.54, 8.33, [['تاني', 7.54], ['منطقة', 7.81], ['هي', 8.17]]),
  g(8.33, 9.19, [['عضمة', 8.33, 'em'], ['الخد', 8.73, 'em']]),
  g(9.19, 9.95, [['اللي', 9.19], ['بتعطي', 9.37], ['Lifting', 9.65, 'en']]),
  g(9.95, 10.99, [['للـ', 9.95, 'pre'], ['Mid Face', 10.1, 'en']]),
  g(10.99, 12.41, [['وبتخفّف', 10.99], ['من', 11.47], ['الـ', 11.57, 'pre'], ['Smile Lines', 11.73, 'en']]),
  g(12.41, 13.37, [['وثالث', 12.45], ['منطقة', 12.85]]),
  g(13.37, 14.13, [['هو', 13.37], ['هذا', 13.55], ['البوكس', 13.77, 'em']]),
  g(14.13, 15.17, [['اللي', 14.13], ['رح', 14.31], ['أرسمه', 14.45], ['هلّأ', 14.81]]),
  g(15.17, 16.13, [['اللي', 15.17], ['كتير', 15.37], ['بيخسر', 15.71]], 'broll'),
  g(16.13, 17.39, [['وزن', 16.13, 'em'], ['وحجم', 16.41, 'em'], ['مع', 16.79], ['الوقت', 16.93]], 'broll'),
  g(17.39, 18.45, [['فضروري', 17.39], ['إنّه', 17.77], ['نعوّض', 17.91], ['فيه', 18.25]]),
  g(18.45, 18.81, [['الـ', 18.45, 'pre'], ['Volume', 18.57, 'en']]),
  g(18.81, 19.55, [['بالكانيولا', 18.81, 'em']]),
  g(19.55, 20.31, [['عشان', 19.55], ['نعطي', 19.77], ['Lifting', 20.01, 'en']]),
  g(20.31, 21.21, [['للـ', 20.31, 'pre'], ['Lower Face', 20.4, 'en']]),
  g(21.21, 22.28, [['ونخفّف', 21.21], ['من', 21.62], ['الـ', 21.68, 'pre'], ['Jowls', 21.74, 'en']]),
];

/** Visual beats (frames). Everything behind/around her is keyed off these. */
export const BEAT = {
  hookSyringe: f(0.87),
  three: f(1.61),
  map: f(1.75),
  mapDots: [f(1.95), f(2.15), f(2.35)],
  zone1: f(3.68),
  temple: f(4.46),
  liftUpper: f(5.42),
  upperFace: f(5.8),
  brow: f(7.0),
  zone2: f(7.81),
  cheek: f(8.33),
  liftMid: f(9.65),
  midFace: f(10.1),
  smile: f(11.73),
  zone3: f(12.85),
  box: f(13.77),
  brollIn: f(15.17),
  brollOut: f(17.39),
  volume: f(18.57),
  cannula: f(18.81),
  liftLower: f(20.01),
  lowerFace: f(20.4),
  jowls: f(21.74),
  recap: f(22.28),
};
