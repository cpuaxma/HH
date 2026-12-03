import React from 'react';
import {interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {COLORS, EASE, FONT, STAGGER_FRAMES, TEXT_IN_FRAMES, TEXT_RISE} from '../theme';
import {FPS, Phrase, SceneTiming, fact, factSource, localFrame} from '../data';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Numbers / Latin runs: an LTR isolate inside the RTL line, so "507,000" and "Miran Gold" keep their order. */
export const Ltr: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <span dir="ltr" style={{unicodeBidi: 'isolate', ...style}}>
    {children}
  </span>
);

/** Fade + rise 24 px over 0.35 s (Easing.inOut(cubic)); optional fade-out. */
export const useFadeRise = (inFrame: number, outFrame?: number, outFrames = 8) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [inFrame, inFrame + TEXT_IN_FRAMES], [0, 1], {...clamp, easing: EASE});
  const b = outFrame === undefined ? 1 : interpolate(frame, [outFrame, outFrame + outFrames], [1, 0], {...clamp, easing: EASE});
  return {opacity: Math.min(a, b), transform: `translateY(${(1 - a) * TEXT_RISE}px)`};
};

export const FadeRise: React.FC<{at: number; out?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({at, out, style, children}) => {
  const s = useFadeRise(at, out);
  return <div style={{...style, ...s}}>{children}</div>;
};

export const boxStyle: React.CSSProperties = {
  background: COLORS.box,
  borderRadius: 28,
  boxShadow: '0 14px 30px rgba(20,6,4,0.35), inset 0 0 0 2px ' + COLORS.boxBorder,
  fontFamily: FONT,
  color: COLORS.white,
  direction: 'rtl',
};

// ---------------- Subtitles (phrase-level, slow karaoke) ----------------

const wordDisplay = (w: Phrase['words'][number]) => {
  if (w.kind === 'number' && w.fact) return <Ltr>{fact(w.fact).display}</Ltr>;
  if (w.kind === 'latin') return <Ltr>{w.text}</Ltr>;
  return w.text;
};

const KaraokeWord: React.FC<{w: Phrase['words'][number]; litFrom: number; litTo: number}> = ({w, litFrom, litTo}) => {
  const frame = useCurrentFrame();
  // gentle: 0.2 s ease in, 0.3 s ease out, stays lit across short gaps (no flashing)
  const on = interpolate(frame, [litFrom - 2, litFrom + 6], [0, 1], {...clamp, easing: EASE});
  const off = interpolate(frame, [litTo, litTo + 9], [1, 0], {...clamp, easing: EASE});
  const h = Math.min(on, off);
  const isNum = w.kind === 'number';
  const color = isNum
    ? interpolateColors(h, [0, 1], [COLORS.gold, COLORS.goldBright])
    : interpolateColors(h, [0, 1], ['rgba(255,255,255,0.94)', '#FFE7B0']);
  return (
    <span style={{position: 'relative', display: 'inline-block', padding: '0 7px', margin: '0 1px'}}>
      <span
        style={{
          position: 'absolute',
          inset: '6px 0 4px 0',
          borderRadius: 14,
          background: `rgba(243, 201, 95, ${0.2 * h})`,
          transform: `scale(${0.94 + 0.06 * h})`,
        }}
      />
      <span style={{position: 'relative', color, fontWeight: isNum ? 800 : 700}}>
        {wordDisplay(w)}
        {w.punct}
      </span>
    </span>
  );
};

const PhraseBox: React.FC<{scene: SceneTiming; phrase: Phrase; isLast: boolean}> = ({scene, phrase, isLast}) => {
  const start = localFrame(scene, phrase.start);
  const end = localFrame(scene, phrase.end);
  // stays fully visible until the next phrase begins, then fades while the next one rises in
  const style = useFadeRise(start, isLast ? undefined : end, 6);
  const words = phrase.words;
  // Max 2 lines: each line is a no-wrap row (breaks come from script-source.json " / ").
  const lines: {w: Phrase['words'][number]; i: number}[][] = [[]];
  words.forEach((w, i) => (w.br && lines[lines.length - 1].length ? lines.push([{w, i}]) : lines[lines.length - 1].push({w, i})));
  // Safety net: shrink the font a little if a line would be wider than the box.
  const longest = Math.max(...lines.map((l) => l.reduce((n, {w}) => n + w.text.length + w.punct.length + 2, 0)));
  const fontSize = Math.min(52, Math.floor((52 * 36) / longest)); // ~36 units fit at 52px
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'center', ...style}}>
      <div
        style={{
          ...boxStyle,
          maxWidth: 960,
          padding: '14px 26px 18px',
          fontSize,
          lineHeight: 1.42,
          fontWeight: 700,
          textAlign: 'center',
        }}
      >
        {lines.map((line, li) => (
          <div key={li} style={{whiteSpace: 'nowrap'}}>
            {line.map(({w, i}) => {
              const litFrom = localFrame(scene, w.start);
              const next = words[i + 1];
              const litTo = next ? localFrame(scene, next.start) : localFrame(scene, w.end) + 0.25 * FPS;
              return (
                <React.Fragment key={i}>
                  <KaraokeWord w={w} litFrom={litFrom} litTo={litTo} />{' '}
                </React.Fragment>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export const Subtitles: React.FC<{scene: SceneTiming}> = ({scene}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 60, right: 60, bottom: 368, height: 0}}>
      {scene.phrases.map((p, i) => {
        const isLast = i === scene.phrases.length - 1;
        const s = localFrame(scene, p.start) - 1;
        const e = isLast ? Infinity : localFrame(scene, p.end) + 8;
        if (frame < s || frame > e) return null;
        return <PhraseBox key={p.id} scene={scene} phrase={p} isLast={isLast} />;
      })}
    </div>
  );
};

// ---------------- Key-number card ----------------

export const NumberCard: React.FC<{
  scene: SceneTiming;
  factKey: string;
  unit?: string;
  label?: string;
  width?: number;
  numberSize?: number;
}> = ({scene, factKey, unit, label, width = 440, numberSize = 104}) => {
  const card = scene.cards.find((c) => c.fact === factKey);
  if (!card) throw new Error(`no card ${factKey} in ${scene.id}`);
  const f = fact(factKey);
  const at = localFrame(scene, card.start);
  const box = useFadeRise(at);
  const num = useFadeRise(at + STAGGER_FRAMES);
  const sub = useFadeRise(at + STAGGER_FRAMES * 2);
  return (
    <div style={{...boxStyle, ...box, width, padding: '16px 22px 20px', textAlign: 'center'}}>
      <div style={{...num, fontSize: numberSize, fontWeight: 800, lineHeight: 1.1, color: COLORS.gold, textShadow: '0 4px 0 rgba(120,70,10,0.35)'}}>
        <Ltr>{f.display}</Ltr>
      </div>
      <div style={{...sub, fontSize: 40, fontWeight: 800, lineHeight: 1.3}}>{unit ?? f.unit_ar}</div>
      {label ?? f.label_ar ? (
        <div style={{...sub, fontSize: 28, fontWeight: 700, color: COLORS.cream, opacity: (sub.opacity as number) * 0.85, lineHeight: 1.4}}>{label ?? f.label_ar}</div>
      ) : null}
    </div>
  );
};

// ---------------- Source line ----------------

export const SourceLine: React.FC<{group: string; at?: number}> = ({group, at = 0.6 * FPS}) => {
  const src = factSource(group);
  const s = useFadeRise(at);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 318, display: 'flex', justifyContent: 'center', ...s}}>
      <div
        style={{
          fontFamily: FONT,
          direction: 'rtl',
          fontSize: 25,
          fontWeight: 700,
          color: 'rgba(243,231,207,0.92)',
          background: 'rgba(14,20,36,0.62)',
          borderRadius: 14,
          padding: '3px 16px 5px',
        }}
      >
        المصدر: <Ltr>{src.short}</Ltr>
        {src.asOf ? (
          <>
            {'، '}
            <Ltr>{src.asOf}</Ltr>
          </>
        ) : null}
      </div>
    </div>
  );
};

// ---------------- Small text pill ----------------

export const Pill: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const s = useFadeRise(at);
  return (
    <div style={{...boxStyle, ...s, padding: '8px 26px 12px', fontSize: 40, fontWeight: 800, ...style}}>{children}</div>
  );
};
