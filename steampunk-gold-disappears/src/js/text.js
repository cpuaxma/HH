// Subtitles on riveted brass plates, with a rolling-drum odometer for numbers.
//
// Arabic is laid out word by word from right to left (RTL), with every word drawn by the
// browser's own text shaper (HarfBuzz), so letters join exactly as they would in any
// Arabic typesetting. Words never split, so joining is never broken across segments.
// Numbers are separate left-to-right runs in Western digits (0-9).
'use strict';

const FONT_AR = 'Cairo';
const TEXT_COL = PAL.steam;
const PLATE_MAX_W = 840; // 120px safe margin each side on a 1080 frame
const PLATE_PAD_X = 58, PLATE_PAD_Y = 30;

function fontStr(size, weight = 700) {
  return `${weight} ${size}px ${FONT_AR}`;
}

function odoString(v) {
  return Math.round(v).toLocaleString('en-US'); // Western digits with a comma: 30,000
}

/** Measure a subtitle into a layout (cached). */
const _layouts = {};
function layoutSub(ctx, s) {
  if (_layouts[s.id]) return _layouts[s.id];
  let size = s.size;
  let L;
  for (let iter = 0; iter < 12; iter++) {
    ctx.save();
    ctx.font = fontStr(size, s.big ? 800 : 700);
    ctx.direction = 'rtl';
    const space = ctx.measureText(' ').width * 1.05;
    const digitW = ctx.measureText('0').width * 1.16;
    const lines = s.lines.map((line) => {
      const segs = line.map((sg) => {
        if (sg.odo != null) {
          const str = odoString(sg.odo);
          let w = 0;
          for (const ch of str) w += ch === ',' ? digitW * 0.42 : digitW;
          return Object.assign({}, sg, { w: w + 14, str });
        }
        return Object.assign({}, sg, { w: ctx.measureText(sg.t).width });
      });
      const w = segs.reduce((a, b) => a + b.w, 0) + space * (segs.length - 1);
      return { segs, w };
    });
    ctx.restore();
    const maxW = Math.max(...lines.map((l) => l.w));
    L = { size, lines, space, digitW, maxW, lineH: size * 1.5 };
    if (maxW <= PLATE_MAX_W - PLATE_PAD_X * 2) break;
    size = Math.floor(size * 0.96);
  }
  L.w = Math.min(PLATE_MAX_W, L.maxW + PLATE_PAD_X * 2);
  L.h = L.lines.length * L.lineH + PLATE_PAD_Y * 2;
  _layouts[s.id] = L;
  return L;
}

