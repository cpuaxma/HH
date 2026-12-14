// The sound design as data: the Arabic voiceover lines plus every sound effect, each cued from the same
// constants the visuals use (scene exports, BEATS, TRANSITIONS), so retiming a beat moves its sound too.
// Sound effects only: there is no music anywhere in the mix.
import React from 'react';
import {Audio} from '@remotion/media';
import {Sequence, staticFile} from 'remotion';
import {HOOK} from './scenes/Hook';
import {GOLD} from './scenes/GoldRare';
import {BTC, tickTimes} from './scenes/BtcRare';
import {DIFF} from './scenes/Difference';
import {TIME} from './scenes/TimeTest';
import {CTA} from './scenes/Cta';
import {BEATS, SCENES, TRANSITIONS, VIDEO, VO} from './theme';

/** Overall level of the effects (0–1) under the voice. */
export const SFX_MASTER = 0.75;
export const VO_VOLUME = 1.0;

type Cue = {at: number; sfx: string; v: number};
const c = (at: number, sfx: string, v: number): Cue => ({at, sfx, v});

export const getCues = (): Cue[] => {
  const q: Cue[] = [];
  // ---- Transitions
  TRANSITIONS.forEach((tr, i) => {
    if (tr.kind === 'glitch') q.push(c(tr.at - 0.12, `glitch-${i % 3}`, 0.6));
    else q.push(c(tr.at - 0.32, 'streak', 0.6));
  });

  // ---- 1 · Hook
  q.push(c(0.12, 'whoosh', 0.45));
  q.push(c(BEATS.slam - 0.01, 'impact-deep', 1.0));
  q.push(c(BEATS.slam, 'zap', 0.55));
  q.push(c(BEATS.slam + 0.03, 'shockwave', 0.55));
  for (let i = 0; i < 11; i += 2) q.push(c(BEATS.slam + 0.25 + i * 0.16, `neon-${i % 3}`, 0.16));
  q.push(c(HOOK.tagGold - 0.35, 'assemble', 0.35));
  q.push(c(HOOK.tagGold, 'neon-0', 0.28));
  q.push(c(HOOK.tagBtc - 0.35, 'assemble', 0.35));
  q.push(c(HOOK.tagBtc, 'chirp', 0.3));
  q.push(c(HOOK.tagsOut, 'dissolve', 0.4));
  q.push(c(HOOK.title1, 'glitch-0', 0.55));
  q.push(c(HOOK.title1 + 0.02, 'neon-1', 0.35));
  q.push(c(HOOK.title2, 'glitch-1', 0.45));
  q.push(c(HOOK.titleOut, 'dissolve', 0.45));

  // ---- 2 · Gold is rare
  q.push(c(GOLD.doorUnlock, 'clunk', 0.7));
  q.push(c(GOLD.doorOpen, 'vault-hiss', 0.6));
  q.push(c(GOLD.doorOpen + 0.05, 'whoosh', 0.35));
  [0.95, 1.3, 1.6].forEach((d, i) => q.push(c(SCENES.goldRare[0] + d, `clink-${i}`, 0.32)));
  q.push(c(GOLD.rare, 'neon-2', 0.35));
  q.push(c(GOLD.rare + 0.02, 'clink-0', 0.4));
  q.push(c(GOLD.whip - 0.06, 'whip', 0.7));
  q.push(c(GOLD.printStart, 'printer', 0.5));
  GOLD.sparks.forEach((at) => q.push(c(at, 'sparks', 0.5)));
  q.push(c(GOLD.error, 'error', 0.75));
  q.push(c(GOLD.error, 'zap', 0.35));
  q.push(c(GOLD.textOut, 'dissolve', 0.4));

  // ---- 3 · Bitcoin is rare
  q.push(c(BTC.panelAt - 0.4, 'assemble', 0.4));
  q.push(c(BTC.panelAt, 'neon-0', 0.25));
  q.push(c(BTC.rareText, 'neon-1', 0.3));
  q.push(c(BTC.countStart, 'ticks', 0.55));
  const spawns = tickTimes(70);
  for (let i = 0; i < 70; i += 7) q.push(c(spawns[i] - 0.63, 'data-swish', 0.18));
  q.push(c(BTC.lockDrop - 0.05, 'whoosh', 0.35));
  q.push(c(BTC.lock - 0.01, 'lock', 1.0));
  q.push(c(BTC.lock + 0.02, 'shockwave', 0.35));
  q.push(c(BTC.lock + 0.12, 'neon-2', 0.3));
  q.push(c(BTC.textOut, 'dissolve', 0.4));

  // ---- 4 · The difference
  q.push(c(DIFF.strike - 0.06, 'swoosh', 0.6));
  q.push(c(DIFF.strike, 'lightning', 0.7));
  q.push(c(DIFF.holoAt, 'assemble', 0.35));
  q.push(c(DIFF.pulseL, 'metal-ring', 0.6));
  q.push(c(DIFF.textL, 'neon-0', 0.25));
  q.push(c(DIFF.pulseR, 'chirp', 0.55));
  q.push(c(DIFF.textR, 'neon-1', 0.25));
  q.push(c(DIFF.pulseR2, 'chirp', 0.4));
  q.push(c(DIFF.textOut, 'dissolve', 0.4));

  // ---- 5 · Time test
  q.push(c(TIME.sweep[0] - 0.05, 'timewarp', 0.75));
  q.push(c(TIME.sweep[0] + 1.6, 'whoosh', 0.3));
  q.push(c(TIME.goldLabel, 'neon-2', 0.22));
  q.push(c(TIME.btcAt - 0.3, 'assemble', 0.35));
  q.push(c(TIME.btcAt, 'chirp', 0.35));
  for (let i = 0; i < 7; i++) q.push(c(TIME.qAt + i * 0.07, `blip-${i % 3}`, 0.22));
  q.push(c(TIME.prove, 'swoosh', 0.3));
  q.push(c(TIME.check, 'chime', 0.6));
  q.push(c(TIME.textOut, 'dissolve', 0.35));

  // ---- 6 · Call to action
  const p0 = CTA.orbitStart;
  const span = CTA.merge - p0;
  for (let k = 1; k <= 4; k++) {
    // orbit angle θ(p) = 2π·2.3·p^1.7 + 0.6 crosses kπ (objects pass each other)
    const p = Math.pow((k * Math.PI - 0.6) / (4.6 * Math.PI), 1 / 1.7);
    if (p < 1) q.push(c(p0 + p * span - 0.15, 'orbit-pass', 0.3));
  }
  q.push(c(CTA.merge - 2.0, 'riser', 0.7));
  q.push(c(CTA.question, 'neon-0', 0.3));
  q.push(c(CTA.merge - 0.45, 'assemble', 0.35));
  q.push(c(CTA.merge - 0.01, 'final-hit', 1.0));
  q.push(c(CTA.merge + 0.02, 'shockwave', 0.45));
  q.push(c(CTA.wordmark, 'glitch-1', 0.45));
  q.push(c(CTA.wordmark + 0.02, 'neon-1', 0.3));
  q.push(c(CTA.comments, 'neon-2', 0.25));
  q.push(c(CTA.comments + 0.2, 'chirp', 0.3));
  return q;
};

