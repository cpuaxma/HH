/**
 * Every on-screen text and number. Edit here.
 * Numbers are strings so they keep their exact format: "." decimals, "," thousands, Western digits.
 * If you change a number, also change the spoken words in scripts/make_vo.py and re-run `npm run vo`.
 */
export const TRADE = {
  symbol: 'XAUUSD',
  lot: '0.05',
  contract: '100',
  entry: '3,527.91',
  exit: '3,515.86',
  move: '12.05',
  profit: 60.25, // number: the count-up animates to it
};

export const TEXT = {
  hook: [['هل', 'تعرف', 'كيف', 'يُحسب'], ['ربحك', 'في', 'الذهب؟']],
  hookGold: ['الذهب؟'],

  formulaTitle: 'المعادلة',
  profit: 'الربح',
  blocks: ['حجم اللوت', TRADE.contract, 'حركة السعر'],
  explain: ['حجم صفقتك', 'كل لوت يمثل 100 أونصة ذهب', 'الفرق بين الدخول والخروج'],

  badge: 'مثال حقيقي من إحدى صفقاتنا السابقة',
  tradeTitle: 'صفقة بيع على الذهب',
  sell: 'بيع',
  rows: [
    ['حجم اللوت', TRADE.lot],
    ['سعر الدخول', TRADE.entry],
    ['سعر الخروج', TRADE.exit],
  ],

  sellRule: 'في صفقة البيع نربح عندما ينخفض السعر',
  entryLabel: 'الدخول',
  exitLabel: 'الخروج',
  moveLabel: 'حركة السعر',

  calcTitle: 'الحساب',
  profitLabel: 'الربح:',

  takeaway: [['افهم', 'حساباتك'], ['قبل', 'أن', 'تدخل', 'السوق']],
  takeawayGold: ['حساباتك'],

  follow: 'تابعنا للمزيد من المحتوى التعليمي',
  link: 'الرابط في البايو',
  disclaimer: ['محتوى تعليمي وليس نصيحة استثمارية.', 'الصفقات السابقة لا تضمن نتائج مستقبلية.'],
};
