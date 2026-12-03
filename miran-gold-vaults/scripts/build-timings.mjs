// Builds timings.json + script.ar.txt from data/script-source.json and facts.json.
//
// Each phrase is a subtitle unit and a separate voice clip. Pacing:
//   - words: measured (data/voice-measured.json, written by generate-voiceover.mjs) or estimated
//   - natural pause after each phrase (punctuation-based), stretched so every phrase owns >= 2.5 s
//   - 1.0 s hold after each scene's last word, then a 0.5 s paper wipe that overlaps the next scene
//   - key-number cards appear as the number is spoken and stay until the wipe (>= 3 s, checked)
//
// Usage: node scripts/build-timings.mjs            (writes files)
//        import {buildTimings} from './build-timings.mjs'
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeRecordingScript} from './recording-script.mjs';
import {
  ROOT, RULES, FPS, readJson, writeText, tokenize, estimateWord, pauseAfter, displayText, ttsText, round, ceilFrame,
} from './lib.mjs';

const fr = (t) => Math.round(t * FPS);

export function loadMeasured() {
  const p = path.join(ROOT, 'data/voice-measured.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

export function buildTimings({measured = loadMeasured(), paceScale = 1} = {}) {
  const facts = readJson('facts.json');
  const src = readJson('data/script-source.json');
  const T = RULES.transitionSeconds;

  let sceneStart = 0;
  const scenes = [];

  src.scenes.forEach((sc, si) => {
    const isLast = si === src.scenes.length - 1;
    const voiceStart = sceneStart + (si === 0 ? RULES.firstVoiceLeadSeconds : RULES.voiceLeadSeconds);
    let cursor = voiceStart;
    const phrases = sc.phrases.map((raw, pi) => {
      const id = `${sc.id}-${pi + 1}`;
      const tokens = tokenize(raw, facts);
      const m = measured?.phrases?.[id];
      if (m && m.words.length !== tokens.length) {
        throw new Error(`${id}: measured ${m.words.length} words but script has ${tokens.length}. Re-run the voice-over.`);
      }
      // a measured clip may begin with a little silence: shift it so the first word lands on the cue
      const start = cursor;
      const clipStart = m?.lead ? start - m.lead : start;
      let t = start;
      const words = tokens.map((tok, wi) => {
        let ws, we;
        if (m) {
          ws = clipStart + m.words[wi].start;
          we = clipStart + m.words[wi].end;
        } else {
          ws = t;
          we = t + estimateWord(tok.spoken) * paceScale;
          t = we + (wi < tokens.length - 1 ? pauseAfter(tok.punct) : 0);
        }
        return {text: tok.text, kind: tok.kind, punct: tok.punct, ...(tok.fact ? {fact: tok.fact} : {}), ...(tok.br ? {br: true} : {}), start: ws, end: we};
      });
      const voiceEnd = m ? clipStart + m.duration : words[words.length - 1].end;
      const last = tokens[tokens.length - 1];
      const isSceneLast = pi === sc.phrases.length - 1;
      // Next phrase starts after a natural pause, but never before this one has had its 2.5 s.
      const naturalNext = voiceEnd + pauseAfter(last.punct);
      cursor = isSceneLast ? voiceEnd : Math.max(naturalNext, start + RULES.minPhraseSeconds);
      return {id, text: displayText(tokens), tts: ttsText(tokens), wordCount: tokens.length, lines: 1 + tokens.filter((t) => t.br).length, start, voiceStart: start, clipStart, voiceEnd, words};
    });

    const sceneVoiceEnd = phrases[phrases.length - 1].voiceEnd;
    // Hold the finished frame 1 s after the voice, then wipe (snap up to whole frames).
    // ...and never before the last phrase has had its 2.5 s on screen.
    // ...and never before every key-number card has had its 3 s.
    const lastPhrase = phrases[phrases.length - 1];
    const allWords = phrases.flatMap((p) => p.words);
    const cardStart = (key) => {
      const w = allWords.find((x) => x.fact === key);
      if (!w) throw new Error(`card ${key} is never spoken in scene ${sc.id}`);
      return Math.max(sceneStart + T, w.start - 0.15);
    };
    const transitionOutStart = ceilFrame(
      Math.max(
        sceneVoiceEnd + RULES.holdAfterVoiceSeconds,
        lastPhrase.start + RULES.minPhraseSeconds,
        ...(sc.cards || []).map((k) => cardStart(k) + RULES.minCardSeconds),
      ),
    );
    const sceneEnd = isLast ? transitionOutStart : transitionOutStart + T;

    // Subtitle display windows: each phrase stays until the next starts; the scene's last phrase
    // stays through the hold and leaves with the paper wipe.
    phrases.forEach((p, i) => {
      p.end = i < phrases.length - 1 ? phrases[i + 1].start : sceneEnd;
    });

    const cards = (sc.cards || []).map((key) => ({fact: key, start: cardStart(key), end: transitionOutStart}));

    scenes.push({
      id: sc.id,
      label: sc.label,
      ...(sc.title ? {title: sc.title} : {}),
      ...(sc.fact ? {fact: sc.fact} : {}),
      start: sceneStart,
      end: sceneEnd,
      from: fr(sceneStart),
      durationInFrames: fr(sceneEnd) - fr(sceneStart),
      voiceStart,
      voiceEnd: sceneVoiceEnd,
      transitionOutStart,
      phrases,
      cards,
    });
    sceneStart = transitionOutStart; // next scene enters under the wipe
  });

  const total = scenes[scenes.length - 1].end;
  const roundAll = (o) =>
    JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? round(v) : v)));

  const words = scenes.flatMap((s) => s.phrases.flatMap((p) => p.words));
  const speech = words.reduce((a, w) => a + w.end - w.start, 0);
  return roundAll({
    _readme:
      'Phrase-level timings for the master timeline (seconds from frame 0). Generated by scripts/build-timings.mjs; do not hand-edit. `source` says whether word times are estimated or measured from the real voice-over.',
    source: measured ? 'measured (voice-over clips)' : 'estimated (calm MSA news-anchor pace)',
    rules: RULES,
    pace: {scale: paceScale, wordsPerSecond: words.length / speech, speechSeconds: speech},
    totalSeconds: total,
    totalFrames: fr(total),
    scenes,
  });
}

