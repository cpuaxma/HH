import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Episode, LAYOUT, MOTION} from './config';
import {EASE_IN_OUT, mix, prog, springAt} from './lib/anim';
import {buildTimeline} from './lib/timeline';
import {Background} from './components/Background';
import {Card} from './components/Card';
import {ChiliStem} from './components/ChiliStem';
import {EndCard} from './components/EndCard';
import {FontGate} from './components/FontGate';
import {Footer} from './components/Footer';
import {Headline} from './components/Headline';
import {HeroStage, heroChangeFrames} from './components/HeroStage';
import {Label} from './components/Label';
import {QaProbe} from './components/QaProbe';
import {SoundTrack} from './components/SoundTrack';
import {TopBar} from './components/TopBar';

export type OneTipProps = {episode: Episode; qa?: boolean};

const Reel: React.FC<OneTipProps> = ({episode, qa}) => {
  const frame = useCurrentFrame();
  const tl = buildTimeline(episode);
  const ec = tl.endCard;
  const {card} = LAYOUT;

  // Main layout leaves as the end card arrives.
  const mainOut = prog(frame, ec.start - 4, 12, EASE_IN_OUT);
  const toRed = prog(frame, ec.start, MOTION.endCardBgShift, EASE_IN_OUT);

  // Card: soft spring in from 0.96, then a gentle pulse whenever the hero type changes.
  const cardIn = springAt(frame, 0, MOTION.cardSpring);
  let cardScale = mix(MOTION.cardFrom, 1, cardIn);
  for (const b of heroChangeFrames(episode.scenes, tl)) {
    if (frame < b - 6 || frame > b + 40) continue;
    const dip = frame < b ? prog(frame, b - 6, 6) : 1 - springAt(frame, b, MOTION.cardSpring);
    cardScale *= mix(1, MOTION.cardPulse, dip);
  }
  const cardOpacity = prog(frame, 0, 8);
  const topIn = prog(frame, 0, 12);

  return (
    <AbsoluteFill data-qa-root="" style={{overflow: 'hidden'}}>
      <Background toRed={toRed} glowPulse={0.9 + 0.1 * Math.sin(frame / 40)} />

      {mainOut < 1 ? (
        <AbsoluteFill style={{opacity: 1 - mainOut, transform: `scale(${mix(1, 0.97, mainOut)})`}}>
          <TopBar tag={episode.tag} opacity={topIn} y={(1 - topIn) * -12} />
          <Card scale={cardScale} opacity={cardOpacity}>
            <HeroStage scenes={episode.scenes} tl={tl} frame={frame} />
            {episode.scenes.map((s, i) => {
              const t = tl.scenes[i];
              if (!s.label || frame < t.start - 2 || frame >= t.end + 2) return null;
              const o = prog(frame, t.start + (i === 0 ? 4 : 2), 10) * (1 - prog(frame, t.end - 8, 8));
              return (
                <div key={s.id} style={{position: 'absolute', left: card.padding, top: 40, opacity: o}}>
                  <Label qa="card-label">{s.label}</Label>
                </div>
              );
            })}
            <ChiliStem variant="corner" progress={prog(frame, 8, 30)} width={104} height={104} strokeWidth={3} style={{position: 'absolute', right: 26, top: 26}} />
          </Card>
          <ChiliStem
            variant="divider"
            progress={prog(frame, 6, 28)}
            width={LAYOUT.divider.width}
            height={44}
            strokeWidth={3}
            style={{position: 'absolute', left: LAYOUT.safe.x0, top: LAYOUT.divider.y - 22}}
          />
          {episode.scenes.map((s, i) => {
            const t = tl.scenes[i];
            if (frame < t.start || frame >= t.end + 1) return null;
            const isLast = i === episode.scenes.length - 1;
            return (
              <Headline
                key={s.id}
                lines={s.headline}
                frame={frame - t.start - MOTION.headlineDelay}
                exitAt={isLast ? undefined : t.duration - MOTION.headlineExit - MOTION.headlineDelay}
              />
            );
          })}
          <Footer opacity={prog(frame, 6, 14)} />
        </AbsoluteFill>
      ) : null}

      <Sequence from={ec.start} durationInFrames={ec.duration} layout="none">
        <EndCard cfg={episode.endCard} local={frame - ec.start} />
      </Sequence>

      <SoundTrack episode={episode} tl={tl} />
      {qa ? <QaProbe /> : null}
    </AbsoluteFill>
  );
};

export const OneTip: React.FC<OneTipProps> = (props) => (
  <FontGate>
    <Reel {...props} />
  </FontGate>
);
