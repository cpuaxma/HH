// Shared helpers for the build scripts: tokenizer, fact lookup, LTR isolates, pacing rules.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
export const writeText = (p, s) => fs.writeFileSync(path.join(ROOT, p), s);

export const LRI = '⁦';
export const PDI = '⁩';
export const iso = (s) => `${LRI}${s}${PDI}`;

export const FPS = 30;

/** Readability + pacing rules. timings.json echoes these so the renderer and validator use the same values. */
export const RULES = {
  fps: FPS,
  transitionSeconds: 0.5,
  holdAfterVoiceSeconds: 1.0,
  minPhraseSeconds: 2.5,
  minCardSeconds: 3.0,
  maxTotalSeconds: 60.0,
  firstVoiceLeadSeconds: 0.3, // hook: title lands first
  voiceLeadSeconds: 0.3, // other scenes: voice starts as the paper wipe settles
  maxLines: 2,
  maxWordsPerLine: 7,
};

/** Pauses (seconds) after punctuation: calm news-anchor delivery. */
export const PAUSE = {'...': 0.45, '…': 0.45, '!': 0.4, '؟': 0.4, '?': 0.4, '.': 0.35, '،': 0.16, ',': 0.16, '': 0.0};

export const getFact = (facts, key) => {
  const [group, num] = key.split('.');
  const f = facts.facts[group]?.numbers?.[num];
  if (!f) throw new Error(`facts.json has no number "${key}"`);
  return f;
};

const ARABIC_LETTER = /[ء-يٱ-ۓ]/g;
const letters = (s) => (s.match(ARABIC_LETTER) || []).length || s.replace(/[^A-Za-z]/g, '').length * 0.8;

/** Estimated spoken length of a word (seconds) at a calm MSA news-anchor pace. */
export const estimateWord = (spoken) =>
  spoken.split(/\s+/).filter(Boolean).reduce((s, w) => s + 0.12 + 0.058 * letters(w), 0);

/**
 * Split a phrase from data/script-source.json into tokens:
 * {text, kind: 'word'|'number'|'latin', fact?, spoken, punct}
 */
export function tokenize(phrase, facts) {
  const re = /\[([^\]]+)\]([^\s]*)|\{([a-z_]+\.[a-z_]+)(?:\|([^}]+))?\}([^\s]*)|([^\s]+)/g;
  const out = [];
  let m;
  let br = false;
  while ((m = re.exec(phrase))) {
    if (m[6] === '/') {
      br = true; // line break inside the subtitle card
      continue;
    }
    if (m[1]) {
      out.push({text: m[1], kind: 'latin', spoken: m[1], punct: m[2] || ''});
    } else if (m[3]) {
      const f = getFact(facts, m[3]);
      if (f.onScreen === false) throw new Error(`${m[3]} is marked onScreen:false`);
      out.push({text: f.display, kind: 'number', fact: m[3], spoken: m[4] || f.display, punct: m[5] || ''});
    } else {
      const w = m[6];
      const pm = w.match(/^(.*?)((?:\.\.\.|…|[!؟?.،,])*)$/);
      out.push({text: pm[1], kind: 'word', spoken: pm[1], punct: pm[2] || ''});
    }
    if (br) {
      out[out.length - 1].br = true;
      br = false;
    }
  }
  return out;
}

export const pauseAfter = (punct) => {
  if (!punct) return PAUSE[''];
  if (punct.includes('...') || punct.includes('…')) return PAUSE['...'];
  return Math.max(...[...punct].map((c) => PAUSE[c] ?? PAUSE['']));
};

/** Display string (numbers + Latin wrapped in LRI…PDI). */
export const displayText = (tokens) =>
  tokens.map((t) => (t.kind === 'word' ? t.text : iso(t.text)) + t.punct).join(' ');

/** Text sent to TTS: spoken forms, no isolates. */
export const ttsText = (tokens) => tokens.map((t) => t.spoken + t.punct).join(' ');

export const round = (x) => Math.round(x * 1000) / 1000;
export const ceilFrame = (t) => Math.ceil(t * FPS - 1e-6) / FPS;