/** Brass plate body at (x, y) top-left. */
function drawPlateBody(ctx, x, y, w, h, roll, t, glint) {
  const M = METALS.brass;
  // side gears peeking out (they roll as the plate slides)
  const gr = h * 0.44;
  const sideGear = { N: 14, m: (gr * 2) / 14, r: gr, style: 'holes', spokes: 5, metal: 'brass' };
  for (const sx of [x + 6, x + w - 6]) {
    drawGear(ctx, sideGear, { x: sx, y: y + h / 2, ang: roll / gr + (sx > x + w / 2 ? 0.2 : 0), M: METALS.copper, detail: 0.5, shadow: 3 });
  }
  // shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.restore();
  // frame
  ctx.beginPath(); roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = litGrad(ctx, M, x, y, w, h, 'v');
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.35;
  ctx.drawImage(TEX.brushed, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = rgba(M.edge);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.strokeStyle = rgba(M.hi, 0.55);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 17); ctx.stroke();
  // recessed panel
  const ix = x + 14, iy = y + 14, iw = w - 28, ih = h - 28;
  const pg = ctx.createLinearGradient(0, iy, 0, iy + ih);
  pg.addColorStop(0, '#0d0906');
  pg.addColorStop(0.5, '#1d140c');
  pg.addColorStop(1, '#120c07');
  ctx.fillStyle = pg;
  ctx.beginPath(); roundRect(ctx, ix, iy, iw, ih, 10); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.12;
  ctx.drawImage(TEX.brushed, ix, iy, iw, ih);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // inner shadow along the top
  const sg = ctx.createLinearGradient(0, iy, 0, iy + 22);
  sg.addColorStop(0, 'rgba(0,0,0,0.75)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(ix, iy, iw, 22);
  ctx.restore();
  ctx.strokeStyle = rgba(M.hi, 0.35);
  ctx.lineWidth = 1.2;
  ctx.beginPath(); roundRect(ctx, ix - 1, iy - 1, iw + 2, ih + 2, 11); ctx.stroke();
  // engraved inner border with corner flourishes
  ctx.strokeStyle = rgba(M.base, 0.4);
  ctx.lineWidth = 1.2;
  ctx.beginPath(); roundRect(ctx, ix + 9, iy + 9, iw - 18, ih - 18, 6); ctx.stroke();
  for (const [cx, cy, sx, sy] of [[ix + 9, iy + 9, 1, 1], [ix + iw - 9, iy + 9, -1, 1], [ix + 9, iy + ih - 9, 1, -1], [ix + iw - 9, iy + ih - 9, -1, -1]]) {
    ctx.beginPath();
    ctx.arc(cx + sx * 12, cy + sy * 12, 7, 0, TAU);
    ctx.stroke();
  }
  // rivets
  const rv = (rx, ry) => rivet(ctx, rx, ry, 4.2, M);
  rv(x + 8, y + 8); rv(x + w - 8, y + 8); rv(x + 8, y + h - 8); rv(x + w - 8, y + h - 8);
  const n = Math.max(2, Math.round(w / 95));
  for (let i = 1; i < n; i++) { rv(x + (w * i) / n, y + 7); rv(x + (w * i) / n, y + h - 7); }
  // glint sweeping across the brass frame
  if (glint > 0 && glint < 1) {
    ctx.save();
    ctx.beginPath(); roundRect(ctx, x, y, w, h, 20); roundRect(ctx, ix, iy, iw, ih, 10);
    ctx.clip('evenodd');
    const gx = lerp(x - 200, x + w + 200, glint);
    const gg = ctx.createLinearGradient(gx - 90, 0, gx + 90, 0);
    gg.addColorStop(0, 'rgba(255,248,220,0)');
    gg.addColorStop(0.5, 'rgba(255,248,220,0.85)');
    gg.addColorStop(1, 'rgba(255,248,220,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gg;
    ctx.fillRect(gx - 90, y, 180, h);
    ctx.restore();
  }
}

/** Gold or steam-white fill for a word, with an engraved drop shadow. */
function wordFill(ctx, gold, yTop, size) {
  if (gold) {
    const g = ctx.createLinearGradient(0, yTop, 0, yTop + size * 1.2);
    g.addColorStop(0, '#FFF3C4');
    g.addColorStop(0.45, '#F2C760');
    g.addColorStop(0.55, '#D9A23A');
    g.addColorStop(1, '#F6D27A');
    return g;
  }
  const g = ctx.createLinearGradient(0, yTop, 0, yTop + size * 1.2);
  g.addColorStop(0, '#FFFDF6');
  g.addColorStop(1, rgba(PAL.parchment));
  return g;
}

/** Odometer drum: value v (float), drawn with its right edge at xr. */
function drawOdometer(ctx, xr, cy, L, str, v, vPrev, alpha) {
  const dw = L.digitW, ch = L.size * 1.08;
  const digits = str.replace(/,/g, '').length;
  let x = xr - 7;
  let k = 0; // digit index from the right
  const chars = str.split('').reverse();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = fontStr(L.size, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  for (const c of chars) {
    if (c === ',') {
      const cw = dw * 0.42;
      x -= cw;
      ctx.fillStyle = wordFill(ctx, true, cy - L.size * 0.5, L.size);
      ctx.fillText(',', x + cw / 2, cy + L.size * 0.08);
      continue;
    }
    x -= dw;
    const cell = { x: x + 2, y: cy - ch / 2, w: dw - 4, h: ch };
    // drum window
    const g = ctx.createLinearGradient(0, cell.y, 0, cell.y + cell.h);
    g.addColorStop(0, '#060403'); g.addColorStop(0.22, '#2a1d10'); g.addColorStop(0.5, '#3a2814');
    g.addColorStop(0.78, '#2a1d10'); g.addColorStop(1, '#060403');
    ctx.fillStyle = g;
    ctx.beginPath(); roundRect(ctx, cell.x, cell.y, cell.w, cell.h, 5); ctx.fill();
    ctx.strokeStyle = rgba(METALS.brass.lt, 0.7);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // wheel position with mechanical carry: wheel k only turns while all lower wheels pass 9 -> 0
    const pos = (val) => {
      const p = Math.pow(10, k);
      if (k === 0) return val;
      const lower = val % p;
      return Math.floor(val / p) + clamp(lower - (p - 1), 0, 1);
    };
    const p1 = pos(v), p0 = pos(vPrev);
    const samples = Math.abs(p1 - p0) > 0.25 ? 7 : 1;
    ctx.save();
    ctx.beginPath(); ctx.rect(cell.x, cell.y + 2, cell.w, cell.h - 4); ctx.clip();
    for (let s = 0; s < samples; s++) {
      const p = samples === 1 ? p1 : lerp(p0, p1, s / (samples - 1));
      const base = Math.floor(p), f = p - base;
      ctx.globalAlpha = alpha / samples * (samples > 1 ? 1.6 : 1);
      ctx.fillStyle = wordFill(ctx, true, cy - L.size * 0.6, L.size);
      for (let j = -1; j <= 1; j++) {
        const d = ((base + j) % 10 + 10) % 10;
        ctx.fillText(String(d), cell.x + cell.w / 2, cy + L.size * 0.06 + (j - f) * ch);
      }
    }
    ctx.restore();
    // drum curvature shading
    const sh = ctx.createLinearGradient(0, cell.y, 0, cell.y + cell.h);
    sh.addColorStop(0, 'rgba(0,0,0,0.85)'); sh.addColorStop(0.3, 'rgba(0,0,0,0)');
    sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = sh;
    ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
    k++;
  }
  ctx.restore();
  return digits;
}

/** Plate state for subtitle s at time t. */
function plateState(s, t) {
  const P = TL.PLATE;
  if (t < s.in || t > s.out + P.slideOut) return null;
  const inP = seg(t, s.in, s.in + P.slideIn, 'power3.out');
  const settle = shudder(t, s.in + P.slideIn * 0.82, 7, 7, 11);
  const outP = seg(t, s.out, s.out + P.slideOut, 'power2.in');
  const dx = (1 - inP) * 1150 - outP * 1150 + (t < s.out ? settle : 0);
  return { dx, inP, outP };
}

function drawSubtitle(ctx, s, t) {
  const st = plateState(s, t);
  if (!st) return;
  const L = layoutSub(ctx, s);
  const P = TL.PLATE;
  const x = W / 2 - L.w / 2 + st.dx, y = s.y - L.h / 2;
  const glint = inv(s.in + P.slideIn + 0.15, s.in + P.slideIn + 1.0, t);
  drawPlateBody(ctx, x, y, L.w, L.h, st.dx, t, glint);

  // words rack in from right to left, line by line
  ctx.save();
  ctx.font = fontStr(L.size, s.big ? 800 : 700);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  let wi = 0;
  L.lines.forEach((line, li) => {
    const cy = y + PLATE_PAD_Y + L.lineH * (li + 0.5);
    let xr = x + L.w / 2 + line.w / 2;
    const ld = s.lineDelay ? s.lineDelay[li] : 0;
    line.segs.forEach((sg) => {
      const t0 = s.in + P.slideIn * 0.75 + ld + wi * P.wordStep;
      const p = seg(t, t0, t0 + P.wordDur, 'power3.out');
      const fadeOut = 1 - seg(t, s.out - 0.02, s.out + 0.16, 'power2.in');
      const a = p * fadeOut;
      if (a > 0.001) {
        const dy = (1 - p) * 16;
        if (sg.odo != null) {
          const od = TL.B.vaultOdo;
          const e = (tt) => sg.odo * EZ('power3.out')(inv(od[0], od[1], tt));
          drawOdometer(ctx, xr, cy + dy, L, sg.str, e(t), e(t - 1 / 60), a);
        } else {
          ctx.globalAlpha = a;
          // engraved shadow
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillText(sg.t, xr + 1, cy + dy + 3.5);
          ctx.fillStyle = wordFill(ctx, sg.gold, cy - L.size * 0.55, L.size);
          ctx.fillText(sg.t, xr, cy + dy);
          // landing flash
          const fl = 1 - inv(t0 + 0.05, t0 + 0.45, t);
          if (fl > 0 && fl < 1 && sg.gold) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = a * fl * 0.5;
            ctx.fillStyle = '#FFE9A8';
            ctx.fillText(sg.t, xr, cy + dy);
            ctx.restore();
          }
        }
      }
      xr -= sg.w + L.space;
      wi++;
    });
  });
  ctx.restore();
}
