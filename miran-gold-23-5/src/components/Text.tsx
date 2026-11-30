import React from 'react';
import {useCurrentFrame} from 'remotion';
import {COLORS, EASE, FONTS, GOLD_GRADIENT, LAYOUT, STOCKS_GRADIENT, TYPE, WORD} from '../brand';
import {life, ramp} from '../lib/anim';

/* ------------------------------------------------------------------ */
/* Markup:  words split on spaces. *a b* = accent span. [x y] = isolated LTR run (Poppins, <bdi>).
   ASCII runs (digits, Latin) inside a word are isolated automatically. "/" alone = line break.   */
/* ------------------------------------------------------------------ */

type Part = {text: string; ltr: boolean};
type Token = {parts: Part[]; accent: boolean; br?: boolean};

const ASCII_RUN = /([0-9A-Za-z][0-9A-Za-z.:%/\-+–]*)/;

const splitPlain = (s: string): Part[] =>
  s
    .split(ASCII_RUN)
    .filter((x) => x.length)
    .map((x) => ({text: x, ltr: ASCII_RUN.test(x) && /^[0-9A-Za-z]/.test(x)}));

export const parseMarkup = (src: string): Token[] => {
  const raw: string[] = [];
  let buf = '';
  let inBr = false;
  for (const ch of src) {
    if (ch === '[') inBr = true;
    if (ch === ']') inBr = false;
    if (ch === ' ' && !inBr) {
      if (buf) raw.push(buf);
      buf = '';
    } else buf += ch;
  }
  if (buf) raw.push(buf);

  const out: Token[] = [];
  let acc = false;
  for (let t of raw) {
    if (t === '/') {
      out.push({parts: [], accent: false, br: true});
      continue;
    }
    // "*" at the start opens an accent; "*" anywhere else closes it after this word.
    const start = t.startsWith('*');
    const end = t.indexOf('*', start ? 1 : 0) !== -1;
    t = t.split('*').join('').split('_').join('\u00A0'); // "_" = non-breaking join (keeps "23 ساعة" together)
    const accent = acc || start;
    if (start && !end) acc = true;
    if (end) acc = false;
    const parts: Part[] = [];
    t.split(/(\[[^\]]+\])/).forEach((seg) => {
      if (!seg) return;
      if (seg.startsWith('[')) parts.push({text: seg.slice(1, -1), ltr: true});
      else parts.push(...splitPlain(seg));
    });
    out.push({parts, accent});
  }
  return out;
};

