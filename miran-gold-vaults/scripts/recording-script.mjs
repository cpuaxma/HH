// Writes voiceover_recording_script.md from timings.json: the read-aloud script for a human
// voice-over, with each line's start time and how long it should take, so the recording fits the edit.
import {writeText} from './lib.mjs';

const mmss = (t) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

const NOTES = [
  ['قدمًا', 'qadaman'],
  ['تُنقل السبائك', 'tunqalu as-sabāʾik'],
  ['مستحقاتها', 'mustaḥaqqātihā'],
  ['سبيكتين … معروضتين', 'sabīkatayn … maʿrūḍatayn'],
  ['ولا يُسمح', 'wa lā yusmaḥ'],
  ['فُتح فيها', 'futiḥa fīhā'],
  ['Miran Gold', 'said in English: "MEE-ran Gold"'],
];

export function writeRecordingScript(t) {
  const words = t.scenes.flatMap((s) => s.phrases.flatMap((p) => p.words)).length;
  const L = [];
  L.push('# Voice-over recording script: أغرب الأماكن التي تخفي فيها الدول ذهبها');
  L.push('');
  L.push(`Generated from \`timings.json\` (${t.source}). Total reel: **${t.totalSeconds.toFixed(1)} s** (hard limit 60.0 s). Voice: about **${(t.pace.wordsPerSecond * 60).toFixed(0)} words per minute**, ${words} words.`);
  L.push('');
  L.push('**Delivery:** Modern Standard Arabic (الفصحى), calm and clear like a news anchor. Pause briefly at each comma and a little longer at each full stop. Don\'t rush the numbers; the cards on screen wait for them.');
  L.push('');
  L.push('## How to record so it fits');
  L.push('');
  L.push('**Option A (recommended): one take per line.**');
  L.push('');
  L.push('1. Record each line below as its own take, and name the file with the line\'s **Take** code (for example `hook-1.wav`). WAV, MP3 or M4A all work.');
  L.push('2. Read each line at your natural calm pace and aim for the **Say it in** time. Silence before and after a take is trimmed automatically.');
  L.push('3. Put all the takes in `assets/vo-takes/`, then run `npm run fit-voiceover && npm run render`.');
  L.push('');
  L.push('The fit step lays your lines out with the pauses, rebuilds the subtitles, karaoke and scene lengths around your real delivery, and mixes `assets/voiceover.mp3`. It checks the 60 s limit. If you run a little long it speeds the voice up by at most 12% (pitch unchanged); if that isn\'t enough, it tells you which lines to tighten.');
  L.push('');
  L.push('**Option B: one continuous take.** Play `output/miran_gold_gold_vaults.mp4` and read along with the highlighted subtitle word. Start speaking on the **Starts at** times below, then save the take as `assets/voiceover.mp3`, starting at 0:00.');
  L.push('');
  L.push('Numbers are written out below the way to **say** them. On screen they appear as digits.');
  L.push('');
  for (const s of t.scenes) {
    L.push(`## ${s.label}  (${mmss(s.voiceStart)} to ${mmss(s.voiceEnd)})`);
    L.push('');
    L.push('| Take | Starts at | Say it in | Then pause | Read |');
    L.push('|---|---|---|---|---|');
    s.phrases.forEach((p, i) => {
      const next = s.phrases[i + 1];
      const pause = next ? `${(next.voiceStart - p.voiceEnd).toFixed(1)} s` : `scene ends (${(s.transitionOutStart - p.voiceEnd).toFixed(1)} s hold)`;
      L.push(`| \`${p.id}\` | ${mmss(p.voiceStart)} | ~${(p.voiceEnd - p.voiceStart).toFixed(1)} s | ${pause} | ${p.tts} |`);
    });
    L.push('');
  }
  L.push('## Pronunciation notes');
  L.push('');
  for (const [ar, how] of NOTES) L.push(`- ${ar}: ${how}`);
  L.push('');
  L.push('## Full text (as it appears on screen)');
  L.push('');
  for (const s of t.scenes) L.push(`**${s.label}:** ${s.phrases.map((p) => p.text).join(' ')}`, '');
  writeText('voiceover_recording_script.md', L.join('\n'));
}
