// Burned-in subtitles (2D canvas over the 3D frame) and end-card typography.
import { CONFIG } from './config.js';
import { clamp, ease, lerp, hash1, noise1 } from './lib/anim.js';

const SS = CONFIG.subtitleStyle;
const B = CONFIG.beats;
const W = CONFIG.video.width, H = CONFIG.video.height;

const speakerColor = (s) => ({ sal: CONFIG.colors.sal, pepper: CONFIG.colors.pepper, crowd: CONFIG.colors.crowd, caption: CONFIG.colors.caption, title: CONFIG.colors.title }[s] || '#ffffff');

export function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}

// Layout a cue: auto-shrinks the font until it fits in maxLines inside the safe margins
export function layoutCue(ctx, cue) {
  const isTitle = cue.speaker === 'title';
  let size = isTitle ? SS.titleFontSize : SS.fontSize;
  const maxW = W - 2 * SS.safeMargin - 2 * SS.outline - 8;
  let lines;
  for (let i = 0; i < 20; i++) {
    ctx.font = `${cue.speaker === 'caption' ? 'italic ' : ''}${isTitle ? 900 : SS.fontWeight} ${size}px ${SS.fontFamily}`;
    lines = wrapLines(ctx, cue.text, maxW);
    if (lines.length <= SS.maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) break;
    size -= 4;
  }
  return { lines, size, font: ctx.font };
}

function drawTextLine(ctx, text, x, y, fill, { outline = SS.outline, shadow = true, glow = null } = {}) {
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = SS.shadowBlur; ctx.shadowOffsetY = SS.shadowOffsetY;
    ctx.fillStyle = CONFIG.colors.outline; ctx.fillText(text, x, y);
    ctx.restore();
  }
  if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 28; ctx.fillStyle = fill; ctx.fillText(text, x, y); ctx.restore(); }
  ctx.strokeStyle = CONFIG.colors.outline; ctx.lineWidth = outline * 2; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

function drawCue(ctx, cue, t) {
  const { lines, size, font } = layoutCue(ctx, cue);
  const isTitle = cue.speaker === 'title';
  const lh = size * SS.lineHeight;
  const age = t - cue.start, left = cue.end - t;
  const inK = clamp(age / 0.14), outK = clamp(left / 0.08);
  const sc = lerp(0.82, 1, ease.outBack(inK, 2.4));
  const alpha = Math.min(inK * 1.6, outK);
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const cx = W / 2;
  let blockBottom = isTitle ? CONFIG.subtitleStyle.titleBlockBottom : SS.blockBottom;
  const top = blockBottom - lh * lines.length;
  const midY = (top + blockBottom) / 2;
  ctx.translate(cx, midY); ctx.scale(sc, sc); ctx.translate(-cx, -midY);
  const fill = speakerColor(cue.speaker);
  lines.forEach((line, i) => {
    const y = top + lh * (i + 1) - size * 0.2;
    if (isTitle && cue.ghostWord && line.includes(cue.ghostWord)) {
      drawGhostLine(ctx, line, cue.ghostWord, cx, y, fill, t);
    } else {
      drawTextLine(ctx, line, cx, y, fill);
    }
  });
  ctx.restore();
}

// Title: the ghost word flickers, jitters and leaves a translucent echo
function drawGhostLine(ctx, line, word, cx, y, fill, t) {
  const idx = line.indexOf(word);
  const before = line.slice(0, idx), after = line.slice(idx + word.length);
  const wFull = ctx.measureText(line).width;
  let x = cx - wFull / 2;
  ctx.textAlign = 'left';
  if (before) { drawTextLine(ctx, before, x, y, fill); x += ctx.measureText(before).width; }
  const f = Math.floor(t * 30);
  const flick = hash1(f * 3.1) < 0.22 ? 0.15 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 23));
  const jx = (hash1(f * 7.7) - 0.5) * 10 * (hash1(f) < 0.3 ? 1 : 0.2);
  const ww = ctx.measureText(word).width;
  ctx.save();
  ctx.globalAlpha *= 0.35; ctx.fillStyle = 'rgba(170,215,255,1)';
  ctx.fillText(word, x + jx - 14, y + 6 + Math.sin(t * 5) * 4);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= flick;
  drawTextLine(ctx, word, x + jx, y, '#e8f4ff', { glow: 'rgba(140,200,255,0.9)' });
  ctx.restore();
  x += ww;
  if (after) drawTextLine(ctx, after, x, y, fill);
  ctx.textAlign = 'center';
}

export function drawSubtitles(ctx, t) {
  for (const cue of CONFIG.subtitles) if (t >= cue.start && t < cue.end) drawCue(ctx, cue, t);
}

