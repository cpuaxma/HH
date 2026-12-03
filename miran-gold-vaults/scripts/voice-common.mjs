// Shared by generate-voiceover.mjs (ElevenLabs) and fit-voiceover.mjs (your own recording):
// mix the phrase clips onto the timeline and write every timing-derived file.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, writeText} from './lib.mjs';
import {writeScript} from './build-timings.mjs';
import {writeRecordingScript} from './recording-script.mjs';

export const probe = (file) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim());

/** atempo filter chain for a speed factor (1 = unchanged). */
const tempo = (k) => (Math.abs(k - 1) < 1e-4 ? '' : `,atempo=${k.toFixed(4)}`);

/**
 * Mix each phrase clip at its voiceStart into one frame-0-aligned track, then write
 * assets/voiceover.mp3, data/voice-measured.json, timings.json, script.ar.txt and the recording script.
 */
export function finalize({timings, files, measured, speed = 1, out = 'assets/voiceover.mp3', writeFiles = true}) {
  const all = timings.scenes.flatMap((s) => s.phrases);
  const args = ['-y', '-loglevel', 'error'];
  all.forEach((p) => args.push('-i', files[p.id]));
  const filters = all.map((p, i) => `[${i}:a]aresample=44100${tempo(speed)},adelay=${Math.round(Math.max(0, p.clipStart ?? p.voiceStart) * 1000)}:all=1[a${i}]`);
  filters.push(
    `${all.map((_, i) => `[a${i}]`).join('')}amix=inputs=${all.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100,apad,atrim=0:${timings.totalSeconds.toFixed(3)}[out]`,
  );
  args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(ROOT, out));
  execFileSync('ffmpeg', args);
  if (!writeFiles) return;
  fs.writeFileSync(path.join(ROOT, 'data/voice-measured.json'), JSON.stringify(measured, null, 2) + '\n');
  writeText('timings.json', JSON.stringify(timings, null, 2) + '\n');
  writeScript(timings);
  writeRecordingScript(timings);
}
