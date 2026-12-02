// Generate the Arabic voice-over with ElevenLabs (only if ELEVENLABS_API_KEY is set).
// Writes assets/voiceover.mp3 and replaces timings.json with the real word alignment.
//   ELEVENLABS_API_KEY=... [ELEVENLABS_VOICE_ID=...] [ELEVENLABS_MODEL=eleven_multilingual_v2] npm run voiceover
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {ROOT, TOTAL_SECONDS, parseScript, tokenize, writeTimings} from './script-lib.mjs';

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) {
  console.log('ELEVENLABS_API_KEY is not set: skipping. The reel keeps the assets/voiceover.mp3 slot empty and uses timings.json as is.');
  process.exit(0);
}
// Pick a voice that reads Levantine Arabic well in your ElevenLabs library and pass its ID.
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-vo-'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);

const words = [];
const parts = [];
for (const sec of parseScript()) {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {'xi-api-key': KEY, 'content-type': 'application/json'},
      body: JSON.stringify({
        text: sec.text,
        model_id: MODEL,
        voice_settings: {stability: 0.35, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true},
      }),
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const {audio_base64, alignment} = await res.json();
  const raw = path.join(tmp, `${sec.id}-raw.mp3`);
  fs.writeFileSync(raw, Buffer.from(audio_base64, 'base64'));

  const ends = alignment.character_end_times_seconds;
  const spoken = ends[ends.length - 1];
  const window = sec.speech[1] - sec.speech[0];
  // Speed up (max 1.3x) if the read is longer than its slot, so the reel stays under 40s.
  const tempo = Math.min(1.3, Math.max(1, spoken / window));
  if (spoken / tempo > window + 0.05) console.warn(`! ${sec.id}: ${spoken.toFixed(2)}s read does not fit ${window.toFixed(2)}s even at 1.3x; shorten the line.`);
  const fitted = path.join(tmp, `${sec.id}.wav`);
  ff('-i', raw, '-af', `atempo=${tempo.toFixed(4)}`, '-ar', '44100', '-ac', '1', fitted);
  parts.push({file: fitted, at: sec.speech[0]});

  // Character alignment -> our karaoke tokens.
  const chars = alignment.characters.join('');
  let cursor = 0;
  for (const tok of tokenize(sec.text)) {
    const i = chars.indexOf(tok.w, cursor);
    if (i < 0) throw new Error(`Could not align "${tok.w}" in ${sec.id}`);
    cursor = i + tok.w.length;
    const s = alignment.character_start_times_seconds[i] / tempo + sec.speech[0];
    const e = alignment.character_end_times_seconds[cursor - 1] / tempo + sec.speech[0];
    words.push({...tok, section: sec.id, start: +s.toFixed(3), end: +e.toFixed(3)});
  }
  console.log(`${sec.id}: ${spoken.toFixed(2)}s -> ${(spoken / tempo).toFixed(2)}s (tempo ${tempo.toFixed(2)})`);
}

// Place each section at its slot on one track of exactly TOTAL_SECONDS.
const inputs = parts.flatMap((p) => ['-i', p.file]);
const delays = parts.map((p, i) => `[${i}]adelay=${Math.round(p.at * 1000)}:all=1[a${i}]`).join(';');
const mix = parts.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${TOTAL_SECONDS}[out]`;
ff(...inputs, '-filter_complex', `${delays};${mix}`, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(ROOT, 'assets/voiceover.mp3'));
writeTimings('elevenlabs', words, {voice_id: VOICE, model_id: MODEL});
console.log('Wrote assets/voiceover.mp3 and timings.json');
