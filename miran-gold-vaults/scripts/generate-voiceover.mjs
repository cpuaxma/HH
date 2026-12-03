// Voice-over via ElevenLabs (Modern Standard Arabic, calm news-anchor delivery).
//
//   ELEVENLABS_API_KEY=... [ELEVENLABS_VOICE_ID=...] node scripts/generate-voiceover.mjs
//   node scripts/generate-voiceover.mjs --mock     (offline test: tone clips, same pipeline)
//
// 1. One clip per subtitle phrase (previous/next text passed for natural prosody), with the
//    API's character alignment -> word start/end inside each clip.
// 2. data/voice-measured.json -> build-timings.mjs lays the clips out with the readability rules
//    (2.5 s per phrase, 1 s hold, 0.5 s wipes, 3 s cards). If the total is over 60 s, speed is
//    raised in small steps (max 1.15) and the clips are regenerated.
// 3. Clips are mixed at their phrase start into assets/voiceover.mp3 (frame 0 aligned) and
//    timings.json + script.ar.txt are rewritten from the real audio.
// Without a key nothing is written: the render keeps an empty voice slot and estimated timings.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT, RULES, readJson, tokenize, ttsText, writeText, estimateWord, pauseAfter} from './lib.mjs';
import {buildTimings, writeScript} from './build-timings.mjs';

const MOCK = process.argv.includes('--mock');
const KEY = process.env.ELEVENLABS_API_KEY;
// Default: "Daniel" (deep news-presenter voice) through the multilingual model, which reads MSA.
// For a native Arabic anchor, pick an Arabic voice in the ElevenLabs Voice Library and set ELEVENLABS_VOICE_ID.
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'onwK4e9ZLuTAKqWW03F9';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const LIMIT = RULES.maxTotalSeconds - 0.15;
const CLIPS = path.join(ROOT, 'assets/vo');

if (!KEY && !MOCK) {
  console.log('ELEVENLABS_API_KEY is not set: leaving the assets/voiceover.mp3 slot empty; timings stay estimated (npm run timings).');
  process.exit(0);
}

const facts = readJson('facts.json');
const src = readJson('data/script-source.json');
const phrases = src.scenes.flatMap((sc) => sc.phrases.map((raw, i) => ({id: `${sc.id}-${i + 1}`, tokens: tokenize(raw, facts)})));
phrases.forEach((p) => (p.tts = ttsText(p.tokens)));

const probe = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim());

/** Character range of each token inside the TTS string (tokens joined by single spaces). */
function tokenRanges(tokens) {
  let pos = 0;
  return tokens.map((t) => {
    const start = pos;
    const end = pos + t.spoken.length; // exclude trailing punctuation
    pos += t.spoken.length + t.punct.length + 1;
    return [start, end - 1];
  });
}