/** Estimated mode: the slowest (calmest) pace whose timeline still fits under the limit. */
export function fitTimings(target = RULES.maxTotalSeconds - 0.15, {ignoreMeasured = false} = {}) {
  const measured = ignoreMeasured ? null : loadMeasured();
  if (measured) return buildTimings({measured});
  for (let p = 1; p >= 0.7; p = Math.round((p - 0.01) * 100) / 100) {
    const t = buildTimings({measured: null, paceScale: p});
    if (t.totalSeconds <= target) return t;
  }
  throw new Error('Script cannot fit the time limit even at a fast pace.');
}

export function writeScript(timings) {
  const fmt = (t) => t.toFixed(1);
  const lines = [
    '# Miran Gold: أغرب الأماكن التي تخفي فيها الدول ذهبها',
    '# Voice-over in Modern Standard Arabic (الفصحى). Calm, clear news-anchor delivery with short natural pauses between sentences.',
    '# Times are from timings.json. Numbers use Western digits inside LTR isolates (LRI…PDI).',
    '',
  ];
  for (const s of timings.scenes) {
    lines.push(`[${fmt(s.voiceStart)}-${fmt(s.voiceEnd)}s ${s.label}]`);
    lines.push(s.phrases.map((p) => p.text).join(' '));
    lines.push('');
  }
  writeText('script.ar.txt', lines.join('\n'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = fitTimings();
  writeText('timings.json', JSON.stringify(t, null, 2) + '\n');
  writeScript(t);
  writeRecordingScript(t);
  console.log(`timings.json (${t.source}, ${t.pace.wordsPerSecond.toFixed(2)} words/s): total ${t.totalSeconds.toFixed(2)} s, ${t.totalFrames} frames`);
  for (const s of t.scenes) {
    console.log(
      `  ${s.label.padEnd(9)} ${s.start.toFixed(2)}-${s.end.toFixed(2)}s  voice ${s.voiceStart.toFixed(2)}-${s.voiceEnd.toFixed(2)}  ` +
        s.phrases.map((p) => `${p.wordCount}w/${(p.end - p.start).toFixed(1)}s`).join(' '),
    );
  }
  if (t.totalSeconds > RULES.maxTotalSeconds) {
    console.error(`OVER ${RULES.maxTotalSeconds}s by ${(t.totalSeconds - RULES.maxTotalSeconds).toFixed(2)}s`);
    process.exitCode = 1;
  }
}
