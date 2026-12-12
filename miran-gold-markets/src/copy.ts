import {PILLS, SCENES, SUBTITLE_TIMES} from './timeline';

/**
 * On-screen Arabic copy, split into short chunks (max ~8 words).
 * Joined in order, each scene's chunks are exactly the paragraph from the brief.
 * The timing of every chunk lives in timeline.ts (SUBTITLE_TIMES).
 */
export const COPY: Record<keyof typeof SCENES, string[]> = {
  hook: ['لماذا يتحرك الذهب والعملات الرقمية والدولار', 'في اللحظة نفسها تقريبًا؟'],
  reveal: ['لأن هناك قرارات وأرقامًا اقتصادية تحرّك الأسواق كلها.'],
  rates: [
    'أولًا، أسعار الفائدة.',
    'يجتمع البنك المركزي الأمريكي، المعروف بالاحتياطي الفيدرالي،',
    'ليقرر رفع الفائدة أو خفضها.',
    'وعندما ترتفع الفائدة، يزداد الإقبال على الدولار،',
    'وغالبًا يتراجع الذهب لأنه لا يمنح عائدًا.',
  ],
  cpi: [
    'ثانيًا، التضخم.',
    'وتقيس أرقام مؤشر أسعار المستهلك ارتفاع الأسعار.',
    'فإذا جاءت أعلى من المتوقع،',
    'يزداد احتمال رفع الفائدة،',
    'فيتحرك الدولار والذهب فورًا.',
  ],
  jobs: [
    'ثالثًا، الوظائف.',
    'ويصدر تقرير الوظائف غير الزراعية',
    'في بداية كل شهر تقريبًا،',
    'ويبيّن عدد الوظائف الجديدة في الاقتصاد الأمريكي.',
    'فإذا جاء قويًا، يرتفع الدولار غالبًا.',
    'وإذا جاء ضعيفًا، تزداد توقعات خفض الفائدة، فيستفيد الذهب.',
  ],
  crypto: [
    'رابعًا، العملات الرقمية.',
    'وغالبًا ما تستفيد من الفائدة المنخفضة،',
    'لأن المال الرخيص يدفع المستثمرين',
    'نحو الأصول الأعلى مخاطرة.',
  ],
  payoff: [
    'لكن هذه العلاقات ليست ثابتة،',
    'فقد تتغير بحسب توقعات السوق،',
    'والمهم هو الفرق بين الرقم الصادر والرقم المتوقع.',
  ],
  cta: ['تابع Miran Gold', 'لتفهم ما يحرّك الأسواق قبل أن تتداول.'],
};

export const BRAND = 'Miran Gold';

export type Chunk = {text: string; t0: number; t1: number; scene: string};

export const CHUNKS: Chunk[] = (Object.keys(COPY) as Array<keyof typeof COPY>).flatMap((scene) => {
  const texts = COPY[scene];
  const times = SUBTITLE_TIMES[scene];
  if (texts.length !== times.length) {
    throw new Error(`Scene ${scene}: ${texts.length} chunks but ${times.length} timings`);
  }
  return texts.map((text, i) => ({text, t0: times[i][0], t1: times[i][1], scene}));
});

export {PILLS};
