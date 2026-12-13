// Props and set pieces: bank tower, spray can, loan papers, keys, wallet + moth,
// gift box, SAFE sticker, world map, house of cards, chart, stamp icon,
// calendar page, money bags, hole, odometer, padlock, brick giant, the
// government's arm, paper plane.
import { C, FONT, TAU, D2R, clamp, lerp, ease, paint, limb, hexA, halftone, rng, hash, roughRect, tornRect, tagText, polyPart, sprayLine, drips } from './core.js';
import { shade, star } from './chars.js';

// ---------------------------------------------------------------- bank tower
export function towerGeom(x, base, o = {}) {
  const w = o.w ?? 400, floors = o.floors ?? 9, fh = o.fh ?? 74, porch = o.porch ?? 210;
  return { x, base, w, floors, fh, porch, top: base - porch - floors * fh };
}

// crushed: 0..floors (floor-by-floor collapse), tilt: radians around base
export function drawTower(ctx, G, t, o = {}) {
  const { x, base, w, floors, fh, porch } = G;
  const crushed = o.crushed || 0, shift = crushed * fh;
  const body = o.body || '#2d2366', body2 = o.body2 || '#1d1647', glow = o.glow || C.cyan;
  ctx.save();
  ctx.translate(x, base); ctx.rotate(o.tilt || 0); ctx.translate(-x, -base);
  const sx = o.shakeX || 0;
  ctx.translate(sx, 0);
  // floors above the portico
  for (let i = floors - 1; i >= 0; i--) {
    if (i < Math.floor(crushed)) continue;
    let h = fh, yb = base - porch - i * fh + shift;
    if (i === Math.floor(crushed)) { const fr = crushed - i; h = fh * (1 - fr); }
    if (h < 2) continue;
    const yt = yb - h;
    const fw = w * (1 - (i > floors - 3 ? (i - floors + 3) * 0.06 : 0));
    const fp = new Path2D(); fp.rect(x - fw / 2, yt, fw, h);
    ctx.fillStyle = i % 2 ? body : shade(body, 0.92); ctx.fill(fp);
    ctx.save(); ctx.clip(fp);
    ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.45)', 10, 3); ctx.fillRect(x + fw * 0.18, yt, fw, h);
    ctx.restore();
    // windows
    const cols = 4;
    for (let c = 0; c < cols; c++) {
      const wx = x - fw / 2 + fw * (c + 0.5) / cols - 26, wy = yt + h * 0.2, ww = 52, wh = h * 0.6;
      const id = i * 10 + c;
      const broken = o.broken && o.broken(id);
      ctx.fillStyle = broken ? '#07070a' : (hash(id * 3.3) > 0.35 ? glow : C.yel);
      ctx.globalAlpha = broken ? 1 : 0.85 * (o.lights ?? 1) + 0.15;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.globalAlpha = 1;
      if (!broken) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(wx + 6, wy + 4, 8, wh - 8); }
      else { ctx.strokeStyle = 'rgba(200,220,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww * 0.4, wy + wh * 0.5); ctx.lineTo(wx + ww, wy + wh * 0.3); ctx.stroke(); }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(wx, wy, ww, wh);
    }
    ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.stroke(fp);
  }
  // crown + sign (rides on top of the stack)
  const topY = base - porch - floors * fh + shift;
  if (crushed < floors - 0.2) {
    const cw = w * 0.74;
    const cp = new Path2D(); cp.moveTo(x - cw / 2, topY); cp.lineTo(x - cw / 2 + 30, topY - 46); cp.lineTo(x + cw / 2 - 30, topY - 46); cp.lineTo(x + cw / 2, topY); cp.closePath();
    paint(ctx, cp, body2, { lw: 8, sx: 10, sy: -4 });
    // antenna
    ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + cw * 0.3, topY - 46); ctx.lineTo(x + cw * 0.3, topY - 150); ctx.stroke();
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = (Math.floor(t * 3) % 2) ? C.blood : '#550010'; ctx.beginPath(); ctx.arc(x + cw * 0.3, topY - 152, 9, 0, TAU); ctx.fill();
    if (o.sign === 'clock') clockSign(ctx, x, topY + 92, o.clockT ?? 1, t);
    else if (o.sign === 'lehman') lehmanSign(ctx, x, topY - 70, o.signRot || 0);
  }
  // portico: steps, columns, pediment
  const pw = w + 70;
  const pd = new Path2D(); pd.moveTo(x - pw / 2 - 10, base - porch + 4); pd.lineTo(x, base - porch - 70); pd.lineTo(x + pw / 2 + 10, base - porch + 4); pd.closePath();
  paint(ctx, pd, '#d9d4c8', { lw: 8, sx: 10, sy: -4 });
  ctx.fillStyle = '#d9d4c8'; ctx.fillRect(x - pw / 2, base - porch, pw, 40);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.strokeRect(x - pw / 2, base - porch, pw, 40);
  ctx.save(); ctx.font = `44px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink;
  ctx.fillText(o.portico || 'BANK', x, base - porch + 21); ctx.restore();
  ctx.fillStyle = '#0e0b1c'; ctx.fillRect(x - pw / 2 + 10, base - porch + 40, pw - 20, porch - 80);
  for (let i = 0; i < 5; i++) {
    const cx = x - pw / 2 + 34 + i * (pw - 68) / 4;
    const colp = new Path2D(); colp.rect(cx - 17, base - porch + 40, 34, porch - 82);
    paint(ctx, colp, '#e8e3d6', { lw: 6, sx: 8, sy: 0, hl: false });
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (const dx of [-6, 6]) { ctx.beginPath(); ctx.moveTo(cx + dx, base - porch + 46); ctx.lineTo(cx + dx, base - 46); ctx.stroke(); }
  }
  for (let i = 0; i < 2; i++) {
    const sp = new Path2D(); sp.rect(x - pw / 2 - 20 - i * 22, base - 42 + i * 21, pw + 40 + i * 44, 21);
    paint(ctx, sp, '#bfb9ad', { lw: 6, shade: false });
  }
  ctx.restore();
}

function clockSign(ctx, x, y, p, t) {
  ctx.save(); ctx.translate(x, y);
  const s = ease('back.out(2)')(clamp(p));
  ctx.scale(s, s);
  const r = 86;
  const dp = new Path2D(); dp.arc(0, 0, r, 0, TAU);
  paint(ctx, dp, '#111019', { lw: 10, glow: C.yel, glowBlur: 34, shade: false });
  ctx.strokeStyle = C.yel; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 22), Math.sin(a) * (r - 22)); ctx.lineTo(Math.cos(a) * (r - 32), Math.sin(a) * (r - 32)); ctx.lineWidth = 4; ctx.stroke(); }
  ctx.font = `72px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = C.yel; ctx.shadowBlur = 18; ctx.fillStyle = C.yel; ctx.fillText('158', 0, -6);
  ctx.shadowBlur = 0; ctx.font = `22px ${FONT.sign}`; ctx.fillStyle = C.chalk; ctx.fillText('YEARS', 0, 42);
  ctx.restore();
}
function lehmanSign(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const p = roughRect(-230, -44, 460, 88, 5, 77, 8);
  paint(ctx, p, '#0f1a3d', { lw: 8, shade: false, glow: C.cyan, glowBlur: 26 });
  ctx.font = `58px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = C.chalk; ctx.shadowColor = C.cyan; ctx.shadowBlur = 14;
  ctx.fillText('Lehman Brothers', 0, 3);
  ctx.restore();
}

// zig-zag crack polyline up a tower
export function crackPts(x, y0, y1, seed, amp = 60) {
  const r = rng(seed), pts = [[x, y0]];
  const n = 14;
  for (let i = 1; i <= n; i++) pts.push([x + (i % 2 ? 1 : -1) * amp * (0.4 + r() * 0.6), lerp(y0, y1, i / n)]);
  return pts;
}
export function drawCrack(ctx, pts, p, w = 14, glow = C.blood) {
  if (p <= 0) return;
  const q = polyPart(pts, p);
  ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
  ctx.shadowColor = glow; ctx.shadowBlur = 26;
  ctx.strokeStyle = glow; ctx.lineWidth = w + 10;
  ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (const v of q) ctx.lineTo(v[0], v[1]); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = C.ink; ctx.lineWidth = w;
  ctx.stroke();
  // side branches
  ctx.lineWidth = w * 0.4;
  for (let i = 2; i < q.length - 1; i += 2) {
    const [a, b] = q[i];
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + (i % 4 ? 40 : -40), b + 26); ctx.lineTo(a + (i % 4 ? 62 : -58), b + 12); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- spray can
export function drawCan(ctx, x, y, rot, col = C.mag, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(o.s ?? 1, o.s ?? 1);
  // nozzle at (0,-150) local; body below
  const b = new Path2D(); b.roundRect(-58, -110, 116, 250, 16);
  paint(ctx, b, col, { lw: 8, sx: 20, sy: 0, hlCol: 'rgba(255,255,255,0.75)', hlw: 9, hlDash: [180, 400] });
  ctx.fillStyle = '#16161a'; ctx.fillRect(-58, -40, 116, 82);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.strokeRect(-58, -40, 116, 82);
  ctx.font = `34px ${FONT.marker}`; ctx.textAlign = 'center'; ctx.fillStyle = C.yel; ctx.fillText('NEON', 0, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-40, -96, 12, 48);
  const sh = new Path2D(); sh.moveTo(-58, -108); sh.quadraticCurveTo(-50, -150, 0, -152); sh.quadraticCurveTo(50, -150, 58, -108); sh.closePath();
  paint(ctx, sh, '#c9c9cf', { lw: 7, sx: 12, sy: 0 });
  const cap = new Path2D(); cap.roundRect(-18, -178, 36, 30, 6);
  paint(ctx, cap, '#f3f3f3', { lw: 6, shade: false });
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(14, -166, 4, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- loan papers, keys, wallet
export function loanPaper(ctx, x, y, rot, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const p = new Path2D(); p.moveTo(-70, -95); p.lineTo(52, -95); p.lineTo(72, -75); p.lineTo(72, 95); p.lineTo(-70, 95); p.closePath();
  paint(ctx, p, '#f4f0e2', { lw: 6, sx: 10, sy: -6, hl: false });
  ctx.fillStyle = '#d6d0bd'; ctx.beginPath(); ctx.moveTo(52, -95); ctx.lineTo(52, -75); ctx.lineTo(72, -75); ctx.closePath(); ctx.fill(); ctx.stroke();
  tagText(ctx, 'LOAN', 0, -52, 46, C.blood, { font: FONT.marker, lw: 0, outline: false });
  ctx.strokeStyle = C.blood; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -52, 64, 30, -0.08, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-52, -6 + i * 18); ctx.lineTo(-52 + 100 - (i % 2) * 30, -6 + i * 18); ctx.stroke(); }
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, 78); ctx.quadraticCurveTo(-20, 58, 0, 78); ctx.quadraticCurveTo(14, 90, 40, 70); ctx.stroke();
  ctx.restore();
}
export function keys(ctx, x, y, swing, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(swing);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 18, 16, 0, TAU); ctx.stroke();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 5; ctx.stroke();
  for (const [a, col] of [[-0.35, C.gold], [0.3, '#cfd2d8']]) {
    ctx.save(); ctx.translate(0, 30); ctx.rotate(a);
    const k = new Path2D(); k.arc(0, 18, 16, 0, TAU); k.rect(-6, 30, 12, 58); k.rect(6, 66, 14, 8); k.rect(6, 80, 10, 8);
    paint(ctx, k, col, { lw: 5, shade: false });
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(0, 18, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // house-shaped tag
  ctx.save(); ctx.translate(0, 34); ctx.rotate(-0.8);
  const ht = new Path2D(); ht.moveTo(-26, 30); ht.lineTo(-26, 60); ht.lineTo(26, 60); ht.lineTo(26, 30); ht.lineTo(0, 8); ht.closePath();
  ht.moveTo(-10, 60); ht.rect(-8, 42, 16, 18);
  paint(ctx, ht, C.yel, { lw: 5, shade: false });
  ctx.restore();
  ctx.restore();
}
export function wallet(ctx, x, y, open, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const b = new Path2D(); b.roundRect(-58, -10, 116, 74, 12);
  paint(ctx, b, '#7a4a2a', { lw: 6, sx: 8, sy: -5, hl: false });
  // open flap (hinged at top)
  ctx.save(); ctx.translate(0, -8); ctx.scale(1, Math.cos(open * Math.PI * 0.9));
  const fl = new Path2D(); fl.roundRect(-58, -66, 116, 66, 12);
  paint(ctx, fl, '#8f5832', { lw: 6, shade: false });
  ctx.restore();
  if (open > 0.4) { ctx.fillStyle = '#1a0f08'; ctx.fillRect(-48, -8, 96, 14); }
  ctx.strokeStyle = 'rgba(255,220,170,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.roundRect(-50, -2, 100, 58, 8); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
export function moth(ctx, x, y, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const flap = Math.abs(Math.sin(t * 38));
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.scale(sgn, 1 * (0.35 + flap * 0.65));
    const w = new Path2D(); w.moveTo(0, 0); w.quadraticCurveTo(34, -40, 46, -8); w.quadraticCurveTo(40, 18, 0, 6); w.closePath();
    paint(ctx, w, '#cbbf9e', { lw: 4, shade: false });
    ctx.fillStyle = '#8b7d5c'; ctx.beginPath(); ctx.arc(26, -8, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#5b4e38'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 4, 6, 15, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-3, -10); ctx.quadraticCurveTo(-10, -24, -16, -22); ctx.moveTo(3, -10); ctx.quadraticCurveTo(10, -24, 16, -22); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- packaging
export function housePaper(ctx, x, y, rot, s = 1, col = '#f4f0e2') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const p = new Path2D(); p.moveTo(-26, -6); p.lineTo(0, -32); p.lineTo(26, -6); p.lineTo(26, 30); p.lineTo(-26, 30); p.closePath();
  paint(ctx, p, col, { lw: 5, shade: false });
  ctx.fillStyle = C.blood; ctx.font = `bold 22px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 10);
  ctx.restore();
}
export function giftBox(ctx, x, y, rot, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * (o.sx ?? 1), s * (o.sy ?? 1));
  // box body (origin at bottom centre)
  const b = new Path2D(); b.rect(-100, -150, 200, 150);
  paint(ctx, b, o.col || C.cyan, { lw: 8, sx: 16, sy: -6 });
  ctx.fillStyle = o.rib || C.mag; ctx.fillRect(-16, -150, 32, 150); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(-16, -150, 32, 150);
  // lid (hinged)
  ctx.save(); ctx.translate(-110, -150); ctx.rotate(-(o.lidOpen || 0) * 1.4);
  const l = new Path2D(); l.rect(0, -36, 220, 40);
  paint(ctx, l, shade(o.col || C.cyan, 0.85), { lw: 8, shade: false });
  ctx.fillStyle = o.rib || C.mag; ctx.fillRect(94, -36, 32, 40); ctx.strokeRect(94, -36, 32, 40);
  // bow
  if ((o.bow ?? 1) > 0) {
    const bs = ease('elastic.out(1.1,0.45)')(clamp(o.bow ?? 1));
    ctx.save(); ctx.translate(110, -36); ctx.scale(bs, bs);
    for (const sgn of [-1, 1]) {
      const bw = new Path2D(); bw.moveTo(0, 0); bw.bezierCurveTo(sgn * 70, -70, sgn * 96, -6, 0, 0);
      paint(ctx, bw, o.rib || C.mag, { lw: 6, shade: false });
    }
    const kn = new Path2D(); kn.arc(0, -4, 14, 0, TAU); paint(ctx, kn, o.rib || C.mag, { lw: 5, shade: false });
    ctx.restore();
  }
  ctx.restore();
  // sticker
  if (o.sticker > 0) safeSticker(ctx, 28, -78, o.sticker, 0.6);
  ctx.restore();
}
export function safeSticker(ctx, x, y, p, s = 1) {
  ctx.save(); ctx.translate(x, y);
  const k = p < 1 ? lerp(1.9, 1, ease('power4.in')(clamp(p))) : 1;
  ctx.scale(s * k, s * k); ctx.rotate(-0.12);
  const sp = new Path2D(); sp.ellipse(0, 0, 118, 66, 0, 0, TAU);
  paint(ctx, sp, C.green, { lw: 8, sx: 8, sy: -6, glow: C.green, glowBlur: 20 });
  ctx.strokeStyle = '#e9ffe9'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.ellipse(0, 0, 102, 52, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = `62px ${FONT.comic}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.strokeText('SAFE', -18, 4); ctx.fillStyle = '#fff'; ctx.fillText('SAFE', -18, 4);
  // check mark
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(66, 18); ctx.lineTo(92, -22); ctx.stroke();
  ctx.strokeStyle = C.yel; ctx.lineWidth = 9; ctx.stroke();
  ctx.restore();
}
export function worm(ctx, x, y, p, t) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y);
  const h = 60 * p;
  ctx.lineCap = 'round';
  const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([Math.sin(u * 5 + t * 6) * 10 * u, -u * h]); }
  ctx.strokeStyle = C.ink; ctx.lineWidth = 26; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
  ctx.strokeStyle = '#f08aa0'; ctx.lineWidth = 16; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,30,50,0.6)'; ctx.lineWidth = 3;
  for (let i = 2; i < 8; i += 2) { const q = pts[i]; ctx.beginPath(); ctx.moveTo(q[0] - 7, q[1]); ctx.lineTo(q[0] + 7, q[1]); ctx.stroke(); }
  const hd = pts[8];
  ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  for (const dx of [-5, 6]) { ctx.beginPath(); ctx.arc(hd[0] + dx, hd[1] - 2, 5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(hd[0] + dx + 1.5, hd[1] - 2, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; }
  ctx.restore();
}
export function stink(ctx, x, y, t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#9ccf3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.9 + i / 3) % 1;
    ctx.globalAlpha = a * Math.sin(ph * Math.PI);
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) { const yy = y - ph * 90 - k * 6, xx = x + (i - 1) * 26 + Math.sin(k * 0.9 + t * 5 + i) * 9; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- world map (spray outlines)
const CONT = {
  na: [[-330, -150], [-250, -190], [-150, -175], [-110, -120], [-150, -80], [-190, -40], [-215, -5], [-250, -30], [-300, -70], [-340, -110]],
  sa: [[-180, 10], [-130, 20], [-105, 60], [-130, 120], [-160, 170], [-175, 120], [-195, 50]],
  eu: [[-30, -170], [30, -180], [55, -140], [20, -110], [-20, -110], [-40, -140]],
  af: [[-30, -90], [50, -95], [80, -40], [60, 30], [20, 90], [0, 40], [-40, -20]],
  as: [[60, -180], [200, -195], [310, -160], [330, -100], [270, -50], [210, -30], [160, -60], [110, -80], [70, -120]],
  au: [[230, 60], [300, 50], [320, 100], [270, 125], [225, 105]],
};
export const MAP_SPOTS = { na: [-230, -120], sa: [-150, 80], eu: [10, -145], af: [25, -20], as: [220, -120], au: [272, 88] };
export function worldMap(ctx, cx, cy, p, t, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  // grid
  ctx.strokeStyle = hexA(C.cyan, 0.18 * p); ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 380 * Math.abs(Math.cos(i * 0.42)), 230, 0, 0, TAU); ctx.stroke(); }
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-380, i * 90); ctx.lineTo(380, i * 90); ctx.stroke(); }
  const keysC = Object.keys(CONT);
  keysC.forEach((k, i) => {
    const q = clamp(p * keysC.length - i);
    if (q <= 0) return;
    const pts = CONT[k].map(([x, y]) => [x, y]); pts.push(pts[0]);
    const part = polyPart(pts, q);
    ctx.save();
    if (q >= 1) {
      const pp = new Path2D(); pts.forEach((v, j) => j ? pp.lineTo(v[0], v[1]) : pp.moveTo(v[0], v[1])); pp.closePath();
      ctx.fillStyle = hexA(C.green, 0.55); ctx.fill(pp);
      ctx.fillStyle = halftone(ctx, 'rgba(18,224,255,0.5)', 10, 3); ctx.fill(pp);
    }
    sprayLine(ctx, part, 9, C.cyan, { seed: i, speck: 30 });
    ctx.restore();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- bills & cards
export function bill(ctx, x, y, rot, s = 1, seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const p = new Path2D(); p.rect(-58, -36, 116, 72);
  paint(ctx, p, '#f1ede0', { lw: 5, shade: false });
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i < 3; i++) ctx.fillRect(-46, -22 + i * 14, 60 - i * 12, 6);
  ctx.save(); ctx.translate(26, 8); ctx.rotate(-0.25);
  ctx.strokeStyle = C.blood; ctx.lineWidth = 4; ctx.strokeRect(-30, -16, 60, 30);
  ctx.font = `20px ${FONT.sign}`; ctx.fillStyle = C.blood; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('UNPAID', 0, 0);
  ctx.restore();
  ctx.restore();
}
// house-shaped playing card (origin at centre)
export function card(ctx, x, y, rot, w = 92, h = 140, seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, 10);
  const cols = [C.mag, C.cyan, C.yel, C.org];
  paint(ctx, p, '#f6f2e6', { lw: 6, sx: 6, sy: -4, hl: false });
  // house pictogram
  ctx.fillStyle = cols[seed % 4]; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-w * 0.3, 0); ctx.lineTo(0, -h * 0.26); ctx.lineTo(w * 0.3, 0); ctx.lineTo(w * 0.3, h * 0.26); ctx.lineTo(-w * 0.3, h * 0.26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillRect(-7, h * 0.08, 14, h * 0.18);
  ctx.fillStyle = cols[(seed + 1) % 4]; ctx.font = `22px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.fillText('$', -w * 0.32, -h * 0.32);
  ctx.restore();
}

// ---------------------------------------------------------------- analyst props
export function laptop(ctx, x, y, rot, s = 1, chartP = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const sc = new Path2D(); sc.roundRect(-110, -150, 220, 150, 10);
  paint(ctx, sc, '#2b2f38', { lw: 7, shade: false });
  ctx.fillStyle = '#0c1420'; ctx.fillRect(-96, -138, 192, 124);
  // red downward chart
  ctx.strokeStyle = 'rgba(18,224,255,0.25)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-90, -138 + i * 31); ctx.lineTo(90, -138 + i * 31); ctx.stroke(); }
  const pts = [[-84, -120], [-50, -110], [-30, -116], [0, -80], [20, -88], [50, -50], [80, -26]];
  const q = polyPart(pts, chartP);
  ctx.strokeStyle = C.blood; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.shadowColor = C.blood; ctx.shadowBlur = 12;
  ctx.beginPath(); q.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.stroke();
  if (chartP > 0.95) { const e = pts[pts.length - 1]; ctx.fillStyle = C.blood; ctx.beginPath(); ctx.moveTo(e[0] + 14, e[1] + 10); ctx.lineTo(e[0] - 16, e[1] + 6); ctx.lineTo(e[0] + 6, e[1] - 18); ctx.closePath(); ctx.fill(); }
  ctx.shadowBlur = 0;
  const kb = new Path2D(); kb.moveTo(-124, 0); kb.lineTo(124, 0); kb.lineTo(138, 18); kb.lineTo(-138, 18); kb.closePath();
  paint(ctx, kb, '#9aa0ab', { lw: 6, shade: false });
  ctx.restore();
}
// big red downward-arrow chart poster (wheatpasted)
export function chartPoster(ctx, x, y, rot, p, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const pp = tornRect(-210, -170, 420, 340, 91, 14);
  ctx.fillStyle = '#efe9d8'; ctx.fill(pp); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke(pp);
  ctx.save(); ctx.clip(pp);
  ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.12)', 8, 2.2); ctx.fillRect(-210, -170, 420, 340);
  // paste wrinkles
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 3;
  for (const [a, b, c2, d] of [[-180, -60, 120, -90], [-120, 100, 160, 60], [-40, -150, 0, 150]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-170, -140); ctx.lineTo(-170, 140); ctx.lineTo(180, 140); ctx.stroke();
  const pts = [[-150, -110], [-100, -90], [-70, -104], [-20, -40], [10, -58], [60, 10], [90, 0], [150, 92]];
  const q = polyPart(pts, p);
  if (p > 0) sprayLine(ctx, q, 22, C.blood, { seed: 5, speck: 50 });
  if (p >= 1) {
    const e = pts[pts.length - 1];
    ctx.fillStyle = C.blood; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(e[0] + 34, e[1] + 30); ctx.lineTo(e[0] - 38, e[1] + 8); ctx.lineTo(e[0] + 16, e[1] - 42); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
// stamped "bet against" icon: red ring, down arrow, gold coin
export function betIcon(ctx, x, y, p, s = 1) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y);
  const k = lerp(1.6, 1, ease('power4.in')(clamp(p * 1.3)));
  ctx.scale(s * k, s * k); ctx.rotate(-0.1);
  ctx.globalAlpha = clamp(p * 4);
  ctx.strokeStyle = C.blood; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(0, 0, 100, 0, TAU); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 80, 0, TAU); ctx.stroke();
  // coin
  const cp = new Path2D(); cp.arc(-30, 10, 42, 0, TAU);
  paint(ctx, cp, C.gold, { lw: 6, sx: 6, sy: -5, glow: C.gold, glowBlur: 16 });
  ctx.font = `46px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8a5a00'; ctx.fillText('$', -30, 12);
  // down arrow
  ctx.fillStyle = C.blood; ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(28, -62); ctx.lineTo(58, -62); ctx.lineTo(58, 10); ctx.lineTo(82, 10); ctx.lineTo(43, 62); ctx.lineTo(4, 10); ctx.lineTo(28, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  // stamp texture: knock out speckles
  ctx.globalCompositeOperation = 'destination-out';
  const r = rng(12); for (let i = 0; i < 90; i++) { ctx.fillRect((r() - 0.5) * 220, (r() - 0.5) * 220, 2 + r() * 4, 2 + r() * 3); }
  ctx.restore();
}
export function stampTool(ctx, x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const h = new Path2D(); h.roundRect(-16, -120, 32, 90, 12); h.ellipse(0, -130, 34, 28, 0, 0, TAU);
  paint(ctx, h, '#6b3b1f', { lw: 6, shade: false });
  const b = new Path2D(); b.roundRect(-60, -34, 120, 34, 6);
  paint(ctx, b, '#2a2a30', { lw: 6, shade: false });
  ctx.fillStyle = C.blood; ctx.fillRect(-56, -4, 112, 10); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(-56, -4, 112, 10);
  ctx.restore();
}

// ---------------------------------------------------------------- calendar
export function calendar(ctx, x, y, rot, s, circleP) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const p = tornRect(-190, -230, 380, 460, 33, 18);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#f2eee2'; ctx.fill(p); ctx.restore();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke(p);
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = C.blood; ctx.fillRect(-200, -240, 400, 110);
  ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.18)', 9, 2.6); ctx.fillRect(-200, -240, 400, 480);
  ctx.restore();
  // binding rings
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(i * 64, -212, 9, 0, TAU); ctx.fill(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `80px ${FONT.sign}`; ctx.fillStyle = '#fff'; ctx.fillText('SEP', 0, -168);
  ctx.font = `230px ${FONT.sign}`; ctx.fillStyle = C.ink; ctx.fillText('15', 0, 20);
  ctx.font = `76px ${FONT.sign}`; ctx.fillStyle = '#333'; ctx.fillText('2008', 0, 178);
  // marker circle
  if (circleP > 0) {
    ctx.strokeStyle = C.blood; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath();
    const n = 60, end = circleP * 1.15;
    for (let i = 0; i <= n * end; i++) { const a = -2.2 + (i / n) * TAU; const rr = 150 + Math.sin(i * 0.3) * 4 + i * 0.25; const px = Math.cos(a) * rr * 1.05, py = 20 + Math.sin(a) * rr * 0.92; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- bailout
export function moneyBag(ctx, x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  // origin at the tied neck
  const p = new Path2D();
  p.moveTo(-22, 8); p.bezierCurveTo(-110, 40, -100, 170, 0, 170); p.bezierCurveTo(100, 170, 110, 40, 22, 8); p.closePath();
  paint(ctx, p, '#c9a46a', { lw: 7, sx: 14, sy: -8 });
  const top = new Path2D(); top.moveTo(-24, 6); top.lineTo(-40, -30); top.lineTo(-10, -16); top.lineTo(0, -36); top.lineTo(12, -16); top.lineTo(40, -30); top.lineTo(24, 6); top.closePath();
  paint(ctx, top, '#b8925a', { lw: 6, shade: false });
  ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(26, 6); ctx.stroke();
  ctx.font = `86px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.strokeText('$', 0, 100); ctx.fillStyle = C.green; ctx.fillText('$', 0, 100);
  ctx.restore();
}
export function holePath(cx, cy, rx, ry, seed = 4) {
  const r = rng(seed), p = new Path2D();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU, k = 0.82 + r() * 0.3;
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  p.closePath(); return p;
}
export function drawHole(ctx, cx, cy, rx, ry, p, t) {
  if (p <= 0) return;
  ctx.save();
  const hp = holePath(cx, cy, rx * p, ry * p);
  const g = ctx.createRadialGradient(cx, cy + ry * 0.3, 10, cx, cy, rx);
  g.addColorStop(0, '#000'); g.addColorStop(0.7, '#140306'); g.addColorStop(1, '#3a0b12');
  ctx.fillStyle = g; ctx.fill(hp);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 12; ctx.stroke(hp);
  // radiating cracks
  const r = rng(8); ctx.lineWidth = 6;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + r() * 0.3;
    let x = cx + Math.cos(a) * rx * p, y = cy + Math.sin(a) * ry * p;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += Math.cos(a + (r() - 0.5)) * 50 * p; y += Math.sin(a + (r() - 0.5)) * 22 * p; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}
