// Builds captions.srt and voiceover-script.txt from src/config.ts (the single source of truth).
// Run: npm run subs   (Node 22.18+ reads the TypeScript config directly)
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SCENES, END_CARD, VIDEO} from '../src/config.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const plain = (t) => t.replace(/[{}]/g, '');
const pad = (n, w = 2) => String(n).padStart(w, '0');
const stamp = (s) => {
  const ms = Math.round(s * 1000);
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};
const short = (s) => `${s.toFixed(1)}s`;

const end = Math.max(...SCENES.map((s) => s.end));
if (end > VIDEO.maxSeconds) throw new Error(`Scenes end at ${end}s, past the ${VIDEO.maxSeconds}s limit`);

// SRT: one cue per caption chunk. ⁨...⁩ (first-strong isolate) is NOT added: players
// already treat each cue as RTL because it starts with Arabic.
const chunks = SCENES.flatMap((s) => s.captions).sort((a, b) => a.start - b.start);
const srt = chunks.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${plain(c.text)}\n`).join('\n');
writeFileSync(join(root, 'captions.srt'), srt, 'utf8');

const lines = [
  'Miran Gold - Telegram explainer: voiceover script',
  `Length: ${end} seconds, 9:16 (${VIDEO.width}x${VIDEO.height}), ${VIDEO.fps}fps. The video itself is silent.`,
  'Generated from src/config.ts (npm run subs). Read each line inside its time window.',
  'Say "Miran Gold" in English. "24/7" can be read as "على مدار الساعة طوال أيام الأسبوع".',
  '',
];
SCENES.forEach((s, i) => {
  lines.push(`[${i + 1}] ${s.title}  ${short(s.start)} - ${short(s.end)}  (${(s.end - s.start).toFixed(1)}s)`);
  s.captions.forEach((c) => lines.push(`    ${short(c.start)} - ${short(c.end)}   ${plain(c.text)}`));
  lines.push('');
});
lines.push('On-screen only (not read unless you want to):');
lines.push(`    ${END_CARD.displayUrl}`);
lines.push(`    ${END_CARD.bioLine}`);
lines.push(`    ${END_CARD.riskNote}`);
lines.push('');
writeFileSync(join(root, 'voiceover-script.txt'), lines.join('\n'), 'utf8');
console.log(`Wrote captions.srt (${chunks.length} cues) and voiceover-script.txt`);
