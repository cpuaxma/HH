// ---------------------------------------------------------------------------
// Master timeline (seconds). Shared by the renderer (browser) and the
// sound-effect synthesiser (node -> python).
// ---------------------------------------------------------------------------
const DURATION = 40, FPS = 30;

// Arabic copy. Words starting with "|" are highlighted in the scene's accent.
const SCRIPT = [
  { id: 'hook', a: 0.95, b: 3.95, open: 0.55, close: 4.72, cls: 'gold', icon: 'eye',
    text: 'ما الذي يدمّر أرباح المستثمرين أكثر من |الأزمات؟ ليس السوق… |بل |أنت.' },
  { id: 'greed', a: 5.45, b: 11.9, open: 5.05, close: 13.62, cls: 'greed', icon: 'sun',
    text: 'حين ترتفع الأسعار، يهمس |الطمع: |«اشترِ |الآن، |الفرصة |لن |تتكرر!» فتشتري |بأعلى |سعر، دون أن تسأل: هل يستحق السهم هذا الثمن؟' },
  { id: 'fear', a: 14.6, b: 20.9, open: 14.15, close: 22.62, cls: 'fear', icon: 'moon',
    text: 'وحين تنخفض الأسعار، يهمس |الخوف: |«بِع |قبل |أن |تخسر |المزيد!» فتبيع |بأدنى |سعر، وتحوّل خسارة مؤقتة إلى |خسارة |حقيقية.' },
  { id: 'plan', a: 23.75, b: 30.7, open: 23.25, close: 31.72, cls: 'plan', icon: 'scale',
    text: 'المستثمر الناجح لا يلغي مشاعره، بل يضع |خطة قبل أن يدخل السوق: |متى |يشتري، |ومتى |يبيع، |وكم |يخاطر. |فالخطة لا تخاف ولا تطمع.' },
  { id: 'close', a: 32.3, b: 33.55, open: 32.0, close: 35.95, cls: 'gold', icon: 'star',
    text: 'في الاستثمار، من |يسيطر على مشاعره… |يسيطر على نتائجه.' },
  // Outro call to action (same wording as earlier Miran Gold outros; the brand name stays in English)
  { id: 'cta', a: 36.5, b: 37.45, open: 36.18, close: 99, cls: 'gold', icon: 'plane', sizes: [1, 0.74], button: 'انضم على تيليجرام',
    text: 'انضم إلى مجموعة |Miran\u00A0Gold ¶ الرابط في البايو.' },
];

function wordTimes(sc) {
  const all = sc.text.split(' '), brk = new Set();
  const words = all.filter((x, i) => { if (x === '¶') { brk.add(i - brk.size); return false; } return true; });
  const w = words.map((x) => 1 + x.length * 0.06 + (/[،:؟!.…»]$/.test(x) ? 0.55 : 0));
  const total = w.reduce((s, v) => s + v, 0) - w[w.length - 1];
  let acc = 0;
  return words.map((x, i) => { const t = sc.a + ((sc.b - sc.a) * acc) / total; acc += w[i]; return { word: x.replace(/^\|/, ''), hi: x.startsWith('|'), br: brk.has(i), t }; });
}

const WHISPER_GREED = [7.55, 8.75, 9.95, 11.15, 12.35];
const WHISPER_FEAR = [16.05, 17.35, 18.95, 20.25, 21.55];

