import React from 'react';
import {AbsoluteFill, Sequence, getStaticFiles, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {AUDIO, CLICK_SFX_AT, POP_SFX_AT, SCENES, SCENE_ORDER, SceneId, TOTAL_SEC, TRANSITION_SEC} from './config';
import {C} from './theme';
import {sec, easeInOut} from './lib/anim';
import {PaperDefs, GrainOverlay, PaperCard} from './components/Paper';
import {Subtitles} from './components/Subtitles';
import {SceneEntrance} from './components/Transition';
import {S1Hook} from './scenes/S1Hook';
import {S2Change} from './scenes/S2Change';
import {S3Pause} from './scenes/S3Pause';
import {S4Changes} from './scenes/S4Changes';
import {S5Caution} from './scenes/S5Caution';
import {S6Risk} from './scenes/S6Risk';
import {S7Cta} from './scenes/S7Cta';

const COMPONENTS: Record<SceneId, React.FC> = {
  hook: S1Hook,
  change: S2Change,
  pause: S3Pause,
  changes: S4Changes,
  caution: S5Caution,
  risk: S6Risk,
  cta: S7Cta,
};

const TR = sec(TRANSITION_SEC);

const SceneSlot: React.FC<{id: SceneId; index: number; dur: number}> = ({id, index, dur}) => {
  const frame = useCurrentFrame();
  const nextId = SCENE_ORDER[index + 1];
  const exit = nextId ? easeInOut(Math.min(1, Math.max(0, (frame - dur) / TR))) : 0;
  const Comp = COMPONENTS[id];
  return (
    <SceneEntrance
      kind={SCENES[id].transition}
      frame={frame}
      dur={TR}
      exit={exit}
      exitKind={nextId ? SCENES[nextId].transition : 'none'}
    >
      <Comp />
    </SceneEntrance>
  );
};

/** Small English brand tag just below the top safe zone (hidden on the CTA). */
const BrandTag: React.FC = () => {
  const frame = useCurrentFrame();
  const ctaF = sec(SCENES.cta.start);
  const o = interpolate(frame, [0, 12, ctaF - 4, ctaF + 4], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (o <= 0) return null;
  return (
    <PaperCard
      x={540}
      y={276}
      w={210}
      h={44}
      color={C.bg3}
      filter="paperSm"
      opacity={o}
      radius={6}
      style={{direction: 'ltr', fontWeight: 800, fontSize: 24, color: C.gold, letterSpacing: 1.5}}
    >
      Miran Gold
    </PaperCard>
  );
};

const has = (name: string) => getStaticFiles().some((f) => f.name === name);

const Soundtrack: React.FC = () => {
  const total = sec(TOTAL_SEC);
  const hasVo = has(AUDIO.voiceover.file);
  const hasMusic = has(AUDIO.music.file);
  const m = AUDIO.music;
  const musicLevel = hasVo ? m.volumeUnderVo : m.volumeAlone;
  const sfxOk = AUDIO.sfx.enabled;
  const sfx = (file: string, at: number, key: string, vol = 1) =>
    has(file) ? (
      <Sequence key={key} from={Math.max(0, sec(at))} durationInFrames={sec(1.5)} layout="none">
        <Audio src={staticFile(file)} volume={AUDIO.sfx.volume * vol} />
      </Sequence>
    ) : null;
  return (
    <>
      {hasMusic ? (
        <Audio
          src={staticFile(m.file)}
          volume={(f) =>
            musicLevel *
            interpolate(f, [0, sec(m.fadeInSec), total - sec(m.fadeOutSec), total], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      ) : null}
      {hasVo ? (
        <Sequence from={sec(AUDIO.voiceover.offsetSec)} layout="none">
          <Audio src={staticFile(AUDIO.voiceover.file)} volume={AUDIO.voiceover.volume} />
        </Sequence>
      ) : null}
      {sfxOk
        ? [
            ...SCENE_ORDER.slice(1).map((id) => sfx(AUDIO.sfx.whoosh, SCENES[id].start - 0.05, `w-${id}`, 0.8)),
            ...POP_SFX_AT.map((t, i) => sfx(AUDIO.sfx.pop, t, `p-${i}`, 0.7)),
            ...CLICK_SFX_AT.map((t, i) => sfx(AUDIO.sfx.click, t, `c-${i}`, 1)),
          ]
        : null}
    </>
  );
};

export const Reel: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <PaperDefs />
    {SCENE_ORDER.map((id, i) => {
      const from = sec(SCENES[id].start);
      const dur = sec(SCENES[id].end) - from;
      const extra = i < SCENE_ORDER.length - 1 ? TR : 0;
      return (
        <Sequence key={id} from={from} durationInFrames={dur + extra} name={id}>
          <SceneSlot id={id} index={i} dur={dur} />
        </Sequence>
      );
    })}
    <BrandTag />
    <Subtitles />
    <GrainOverlay />
    <Soundtrack />
  </AbsoluteFill>
);
