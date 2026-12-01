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
import {S1Intro} from './scenes/S1Intro';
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
  // a low bass hit under every caption slam
  const bass: [number, number][] = [
    [BEAT.hookOne, 0.8],
    [BEAT.hookQ, 1],
    [BEAT.same1, 0.75],
    [BEAT.same2, 0.85],
    [BEAT.leftCap2, 0.7],
    [BEAT.waited, 0.85],
    [CUT.payoff + 2, 0.85],
    [BEAT.score1, 0.8],
    [BEAT.score2, 0.9],
    [BEAT.endTitle, 1],
  ];
  // whoosh peaks ~11 frames in, so start it just ahead of each cut
  const whooshes = [CUT.left, CUT.right, CUT.score, CUT.end];
  return (
    <>
      <Audio src={sfx('beat')} volume={0.32} />
      {bass.map(([at, v], i) => (
        <Sfx key={`b${i}`} at={at} name="bass" volume={v * 0.68} />
      ))}
      {whooshes.map((c, i) => (
        <Sfx key={`w${i}`} at={c - 10} name="whoosh" volume={0.5} />
      ))}
      {/* frantic typing: under the split screen, louder once we zoom in on him */}
      <Sfx at={0} name="keys" volume={0.38} dur={CUT.left + 2} />
      <Sfx at={CUT.left + 2} name="keys" volume={0.6} dur={CUT.right - CUT.left - 4} trimBefore={20} />
      {/* a tick for every trade: the hook burst, then his twenty clicks */}
      {BEAT.hookTrades.map((a, i) => (
        <Sfx key={`h${i}`} at={a} name="tick" volume={0.3} />
      ))}
      {BEAT.leftTrades.map((a, i) => (
        <Sfx key={`t${i}`} at={a} name="tick" volume={0.26 + (i % 3) * 0.04} />
      ))}
      {/* calendar flips: one soft key each */}
      {BEAT.days.slice(1).map((a, i) => (
        <Sfx key={`d${i}`} at={a} name="keys" volume={0.9} dur={3} />
      ))}
      {/* price touches his line, then the one BUY click */}
      <Sfx at={BEAT.touch} name="tick" volume={0.45} />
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
      <Shot id="s1-intro" from={0} to={CUT.left} exit="zoom" exitOrigin={[270, 980]}>
        <S1Intro />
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
