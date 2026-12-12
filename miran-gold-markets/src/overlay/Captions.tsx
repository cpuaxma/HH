/**
 * Lower-third Arabic captions (RTL), one short chunk at a time, with the English glass pill
 * underneath. Text is bottom-anchored (one- and two-line chunks share a baseline) and the
 * pill sits at a fixed spot below it, so a pill that spans several chunks never moves:
 * it is rendered once per run and fades in/out only at the run's edges.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {CAPTIONS, SceneId} from '../timeline';
import {FONTS, PALETTES, SAFE} from '../design/theme';
import {EASE, ease, sp} from '../design/motion';
import {GlassPill} from './GlassPill';

const IN = 9;
const OUT = 7;
/** Bottom edge of the Arabic text and top edge of the pill (px from the top of the frame). */
const TEXT_BOTTOM = 1414;
const PILL_TOP = 1436;

type Run = {label: string; fromFrame: number; toFrame: number; scene: SceneId};
const PILL_RUNS: Run[] = [];
for (const c of CAPTIONS) {
  if (!c.pill) continue;
  const last = PILL_RUNS[PILL_RUNS.length - 1];
  if (last && last.label === c.pill && last.toFrame === c.fromFrame) last.toFrame = c.toFrame;
  else PILL_RUNS.push({label: c.pill, fromFrame: c.fromFrame, toFrame: c.toFrame, scene: c.scene as SceneId});
}

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const box: React.CSSProperties = {position: 'absolute', left: SAFE.left, right: SAFE.right, display: 'flex', justifyContent: 'center'};
  return (
    <>
      {CAPTIONS.map((c, i) => {
        if (frame < c.fromFrame - 1 || frame > c.toFrame + 1) return null;
        const fin = ease(frame, [c.fromFrame, c.fromFrame + IN], [0, 1], EASE.out);
        const fout = ease(frame, [c.toFrame - OUT, c.toFrame], [1, 0], EASE.in);
        const o = Math.min(fin, fout);
        if (o <= 0.001) return null;
        const y = (1 - fin) * 22 - (1 - fout) * 10;
        const blur = (1 - fin) * 8 + (1 - fout) * 6;
        const lines = c.text.split('\n');
        return (
          <div key={i} style={{...box, top: SAFE.captionTop, height: TEXT_BOTTOM - SAFE.captionTop, alignItems: 'flex-end'}}>
            <div
              dir="rtl"
              lang="ar"
              style={{
                opacity: o,
                transform: `translateY(${y}px)`,
                filter: blur > 0.05 ? `blur(${blur}px)` : undefined,
                fontFamily: FONTS.arabic,
                fontWeight: 700,
                fontSize: lines.some((l) => l.length > 30) ? 56 : 62,
                lineHeight: 1.42,
                color: '#ffffff',
                textAlign: 'center',
                textShadow: '0 3px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5), 0 0 40px rgba(0,0,0,0.25)',
              }}
            >
              {lines.map((l, k) => (
                <div key={k} style={{whiteSpace: 'nowrap'}}>
                  {l}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {PILL_RUNS.map((r, i) => {
        if (frame < r.fromFrame || frame > r.toFrame) return null;
        const pop = sp(frame, r.fromFrame + 4, 'snap');
        const o = Math.min(ease(frame, [r.fromFrame + 3, r.fromFrame + 10]), ease(frame, [r.toFrame - OUT, r.toFrame], [1, 0], EASE.in));
        return (
          <div key={`pill${i}`} style={{...box, top: PILL_TOP}}>
            <div style={{opacity: o, transform: `translateY(${(1 - pop) * 14}px) scale(${0.82 + 0.18 * pop})`}}>
              <GlassPill label={r.label} accent={PALETTES[r.scene].accent} />
            </div>
          </div>
        );
      })}
    </>
  );
};
