import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {PaperStage} from '../components/Stage';
import {NumberCard} from '../components/Text';
import {COLORS, EASE} from '../theme';
import {FPS, getScene, localFrame, wordStart} from '../data';
import {CardRow, SceneShell} from './SceneShell';

const STREET_Y = 676;
const FLOOR_Y = 1336;
const RULER_X = 996;

/** Depth marker from street level down to the vault floor, drawn as "80" is spoken. */
const DepthRuler: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 1.2 * FPS], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = STREET_Y + (FLOOR_Y - STREET_Y) * p;
  const ticks = [];
  for (let t = STREET_Y + 60; t < FLOOR_Y; t += 60) ticks.push(t);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 4px 6px rgba(42,14,8,0.5))'}}>
      <line x1={RULER_X} x2={RULER_X} y1={STREET_Y} y2={y} stroke={COLORS.cream} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 14" />
      {ticks.filter((t) => t < y).map((t) => (
        <line key={t} x1={RULER_X - 14} x2={RULER_X + 14} y1={t} y2={t} stroke={COLORS.cream} strokeWidth={4} strokeLinecap="round" />
      ))}
      <line x1={RULER_X - 26} x2={RULER_X + 26} y1={STREET_Y} y2={STREET_Y} stroke={COLORS.gold} strokeWidth={6} strokeLinecap="round" opacity={p > 0 ? 1 : 0} />
      <path d={`M ${RULER_X - 16} ${y - 18} L ${RULER_X} ${y} L ${RULER_X + 16} ${y - 18}`} stroke={COLORS.gold} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={p > 0 ? 1 : 0} />
    </svg>
  );
};

/** 2. New York: paper figures in suits with flags push carts of gold from one cage to another. */
export const NewYorkScene: React.FC = () => {
  const scene = getScene('newyork');
  const frame = useCurrentFrame();
  const depthAt = localFrame(scene, scene.cards.find((c) => c.fact === 'nyfed.depth_ft')!.start);
  // the carts roll to the next compartment while "تُنقل السبائك ... من غرفة إلى أخرى" is spoken
  const m0 = localFrame(scene, wordStart(scene, 'وعندما'));
  const m1 = localFrame(scene, scene.voiceEnd);
  const move = interpolate(frame, [m0, m1], [0, 1], {easing: EASE, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <SceneShell
      scene={scene}
      overlay={
        <CardRow>
          <NumberCard scene={scene} factKey="nyfed.bars" unit="سبيكة ذهب" label="" width={420} numberSize={96} />
          <NumberCard scene={scene} factKey="nyfed.metric_tons" unit="طنًا من الذهب" label="" width={420} numberSize={96} />
        </CardRow>
      }
    >
      <PaperStage
        scene="newyork"
        focus={{x: 540, y: 1080}}
        pan={{x: -34, y: -12}}
        layerOffset={{hero: {x: -190 * move}}}
        attach={{
          mid: (
            <>
              <DepthRuler at={depthAt} />
              <div style={{position: 'absolute', top: STREET_Y + 18, right: 1080 - RULER_X + 34}}>
                <NumberCard scene={scene} factKey="nyfed.depth_ft" width={330} numberSize={76} />
              </div>
            </>
          ),
        }}
      />
    </SceneShell>
  );
};
