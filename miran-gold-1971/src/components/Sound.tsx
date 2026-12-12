import {Audio, Sequence, interpolate, staticFile} from 'remotion';
import {MEDIA, MOVES, SCENES, TOTAL_FRAMES, f} from '../timeline';

// Sound effects only, no music. Scene cues come from data/timeline.json; landing sounds follow the counter.
const SFX_MASTER = MEDIA.vo ? 0.6 : 0.9;
type Cue = {t: number; id: string; vol: number; dur?: number};

const cues: Cue[] = [
  ...SCENES.flatMap((s) => s.sfx as Cue[]),
  ...MOVES.flatMap((m) => (m.land ?? []).map((l) => ({t: m.at + m.dur + l.dt, id: l.id, vol: l.vol}))),
];

export const Sound: React.FC = () => (
  <>
    {MEDIA.vo ? <Audio src={staticFile('vo/vo.wav')} /> : null}
    {cues.map((c, i) => {
      const from = Math.max(0, f(c.t));
      const len = c.dur ? f(c.dur) : TOTAL_FRAMES - from;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, Math.min(len, TOTAL_FRAMES - from))} layout="none">
          <Audio src={staticFile(`sfx/${c.id}.wav`)}
            volume={(fr) => c.vol * SFX_MASTER * (c.dur ? interpolate(fr, [0, 8, len - 20, len], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1)} />
        </Sequence>
      );
    })}
  </>
);