// ------------------------------------------------------------ END CARD TEXT
export function drawEndCard(ctx, t) {
  if (t < B.endCard) return;
  const br = CONFIG.brand;
  const hold = Math.max(0, t - B.holdStart);
  const pulse = 1 + Math.sin(hold * Math.PI * 2) * 0.018 * Math.min(1, hold * 2);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // WORDMARK
  const wk = clamp((t - B.logoForm + 0.02) / 0.4);
  if (wk > 0) {
    const sc = ease.outBack(wk, 2.2) * pulse;
    ctx.save();
    ctx.translate(W / 2, 1010); ctx.scale(sc, sc);
    ctx.globalAlpha = clamp(wk * 2);
    ctx.font = `900 168px ${SS.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '-6px';
    const grad = ctx.createLinearGradient(0, -150, 0, 10);
    grad.addColorStop(0, '#ff6a3a'); grad.addColorStop(1, CONFIG.colors.brandRed);
    ctx.shadowColor = 'rgba(255,90,30,0.75)'; ctx.shadowBlur = 40;
    ctx.lineJoin = 'round'; ctx.strokeStyle = CONFIG.colors.brandCream; ctx.lineWidth = 10;
    ctx.strokeText(br.wordmarkTop, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = grad; ctx.fillText(br.wordmarkTop, 0, 0);
    ctx.font = `800 64px ${SS.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
    ctx.textAlign = 'right';
    const ww = (() => { ctx.save(); ctx.font = `900 168px ${SS.fontFamily}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '-6px'; const m = ctx.measureText(br.wordmarkTop).width; ctx.restore(); return m; })();
    ctx.lineWidth = 6; ctx.strokeStyle = CONFIG.colors.brandCream; ctx.strokeText(br.wordmarkBottom, ww / 2 - 8, 74);
    ctx.fillStyle = CONFIG.colors.brandRed; ctx.fillText(br.wordmarkBottom, ww / 2 - 8, 74);
    ctx.restore();
  }
  const item = (t0, draw) => {
    const k = clamp((t - t0) / 0.3);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5);
    const dy = (1 - ease.outCubic(k)) * 40;
    ctx.translate(0, dy);
    draw(k); ctx.restore();
  };
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  item(B.tagline, () => {
    ctx.font = `900 80px ${SS.fontFamily}`;
    ctx.save(); ctx.translate(W / 2, 1210); ctx.scale(pulse, pulse);
    drawTextLine(ctx, br.tagline, 0, 0, '#ffffff', { glow: 'rgba(255,80,30,0.8)' });
    ctx.restore();
  });
  item(B.cta, () => {
    ctx.font = `800 54px ${SS.fontFamily}`;
    drawTextLine(ctx, br.cta, W / 2, 1320, CONFIG.colors.brandCream);
  });
  item(B.email, (k) => {
    ctx.font = `800 50px ${SS.fontFamily}`;
    const tw = ctx.measureText(br.email).width;
    const pw = Math.min(W - 2 * SS.safeMargin, tw + 90), ph = 96, px = W / 2 - pw / 2, py = 1385;
    ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.scale(pulse, pulse); ctx.translate(-W / 2, -(py + ph / 2));
    ctx.shadowColor = 'rgba(255,60,20,0.7)'; ctx.shadowBlur = 30;
    ctx.fillStyle = CONFIG.colors.brandRed;
    roundRect(ctx, px, py, pw, ph, ph / 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,240,220,0.9)'; ctx.lineWidth = 3; roundRect(ctx, px, py, pw, ph, ph / 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(br.email, W / 2, py + ph / 2 + 17);
    ctx.restore();
  });
  if (br.showServicesLine) item(B.services, () => {
    ctx.font = `800 36px ${SS.fontFamily}`;
    drawTextLine(ctx, br.services.join('  •  '), W / 2, 1560, 'rgba(255,225,200,0.95)', { outline: 2 });
  });
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Validate subtitle rules with real font metrics. Returns list of problems.
export function checkSubtitles(ctx) {
  const probs = [];
  const cues = [...CONFIG.subtitles].sort((a, b) => a.start - b.start);
  cues.forEach((c, i) => {
    if (c.end - c.start < SS.minDuration - 1e-6) probs.push(`"${c.text}" is on screen ${(c.end - c.start).toFixed(2)}s (< ${SS.minDuration}s)`);
    if (i > 0 && c.start < cues[i - 1].end - 1e-6) probs.push(`"${c.text}" overlaps "${cues[i - 1].text}"`);
    const { lines, size } = layoutCue(ctx, c);
    if (lines.length > SS.maxLines) probs.push(`"${c.text}" needs ${lines.length} lines`);
    if (size < (c.speaker === 'title' ? SS.titleFontSize : SS.fontSize) - 12) probs.push(`"${c.text}" shrunk to ${size}px to fit`);
  });
  return probs;
}
