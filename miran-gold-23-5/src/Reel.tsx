import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Background, Grain} from './components/Background';
import {HourRing} from './components/HourRing';
import {MotionBlurDefs} from './components/MotionBlurDefs';
import {RunningLine} from './components/RunningLine';
import {SfxTrack} from './components/SfxTrack';
import {Disclaimer} from './components/Text';
import {DiagonalStroke, TopBar} from './components/Widgets';
import {Captions, GoldCenter, MergeLayer, Outro, StocksCenter} from './scenes/Scenes';
import {goldRing, mergedRing, stocksRing} from './timeline';

export type ReelProps = {showBackground: boolean; withSfx?: boolean};

const Rings: React.FC = () => {
  const f = useCurrentFrame();
  const s = stocksRing(f);
  const g = goldRing(f);
  const m = mergedRing(f);
  const vs = Math.abs(stocksRing(f).x - stocksRing(f - 1).x);
  const vg = Math.abs(goldRing(f).x - goldRing(f - 1).x);
  return (
    <>
      <HourRing s={g} id="gold" blurX={vg} />
      <HourRing s={s} id="stocks" blurX={vs} />
      <HourRing s={m} id="merged" labels={f < 1590} />
    </>
  );
};

/** Global camera: continuous slow push + parallax drift, so nothing is ever static. */
const Stage: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const scale = 1 + 0.045 * (f / 1800);
  const x = Math.sin(f / 170) * 6;
  const y = Math.cos(f / 210) * 5;
  return <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale})`, transformOrigin: '50% 50%'}}>{children}</AbsoluteFill>;
};

export const Reel: React.FC<ReelProps> = ({showBackground, withSfx = false}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: showBackground ? undefined : 'transparent'}}>
      <MotionBlurDefs />
      {showBackground && <Background />}
      {f >= 1590 && <DiagonalStroke start={1596} />}
      <Stage>
        <RunningLine />
        <Rings />
        <StocksCenter />
        <GoldCenter />
        <MergeLayer />
        <Captions />
        <Outro />
      </Stage>
      <TopBar outAt={1592} />
      <Disclaimer switchAt={1600} />
      {showBackground && <Grain />}
      {withSfx && <SfxTrack />}
    </AbsoluteFill>
  );
};