// Sound-effect cue sheet: [time, type, params]
function buildSfx() {
  const S = [];
  const add = (t, type, p = {}) => S.push([+t.toFixed(3), type, p]);
  // ambience: candle crackle bed + ignitions
  add(0.22, 'ignite', { gain: 1 }); add(0.52, 'ignite', { gain: 0.6 });
  add(0.3, 'crackleBed', { dur: 39.4, gain: 0.5 });
  // SCENE 1
  add(0.6, 'slide', { dur: 0.7, gain: 0.9 }); add(1.3, 'snap', { gain: 0.9 });
  add(1.32, 'shimmer', { dur: 0.6, gain: 0.35, f: 1400 });
  add(1.7, 'flip', { gain: 1 });
  add(2.0, 'scratch', { dur: 0.6, gain: 0.35 });
  add(2.25, 'scratch', { dur: 1.2, gain: 0.55 });
  add(2.9, 'bloom', { gain: 0.5 });
  add(0.55, 'roll', { gain: 0.45 });
  add(3.52, 'ring', { gain: 0.55, f: 520 });
  add(3.86, 'ring', { gain: 0.7, f: 392 });
  add(4.1, 'slide', { dur: 0.5, gain: 0.7, pan: 0.5 }); add(4.58, 'snap', { gain: 0.7, pan: 0.5 });
  add(4.22, 'slide', { dur: 0.5, gain: 0.7, pan: -0.5 }); add(4.7, 'snap', { gain: 0.7, pan: -0.5 });
  // SCENE 2 — greed
  add(4.75, 'roll', { gain: 0.4 }); add(5.05, 'roll', { gain: 0.45 });
  add(5.0, 'whoosh', { dur: 0.9, gain: 0.55, pan: 0.3 });
  add(5.1, 'clink', { gain: 0.8 });
  add(5.45, 'flip', { gain: 0.9, pan: 0.4 });
  add(6.08, 'clink', { gain: 0.7 }); add(6.12, 'shimmer', { dur: 1.0, gain: 0.5, f: 900 });
  add(6.1, 'scratch', { dur: 1.0, gain: 0.45, pan: 0.4 });
  add(6.8, 'rustle', { dur: 0.9, gain: 0.45, pan: 0.4 });
  WHISPER_GREED.forEach((t, i) => { add(t, 'whisper', { dur: 0.95, gain: 0.55, pan: 0.35, warm: 1, seed: i }); add(t + 0.05, 'ring', { gain: 0.32, f: 330 + i * 20, pan: 0.3 }); });
  add(7.6, 'rustle', { dur: 1.6, gain: 0.4 }); add(7.6, 'rise', { dur: 3.2, gain: 0.45 });
  [8.1, 8.7, 9.25, 9.9, 10.4, 11.0, 11.6, 12.1, 12.7, 13.2].forEach((t, i) => add(t, 'clink', { gain: 0.35 + (i % 3) * 0.08, pan: (i % 2 ? 0.4 : -0.1) }));
  // SCENE 2 -> 3: drapery wipe
  add(13.45, 'cloth', { dur: 0.95, gain: 0.85 });
  add(13.62, 'roll', { gain: 0.4 }); add(14.15, 'roll', { gain: 0.45 });
  add(14.25, 'flip', { gain: 0.9, pan: -0.4 });
  add(14.9, 'scratch', { dur: 1.0, gain: 0.45, pan: -0.4 });
  add(15.3, 'heartbeat', { dur: 7.4, gain: 0.9, bpm0: 66, bpm1: 112 });
  WHISPER_FEAR.forEach((t, i) => { add(t, 'whisper', { dur: 1.0, gain: 0.55, pan: -0.35, warm: 0, seed: 10 + i }); add(t + 0.05, 'ring', { gain: 0.3, f: 247 - i * 8, pan: -0.3, cold: 1 }); });
  add(16.4, 'rustle', { dur: 1.2, gain: 0.4 }); add(16.9, 'fall', { dur: 1.2, gain: 0.55 });
  add(17.9, 'crack', { gain: 1 });
  add(18.2, 'pop', { gain: 0.5 });
  // SCENE 3 -> 4: crescent -> radar ring -> iris
  add(22.62, 'roll', { gain: 0.4 });
  add(22.7, 'ring', { gain: 0.6, f: 440, cold: 1 }); add(22.95, 'whoosh', { dur: 0.6, gain: 0.6 });
  add(23.0, 'slide', { dur: 0.6, gain: 0.55, pan: -0.6 }); add(23.02, 'slide', { dur: 0.6, gain: 0.55, pan: 0.6 });
  add(23.25, 'roll', { gain: 0.45 });
  add(23.55, 'slide', { dur: 0.55, gain: 0.8 }); add(24.08, 'snap', { gain: 0.8 });
  add(24.1, 'flip', { gain: 1 });
  add(24.65, 'scratch', { dur: 0.9, gain: 0.45 });
  add(25.0, 'parchment', { dur: 0.8, gain: 0.8 });
  add(25.4, 'shimmer', { dur: 0.7, gain: 0.45, f: 2000 });
  add(26.0, 'shimmer', { dur: 1.6, gain: 0.55, f: 1200, sweep: 1 });
  add(27.31, 'stamp', { gain: 1 });
  [28.0, 28.7, 29.4].forEach((t, i) => { add(t, 'bloom', { gain: 0.55, note: i }); add(t + 0.02, 'rustle', { dur: 0.4, gain: 0.25 }); });
  // SCENE 5
  add(31.72, 'roll', { gain: 0.4 }); add(32.0, 'roll', { gain: 0.45 });
  add(31.95, 'slide', { dur: 0.35, gain: 0.55, pan: -0.5 }); add(32.05, 'slide', { dur: 0.35, gain: 0.5 }); add(32.15, 'slide', { dur: 0.35, gain: 0.55, pan: 0.5 });
  add(32.45, 'shimmer', { dur: 1.1, gain: 0.45, f: 1000, sweep: 1 });
  add(33.65, 'whoosh', { dur: 0.55, gain: 0.55, rev: 1 });
  add(34.22, 'whoosh', { dur: 0.6, gain: 0.5 });
  add(34.85, 'chime', { gain: 0.75 });
  // OUTRO — join us on Telegram
  add(35.95, 'roll', { gain: 0.4 }); add(36.18, 'roll', { gain: 0.45 });
  add(36.3, 'shimmer', { dur: 0.4, gain: 0.3, f: 1800 });
  add(36.35, 'whoosh', { dur: 0.95, gain: 0.5, pan: 0.4 });
  add(37.2, 'ring', { gain: 0.5, f: 659 }); add(37.22, 'bloom', { gain: 0.45, note: 2 });
  add(37.5, 'snap', { gain: 0.55 }); add(37.52, 'shimmer', { dur: 0.6, gain: 0.4, f: 1600, sweep: 1 });
  add(38.0, 'scratch', { dur: 0.6, gain: 0.35 }); add(38.25, 'rustle', { dur: 0.5, gain: 0.3 });
  add(38.6, 'bloom', { gain: 0.35, note: 3 });
  return S.sort((a, b) => a[0] - b[0]);
}

if (typeof module !== 'undefined') module.exports = { DURATION, FPS, SCRIPT, wordTimes, buildSfx, WHISPER_GREED, WHISPER_FEAR };