// rolling odometer: value v (float), digits n
export function odometer(ctx, x, y, v, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const n = 3, dw = 112, dh = 160;
  const fr = new Path2D(); fr.roundRect(-n * dw / 2 - 22, -dh / 2 - 22, n * dw + 44, dh + 44, 18);
  paint(ctx, fr, '#1a1a1f', { lw: 9, shade: false, glow: o.glow || C.gold, glowBlur: 30 });
  for (let i = 0; i < n; i++) {
    const place = Math.pow(10, n - 1 - i);
    let dv = (v / place) % 10;
    // only the lowest wheel rolls continuously; higher wheels snap with a carry roll
    if (i < n - 1) { const lower = (v % place) / place; const ip = Math.floor(dv); dv = ip + Math.max(0, (lower - 0.9) * 10); }
    const x0 = -n * dw / 2 + i * dw;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + 6, -dh / 2, dw - 12, dh); ctx.clip();
    ctx.fillStyle = '#f2eee2'; ctx.fillRect(x0 + 6, -dh / 2, dw - 12, dh);
    ctx.font = `140px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink;
    const base = Math.floor(dv), fr2 = dv - base;
    for (let k = -1; k <= 2; k++) {
      const d = ((base + k) % 10 + 10) % 10;
      ctx.fillText(String(d), x0 + dw / 2, (k - fr2) * -dh + 6);
    }
    const sh = ctx.createLinearGradient(0, -dh / 2, 0, dh / 2);
    sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(0.25, 'rgba(0,0,0,0)'); sh.addColorStop(0.75, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = sh; ctx.fillRect(x0, -dh / 2, dw, dh);
    ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.strokeRect(x0 + 6, -dh / 2, dw - 12, dh);
  }
  ctx.restore();
}

// Government: giant arm in a suit sleeve; the fist grips a sack that hangs
// (mouth down) and swings like a pendulum. Returns the sack-mouth position.
export function govArm(ctx, sx, sy, hx, hy, t, o = {}) {
  const ang = Math.atan2(hy - sy, hx - sx), len = Math.hypot(hx - sx, hy - sy);
  const sway = o.sway || 0;
  // sack (behind the fist), hanging from the grip point
  const SL = 330;
  ctx.save(); ctx.translate(hx, hy + 20); ctx.rotate(sway);
  const sk = new Path2D();
  sk.moveTo(-34, 0); sk.bezierCurveTo(-200, 60, -190, 240, -110, SL); sk.lineTo(110, SL); sk.bezierCurveTo(190, 240, 200, 60, 34, 0); sk.closePath();
  paint(ctx, sk, '#c9a46a', { lw: 9, sx: 18, sy: -8 });
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 20, 20); ctx.quadraticCurveTo(k * 90, 140, k * 70, SL - 30); ctx.stroke(); }
  ctx.font = `150px ${FONT.sign}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = C.ink; ctx.strokeText('$', 0, 170); ctx.fillStyle = C.green; ctx.fillText('$', 0, 170);
  // open mouth
  const mo = new Path2D(); mo.ellipse(0, SL, 112, 30, 0, 0, TAU);
  paint(ctx, mo, '#1a1208', { lw: 9, shade: false });
  ctx.restore();
  // sleeve
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
  const sl = new Path2D(); sl.moveTo(-80, -130); sl.lineTo(len - 70, -86); sl.lineTo(len - 70, 86); sl.lineTo(-80, 130); sl.closePath();
  paint(ctx, sl, '#1f2c4e', { lw: 10, sx: 0, sy: -22, hlCol: 'rgba(160,200,255,0.45)', hlw: 7 });
  ctx.save(); ctx.clip(sl); ctx.strokeStyle = 'rgba(150,180,230,0.35)'; ctx.lineWidth = 3;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(-80, i * 30); ctx.lineTo(len, i * 21); ctx.stroke(); }
  ctx.restore();
  const cf = new Path2D(); cf.roundRect(len - 84, -82, 46, 164, 8);
  paint(ctx, cf, '#f3f1ea', { lw: 8, shade: false });
  const ck = new Path2D(); ck.arc(len - 61, 44, 13, 0, TAU); paint(ctx, ck, C.gold, { lw: 5, shade: false, glow: C.gold, glowBlur: 10 });
  ctx.restore();
  // fist gripping the sack neck: palm + four knuckles + thumb (world-aligned)
  ctx.save(); ctx.translate(hx, hy);
  const pa = new Path2D(); pa.roundRect(-78, -74, 156, 112, 46);
  paint(ctx, pa, '#e3ab84', { lw: 9, sx: 10, sy: -10, shadeCol: 'rgba(120,40,30,0.35)', hl: false });
  for (let i = 0; i < 4; i++) {
    const k = new Path2D(); k.ellipse(-54 + i * 36, 34, 22, 26, 0, 0, TAU);
    paint(ctx, k, '#e3ab84', { lw: 7, shade: false });
  }
  const th = new Path2D(); th.ellipse(72, -14, 26, 46, -0.5, 0, TAU);
  paint(ctx, th, '#e3ab84', { lw: 7, shade: false });
  ctx.restore();
  return [hx + Math.sin(-sway) * (SL + 20), hy + 20 + Math.cos(sway) * (SL)];
}

