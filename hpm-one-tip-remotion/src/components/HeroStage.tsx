import React from 'react';
import {LAYOUT, MOTION, PhoneScreen, Scene} from '../config';
import {EASE_IN, EASE_IN_OUT, mix, prog, springAt} from '../lib/anim';
import {TimedScene, Timeline} from '../lib/timeline';
import {ChartCard} from './ChartCard';
import {Checklist} from './Checklist';
import {CheckBadge, PHONE_SCREEN, PhoneMock} from './PhoneMock';
import {ActionScreen, SpeechBubble} from './screens/ActionScreen';
import {FeedScreen} from './screens/FeedScreen';
import {HookScreen} from './screens/HookScreen';
import {LogoIntroScreen} from './screens/LogoIntroScreen';
import {Stamp} from './Stamp';
import {TimerHero} from './TimerHero';

type Item = {scene: Scene; t: TimedScene};
type Run = {kind: Scene['hero']['kind']; items: Item[]; start: number; end: number};

// Consecutive scenes with the same hero kind share one persistent visual
// (e.g. the phone in scenes 4–8) and morph inside it instead of cutting.
export const buildRuns = (scenes: Scene[], tl: Timeline): Run[] => {
  const runs: Run[] = [];
  scenes.forEach((scene, i) => {
    const t = tl.scenes[i];
    const last = runs[runs.length - 1];
    if (last && last.kind === scene.hero.kind) {
      last.items.push({scene, t});
      last.end = t.end;
    } else runs.push({kind: scene.hero.kind, items: [{scene, t}], start: t.start, end: t.end});
  });
  return runs;
};

const activeIndex = (items: Item[], frame: number) => {
  let k = 0;
  items.forEach((it, i) => {
    if (frame >= it.t.start) k = i;
  });
  return k;
};

const W = LAYOUT.card.w;
const H = LAYOUT.card.h;

// ---------------------------------------------------------------- phone
const screenOf = (it: Item): PhoneScreen => (it.scene.hero as Extract<Scene['hero'], {kind: 'phone'}>).screen;

const renderScreen = (it: Item, prev: PhoneScreen | null, frame: number) => {
  const s = screenOf(it);
  const local = frame - it.t.start;
  const {w, h} = PHONE_SCREEN;
  switch (s.type) {
    case 'feed':
      return {screen: <FeedScreen local={local} w={w} h={h} />, overlay: null};
    case 'logoIntro':
      return {
        screen: <LogoIntroScreen local={local} w={w} h={h} logoText={s.logoText} stampAt={s.stampAt} />,
        overlay: <Stamp text={s.stamp} frame={local} at={s.stampAt} />,
      };
    case 'hook':
      return {screen: <HookScreen local={local} t={frame} w={w} h={h} lines={s.lines} />, overlay: null};
    case 'action': {
      const prevCaption = prev && prev.type === 'action' ? prev.caption : undefined;
      const prevBubble = prev && prev.type === 'action' ? prev.bubble : undefined;
      return {
        screen: <ActionScreen local={local} t={frame} w={w} h={h} timecode={s.timecode} caption={s.caption} enterCaption={!!s.caption && s.caption !== prevCaption} />,
        overlay: s.bubble ? <SpeechBubble text={s.bubble} local={local} enter={s.bubble !== prevBubble} /> : null,
      };
    }
  }
};

