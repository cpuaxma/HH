import React from 'react';
import {BannerSpec, BANNERS} from '../data';
import {clamp, easeOut, LEAD} from '../glass/palette';

export const FONT = "'Cairo', sans-serif";

const STYLE: Record<string, [string, string, string]> = {
  // [light, base, deep] glass of the ribbon
  cobalt: ['#3B64C8', '#1F3F9B', '#0E1F57'],
  emerald: ['#1E8A5C', '#116B47', '#063B26'],
  violet: ['#5B3A8F', '#3A1F66', '#1E0F3A'],
  ruby: ['#B52A40', '#8A1628', '#4A0814'],
};
const BANNER_GLASS: Record<string, keyof typeof STYLE> = {
  s1a: 'cobalt', s1b: 'ruby', s2: 'emerald', s3: 'cobalt', s4: 'violet', s5a: 'ruby', s5b: 'ruby', s6: 'ruby', s7a: 'emerald', s7b: 'cobalt', s8: 'ruby',
};

/** Splits "text {LTR} text" into RTL text and isolated LTR runs (numbers), so digits never reorder. */
const parts = (s: string) => s.split(/(\{[^}]*\})/).filter(Boolean).map((seg, i) =>
  seg.startsWith('{') ? (
    <bdi key={i} dir="ltr" style={{color: '#FFD86B', textShadow: `0 3px 0 ${LEAD}, 0 0 22px rgba(255,200,80,0.55)`}}>{seg.slice(1, -1)}</bdi>
  ) : (
    <span key={i}>{seg}</span>
  ),
);

const paired = (b: BannerSpec) => BANNERS.some((o) => o !== b && o.row !== b.row && o.in < b.out && b.in < o.out);

export const Banner: React.FC<{b: BannerSpec; T: number}> = ({b, T}) => {
  const tin = T - b.in, tout = b.out - T;
  if (tin < 0 || tout < -0.01) return null;
  const enter = easeOut(clamp(tin / 0.3));
  const leave = b.out >= 39.4 ? 1 : clamp(tout / 0.18);
  const [l, m, d] = STYLE[BANNER_GLASS[b.id] ?? 'cobalt'];
  const y = b.id === 's8' ? 1372 : paired(b) ? (b.row === 0 ? 1392 : 1522) : 1440;
  const panes = 7;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: Math.min(enter, leave),
      transform: `translateY(${(1 - enter) * 26}px) scale(${0.92 + 0.08 * enter})`}}>
      <div style={{position: 'relative', padding: '10px 54px 18px', minWidth: 420, maxWidth: 1010, textAlign: 'center',
        background: `linear-gradient(180deg, ${l} 0%, ${m} 48%, ${d} 100%)`,
        border: `8px solid ${LEAD}`, borderRadius: 18,
        boxShadow: `inset 0 0 0 4px #C9A43A, inset 0 0 0 9px ${LEAD}, 0 0 46px rgba(255,190,80,0.28), 0 10px 0 rgba(0,0,0,0.5)`}}>
        {/* lead divisions behind the text */}
        <div style={{position: 'absolute', inset: 9, borderRadius: 8, opacity: 0.55,
          background: 'repeating-linear-gradient(103deg, transparent 0 150px, rgba(11,10,9,0.9) 150px 156px), radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.22), transparent 60%)'}} />
        {/* panes light up right-to-left (RTL) */}
        {Array.from({length: panes}, (_, i) => {
          const k = clamp((tin - (panes - 1 - i) * 0.035) / 0.22);
          const flash = Math.sin(k * Math.PI) * 0.65;
          return <div key={i} style={{position: 'absolute', top: 9, bottom: 9, left: `${(i / panes) * 100}%`, width: `${100 / panes}%`, background: '#FFF3C8', opacity: flash}} />;
        })}
        <div dir="rtl" lang="ar" style={{position: 'relative', fontFamily: FONT, fontWeight: 800, fontSize: b.size, lineHeight: 1.45, color: '#FFF4DA', whiteSpace: 'nowrap',
          textShadow: `0 3px 0 ${LEAD}, 0 0 18px rgba(255,225,150,0.35)`}}>
          {parts(b.text)}
        </div>
      </div>
    </div>
  );
};
