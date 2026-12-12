// Every on-screen line. Numbers come from data.generated.json (written by data/verify.py
// from data/prices.json), never typed here. Max 7 words per caption (checked below).
import D from './data.generated.json';

const n = (v: number) => v.toLocaleString('en-US'); // English digits, comma groups
// Dollar amounts are wrapped in an LTR isolate (LRI ... PDI). Without it the Unicode bidi
// algorithm turns digits after Arabic letters into Arabic numbers and the $ lands after them.
const $ = (amount: string) => `\u2066$${amount}\u2069`;

export const CAPTIONS: Record<string, string> = {
  hookA: `اشتريت ذهبًا بـ ${$('1,000')} سنة 1971...`,
  hookB: `كم صارت اليوم؟`,
  y1971: `1971: الأونصة ${$(String(D.basePriceRounded))} = نحو ${D.ouncesAbout} أونصة`,
  y1980: `1980: أكثر من ${$(n(D['1980'].shown))}!`,
  y2000: `2000: بعد 20 سنة صبر... نحو ${$(n(D['2000'].shown))}`,
  y2010: `2010: أكثر من ${$(n(D['2010'].shown))}`,
  y2020: `2020: أكثر من ${$(n(D['2020'].shown))}`,
  y2025: `2025: أكثر من ${$(n(D['2025'].shown))}`,
  todayA: `اليوم، حتى بعد تراجع 2026:`,
  todayB: `نحو ${$(n(D.today.shown as number))} = نحو ${D.today.multipleShown} ضعف`,
  moral: `الذهب يكافئ الصبر`,
};

export const BRAND = 'Miran Gold';
export const DISCLAIMER = 'Educational content. Past performance does not guarantee future results.';

// Counter targets: value shown when the roll lands, and its marker.
type Key = 'base' | '1980' | '2000' | '2010' | '2020' | '2025' | 'today';
export const COUNTER: Record<Key, {value: number; prefix: string; suffix: string}> = {
  base: {value: 1000, prefix: '', suffix: ''},
  '1980': {value: D['1980'].shown, prefix: '', suffix: '+'},
  '2000': {value: D['2000'].shown, prefix: '~', suffix: ''},
  '2010': {value: D['2010'].shown, prefix: '', suffix: '+'},
  '2020': {value: D['2020'].shown, prefix: '', suffix: '+'},
  '2025': {value: D['2025'].shown, prefix: '', suffix: '+'},
  today: {value: D.today.shown as number, prefix: '~', suffix: ''},
};

for (const [k, s] of Object.entries(CAPTIONS)) {
  const words = s.split(/\s+/).filter((w) => w !== '=' && w !== '');
  if (words.length > 7) throw new Error(`Caption ${k} has ${words.length} words: ${s}`);
}
