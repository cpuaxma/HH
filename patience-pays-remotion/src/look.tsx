import React, {createContext, useContext} from 'react';
import {C} from './theme';

// ---------------------------------------------------------------- versions
// One build, two versions: the original English reel, and the Arabic Miran Gold reel
// (gold UI, Miran wordmark + badge, Miran outro). Every string lives in COPY below.

export type Variant = 'en' | 'miran-ar';
export type Lang = 'en' | 'ar';

export type Look = {
  variant: Variant;
  lang: Lang;
  dir: 'ltr' | 'rtl';
  accent: string; // UI border / glow colour
  accentHi: string; // highlight end of the accent gradient
  fontTitle: string;
  titleWeight: number;
  fontUI: string;
  uiWeight: number;
  tracking: number; // multiplier for letter-spacing (0 for Arabic: never space joined letters)
  lineGap: number; // caption line spacing, x font size
  titleScale: number; // Arabic display type runs wider and taller, so it is set a little smaller
  miran: boolean;
};

export const MIRAN_GOLD = '#D4A24C';
export const MIRAN_GOLD_HI = '#F3D27A';
export const GOLD_GRADIENT = `linear-gradient(100deg, ${MIRAN_GOLD} 0%, ${MIRAN_GOLD_HI} 55%, ${MIRAN_GOLD} 100%)`;

export const LOOKS: Record<Variant, Look> = {
  en: {
    variant: 'en',
    lang: 'en',
    dir: 'ltr',
    accent: C.cyan,
    accentHi: C.cyan,
    fontTitle: "'Anton', 'Bebas Neue', sans-serif",
    titleWeight: 400,
    fontUI: "'Bebas Neue', 'Anton', sans-serif",
    uiWeight: 400,
    tracking: 1,
    lineGap: 1.02,
    titleScale: 1,
    miran: false,
  },
  'miran-ar': {
    variant: 'miran-ar',
    lang: 'ar',
    dir: 'rtl',
    accent: MIRAN_GOLD,
    accentHi: MIRAN_GOLD_HI,
    fontTitle: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
    titleWeight: 900,
    fontUI: "'IBM Plex Sans Arabic', 'Cairo', sans-serif",
    uiWeight: 600,
    tracking: 0,
    lineGap: 1.18,
    titleScale: 0.86,
    miran: true,
  },
};

const LookCtx = createContext<Look>(LOOKS.en);
export const LookProvider: React.FC<{variant: Variant; children: React.ReactNode}> = ({variant, children}) => (
  <LookCtx.Provider value={LOOKS[variant]}>{children}</LookCtx.Provider>
);
export const useLook = () => useContext(LookCtx);

// ---------------------------------------------------------------- numbers

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arDigits = (s: string) => s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]).replace(/,/g, '٬');

export const fmtNum = (lang: Lang, n: number) => {
  const s = Math.round(n).toLocaleString('en-US');
  return lang === 'ar' ? arDigits(s) : s;
};
/** "$1,000" / "١٬٠٠٠$" */
export const fmtMoney = (lang: Lang, v: number) => (lang === 'ar' ? `${fmtNum(lang, v)}$` : `$${fmtNum(lang, v)}`);
/** "+$120" / "−$88" ; "+١٢٠$" / "−٨٨$" */
export const fmtSigned = (lang: Lang, v: number) => `${v < 0 ? '−' : '+'}${fmtMoney(lang, Math.abs(v))}`;
export const fmtPad2 = (lang: Lang, n: number) => {
  const s = String(Math.round(n)).padStart(2, '0');
  return lang === 'ar' ? arDigits(s) : s;
};

// ---------------------------------------------------------------- copy

type Copy = {
  hookQ: string[];
  same1: string;
  same2: React.ReactNode; // may hold a number, so it is a node (for <bdi>)
  trades: (n: number) => string; // word after the count
  oneTrade: {num: string; word: string};
  start: string;
  waitingWord: string;
  leftCap1: [string, string];
  leftCap2: [string, string]; // second line in red
  tradesLabel: string;
  balance: string;
  waited: string;
  days: string[];
  lineCap: [string, string];
  hisLine: string;
  buy: string;
  sell: string;
  executed: string;
  oneClick: string;
  made: [string, React.ReactNode]; // second line in green
  answer: [string, string]; // second line in red
  impatient: string;
  patient: string;
  cardTrades: [string, string];
  disclaimer: string;
  end: [string, string];
  day: (n: number) => string;
  chartTag: string; // header on the patient trader's chart
};

