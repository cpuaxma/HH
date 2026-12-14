import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {C, PAGE, PW, PH} from './theme';
import {OPEN, SCENES, TURN} from './timeline';
import {clamp, easeIn, easeIO, prog, tween} from './motion';
import {Desk, BookBody, PageFinish, Cover, CurlFlap, curl, polyCss} from './components/Book';
import {Grain} from './components/Paper';
import {Burst} from './components/Fx';
import {Soundtrack} from './sound';
import {S1Hook} from './scenes/S1Hook';
import {S2Gold} from './scenes/S2Gold';
import {S3Born} from './scenes/S3Born';
import {S4Scarcity} from './scenes/S4Scarcity';
import {S5Difference} from './scenes/S5Difference';
import {S6Honest} from './scenes/S6Honest';
import {S7Question} from './scenes/S7Question';
import {S8End, CLOSE, coverAngle8} from './scenes/S8End';

const PAGES = [S1Hook, S2Gold, S3Born, S4Scarcity, S5Difference, S6Honest, S7Question];



const openAngle = (f: number) => (f < OPEN.lift ? tween(f, [0, OPEN.lift], [0, 7], easeIO) : tween(f, [OPEN.lift, OPEN.slam], [7, 180], easeIn));

/** Runs a scene with its own local frame (Sequence), only while it is on the page. */
const PageScene: React.FC<{i: number; f: number}> = ({i, f}) => {
  const sc = SCENES[i];
  const last = i === PAGES.length - 1;
  const end = last ? SCENES[7].start + CLOSE + 2 : sc.end;
  if (f < sc.start || f >= end) return null;
  const Comp = PAGES[i];
  const next = SCENES[i + 1];
  const turning = !last && f >= next.start;
  const e = turning ? prog(f, next.start, TURN, easeIO) : 0;
  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 20 - i, clipPath: turning ? polyCss(curl(e).flat) : undefined}}>
      <Sequence from={sc.start} durationInFrames={end - sc.start} layout="none">
        <SceneFrame Comp={Comp} />
      </Sequence>
    </div>
  );
};

const SceneFrame: React.FC<{Comp: React.FC<{f: number}>}> = ({Comp}) => {
  const f = useCurrentFrame();
  return <Comp f={f} />;
};

export const Video: React.FC = () => {
  const f = useCurrentFrame();
  const s8 = SCENES[7].start;
  const angle = f < s8 ? openAngle(f) : coverAngle8(f - s8);
  const turn = SCENES.slice(1, 7).find((s) => f >= s.start && f < s.start + TURN);
  const e = turn ? prog(f, turn.start, TURN, easeIO) : 0;
  // golden flash as the book slams open
  const flash = f < 40 ? tween(f, [OPEN.slam - 3, OPEN.slam + 1, OPEN.slam + 22], [0, 1, 0]) : 0;
  // the closing cover darkens the page beneath it
  const closeShade = f >= s8 ? clamp(1 - angle / 180) * 0.6 : 0;
  return (
    <AbsoluteFill style={{backgroundColor: C.indigo}}>
      <Desk f={f} />
      <BookBody />
      <div style={{position: 'absolute', left: PAGE.x, top: PAGE.y, width: PW, height: PH, overflow: 'hidden', borderRadius: 6, background: C.indigo, isolation: 'isolate'}}>
        {PAGES.map((_, i) => (
          <PageScene key={i} i={i} f={f} />
        ))}
        <div style={{position: 'absolute', inset: 0, zIndex: 30, pointerEvents: 'none'}}>
          <PageFinish />
          {closeShade > 0 && <div style={{position: 'absolute', inset: 0, background: '#05051a', opacity: closeShade}} />}
        </div>
      </div>
      {turn && <CurlFlap e={e} />}
      {flash > 0 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(60% 45% at 50% 50%, #fff8e0 0%, ${C.gold} 35%, ${C.gold}00 75%)`,
            mixBlendMode: 'screen',
            opacity: flash,
          }}
        />
      )}
      <div style={{position: 'absolute', left: PAGE.x, top: PAGE.y, width: PW, height: PH}}>
        <Burst f={f} at={OPEN.slam} x={PW / 2} y={PH * 0.45} n={46} speed={44} life={34} size={13} seed="open" />
      </div>
      <Cover f={f} angle={angle}>
        {f >= s8 && (
          <Sequence from={s8} layout="none">
            <SceneFrame Comp={S8End} />
          </Sequence>
        )}
      </Cover>
      <Grain opacity={0.5} />
      <Soundtrack />
    </AbsoluteFill>
  );
};
