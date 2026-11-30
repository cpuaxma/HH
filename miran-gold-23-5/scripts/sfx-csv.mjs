// Writes sfx_cues.csv from sfx.json (60fps, 120 BPM: 30 frames per beat).
import fs from 'node:fs';
const cues = JSON.parse(fs.readFileSync('sfx.json', 'utf8'));
const fps = 60;
const esc = (s) => (/[",]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : s);
const rows = ['frame,time,beat,cue,file,note'];
for (const c of cues) {
  const t = c.frame / fps;
  const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(3).padStart(6, '0')}`;
  const beat = (c.frame / 30 + 1).toFixed(2);
  rows.push([c.frame, time, beat, esc(c.cue), c.file, esc(c.note || '')].join(','));
}
fs.mkdirSync('out', {recursive: true});
fs.writeFileSync('out/sfx_cues.csv', rows.join('\n') + '\n');
console.log(`out/sfx_cues.csv: ${cues.length} cues`);
