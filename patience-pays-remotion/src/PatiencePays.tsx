// ============================================================================
//  EDIT ME: end-card constants
// ============================================================================
/** Series day shown on the end card ("DAY 5") */
export const DAY_NUMBER = 5;
/** Handle under the day number, e.g. "@yourhandle". Empty string hides it. */
export const HANDLE = '';
/** Logo file in public/ (e.g. "logo.png"), shown under the handle. null hides it. */
export const LOGO_FILE: string | null = null;
// ============================================================================

import React from 'react';
import {AbsoluteFill, Sequence, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {Atmosphere} from './components/Atmosphere';
import {Shot} from './components/Shot';
import {useFonts} from './fonts';
import {S1Hook} from './scenes/S1Hook';
import {S2Split, TRADES} from './scenes/S2Split';
import {S3Bleed} from './scenes/S3Bleed';
import {S4Setup} from './scenes/S4Setup';
import {S6Score} from './scenes/S6Score';
import {S7End} from './scenes/S7End';
import {C, CX} from './theme';
import {BEAT, CUT} from './timeline';

// ---------------------------------------------------------------- sound map
// All sounds are synthesized by scripts/make_sfx.py (no third-party samples).
const sfx = (name: string) => staticFile(`sfx/${name}.wav`);

const Sfx: React.FC<{at: number; name: string; volume?: number; dur?: number; trimBefore?: number}> = ({
  at,
  name,
  volume = 1,
  dur,
  trimBefore,
}) => (
  <Sequence from={at} durationInFrames={dur} layout="none" name={`sfx:${name}`}>
    <Audio src={sfx(name)} volume={volume} trimBefore={trimBefore} />
  </Sequence>
);

const SoundDesign: React.FC = () => {
  const bass: [number, number][] = [
    [BEAT.hook1, 1],
    [BEAT.hook2, 1],
    [BEAT.bleed1, 0.75],
    [BEAT.bleed2, 0.9],
    [BEAT.setupTitle, 0.8],
    [BEAT.payoffPunch, 0.85],
    [BEAT.score1, 0.8],
    [BEAT.score2, 0.9],
    [BEAT.endTitle, 1],
  ];
  // whoosh peaks ~11 frames in, so start it just ahead of each cut
  const whooshes = [CUT.split, CUT.left, CUT.right, CUT.score, CUT.end];
  const s3Toasts = [4, 13, 24, 33, 46, 57, 70, 81, 95].map((a) => CUT.left + a);
  return (
    <>
      <Audio src={sfx('beat')} volume={0.32} />
      {bass.map(([at, v], i) => (
        <Sfx key={`b${i}`} at={at} name="bass" volume={v * 0.68} />
      ))}
      {whooshes.map((c, i) => (
        <Sfx key={`w${i}`} at={c - 10} name="whoosh" volume={0.5} />
      ))}
      {/* frantic typing */}
      <Sfx at={CUT.split + 1} name="keys" volume={0.6} dur={CUT.left - CUT.split + 2} />
      <Sfx at={CUT.left + 2} name="keys" volume={0.32} dur={CUT.right - CUT.left - 4} trimBefore={20} />
      {/* a tick for every executed trade */}
      {TRADES.map((t, i) => (
        <Sfx key={`t${i}`} at={CUT.split + t.f} name="tick" volume={0.26 + (i % 3) * 0.04} />
      ))}
      {s3Toasts.map((a, i) => (
        <Sfx key={`t3${i}`} at={a} name="tick" volume={0.14} />
      ))}
      {/* checklist: one soft key each */}
      {BEAT.checks.map((a, i) => (
        <Sfx key={`c${i}`} at={a} name="keys" volume={0.9} dur={3} />
      ))}
      {/* the one BUY click */}
      <Sfx at={BEAT.buy} name="tick" volume={1} />
      {/* riser into the payoff, cash ding when the balance lands */}
      <Sfx at={CUT.payoff - 60} name="riser" volume={0.6} />
      <Sfx at={BEAT.countEnd} name="ding" volume={0.85} />
    </>
  );
};

// ---------------------------------------------------------------- picture
export const PatiencePays: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Shot id="s1-hook" from={0} to={CUT.split} exit="zoom" exitOrigin={[CX, 1050]}>
        <S1Hook />
      </Shot>
      <Shot id="s2-split" from={CUT.split} to={CUT.left} enter="zoom" exit="zoom" exitOrigin={[270, 980]}>
        <S2Split />
      </Shot>
      <Shot id="s3-left" from={CUT.left} to={CUT.right} enter="zoom" exit="whip" enterOrigin={[CX, 900]}>
        <S3Bleed />
      </Shot>
      <Shot id="s4-right" from={CUT.right} to={CUT.score} enter="whip" exit="zoomOut" push={0.06}>
        <S4Setup />
      </Shot>
      <Shot id="s6-score" from={CUT.score} to={CUT.end} enter="zoomOut" exit="zoom" exitOrigin={[CX, 900]}>
        <S6Score />
      </Shot>
      <Shot id="s7-end" from={CUT.end} to={CUT.out} enter="zoom" push={0.05}>
        <S7End day={DAY_NUMBER} handle={HANDLE} logo={LOGO_FILE} />
      </Shot>
      <Atmosphere />
      <SoundDesign />
    </AbsoluteFill>
  );
};
