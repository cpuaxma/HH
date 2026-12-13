// On-screen Arabic narration: whole lines on a dark painted plate with a thick
// white marker outline. Text is laid out token by token right-to-left so a
// word can be tinted, but never split into letters (letter joining is kept by
// the browser's shaper because every token is drawn whole).
import { W, C, FONT, SAFE, clamp, lerp, prog, ease, rng, roughRect, hexA, drips, mist, TAU, cue } from './core.js';

const MAXW = W - SAFE * 2; // 840: plate incl. outline must stay inside safe margins
const PADX = 40, PADY = 26;

const isLatin = (s) => /^[A-Za-z0-9$.,:%\-]+[.,]?$/.test(s) && /[A-Za-z]/.test(s);

function tokens(line) {
  // group consecutive Latin words into one LTR run ("Lehman Brothers")
  const raw = line.split(' ').filter(Boolean), out = [];
  for (const w of raw) {
    const last = out[out.length - 1];
    if (last && isLatin(w) && isLatin(last.replace(/[.,]$/, ''))) out[out.length - 1] = last + ' ' + w;
    else out.push(w);
  }
  return out;
}

function setFont(ctx, fs) { ctx.font = `900 ${fs}px ${FONT.ar}`; }

export function layoutCard(ctx, card) {
  let fs = card.size || 68;
  ctx.save(); ctx.direction = 'rtl';
  let widths;
  for (; fs > 36; fs -= 2) {
    setFont(ctx, fs);
    widths = card.lines.map((l) => ctx.measureText(l).width);
    if (Math.max(...widths.map((w, i) => w * (card.scale?.[i] || 1))) <= MAXW - PADX * 2 - 36) break;
  }
  const space = ctx.measureText(' ').width;
  const lines = card.lines.map((l, i) => {
    const tk = tokens(l).map((s) => ({ s, w: ctx.measureText(s).width }));
    return { text: l, w: widths[i], tk, fs: fs * (card.scale?.[i] || 1) };
  });
  ctx.restore();
  const lh = fs * 1.42 * Math.max(1, ...(card.scale || [1]).map((v) => (v + 1) / 2));
  const tw = Math.max(...lines.map((l, i) => l.w * (card.scale?.[i] || 1)));
  // pw + outline (3) + drop shadow (12) stays inside the safe margins
  const pw = Math.min(MAXW - 32, tw + PADX * 2), ph = lh * lines.length + PADY * 2 - fs * 0.12;
  return { fs, lh, lines, pw, ph, space };
}

function drawLine(ctx, L, cx, cy, space, hl, accent) {
  // right edge, then lay tokens leftwards
  const sc = L.fs / L.baseFs;
  let x = cx + (L.w * sc) / 2;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.direction = 'rtl';
  setFont(ctx, L.fs);
  for (const tk of L.tk) {
    const key = tk.s.replace(/[.,،؟…]+$/, '');
    const col = hl[key] || hl[tk.s] || C.chalk;
    // extruded 3D shadow in scene accent
    ctx.fillStyle = accent;
    ctx.fillText(tk.s, x + L.fs * 0.045, cy + L.fs * 0.06);
    ctx.fillStyle = col;
    ctx.fillText(tk.s, x, cy);
    x -= tk.w * sc + space * sc;
  }
}