/** A number inside Arabic text. Laid out glyph by glyph in a LTR flex row: bidi alone
 *  reorders Eastern Arabic digits next to "$" and the ٬ separator unpredictably. */
const bdi = (s: string) => (
  <span dir="ltr" style={{display: 'inline-flex', direction: 'ltr', unicodeBidi: 'isolate'}}>
    {s.split('').map((c, i) => (
      <span key={i}>{c}</span>
    ))}
  </span>
);

export const COPY: Record<Lang, Copy> = {
  en: {
    hookQ: ['WHO MADE', 'MORE MONEY?'],
    same1: 'SAME WEEK.',
    same2: 'SAME $1,000.',
    trades: (n) => (n === 1 ? 'TRADE' : 'TRADES'),
    oneTrade: {num: '1', word: 'TRADE'},
    start: 'START',
    waitingWord: 'WAITING',
    leftCap1: ['HE CLICKED', 'ALL WEEK.'],
    leftCap2: ['EVERY CLICK', 'COST HIM.'],
    tradesLabel: 'TRADES',
    balance: 'BALANCE',
    waited: 'HE WAITED.',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    lineCap: ['UNTIL THE PRICE', 'HIT HIS LINE.'],
    hisLine: 'HIS LINE',
    buy: 'BUY',
    sell: 'SELL',
    executed: 'TRADE EXECUTED',
    oneClick: 'ONE CLICK.',
    made: ['HE MADE', '$120.'],
    answer: ['MORE TRADES.', 'LESS MONEY.'],
    impatient: 'IMPATIENT',
    patient: 'PATIENT',
    cardTrades: ['20 TRADES', '1 TRADE'],
    disclaimer: 'Illustrative example. Not financial advice.',
    end: ['PATIENCE', 'PAYS'],
    day: (n) => `DAY ${n}`,
    chartTag: '',
  },
  ar: {
    hookQ: ['من ربح أكثر؟'],
    same1: 'نفس الأسبوع.',
    same2: <>نفس الـ {bdi('١٬٠٠٠$')}.</>,
    trades: (n) => (n === 1 ? 'صفقة' : n === 2 ? 'صفقتان' : n <= 10 ? 'صفقات' : 'صفقة'),
    oneTrade: {num: '', word: 'صفقة واحدة'},
    start: 'البداية',
    waitingWord: 'ينتظر',
    leftCap1: ['تداول', 'طوال الأسبوع.'],
    leftCap2: ['وكل صفقة', 'كلّفته.'],
    tradesLabel: 'الصفقات',
    balance: 'الرصيد',
    waited: 'أما هو… فانتظر.',
    days: ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    lineCap: ['حتى وصل السعر', 'إلى خطّه.'],
    hisLine: 'خطّه',
    buy: 'شراء',
    sell: 'بيع',
    executed: 'تم تنفيذ الصفقة',
    oneClick: 'ضغطة واحدة.',
    made: ['وربح', <>{bdi('١٢٠$')}.</>],
    answer: ['صفقات أكثر.', 'ربح أقل.'],
    impatient: 'المستعجل',
    patient: 'الصبور',
    cardTrades: ['٢٠ صفقة', 'صفقة واحدة'],
    disclaimer: 'مثال توضيحي. ليس نصيحة مالية.',
    end: ['الصبر', 'مفتاح الربح.'],
    day: (n) => `اليوم ${fmtNum('ar', n)}`,
    chartTag: 'ميران جولد · الذهب',
  },
};

export const useCopy = () => {
  const look = useLook();
  return {look, t: COPY[look.lang], lang: look.lang};
};

// ---------------------------------------------------------------- Miran outro copy
export const MIRAN = {
  brand: 'MIRAN GOLD',
  pitch: ['في ميران جولد نتعلّم', 'متى ننتظر… ومتى ندخل.'],
  button: 'انضم على تيليجرام',
  link: 'الرابط في البايو.',
  disclaimer: 'محتوى تعليمي فقط وليس نصيحة مالية.',
};