/** Rain level by scene (outdoor scenes louder). */
const rainVolume = (t: number) => {
  const s = SCENES;
  const k = t < s.goldRare[0] ? 0.42 : t < s.difference[0] ? 0.16 : t < s.cta[0] ? 0.2 : 0.38;
  const tail = t > VIDEO.seconds - 0.6 ? (VIDEO.seconds - t) / 0.6 : 1;
  return k * tail * SFX_MASTER;
};

export const Sound: React.FC = () => {
  const fps = VIDEO.fps;
  const rainFrom = Math.round(BEATS.slam * fps);
  return (
    <>
      {VO.map((line, i) => (
        <Sequence key={`vo${i}`} from={Math.round(line.at * fps)} layout="none">
          <Audio src={staticFile(line.file)} volume={VO_VOLUME} />
        </Sequence>
      ))}
      <Sequence from={rainFrom} layout="none">
        <Audio src={staticFile('sfx/rain.wav')} volume={(f) => rainVolume(BEATS.slam + f / fps)} />
      </Sequence>
      {getCues().map((cue, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(cue.at * fps))} layout="none">
          <Audio src={staticFile(`sfx/${cue.sfx}.wav`)} volume={cue.v * SFX_MASTER} />
        </Sequence>
      ))}
    </>
  );
};