const PhoneRun: React.FC<{items: Item[]; frame: number}> = ({items, frame}) => {
  const k = activeIndex(items, frame);
  const cur = items[k];
  const prev = k > 0 ? items[k - 1] : null;

  // Horizontal position glides between per-scene targets.
  const shiftOf = (it: Item) => (it.scene.hero as Extract<Scene['hero'], {kind: 'phone'}>).shiftX ?? 0;
  let shift = shiftOf(items[0]);
  for (let j = 1; j < items.length; j++) shift = mix(shift, shiftOf(items[j]), springAt(frame, items[j].t.start, MOTION.cardSpring));

  const curR = renderScreen(cur, prev ? screenOf(prev) : null, frame);
  const morphing = prev && screenOf(prev).type !== screenOf(cur).type && frame < cur.t.start + MOTION.screenMorph;
  const prevR = morphing && prev ? renderScreen(prev, k > 1 ? screenOf(items[k - 2]) : null, frame) : null;
  const reveal = prog(frame, cur.t.start, MOTION.screenMorph, EASE_IN_OUT);
  const prevOverlayFade = prev ? 1 - prog(frame, cur.t.start, 8) : 0;

  // Badge pops on the first scene that has it, then persists.
  const firstBadge = items.findIndex((it) => {
    const s = screenOf(it);
    return (s.type === 'hook' || s.type === 'action') && s.badge;
  });
  const badgePop = firstBadge >= 0 ? springAt(frame, items[firstBadge].t.start + MOTION.badgeAt, MOTION.popSpring) : 0;
  const curHasBadge = (() => {
    const s = screenOf(cur);
    return (s.type === 'hook' || s.type === 'action') && s.badge;
  })();

  return (
    <PhoneMock
      cx={W / 2 + shift}
      cy={H / 2 + 16}
      screen={
        <>
          {prevR ? prevR.screen : null}
          <div style={{position: 'absolute', inset: 0, clipPath: morphing ? `circle(${reveal * 75}% at 50% 50%)` : undefined}}>{curR.screen}</div>
        </>
      }
      overlay={
        <>
          {prevR?.overlay && prevOverlayFade > 0 ? <div style={{position: 'absolute', inset: 0, opacity: prevOverlayFade}}>{prevR.overlay}</div> : null}
          {curR.overlay}
          {curHasBadge && frame >= items[firstBadge].t.start + MOTION.badgeAt ? <CheckBadge pop={badgePop} /> : null}
        </>
      }
    />
  );
};

// ---------------------------------------------------------------- stage
export const HeroStage: React.FC<{scenes: Scene[]; tl: Timeline; frame: number}> = ({scenes, tl, frame}) => {
  const runs = buildRuns(scenes, tl);
  return (
    <>
      {runs.map((run, ri) => {
        const isFirst = run.start === 0;
        const isLast = ri === runs.length - 1;
        if (frame < run.start - 2 || frame >= run.end + 4) return null;
        const inS = isFirst ? 1 : springAt(frame, run.start - 2, MOTION.cardSpring);
        const inO = isFirst ? 1 : prog(frame, run.start - 1, MOTION.heroIn);
        const out = isLast ? 0 : prog(frame, run.end - MOTION.heroOut + 2, MOTION.heroOut, EASE_IN);
        if (out >= 1) return null;
        const rise = run.kind === 'phone' ? (1 - inS) * 60 : 0;
        const scale = mix(MOTION.cardFrom, 1, inS) * mix(1, 0.94, out);
        const k = activeIndex(run.items, frame);
        const it = run.items[k];
        const local = frame - it.t.start;
        const hero = it.scene.hero;
        let content: React.ReactNode = null;
        if (hero.kind === 'timer') content = <TimerHero hero={hero} local={local} w={W} h={H} />;
        else if (hero.kind === 'chart') content = <ChartCard mode={hero.mode} local={local} w={W} h={H} />;
        else if (hero.kind === 'checklist') content = <Checklist items={hero.items} local={local} w={W} h={H} />;
        else content = <PhoneRun items={run.items} frame={frame} />;
        return (
          <div key={ri} style={{position: 'absolute', inset: 0, opacity: inO * (1 - out), transform: `translateY(${rise}px) scale(${scale})`}}>
            {content}
          </div>
        );
      })}
    </>
  );
};

// Frames at which the hero type changes (the card pulses there).
export const heroChangeFrames = (scenes: Scene[], tl: Timeline) => buildRuns(scenes, tl).slice(1).map((r) => r.start);