// ---------------------------------------------------------------- conclusion
export function padlock(ctx, x, y, rot, open, crack, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  // shackle
  ctx.save(); ctx.translate(-34, -36); ctx.rotate(-open * 0.9); ctx.translate(34, 36 + open * -24);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 30; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(-34, -70); ctx.arc(0, -70, 34, Math.PI, 0); ctx.lineTo(34, -30); ctx.stroke();
  ctx.strokeStyle = '#cfd3da'; ctx.lineWidth = 16; ctx.stroke();
  ctx.restore();
  const b = new Path2D(); b.roundRect(-70, -40, 140, 120, 16);
  paint(ctx, b, C.gold, { lw: 9, sx: 14, sy: -8, glow: hexA(C.gold, 0.6), glowBlur: 18 });
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(0, 8, 14, 0, TAU); ctx.fill(); ctx.fillRect(-6, 8, 12, 34);
  if (crack > 0) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineJoin = 'miter';
    const pts = [[-20, -40], [-4, -10], [-22, 18], [6, 48], [-8, 80]];
    const q = polyPart(pts, crack);
    ctx.beginPath(); q.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.stroke();
  }
  ctx.restore();
}
export function paperPlane(ctx, x, y, rot, s = 1, col = C.cyan) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const p = new Path2D(); p.moveTo(-60, -10); p.lineTo(70, -40); p.lineTo(-20, 40); p.lineTo(-14, 10); p.closePath();
  paint(ctx, p, col, { lw: 6, shade: false, glow: col, glowBlur: 14 });
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(70, -40); ctx.stroke();
  ctx.fillStyle = shade(col, 0.6); ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(70, -40); ctx.lineTo(2, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- brick giant
// Big stone guardian made of bricks with crossed arms.
// o: { crackP, pieces (array of fall offsets per chunk), browAngry, eyeGlow }
const brickPat = new Map();
function bricksPattern(ctx, col) {
  if (brickPat.has(col)) return brickPat.get(col);
  const c = document.createElement('canvas'); c.width = 96; c.height = 48; const x = c.getContext('2d');
  x.fillStyle = '#2a1714'; x.fillRect(0, 0, 96, 48);
  const r = rng(3);
  for (let row = 0; row < 2; row++) for (let i = -1; i < 3; i++) {
    x.fillStyle = shade(col, 0.82 + r() * 0.3); x.fillRect(i * 48 + (row ? 24 : 0) + 2, row * 24 + 2, 44, 20);
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(i * 48 + (row ? 24 : 0) + 3, row * 24 + 3, 42, 3);
  }
  const p = ctx.createPattern(c, 'repeat'); brickPat.set(col, p); return p;
}
function capsule(x1, y1, x2, y2, w) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2;
  const p = new Path2D();
  p.moveTo(x1 + nx, y1 + ny); p.lineTo(x2 + nx, y2 + ny); p.arc(x2, y2, w / 2, a + Math.PI / 2, a - Math.PI / 2, true);
  p.lineTo(x1 - nx, y1 - ny); p.arc(x1, y1, w / 2, a - Math.PI / 2, a + Math.PI / 2, true); p.closePath();
  return p;
}
export const GIANT_CHUNKS = 10;
// Brick giant: legs 0/1, torso 2, head 3, shoulders 4/5, upper arms 6/7, forearms 8/9
export function giant(ctx, x, base, t, o = {}) {
  const col = o.col || '#b0503b';
  ctx.save(); ctx.translate(x, base);
  const off = (i) => (o.chunk ? o.chunk(i) : [0, 0, 0]);
  const part = (i, path, cx, cy, fill, lw = 12) => {
    const [dx, dy, r] = off(i);
    ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(r); ctx.translate(-cx, -cy);
    ctx.fillStyle = bricksPattern(ctx, fill || col); ctx.fill(path);
    ctx.save(); ctx.clip(path); ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.45)', 11, 3.4);
    const shp2 = new Path2D(); shp2.addPath(BIGR); shp2.addPath(path, new DOMMatrix().translate(-46, -22)); ctx.fill(shp2, 'evenodd'); ctx.restore();
    ctx.save(); ctx.clip(path); ctx.strokeStyle = 'rgba(255,220,200,0.35)'; ctx.lineWidth = 8; ctx.translate(-10, -8); ctx.stroke(path); ctx.restore();
    ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke(path);
    ctx.restore();
  };
  // legs (pillars with feet)
  const leg = (sg) => { const p = new Path2D(); p.moveTo(sg * 30, 0); p.lineTo(sg * 24, -54); p.lineTo(sg * 48, -64); p.lineTo(sg * 56, -360); p.lineTo(sg * 196, -360); p.lineTo(sg * 200, -64); p.lineTo(sg * 226, -54); p.lineTo(sg * 232, 0); p.closePath(); return p; };
  part(0, leg(-1), -120, -180); part(1, leg(1), 120, -180);
  // torso (V shape) with belt
  const tp = new Path2D(); tp.moveTo(-310, -830); tp.lineTo(310, -830); tp.quadraticCurveTo(320, -600, 210, -340); tp.lineTo(-210, -340); tp.quadraticCurveTo(-320, -600, -310, -830); tp.closePath();
  part(2, tp, 0, -580);
  // head with a bank-pediment crown
  {
    const hp = new Path2D(); hp.roundRect(-120, -1030, 240, 210, 44);
    part(3, hp, 0, -925);
    const [dx, dy, r] = off(3);
    ctx.save(); ctx.translate(dx, dy - 925); ctx.rotate(r); ctx.translate(0, 925);
    const pd = new Path2D(); pd.moveTo(-175, -1050); pd.lineTo(0, -1118); pd.lineTo(175, -1050); pd.closePath();
    paint(ctx, pd, '#d9d4c8', { lw: 11, sx: 12, sy: -4 });
    const eb = new Path2D(); eb.rect(-150, -1050, 300, 30); paint(ctx, eb, '#c9c3b6', { lw: 10, shade: false });
    ctx.fillStyle = C.ink; for (let i = -2; i <= 2; i++) ctx.fillRect(i * 50 - 4, -1044, 8, 18);
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(-92, -968, 184, 30, 8); ctx.fill();
    const eg = o.eyeGlow ?? 1;
    ctx.fillStyle = C.yel; ctx.shadowColor = C.yel; ctx.shadowBlur = 26 * eg;
    ctx.beginPath(); ctx.moveTo(-80, -934); ctx.lineTo(-22, -926); ctx.lineTo(-24, -904); ctx.lineTo(-78, -910); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(80, -934); ctx.lineTo(22, -926); ctx.lineTo(24, -904); ctx.lineTo(78, -910); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-54, -862); ctx.quadraticCurveTo(0, -876, 54, -862); ctx.stroke();
    ctx.restore();
  }
  // shoulders
  const shp = (sg) => { const p = new Path2D(); p.ellipse(sg * 300, -800, 140, 116, sg * 0.2, 0, TAU); return p; };
  part(4, shp(-1), -300, -800); part(5, shp(1), 300, -800);
  // upper arms
  part(6, capsule(-340, -760, -300, -540, 160), -320, -650);
  part(7, capsule(340, -760, 300, -540, 160), 320, -650);
  // crossed forearms + fists
  const fa = (sg) => { const p = capsule(sg * 300, -540, -sg * 190, -650, 140); p.addPath(new Path2D()); return p; };
  const fist = (sg) => { const p = new Path2D(); p.roundRect(-sg * 190 - 70, -720, 140, 130, 40); return p; };
  part(8, fist(-1), 190, -655); part(8, fa(-1), 50, -600);
  part(9, fist(1), -190, -655); part(9, fa(1), -50, -600);
  ctx.restore();
}
const BIGR = (() => { const p = new Path2D(); p.rect(-3000, -3000, 6000, 6000); return p; })();