async function ttsClip(p, prev, next, speed) {
  const hash = crypto.createHash('sha1').update(JSON.stringify([p.tts, prev, next, VOICE, MODEL, speed, MOCK])).digest('hex').slice(0, 12);
  const mp3 = path.join(CLIPS, `${p.id}.${hash}.mp3`);
  const json = mp3.replace(/\.mp3$/, '.json');
  if (fs.existsSync(mp3) && fs.existsSync(json)) return {mp3, alignment: JSON.parse(fs.readFileSync(json, 'utf8'))};

  let alignment;
  if (MOCK) {
    // tone clip whose "alignment" follows the estimator, so the whole pipeline can be tested offline
    const ranges = tokenRanges(p.tokens);
    const starts = new Array(p.tts.length).fill(0), ends = new Array(p.tts.length).fill(0);
    let t = 0.08;
    p.tokens.forEach((tok, i) => {
      const d = estimateWord(tok.spoken) * 0.85 / speed;
      for (let c = ranges[i][0]; c <= ranges[i][1]; c++) { starts[c] = t; ends[c] = t + d; }
      t += d + (i < p.tokens.length - 1 ? pauseAfter(tok.punct) : 0);
    });
    alignment = {characters: [...p.tts], character_start_times_seconds: starts, character_end_times_seconds: ends};
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=330:duration=${(t + 0.15).toFixed(3)}`, '-af', 'volume=0.2', '-c:a', 'libmp3lame', mp3]);
  } else {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {'xi-api-key': KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        text: p.tts,
        model_id: MODEL,
        previous_text: prev || undefined,
        next_text: next || undefined,
        voice_settings: {stability: 0.62, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed},
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
    const body = await res.json();
    fs.writeFileSync(mp3, Buffer.from(body.audio_base64, 'base64'));
    alignment = body.alignment;
  }
  fs.writeFileSync(json, JSON.stringify(alignment));
  return {mp3, alignment};
}

async function generate(speed) {
  fs.mkdirSync(CLIPS, {recursive: true});
  const measured = {voice: VOICE, model: MODEL, speed, mock: MOCK, phrases: {}};
  const files = {};
  for (let i = 0; i < phrases.length; i++) {
    const p = phrases[i];
    const {mp3, alignment} = await ttsClip(p, phrases[i - 1]?.tts, phrases[i + 1]?.tts, speed);
    if (alignment.characters.join('') !== p.tts) console.warn(`  ${p.id}: alignment text differs from request (using char positions anyway)`);
    const ranges = tokenRanges(p.tokens);
    const words = ranges.map(([a, b]) => ({
      start: alignment.character_start_times_seconds[a],
      end: alignment.character_end_times_seconds[Math.min(b, alignment.character_end_times_seconds.length - 1)],
    }));
    measured.phrases[p.id] = {duration: words[words.length - 1].end, clipSeconds: probe(mp3), words};
    files[p.id] = mp3;
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  return {measured, files};
}

let speed = 1.0;
let result, timings;
for (;;) {
  console.log(`Generating ${phrases.length} phrase clips (voice ${VOICE}, ${MODEL}, speed ${speed})${MOCK ? ' [mock]' : ''}`);
  result = await generate(speed);
  timings = buildTimings({measured: result.measured});
  console.log(`  timeline: ${timings.totalSeconds.toFixed(2)} s`);
  if (timings.totalSeconds <= LIMIT) break;
  if (speed >= 1.15) throw new Error(`Still ${timings.totalSeconds.toFixed(2)} s at speed ${speed}; shorten pauses in scripts/lib.mjs or pick a faster voice.`);
  speed = Math.round((speed + 0.05) * 100) / 100;
}

// Mix every clip at its phrase start into one frame-0-aligned track.
const all = timings.scenes.flatMap((s) => s.phrases);
const args = ['-y', '-loglevel', 'error'];
all.forEach((p) => args.push('-i', result.files[p.id]));
const filters = all.map((p, i) => `[${i}:a]aresample=44100,adelay=${Math.round(p.voiceStart * 1000)}:all=1[a${i}]`);
filters.push(`${all.map((_, i) => `[a${i}]`).join('')}amix=inputs=${all.length}:normalize=0,apad,atrim=0:${timings.totalSeconds.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=9[out]`);
args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(ROOT, MOCK ? 'assets/.voiceover-mock.mp3' : 'assets/voiceover.mp3'));
execFileSync('ffmpeg', args);

if (MOCK) {
  console.log('Mock OK: mixed assets/.voiceover-mock.mp3; timings.json left unchanged.');
} else {
  fs.writeFileSync(path.join(ROOT, 'data/voice-measured.json'), JSON.stringify(result.measured, null, 2) + '\n');
  writeText('timings.json', JSON.stringify(timings, null, 2) + '\n');
  writeScript(timings);
  console.log(`Wrote assets/voiceover.mp3, data/voice-measured.json, timings.json (${timings.totalSeconds.toFixed(2)} s)`);
}
