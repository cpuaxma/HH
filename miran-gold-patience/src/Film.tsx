import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import './fonts';
import {Plate} from './components/Plate';
import {Grade} from './components/Grade';
import {Caption} from './components/Caption';
import {Counter} from './components/Counter';
import {Slate} from './components/Slate';
import {EndCard} from './components/EndCard';
import {CAPTIONS} from './strings';
import {CHARCOAL, GOLD_HI} from './theme';
import {FPS, TL, f} from './time';

const XFADE = 0.33; // seconds each shot dissolves in over the previous one

const ShotIn: React.FC<{children: React.ReactNode; fadeFrames: number}> = ({children, fadeFrames}) => {
  const frame = useCurrentFrame();
  const o = fadeFrames ? interpolate(frame, [0, fadeFrames], [0, 1], {extrapolateRight: 'clamp'}) : 1;
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

// Gold light bloom on the "light returns" cut (2000 -> 2010).
const Bloom: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const o = interpolate(t, [17.85, 18.05, 18.9], [0, 0.55, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (o <= 0) return null;
  return <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 50% at 50% 55%, ${GOLD_HI}, transparent 75%)`, opacity: o, mixBlendMode: 'screen'}} />;
};

export const Film: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: CHARCOAL}}>
      {TL.shots.map((s, i) => {
        const from = i === 0 ? 0 : f(s.start - XFADE);
        const dur = f(s.end) - from;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur} name={`Shot ${s.id}`}>
            <ShotIn fadeFrames={i === 0 ? 0 : f(XFADE)}>
              <Plate shot={s.id} length={dur} />
            </ShotIn>
          </Sequence>
        );
      })}
      <Bloom />
      <Grade />
      <Counter />
      <Slate />
      <EndCard />
      {TL.captions.map((c) => (
        <Caption key={c.key} text={CAPTIONS[c.key]} start={c.start} end={c.end} y={c.key === 'moral' ? 1170 : 1240} hold={c.key === 'moral'} />
      ))}
      <Audio src={staticFile('audio/sfx_track.wav')} />
    </AbsoluteFill>
  );
};