const accentStyle = (tone: 'gold' | 'stocks'): React.CSSProperties => ({
  backgroundImage: tone === 'gold' ? GOLD_GRADIENT : STOCKS_GRADIENT,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

/** Word-level kinetic Arabic: blur 8->0, y 24->0, opacity 0->1, ~70ms stagger, right-to-left (DOM order in RTL). */
export const ArabicWordReveal: React.FC<{
  text: string;
  start: number;
  exit?: number;
  size?: number;
  weight?: number;
  color?: string;
  accent?: 'gold' | 'stocks';
  lead?: React.ReactNode;
  lineHeight?: number;
  style?: React.CSSProperties;
}> = ({text, start, exit, size = TYPE.headline, weight = 700, color = COLORS.text, accent = 'gold', lead, lineHeight = 1.42, style}) => {
  const f = useCurrentFrame();
  const tokens = parseMarkup(text);
  let wi = 0;
  const anim = (i: number): React.CSSProperties => {
    const t = ramp(f, start + i * WORD.stagger, start + i * WORD.stagger + WORD.dur, EASE.enter);
    const e = exit !== undefined ? ramp(f, exit + i * 1.5, exit + i * 1.5 + WORD.exitDur, EASE.exit) : 0;
    const blur = WORD.blur * (1 - t) + 6 * e;
    return {
      display: 'inline-block',
      opacity: t * (1 - e),
      transform: `translateY(${WORD.rise * (1 - t) - 16 * e}px)`,
      filter: blur > 0.05 ? `blur(${blur}px)` : undefined,
      whiteSpace: 'nowrap',
    };
  };
  return (
    <div dir="rtl" style={{fontFamily: FONTS.ar, fontWeight: weight, fontSize: size, lineHeight, color, textAlign: 'center', ...style}}>
      {lead !== undefined && (
        <>
          <span style={{...anim(wi++), verticalAlign: 'middle'}}>{lead}</span>{' '}
        </>
      )}
      {tokens.map((tk, k) => {
        if (tk.br) return <br key={k} />;
        const st = anim(wi++);
        return (
          <React.Fragment key={k}>
            <span style={{...st, ...(tk.accent ? accentStyle(accent) : null)}}>
              {tk.parts.map((p, j) =>
                p.ltr ? (
                  <bdi key={j} dir="ltr" style={{fontFamily: FONTS.en, fontWeight: Math.min(weight, 600), fontSize: '0.9em', unicodeBidi: 'isolate'}}>
                    {p.text}
                  </bdi>
                ) : (
                  <React.Fragment key={j}>{p.text}</React.Fragment>
                ),
              )}
            </span>{' '}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Absolutely positioned text block in the headline zone. */
export const TextBlock: React.FC<{top?: number; children: React.ReactNode; push?: number}> = ({top = LAYOUT.textTop, children, push = 0}) => (
  <div
    style={{
      position: 'absolute',
      top,
      left: 165, // camera + text push scale ~6%: keeps text clear of the right 140px
      right: 165,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 14,
      transform: `scale(${1 + push})`,
      transformOrigin: '50% 0%',
    }}
  >
    {children}
  </div>
);

/** Small uppercase eyebrow (MultiFi "INTRODUCING"). English tickers only. */
export const EyebrowLabel: React.FC<{text: string; start: number; exit?: number; tone?: 'gold' | 'stocks' | 'slate'}> = ({text, start, exit, tone = 'slate'}) => {
  const f = useCurrentFrame();
  const t = ramp(f, start, start + 22);
  const e = exit !== undefined ? ramp(f, exit, exit + 10, EASE.exit) : 0;
  const dot = tone === 'gold' ? COLORS.gold2 : tone === 'stocks' ? COLORS.stocks : COLORS.gold2;
  const pulse = 0.5 + 0.5 * Math.sin((f / 30) * Math.PI * 2);
  return (
    <div
      dir="ltr"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        opacity: t * (1 - e),
        transform: `translateY(${(1 - t) * 14}px)`,
        fontFamily: FONTS.en,
        fontWeight: 600,
        fontSize: TYPE.eyebrow,
        letterSpacing: `${0.34 - 0.12 * t}em`,
        color: COLORS.slate,
        textTransform: 'uppercase',
      }}
    >
      <span style={{width: 10, height: 10, borderRadius: 5, background: dot, boxShadow: `0 0 ${8 + 10 * pulse}px ${dot}`}} />
      <span>{text}</span>
    </div>
  );
};

/** Small source line under a real stat (fixed footnote row). */
export const SourceLine: React.FC<{text: string; start: number; end: number}> = ({text, start, end}) => {
  const f = useCurrentFrame();
  const o = life(f, start, end, 14, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', top: LAYOUT.footnoteY, left: 80, right: 80, opacity: o}}>
      <ArabicWordReveal text={text} start={start} size={TYPE.source} weight={500} color={COLORS.slate} lineHeight={1.3} />
    </div>
  );
};

/** Always-on disclaimer. Arabic through S7, English in the outro. */
export const Disclaimer: React.FC<{switchAt: number}> = ({switchAt}) => {
  const f = useCurrentFrame();
  const en = ramp(f, switchAt, switchAt + 16);
  return (
    <div style={{position: 'absolute', top: LAYOUT.disclaimerY, left: 60, right: 60, height: 40, textAlign: 'center'}}>
      <div dir="rtl" style={{position: 'absolute', inset: 0, fontFamily: FONTS.ar, fontWeight: 500, fontSize: TYPE.disclaimer, color: COLORS.text, opacity: 0.6 * (1 - en)}}>
        محتوى تعليمي فقط وليس نصيحة استثمارية
      </div>
      <div dir="ltr" style={{position: 'absolute', inset: 0, fontFamily: FONTS.en, fontWeight: 500, fontSize: 22, color: COLORS.text, opacity: 0.6 * en, letterSpacing: '0.02em'}}>
        Educational content only. Not financial advice.
      </div>
    </div>
  );
};

/** Hero number with fixed-width (tabular) glyph cells and a moving specular sheen. */
export const HeroNumber: React.FC<{value: string; size: number; tone?: 'gold' | 'white' | 'stocks'; sheen?: number; style?: React.CSSProperties}> = ({
  value,
  size,
  tone = 'gold',
  sheen = -1,
  style,
}) => {
  const widths = value.split('').map((c) => (c === '.' || c === ':' ? 0.3 : c === ' ' ? 0.25 : 0.62) * size);
  const total = widths.reduce((a, b) => a + b, 0);
  const base = tone === 'gold' ? GOLD_GRADIENT : tone === 'stocks' ? STOCKS_GRADIENT : 'linear-gradient(180deg, #FFFFFF 0%, #DCD8CE 100%)';
  const sh =
    sheen >= 0
      ? `linear-gradient(105deg, rgba(255,255,255,0) ${sheen * 140 - 30}%, rgba(255,251,235,0.95) ${sheen * 140 - 20}%, rgba(255,255,255,0) ${sheen * 140 - 10}%), `
      : '';
  let x = 0;
  return (
    <div dir="ltr" style={{display: 'flex', fontFamily: FONTS.en, fontWeight: 700, fontSize: size, lineHeight: 1, ...style}}>
      {value.split('').map((c, i) => {
        const off = x;
        x += widths[i];
        return (
          <span
            key={i}
            style={{
              width: widths[i],
              textAlign: 'center',
              display: 'inline-block',
              backgroundImage: sh + base,
              backgroundSize: `${total}px 100%`,
              backgroundPosition: `${-off}px 0`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            {c}
          </span>
        );
      })}
    </div>
  );
};

/** Green up / red down chip (MultiFi "Go long / Go short"). */
export const UpDownChip: React.FC<{dir: 'up' | 'down'; size?: number}> = ({dir, size = 64}) => {
  const c = dir === 'up' ? COLORS.green : COLORS.red;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: `${c}2E`,
        border: `2px solid ${c}`,
        boxShadow: `0 0 24px ${c}55`,
        verticalAlign: 'middle',
      }}
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" style={{transform: dir === 'down' ? 'rotate(180deg)' : undefined}}>
        <path d="M12 3 L21 13 H15 V21 H9 V13 H3 Z" fill={c} />
      </svg>
    </span>
  );
};
