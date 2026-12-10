// HTML text layer: headline (upper safe zone), word-timed subtitles (lower safe zone) and the CTA.
// Every value is a pure function of t, so any frame can be rendered on its own.
// Words animate whole (never letter by letter) so Arabic letters always stay joined.
import { CUES, VO } from './timeline.js';
import { clamp, seg, E } from './util.js';

// headline cards. parts are separated by a gold divider; part k appears at t0 + partAt[k]
const TITLES = [
  { t0: 0.55, t1: 3.95, cls: '', parts: [[['من'], ['يحرّك'], ['الذهب؟', 'gold']]] },
  { t0: 4.95, t1: 9.85, cls: 'city', parts: [[['طوكيو']]], underline: true },
  { t0: 11.85, t1: 17.85, cls: 'city', parts: [[['لندن']]], underline: true },
  { t0: 22.05, t1: 28.85, cls: 'small', parts: [[['ذروة'], ['التداول']], [['4', 'gold num'], ['ساعات', 'gold']]],
    partAt: [0, 1.85] },
  { t0: 30.45, t1: 34.95, cls: 'small', parts: [[['24', 'gold num'], ['ساعة']], [['5', 'gold num'], ['أيام']]],
    partAt: [0, 2.45] },
];
const WORD_STAGGER = 0.09, IN = 0.5, OUT = 0.38;

// subtitle lines (for the pill's fade in/out between lines)
// voice lines closer than 0.6s share one pill, so it doesn't dip between them
const LINES = VO.map(v => {
  const cs = CUES.filter(c => c.line === v.id);
  return { t0: cs[0].t0, t1: cs[cs.length - 1].t1 };
}).reduce((acc, l) => {
  const last = acc[acc.length - 1];
  if (last && l.t0 - last.t1 < 0.6) last.t1 = l.t1; else acc.push({ ...l });
  return acc;
}, []);

