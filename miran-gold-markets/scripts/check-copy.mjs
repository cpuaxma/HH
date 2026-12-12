// Verifies that the captions in src/timeline.json reproduce the approved Arabic copy
// word for word, that no Arabic-Indic digits slipped in, and that timings are sane.
import fs from 'node:fs';

const T = JSON.parse(fs.readFileSync(new URL('../src/timeline.json', import.meta.url)));
const COPY = {
  hook: 'لماذا يتحرك الذهب والعملات الرقمية والدولار في اللحظة نفسها تقريبًا؟',
  grid: 'لأن هناك قرارات وأرقامًا اقتصادية تحرّك الأسواق كلها.',
  fomc: 'أولًا، أسعار الفائدة. يجتمع البنك المركزي الأمريكي، المعروف بالاحتياطي الفيدرالي، ليقرر رفع الفائدة أو خفضها. وعندما ترتفع الفائدة، يزداد الإقبال على الدولار، وغالبًا يتراجع الذهب لأنه لا يمنح عائدًا.',
  cpi: 'ثانيًا، التضخم. وتقيس أرقام مؤشر أسعار المستهلك ارتفاع الأسعار. فإذا جاءت أعلى من المتوقع، يزداد احتمال رفع الفائدة، فيتحرك الدولار والذهب فورًا.',
  nfp: 'ثالثًا، الوظائف. ويصدر تقرير الوظائف غير الزراعية في بداية كل شهر تقريبًا، ويبيّن عدد الوظائف الجديدة في الاقتصاد الأمريكي. فإذا جاء قويًا، يرتفع الدولار غالبًا. وإذا جاء ضعيفًا، تزداد توقعات خفض الفائدة، فيستفيد الذهب.',
  crypto: 'رابعًا، العملات الرقمية. وغالبًا ما تستفيد من الفائدة المنخفضة، لأن المال الرخيص يدفع المستثمرين نحو الأصول الأعلى مخاطرة.',
  caution: 'لكن هذه العلاقات ليست ثابتة، فقد تتغير بحسب توقعات السوق، والمهم هو الفرق بين الرقم الصادر والرقم المتوقع.',
  cta: 'تابع Miran Gold لتفهم ما يحرّك الأسواق قبل أن تتداول.',
};
const PILLS = ['Interest Rates', 'FOMC', 'Inflation', 'CPI', 'NFP', 'Crypto'];
const norm = (s) => s.replace(/\s+/g, ' ').trim();
let ok = true;
const fail = (m) => { ok = false; console.error('✗ ' + m); };
let prevEnd = 0;
for (const s of T.scenes) {
  if (Math.abs(s.start - prevEnd) > 1e-9) fail(`${s.id}: starts at ${s.start}, previous scene ends at ${prevEnd}`);
  prevEnd = s.end;
  const joined = norm(s.captions.map((c) => c.text).join(' '));
  if (joined !== norm(COPY[s.id])) fail(`${s.id}: captions differ from the approved copy\n   got:  ${joined}\n   want: ${COPY[s.id]}`);
  let last = 0;
  for (const c of s.captions) {
    if (/[٠-٩۰-۹]/.test(c.text)) fail(`${s.id}: Arabic-Indic digit in "${c.text}"`);
    if (c.from < last - 1e-9 || c.to <= c.from || c.to > s.end - s.start) fail(`${s.id}: bad caption timing ${c.from}-${c.to}`);
    if (c.pill && !PILLS.includes(c.pill)) fail(`${s.id}: unknown pill "${c.pill}"`);
    last = c.to;
  }
}
const pillsUsed = new Set(T.scenes.flatMap((s) => s.captions.map((c) => c.pill).filter(Boolean)));
for (const p of PILLS) if (!pillsUsed.has(p)) fail(`pill "${p}" is never shown`);
if (prevEnd < 55 || prevEnd > 58) fail(`total duration ${prevEnd}s is outside 55-58s`);
if (T.transition.out + T.transition.in >= 0.7) fail('transitions must stay under 0.7s');
console.log(ok ? `✓ copy, pills and timings OK (total ${prevEnd}s)` : 'copy check FAILED');
process.exit(ok ? 0 : 1);
