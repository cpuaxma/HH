import tl from './timeline.json';
import vo from './vo.json';

export const FPS = tl.fps;
export const DURATION_FRAMES = Math.round(tl.duration * tl.fps);
export const TL = tl;
export const f = (sec: number) => Math.round(sec * FPS);
export type SceneKey = keyof typeof tl.scenes;
export const sceneFrames = (k: SceneKey) => {
  const [a, b] = tl.scenes[k];
  return {from: f(a), duration: f(b) - f(a)};
};

type Word = {text: string; start: number; end: number};
type Line = {text: string; duration: number; words: Word[]};
const VO = vo as Record<string, Line>;
export const voAt = (key: string) => tl.vo.find((v) => v.key === key)!.at;

/** Absolute time (s) a word of a VO line starts. */
export const wordTime = (key: string, word: string) => {
  const w = VO[key].words.find((x) => x.text === word);
  if (!w) throw new Error(`word ${word} not in ${key}`);
  return voAt(key) + w.start;
};

// On-screen subtitle chunks. Joined with spaces they must equal the VO line exactly.
const CHUNKS: Record<string, string[]> = {
  l1: ['السنة الجديدة على الأبواب...', 'وبعض التجار ما زالوا ينتظرون الشمعة الخضراء!'],
  l3: ['عام جديد سعيد لكل أفراد مجتمع Miran Gold!'],
  l4: ['عام مضى بكل ما حمله من فرص ودروس،', 'وها نحن نبدأ عامًا جديدًا أقوى وأكبر.'],
  l5: ['نتمنى أن يكون 2027 عامًا مليئًا', 'بالأرباح والفرص والقرارات الذكية،', 'ونحقق أهدافنا معًا خطوة بخطوة.'],
  l6: ['وحتى وأنت تحتفل...', 'إدارة المخاطر لا تأخذ إجازة!'],
  l7: ['كل عام وأنتم بخير...', 'انضموا إلى عائلة Miran Gold.'],
};

export type Sub = {text: string; from: number; to: number; scene: SceneKey};
const sceneOf = (t: number): SceneKey =>
  (Object.keys(tl.scenes) as SceneKey[]).find((k) => t >= tl.scenes[k][0] && t < tl.scenes[k][1]) ?? 's7';

const buildSubs = (): Sub[] => {
  const subs: Omit<Sub, 'scene'>[] = [];
  const order = tl.vo.map((v) => v.key);
  const nextAt = (key: string) => {
    const i = order.indexOf(key);
    return i + 1 < order.length ? tl.vo[i + 1].at : tl.duration;
  };
  for (const key of Object.keys(CHUNKS)) {
    const line = VO[key];
    const chunks = CHUNKS[key];
    if (chunks.join(' ') !== line.text) throw new Error(`subtitle chunks for ${key} do not match the VO text`);
    const at = voAt(key);
    let wi = 0;
    const starts: number[] = [];
    for (const c of chunks) {
      starts.push(at + Math.max(0, line.words[Math.min(wi, line.words.length - 1)].start - 0.08));
      wi += c.split(' ').length;
    }
    if (wi !== line.words.length) throw new Error(`word count mismatch in ${key}`);
    const lastEnd = Math.min(at + line.duration + 0.7, nextAt(key) - 0.1, tl.duration);
    chunks.forEach((c, i) => subs.push({text: c, from: starts[i], to: i + 1 < chunks.length ? starts[i + 1] : lastEnd}));
  }
  // Countdown: one subtitle that builds up "5... 4... 3... 2... 1..."
  const nums = ['n5', 'n4', 'n3', 'n2', 'n1'];
  nums.forEach((k, i) => {
    const text = nums.slice(0, i + 1).map((n) => `${n.slice(1)}...`).join(' ');
    const from = voAt(k) - 0.04;
    const to = i + 1 < nums.length ? voAt(nums[i + 1]) - 0.04 : Math.min(voAt(k) + VO[k].duration + 0.7, voAt('l3') - 0.1);
    subs.push({text, from, to});
  });
  return subs.sort((a, b) => a.from - b.from).map((s) => ({...s, scene: sceneOf(s.from)}));
};
export const SUBS = buildSubs();