export function createOverlay() {
  const $ = id => document.getElementById(id);
  const title = $('title'), underline = $('underline'), sub = $('sub'), brand = $('brand'), disc = $('disc');
  let curTitle = null, curCue = null, titleWords = [], subWords = [];
  const widths = new Map();       // natural pill width of every cue, so the pill can glide between them

  function buildTitle(T) {
    title.className = T ? T.cls : '';
    title.innerHTML = '';
    titleWords = [];
    if (!T) return;
    T.parts.forEach((part, k) => {
      const delay = T.partAt ? T.partAt[k] : 0;
      if (k > 0) {
        const d = document.createElement('div');
        d.className = 'div';
        title.appendChild(d);
        titleWords.push({ el: d, at: T.t0 + delay - 0.08, divider: true });
      }
      const p = document.createElement('span');
      p.className = 'part';
      part.forEach(([w, cls], i) => {
        const s = document.createElement('span');
        s.className = 'w' + (cls ? ' ' + cls : '');
        s.textContent = w;
        p.appendChild(s);
        titleWords.push({ el: s, at: T.t0 + delay + i * WORD_STAGGER });
      });
      title.appendChild(p);
    });
  }

  function buildSub(c) {
    sub.innerHTML = '';
    subWords = [];
    if (!c) return;
    c.text.split('\n').forEach((line, li) => {
      if (li) sub.appendChild(document.createElement('br'));
      line.split(' ').forEach((w, i, arr) => {
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = w;
        sub.appendChild(s);
        subWords.push(s);
        if (i < arr.length - 1) sub.appendChild(document.createTextNode(' '));
      });
    });
  }

  for (const c of CUES) {
    buildSub(c);
    sub.style.width = 'max-content';
    widths.set(c, sub.getBoundingClientRect().width);
  }
  buildSub(null);

  function update(t) {
    // ---- headline ----
    const T = TITLES.find(x => t >= x.t0 - 0.01 && t < x.t1) || null;
    if (T !== curTitle) { buildTitle(T); curTitle = T; }
    if (T) {
      const out = E.inOutCubic(seg(t, T.t1 - OUT, T.t1));
      for (const w of titleWords) {
        const p = E.outCubic(seg(t, w.at, w.at + IN));
        if (w.divider) {
          w.el.style.opacity = (p * (1 - out)).toFixed(3);
          w.el.style.transform = `scaleY(${(0.2 + 0.8 * p).toFixed(3)})`;
          continue;
        }
        const y = (1 - p) * 46 - out * 26;
        const blur = (1 - p) * 10 + out * 8;
        w.el.style.opacity = (p * (1 - out)).toFixed(3);
        w.el.style.transform = `translateY(${y.toFixed(2)}px) scale(${(0.9 + 0.1 * p).toFixed(4)})`;
        w.el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      }
      // keep what is visible centred: before part 2 arrives, shift part 1 to the middle
      if (T.parts.length > 1) {
        if (T._shift === undefined) {
          const full = title.getBoundingClientRect().width;
          const p1 = title.querySelector('.part').getBoundingClientRect();
          const tr = title.getBoundingClientRect();
          T._shift = (tr.left + tr.right) / 2 - (p1.left + p1.right) / 2;
        }
        const p2 = E.inOutCubic(seg(t, T.t0 + T.partAt[1] - 0.15, T.t0 + T.partAt[1] + 0.45));
        title.style.transform = `translateX(${(T._shift * (1 - p2)).toFixed(2)}px)`;
      } else title.style.transform = '';
      const u = T.underline ? E.outCubic(seg(t, T.t0 + 0.2, T.t0 + 0.9)) * (1 - out) : 0;
      underline.style.opacity = u.toFixed(3);
      underline.style.transform = `scaleX(${(0.1 + 0.9 * u).toFixed(3)})`;
    } else {
      underline.style.opacity = 0;
    }

    // ---- subtitles ----
    const c = CUES.find(x => t >= x.t0 && t < x.t1) || null;
    if (c !== curCue) { buildSub(c); curCue = c; }
    const L = LINES.find(l => t >= l.t0 - 0.2 && t < l.t1 + 0.25);
    const pill = L ? E.inOutCubic(seg(t, L.t0 - 0.2, L.t0 + 0.05)) * (1 - E.inOutCubic(seg(t, L.t1 - 0.05, L.t1 + 0.25))) : 0;
    sub.style.opacity = pill.toFixed(3);
    sub.style.visibility = pill > 0.001 && c ? 'visible' : 'hidden';
    if (c) {
      const p = E.outCubic(seg(t, c.t0, c.t0 + 0.18));
      sub.style.transform = `translateX(-50%) translateY(${((1 - p) * 10).toFixed(2)}px)`;
      const k = CUES.indexOf(c), prev = CUES[k - 1];
      const w0 = prev && prev.line === c.line ? widths.get(prev) : widths.get(c);
      const g = E.inOutCubic(seg(t, c.t0 - 0.02, c.t0 + 0.24));
      sub.style.width = `${(w0 + (widths.get(c) - w0) * g).toFixed(1)}px`;
      sub.style.color = `rgba(244,241,234,${(0.25 + 0.75 * p).toFixed(3)})`;
      let now = -1;
      c.words.forEach((wt, i) => { if (t >= wt - 0.03) now = i; });
      subWords.forEach((s, i) => { s.className = i === now ? 'w now' : 'w'; });
    }

    // ---- CTA ----
    const b = E.outCubic(seg(t, 35.75, 36.6));
    brand.style.opacity = b.toFixed(3);
    brand.style.transform = `translateY(${((1 - b) * 40).toFixed(2)}px) scale(${(0.94 + 0.06 * b).toFixed(4)})`;
    brand.style.letterSpacing = `${(2 + (1 - b) * 14).toFixed(2)}px`;
    const d = E.inOutCubic(seg(t, 36.6, 37.3));
    disc.style.opacity = (0.9 * d).toFixed(3);
  }
  return { update };
}
