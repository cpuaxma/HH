import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import './fonts';
import {MEDIA, PARTICLES, SCENES, TOTAL_FRAMES, f, sceneById} from './timeline';
import {SceneArt} from './components/SceneArt';
import {Particles} from './components/Particles';
import {Grain} from './components/Grain';
import {Counter} from './components/Counter';
import {Tags} from './components/Tags';
import {Captions} from './components/Captions';
import {EndCard} from './components/EndCard';
import {Sound} from './components/Sound';

const XF = 10; // crossfade frames into the next scene

const Fade: React.FC<{children: React.ReactNode; first: boolean}> = ({children, first}) => {
  const frame = useCurrentFrame();
  const o = first ? 1 : interpolate(frame, [0, XF], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const Reel: React.FC = () => {
  const s2 = sceneById('s2'), s7 = sceneById('s7'), s8 = sceneById('s8');
  const endAt = s8.endcard ?? s8.start + 1.7;
  return (
    <AbsoluteFill style={{backgroundColor: '#0a1220'}}>
      {SCENES.map((s, i) => {
        const from = Math.max(0, f(s.start) - (i ? XF : 0));
        const dur = Math.min(TOTAL_FRAMES, f(s.end) + XF) - from;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur}>
            <Fade first={i === 0}>
              <SceneArt id={s.id} frames={dur} />
              <Particles kind={PARTICLES[s.id]} seed={s.id} />
            </Fade>
          </Sequence>
        );
      })}
      <Grain />
      <Counter hideAt={s8.start + 0.3} />
      <Tags scene="s2" from={s2.start} until={s2.end + 0.1} />
      <Tags scene="s7" from={s7.start} until={s7.end + 0.3} />
      <Sequence from={f(endAt)}><EndCard /></Sequence>
      <Captions />
      {MEDIA.art === 'placeholder' || !MEDIA.vo ? (
        <div style={{position: 'absolute', top: 60, left: 40, padding: '8px 16px', background: 'rgba(181,82,59,0.9)', color: '#fff',
          fontFamily: 'sans-serif', fontSize: 26, borderRadius: 8}}>
          DRAFT · {MEDIA.art === 'placeholder' ? 'placeholder art' : 'final art'} · {MEDIA.vo ? 'VO' : 'no VO'}
        </div>
      ) : null}
      <Sound />
    </AbsoluteFill>
  );
};