// card: {t0, t1, lines, y, accent, hl, mode: ['wipe'|'stencil', ...], at: [lineStartTimes], seed, out}
export function drawCard(ctx, t, card) {
  if (t < card.t0 || t > (card.t1 ?? 99)) return;
  if (!card._lay) {
    card._lay = layoutCard(ctx, card);
    card._lay.lines.forEach((l) => (l.baseFs = card._lay.fs));
    const r = rng(card.seed || 5);
    card._plate = roughRect(-card._lay.pw / 2, -card._lay.ph / 2, card._lay.pw, card._lay.ph, 7, card.seed || 5, 10);
    card._out = roughRect(-card._lay.pw / 2 - 3, -card._lay.ph / 2 - 3, card._lay.pw + 6, card._lay.ph + 6, 9, (card.seed || 5) + 50, 8);
    card._rot = (r() - 0.5) * 0.035;
  }
  const lay = card._lay;
  const a = t - card.t0;
  // slap in: overshoot + settle, rotation settles
  const sIn = a < 0.3 ? lerp(1.16, 1, ease('back.out(2.4)')(clamp(a / 0.22))) : 1;
  const rot = card._rot + (a < 0.3 ? (1 - ease('power3.out')(clamp(a / 0.25))) * 0.06 : 0);
  let alpha = clamp(a / 0.06);
  // exit (if the card leaves before its scene does): quick scale-down
  if (card.tOut && t > card.tOut) {
    const e = clamp((t - card.tOut) / 0.16);
    alpha *= 1 - e;
  }
  if (alpha <= 0) return;
  const cy = card.y;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, cy); ctx.rotate(rot); ctx.scale(sIn, sIn);
  // offset accent block (graffiti drop shadow)
  ctx.save(); ctx.translate(12, 14); ctx.fillStyle = hexA(card.accent || C.mag, 0.9); ctx.fill(card._plate); ctx.restore();
  // plate
  ctx.fillStyle = 'rgba(11,11,13,0.93)'; ctx.fill(card._plate);
  // halftone sheen on the plate edge
  ctx.save(); ctx.clip(card._plate);
  const g = ctx.createLinearGradient(0, -lay.ph / 2, 0, lay.ph / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-lay.pw, -lay.ph, lay.pw * 2, lay.ph * 2);
  ctx.restore();
  // thick white marker outline (two passes, slightly offset like a real marker)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = C.chalk; ctx.lineWidth = 8; ctx.stroke(card._out);
  ctx.strokeStyle = 'rgba(245,245,240,0.5)'; ctx.lineWidth = 3;
  ctx.save(); ctx.translate(-3, 2); ctx.stroke(card._plate); ctx.restore();
  // drips from the plate bottom
  drips(ctx, t, { x0: -lay.pw / 2 + 30, x1: lay.pw / 2 - 30, y: lay.ph / 2 + 2, t0: card.t0 + 0.15, n: 4, seed: (card.seed || 5) + 3, col: '#0b0b0d', w: 10, len: 46 });
  drips(ctx, t, { x0: lay.pw / 2 - 90, x1: lay.pw / 2 - 40, y: lay.ph / 2 + 4, t0: card.t0 + 0.25, n: 1, seed: (card.seed || 5) + 9, col: C.chalk, w: 6, len: 34 });
  // lines
  const n = lay.lines.length;
  for (let i = 0; i < n; i++) {
    const L = lay.lines[i];
    const ly = -lay.ph / 2 + PADY + lay.lh * (i + 0.5) - lay.fs * 0.04;
    const lt = (card.at?.[i] ?? card.t0 + 0.12 + i * 0.4);
    const mode = card.mode?.[i] || 'wipe';
    const la = t - lt;
    if (la < 0) continue;
    if (mode === 'stencil') {
      // stencil slam: lands hard from 1.5x, overspray bleed around the stencil
      const u = clamp(la / 0.14);
      const s = lerp(1.55, 1, ease('power4.in')(u));
      const s2 = la > 0.14 ? 1 + 0.04 * Math.exp(-(la - 0.14) * 18) * Math.cos((la - 0.14) * 50) : s;
      ctx.save(); ctx.translate(0, ly); ctx.scale(s2, s2); ctx.globalAlpha = alpha * clamp(u * 3);
      if (la > 0.12) {
        const b = clamp(1 - (la - 0.12) / 0.6);
        ctx.fillStyle = hexA(card.accent || C.mag, 0.28 * b + 0.06);
        ctx.filter = 'blur(14px)'; ctx.fillRect(-L.w / 2 - 20, -L.fs * 0.55, L.w + 40, L.fs * 1.1); ctx.filter = 'none';
      }
      drawLine(ctx, L, 0, 0, lay.space, card.hl || {}, card.accent || C.mag);
      ctx.restore();
    } else {
      const u = ease('power2.out')(clamp(la / (card.wipeDur || 0.5)));
      const bx = -L.w / 2 - 18, bw = L.w + 36, by = ly - L.fs * 0.72, bh = L.fs * 1.44;
      if (u >= 1) { drawLine(ctx, L, 0, ly, lay.space, card.hl || {}, card.accent || C.mag); continue; }
      ctx.save();
      // soft spray wipe from the right edge (reading direction)
      const edge = bx + bw - bw * u;
      ctx.beginPath(); ctx.rect(edge, by - 10, bx + bw - edge + 10, bh + 20); ctx.clip();
      drawLine(ctx, L, 0, ly, lay.space, card.hl || {}, card.accent || C.mag);
      ctx.restore();
      // feathered leading edge (partially painted band)
      ctx.save();
      ctx.beginPath(); ctx.rect(edge - 26, by - 10, 26, bh + 20); ctx.clip();
      ctx.globalAlpha = alpha * 0.45; drawLine(ctx, L, 0, ly, lay.space, card.hl || {}, card.accent || C.mag);
      ctx.restore();
      mist(ctx, edge - 8, ly, C.chalk, L.fs * 0.6, card.seed || 1, u);
    }
  }
  ctx.restore();
}

// Register SFX cues for a card (slap + spray/stencil per line).
export function cardCues(card) {
  cue(card.t0, 'slap', 0.55);
  (card.lines || []).forEach((_, i) => {
    const lt = card.at?.[i] ?? card.t0 + 0.12 + i * 0.4;
    if ((card.mode?.[i] || 'wipe') === 'stencil') { cue(lt + 0.13, 'stencil', 0.9); }
    else cue(lt, 'sprayShort', 0.4, { dur: card.wipeDur || 0.5 });
  });
}

// Label plate (part of the art, e.g. on the giant's chest or "مليار دولار").
export function arLabel(ctx, txt, x, y, fs, o = {}) {
  ctx.save();
  setFont(ctx, fs); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width;
  const p = roughRect(x - w / 2 - fs * 0.5, y - fs * 0.78, w + fs, fs * 1.5, 5, o.seed || 3, 7);
  if (o.plate !== false) {
    ctx.fillStyle = o.bg || 'rgba(11,11,13,0.92)'; ctx.fill(p);
    ctx.strokeStyle = o.out || C.chalk; ctx.lineWidth = o.lw || 6; ctx.lineJoin = 'round'; ctx.stroke(p);
  }
  if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(txt, x + fs * 0.05, y + fs * 0.06); }
  ctx.fillStyle = o.col || C.chalk; ctx.fillText(txt, x, y);
  ctx.restore();
  return w;
}
