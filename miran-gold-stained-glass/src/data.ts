import prices from '../data/prices.json';
import timeline from './timeline.json';

export const FPS = timeline.fps;
export const DURATION_FRAMES = Math.floor(timeline.duration * FPS); // 1185 = 39.5s, the hard cap
export const TL = timeline;
export const W = 1080;
export const H = 1920;

// ---- Every on-screen figure is computed here from data/prices.json (ounces x price). ----
const base = prices.base;
export const OUNCES = base.invest / base.price; // 26.7523 oz
const at = (year: number) => {
  const p = prices.points.find((x) => x.year === year);
  if (!p) throw new Error(`No price for ${year}`);
  return OUNCES * p.price;
};
const floorTo = (v: number, step: number) => Math.floor(v / step) * step; // "more than": always round DOWN
const roundTo = (v: number, step: number) => Math.round(v / step) * step; // "about"
const spotMid = (prices.today.spotLow + prices.today.spotHigh) / 2;

export const RAW = {
  y1980: at(1980),
  y2000: at(2000),
  y2010: at(2010),
  y2020: at(2020),
  y2025: at(2025),
  todayLow: OUNCES * prices.today.spotLow,
  todayHigh: OUNCES * prices.today.spotHigh,
};

export const V = {
  invest: base.invest, // 1,000
  basePrice: Math.floor(base.price), // 37 (shown as "$37"; exact 37.38)
  ounces: Math.round(OUNCES), // ~27
  y1980: floorTo(RAW.y1980, 1000), // more than 15,000
  y2000: roundTo(RAW.y2000, 100), // about 7,300
  y2010: floorTo(RAW.y2010, 1000), // more than 37,000
  y2020: floorTo(RAW.y2020, 1000), // more than 50,000
  y2025: floorTo(RAW.y2025, 1000), // more than 116,000
  today: roundTo(OUNCES * spotMid, 1000), // about 100,000
  multiple: Math.round(spotMid / base.price), // about 100x
};

// Guard: a "more than" figure must never exceed the computed value; an "about" figure must be within 5%.
const guards: [string, boolean][] = [
  ['1980', V.y1980 <= RAW.y1980],
  ['2010', V.y2010 <= RAW.y2010],
  ['2020', V.y2020 <= RAW.y2020],
  ['2025', V.y2025 <= RAW.y2025],
  ['2000', Math.abs(V.y2000 - RAW.y2000) / RAW.y2000 < 0.05],
  ['today', V.today >= RAW.todayLow * 0.95 && V.today <= RAW.todayHigh * 1.05],
];
for (const [k, ok] of guards) if (!ok) throw new Error(`Data guard failed for ${k}`);

/** English digits with thousands commas, e.g. $15,000 */
export const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

// ---- On-screen Arabic text. {…} marks an LTR run (numbers), drawn in gold. Max 7 words per banner. ----
export type BannerSpec = {id: string; text: string; in: number; out: number; row: 0 | 1; size: number};
export const BANNERS: BannerSpec[] = [
  {id: 's1a', text: `اشتريت ذهبًا بـ {${usd(V.invest)}} سنة {1971}...`, in: 0.3, out: 3.85, row: 0, size: 56},
  {id: 's1b', text: 'كم صارت اليوم؟', in: 0.8, out: 3.85, row: 1, size: 70},
  {id: 's2', text: `{1971}: الأونصة {${usd(V.basePrice)}} = نحو {${V.ounces}} أونصة`, in: 4.3, out: 7.85, row: 0, size: 62},
  {id: 's3', text: `{1980}: أكثر من {${usd(V.y1980)}}!`, in: 8.3, out: 11.85, row: 0, size: 72},
  {id: 's4', text: `{2000}: بعد {20} سنة صبر... نحو {${usd(V.y2000)}}`, in: 12.7, out: 17.85, row: 0, size: 58},
  {id: 's5a', text: `{2010}: أكثر من {${usd(V.y2010)}}`, in: 18.4, out: 23.85, row: 0, size: 66},
  {id: 's5b', text: `{2020}: أكثر من {${usd(V.y2020)}}`, in: 20.7, out: 23.85, row: 1, size: 66},
  {id: 's6', text: `{2025}: أكثر من {${usd(V.y2025)}}`, in: 24.4, out: 28.85, row: 0, size: 72},
  {id: 's7a', text: `اليوم، حتى بعد تراجع {2026}:`, in: 29.4, out: 34.85, row: 0, size: 62},
  {id: 's7b', text: `نحو {${usd(V.today)}} = نحو {${V.multiple}} ضعف`, in: 30.6, out: 34.85, row: 1, size: 62},
  {id: 's8', text: 'الذهب يكافئ الصبر', in: 35.9, out: 39.5, row: 0, size: 80},
];

// Guards: max 7 words per banner; each fully on screen (after its 0.3s fade-in, before its 0.18s fade-out) for >= 2.5s.
export const bannerWords = (b: BannerSpec) => b.text.replace(/[{}]/g, '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
export const bannerHold = (b: BannerSpec) => (b.out >= timeline.duration - 0.1 ? b.out : b.out - 0.18) - (b.in + 0.3);
for (const b of BANNERS) {
  if (bannerWords(b) > 7) throw new Error(`Banner ${b.id} has ${bannerWords(b)} words`);
  if (bannerHold(b) < 2.5) throw new Error(`Banner ${b.id} is fully visible only ${bannerHold(b).toFixed(2)}s`);
}

export const DISCLAIMER = 'Educational content. Past performance does not guarantee future results.';

// ---- Money counter keyframes: tween from the previous value to `to` between t0 and t1. ----
export type CounterKey = {t0: number; t1: number; to: number; mode: 'exact' | 'more' | 'about'};
export const COUNTER: CounterKey[] = [
  {t0: 0.2, t1: 0.2, to: V.invest, mode: 'exact'},
  {t0: 8.6, t1: 9.9, to: V.y1980, mode: 'more'},
  {t0: 13.0, t1: 14.6, to: V.y2000, mode: 'about'},
  {t0: 18.6, t1: 19.9, to: V.y2010, mode: 'more'},
  {t0: 21.0, t1: 22.3, to: V.y2020, mode: 'more'},
  {t0: 24.5, t1: 26.0, to: V.y2025, mode: 'more'},
  {t0: 29.5, t1: 31.0, to: V.today, mode: 'about'},
];

/** The gold price path drawn on the scroll in scene 7 (verified points + the 2026 high and today's spot). */
export const SCROLL_PATH: [number, number][] = [
  [1970.99, base.price],
  ...prices.points.map((p) => [p.year + 0.99, p.price] as [number, number]),
  [2026.1, 5518.21], // 52-week high cited by Yahoo Finance, Dec 2026 (shape only, not shown as a number)
  [2026.95, spotMid],
];
