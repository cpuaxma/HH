// Graffiti cartoon puppets. Each character is a bone hierarchy
// (ground -> hips -> legs (2-bone IK, planted feet) / torso -> shoulders ->
// upper arm -> forearm -> hand, torso -> neck -> head -> hat/hair) with swappable
// eyes, brows and mouths. Parts are vector paths with thick black outlines and
// halftone shading.
import { C, TAU, D2R, clamp, lerp, ease, paint, limb, ik, hexA, halftone, rng, hash, noise1 } from './core.js';

// ---------------------------------------------------------------- specs
export const SPEC = {
  dad: { s: 1, R: 60, th: 150, shW: 126, hipW: 106, thigh: 100, shin: 96, up: 80, fo: 74, aw: 33, lw: 38, hand: 19,
    hoodie: C.cyan, hood2: '#0a9fbc', pants: '#2c3766', shoe: C.chalk, shoe2: C.mag, skin: '#c98b5e', hair: '#1b1410', kind: 'dad' },
  mom: { s: 0.94, R: 58, th: 142, shW: 116, hipW: 108, thigh: 98, shin: 94, up: 76, fo: 70, aw: 30, lw: 35, hand: 18,
    hoodie: C.mag, hood2: '#c41f66', pants: '#3a2a57', shoe: C.chalk, shoe2: C.cyan, skin: '#e3a97c', hair: '#4a1f14', kind: 'mom' },
  kid: { s: 0.6, R: 74, th: 128, shW: 116, hipW: 100, thigh: 84, shin: 80, up: 70, fo: 64, aw: 32, lw: 36, hand: 20,
    hoodie: C.yel, hood2: '#b7cc1f', pants: '#1f4f7a', shoe: C.org, shoe2: C.chalk, skin: '#d99b6c', hair: '#2a160e', kind: 'kid' },
  analyst: { s: 1, R: 60, th: 152, shW: 120, hipW: 100, thigh: 102, shin: 98, up: 82, fo: 76, aw: 31, lw: 36, hand: 18,
    hoodie: '#454b58', hood2: '#2f343e', pants: '#1d2028', shoe: '#e8e8e8', shoe2: C.cyan, skin: '#d4a27a', hair: '#15110f', kind: 'analyst' },
};

const dir = (a) => [Math.sin(a), Math.cos(a)];

// ---------------------------------------------------------------- gait
// Walk/run with correct foot contact: each foot is planted at a fixed point
// while the hips pass over it, then swings in an arc to the next plant.
// d = distance travelled (local units, along facing), Ls = step length.
export function gait(d, Ls, o = {}) {
  const ph = d / (2 * Ls);
  const lift = o.lift ?? 34, spread = o.spread ?? 16;
  const feet = [0, 1].map((i) => {
    const q0 = ph + i * 0.5, n = Math.floor(q0), q = q0 - n;
    const plant = (k) => (k + 0.25 - i * 0.5) * 2 * Ls;
    let x, y = 0;
    if (q < 0.5) x = plant(n) - d;
    else {
      const u = (q - 0.5) * 2, e = u * u * (3 - 2 * u);
      x = lerp(plant(n), plant(n + 1), e) - d;
      y = -lift * Math.sin(Math.PI * u);
    }
    return [x + (i ? spread * 0.5 : -spread * 0.5), y];
  });
  const bob = Math.cos(ph * 4 * Math.PI); // +1 at contact (low), -1 at passing (high)
  const swing = Math.sin(ph * 2 * Math.PI);
  return { feet, bob, swing, ph };
}

// ---------------------------------------------------------------- faces
function eye(ctx, x, y, rx, ry, E, far) {
  const kind = E.eyes || 'open';
  ctx.lineWidth = 4.5; ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
  if (kind === 'happy' || kind === 'laugh') {
    ctx.beginPath(); ctx.arc(x, y + ry * 0.3, rx * 0.9, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 6; ctx.stroke(); return;
  }
  if (kind === 'closed') { ctx.beginPath(); ctx.moveTo(x - rx, y + 2); ctx.quadraticCurveTo(x, y + ry * 0.5, x + rx, y + 2); ctx.lineWidth = 5.5; ctx.stroke(); return; }
  const wide = kind === 'wide' ? 1.28 : 1;
  rx *= wide; ry *= wide;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
  const lk = E.look || [0.2, 0];
  const pr = rx * (kind === 'wide' ? 0.36 : 0.5);
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(x + lk[0] * rx * 0.45, y + lk[1] * ry * 0.45, pr, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + lk[0] * rx * 0.45 - pr * 0.35, y + lk[1] * ry * 0.45 - pr * 0.4, pr * 0.32, 0, TAU); ctx.fill();
  // lids: half (smug/calm), worried, blink
  let lid = E.blink ? E.blink : 0;
  if (!E.lidCol) E = { ...E, lidCol: E._skin || '#c98b5e' };
  if (kind === 'half') lid = Math.max(lid, 0.45);
  if (kind === 'tired') lid = Math.max(lid, 0.3);
  if (lid > 0) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = E.lidCol || '#000'; ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 * lid + 2);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - rx, y - ry + ry * 2 * lid); ctx.lineTo(x + rx, y - ry + ry * 2 * lid); ctx.lineWidth = 4.5; ctx.stroke();
  }
}

function brows(ctx, R, E, x1, x2, y) {
  const b = E.brows || 'flat';
  const A = { flat: [0, 0], up: [-0.15, 0.15], worry: [-0.38, 0.38], angry: [0.4, -0.4], smug: [0.1, -0.35], sad: [-0.5, 0.5] }[b] || [0, 0];
  const lift = (E.browLift || 0) * R * 0.15 + (b === 'up' ? -R * 0.08 : 0);
  ctx.strokeStyle = C.ink; ctx.lineWidth = R * 0.11; ctx.lineCap = 'round';
  const w = R * 0.22;
  // inner ends are toward each other (x1 far eye on left, x2 near eye on right)
  for (const [x, inner, a] of [[x1, 1, A[0]], [x2, -1, A[1]]]) {
    ctx.beginPath();
    ctx.moveTo(x - w * inner, y + lift + Math.sin(a) * w * 0.9 * inner * -1);
    ctx.lineTo(x + w * inner, y + lift - Math.sin(a) * w * 0.9 * inner * -1);
    ctx.stroke();
  }
}

function mouth(ctx, x, y, R, E, o = {}) {
  const m = E.mouth || 'smile';
  ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const w = R * 0.32;
  if (m === 'smile') { ctx.beginPath(); ctx.moveTo(x - w, y - 4); ctx.quadraticCurveTo(x, y + R * 0.22, x + w, y - 6); ctx.stroke(); }
  else if (m === 'flat') { ctx.beginPath(); ctx.moveTo(x - w * 0.7, y); ctx.lineTo(x + w * 0.7, y - 2); ctx.stroke(); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(x - w * 0.6, y + 2); ctx.quadraticCurveTo(x + w * 0.2, y + 6, x + w * 0.8, y - 8); ctx.stroke(); }
  else if (m === 'frown') { ctx.beginPath(); ctx.moveTo(x - w * 0.8, y + 8); ctx.quadraticCurveTo(x, y - R * 0.12, x + w * 0.8, y + 6); ctx.stroke(); }
  else if (m === 'worry') {
    ctx.beginPath(); ctx.moveTo(x - w, y + 4);
    for (let i = 1; i <= 4; i++) ctx.lineTo(x - w + (w * 2 * i) / 4, y + (i % 2 ? -5 : 5));
    ctx.stroke();
  } else if (m === 'o' || m === 'scream' || m === 'laugh' || m === 'grin' || m === 'cheer') {
    ctx.fillStyle = '#3a0a12';
    ctx.beginPath();
    if (m === 'o') ctx.ellipse(x, y + 4, R * 0.12, R * 0.16, 0, 0, TAU);
    else if (m === 'scream') ctx.ellipse(x, y + R * 0.1, R * 0.2, R * 0.3 * (o.open ?? 1), 0, 0, TAU);
    else if (m === 'laugh' || m === 'cheer') { ctx.moveTo(x - w, y - 4); ctx.lineTo(x + w, y - 6); ctx.quadraticCurveTo(x + w * 0.6, y + R * 0.42 * (o.open ?? 1), x - w * 0.1, y + R * 0.4 * (o.open ?? 1)); ctx.quadraticCurveTo(x - w * 0.8, y + R * 0.3, x - w, y - 4); }
    else { ctx.moveTo(x - w * 1.25, y - 8); ctx.quadraticCurveTo(x, y - 2, x + w * 1.35, y - 14); ctx.quadraticCurveTo(x + w * 0.6, y + R * 0.4, x - w * 0.4, y + R * 0.3); ctx.quadraticCurveTo(x - w * 1.1, y + R * 0.2, x - w * 1.25, y - 8); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    if (m === 'grin') {
      // teeth row with one gold tooth
      ctx.fillStyle = '#fff'; ctx.fillRect(x - w * 1.3, y - 16, w * 2.7, R * 0.16);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      for (let i = -2; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * w * 0.36, y - 16); ctx.lineTo(x + i * w * 0.36, y - 16 + R * 0.16); ctx.stroke(); }
      ctx.fillStyle = C.gold; ctx.fillRect(x + w * 0.36 * 1 + 1.5, y - 15, w * 0.36 - 3, R * 0.16 - 2);
      ctx.fillStyle = '#fff6c8'; ctx.fillRect(x + w * 0.36 * 1 + 4, y - 13, 3, R * 0.08);
    } else {
      ctx.fillStyle = '#fff'; ctx.fillRect(x - w * 1.2, y - 18, w * 2.6, R * 0.1);
      ctx.fillStyle = '#e04a6a'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.38, R * 0.16, R * 0.1, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function sweat(ctx, R, t, amt, seed = 0) {
  if (!amt) return;
  for (let i = 0; i < 2; i++) {
    const per = 0.7 + i * 0.23, ph = ((t + i * 0.31 + seed) % per) / per;
    const x = -R * (0.55 + i * 0.25) + R * 0.9 * i, y = -R * 0.55 + ph * R * 0.9;
    ctx.save(); ctx.globalAlpha = amt * (1 - ph * 0.6);
    ctx.fillStyle = '#bfefff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.quadraticCurveTo(x + 9, y + 2, x, y + 7); ctx.quadraticCurveTo(x - 9, y + 2, x, y - 14);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

// ---------------------------------------------------------------- hoodie human
function shoe(ctx, x, y, a, S) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const p = new Path2D();
  p.moveTo(-14, -16); p.quadraticCurveTo(-18, 6, -12, 10); p.lineTo(40, 10); p.quadraticCurveTo(48, 6, 40, -6); p.quadraticCurveTo(22, -14, 8, -18); p.closePath();
  paint(ctx, p, S.shoe, { lw: 6, sx: 6, sy: -6, hl: false });
  ctx.fillStyle = S.shoe2; ctx.fillRect(-10, 2, 48, 6);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, 9); ctx.lineTo(40, 9); ctx.stroke();
  ctx.restore();
}

function hand(ctx, x, y, r, skin, a = 0, kind = 'mitt') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const p = new Path2D();
  if (kind === 'point') {
    p.ellipse(0, 0, r, r * 0.9, 0, 0, TAU);
    p.moveTo(r * 0.3, r * 0.2); p.roundRect(-r * 0.25, r * 0.3, r * 0.5, r * 1.6, r * 0.25);
  } else if (kind === 'fist') {
    p.roundRect(-r, -r * 0.85, r * 2, r * 1.7, r * 0.6);
  } else {
    p.ellipse(0, r * 0.1, r, r * 1.05, 0, 0, TAU);
    p.moveTo(r * 0.9, -r * 0.1); p.ellipse(r * 0.85, -r * 0.3, r * 0.35, r * 0.5, -0.5, 0, TAU);
  }
  paint(ctx, p, skin, { lw: 5.5, sx: 4, sy: -4, hl: false });
  ctx.restore();
}

function hair(ctx, S, R, P, t) {
  const k = S.kind;
  ctx.save();
  if (k === 'dad' || k === 'analyst') {
    const p = new Path2D();
    p.moveTo(-R * 0.95, -R * 0.05);
    p.quadraticCurveTo(-R * 1.05, -R * 0.95, -R * 0.2, -R * 1.08);
    const sp = k === 'analyst' ? [[0.05, -1.35], [0.3, -1.06], [0.55, -1.3], [0.75, -0.95], [1.05, -1.05], [0.95, -0.55]] : [[0.1, -1.3], [0.35, -1.04], [0.62, -1.22], [0.86, -0.9], [1.02, -0.5]];
    for (const [a, b] of sp) p.lineTo(R * a, R * b);
    p.quadraticCurveTo(R * 0.5, -R * 0.62, R * 0.1, -R * 0.7);
    p.quadraticCurveTo(-R * 0.4, -R * 0.55, -R * 0.62, -R * 0.15);
    p.closePath();
    paint(ctx, p, S.hair, { lw: 6, sx: 6, sy: -6, hlCol: 'rgba(255,255,255,0.3)' });
  } else if (k === 'mom') {
    const p = new Path2D();
    p.moveTo(-R * 1.0, R * 0.25); p.quadraticCurveTo(-R * 1.18, -R * 1.0, R * 0.1, -R * 1.1);
    p.quadraticCurveTo(R * 0.98, -R * 1.02, R * 0.98, -R * 0.35);
    p.quadraticCurveTo(R * 0.55, -R * 0.75, R * 0.05, -R * 0.58);
    p.quadraticCurveTo(-R * 0.45, -R * 0.4, -R * 0.62, R * 0.25); p.closePath();
    paint(ctx, p, S.hair, { lw: 6, sx: 6, sy: -6, hlCol: 'rgba(255,170,200,0.35)' });
    // scrunchie
    ctx.fillStyle = C.yel; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(-R * 0.95, -R * 0.62, R * 0.14, R * 0.2, 0.4, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (k === 'kid') {
    const p = new Path2D();
    p.moveTo(-R * 0.92, -R * 0.1); p.quadraticCurveTo(-R * 1.0, -R * 1.0, R * 0.05, -R * 1.06);
    p.quadraticCurveTo(R * 0.9, -R * 1.0, R * 0.96, -R * 0.4);
    p.lineTo(R * 0.6, -R * 0.58); p.lineTo(R * 0.45, -R * 0.42); p.lineTo(R * 0.2, -R * 0.62); p.lineTo(-R * 0.1, -R * 0.45);
    p.quadraticCurveTo(-R * 0.55, -R * 0.45, -R * 0.65, -R * 0.05); p.closePath();
    paint(ctx, p, S.hair, { lw: 6, sx: 6, sy: -6, hlCol: 'rgba(255,255,255,0.3)' });
    // springy curl tuft (follow-through)
    const a = (P.tuft || 0);
    ctx.save(); ctx.translate(R * 0.05, -R * 1.02); ctx.rotate(a);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(R * 0.1, -R * 0.45, R * 0.35, -R * 0.35); ctx.stroke();
    ctx.strokeStyle = S.hair; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function ponytail(ctx, S, R, a) {
  ctx.save(); ctx.translate(-R * 0.95, -R * 0.6); ctx.rotate(a);
  const p = new Path2D();
  p.moveTo(0, -R * 0.12); p.quadraticCurveTo(-R * 0.75, -R * 0.1, -R * 0.65, R * 0.75);
  p.quadraticCurveTo(-R * 0.45, R * 0.35, -R * 0.08, R * 0.6); p.quadraticCurveTo(-R * 0.25, R * 0.2, 0, R * 0.12); p.closePath();
  paint(ctx, p, S.hair, { lw: 6, sx: -5, sy: -5, hl: false });
  ctx.restore();
}

function glasses(ctx, R, glint = 0) {
  ctx.save();
  ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.fillStyle = 'rgba(180,230,255,0.28)';
  for (const [x, w] of [[R * 0.1, R * 0.36], [R * 0.6, R * 0.42]]) {
    ctx.beginPath(); ctx.roundRect(x - w / 2, -R * 0.24, w, R * 0.4, 8); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(R * 0.28, -R * 0.08); ctx.lineTo(R * 0.39, -R * 0.08); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-R * 0.08, -R * 0.08); ctx.lineTo(-R * 0.7, -R * 0.02); ctx.stroke();
  // lens glare
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(R * 0.47, -R * 0.15); ctx.lineTo(R * 0.55, -R * 0.2); ctx.stroke();
  if (glint > 0) {
    ctx.translate(R * 0.7, -R * 0.18); ctx.rotate(glint * 2);
    ctx.fillStyle = `rgba(255,255,255,${Math.sin(glint * Math.PI)})`;
    const s = 26 * Math.sin(glint * Math.PI);
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.2, -s * 0.2); ctx.lineTo(s, 0); ctx.lineTo(s * 0.2, s * 0.2); ctx.lineTo(0, s); ctx.lineTo(-s * 0.2, s * 0.2); ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.2, -s * 0.2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawHuman(ctx, S, P, t) {
  const f = P.f ?? 1, sq = P.sq ?? 1, s = S.s * (P.scale ?? 1);
  ctx.save();
  ctx.translate(P.x, P.y);
  ctx.scale(f * s * (1 + (1 - sq) * 0.6), s * sq);
  if (P.rot) ctx.rotate(P.rot);
  const L = S.thigh + S.shin;
  const hip = P.hip || [0, -(L * 0.985 + 12)];
  const feet = P.feet || [[-16, 0], [20, 0]];
  const lean = P.lean || 0;
  const th = S.th, sw = S.shW / 2, hw = S.hipW / 2, R = S.R;
  const shB = [-sw * 0.42, -th + 26], shF = [sw * 0.34, -th + 28];
  const armB = P.armB || [0.12, -0.2], armF = P.armF || [-0.1, 0.25];

  const torsoT = () => { ctx.translate(hip[0], hip[1]); ctx.rotate(lean); };
  const arm = (sh, a, back, holdFn, handKind) => {
    const [ax, ay] = sh, d1 = dir(a[0]), d2 = dir(a[0] + a[1]);
    const ex = ax + d1[0] * S.up, ey = ay + d1[1] * S.up;
    const hx = ex + d2[0] * S.fo, hy = ey + d2[1] * S.fo;
    const col = back ? S.hood2 : S.hoodie;
    limb(ctx, ax, ay, ex, ey, S.aw, col);
    limb(ctx, ex, ey, hx, hy, S.aw * 0.9, col);
    // cuff
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(hx - d2[1] * S.aw * 0.48 - d2[0] * 8, hy + d2[0] * S.aw * 0.48 - d2[1] * 8);
    ctx.lineTo(hx + d2[1] * S.aw * 0.48 - d2[0] * 8, hy - d2[0] * S.aw * 0.48 - d2[1] * 8); ctx.stroke(); ctx.restore();
    const ha = -(a[0] + a[1]);
    if (holdFn && P.holdBehind) holdFn(ctx, hx, hy, ha);
    hand(ctx, hx + d2[0] * 6, hy + d2[1] * 6, S.hand, S.skin, ha, handKind);
    if (holdFn && !P.holdBehind) holdFn(ctx, hx + d2[0] * 8, hy + d2[1] * 8, ha);
  };

  // back arm
  ctx.save(); torsoT(); arm(shB, armB, true, P.holdB, P.handB); ctx.restore();
  // legs (IK, knees forward)
  const legs = [[hip[0] - hw * 0.34, hip[1] - 6, feet[0], S.hood2], [hip[0] + hw * 0.3, hip[1] - 4, feet[1], S.pants]];
  legs.forEach(([hx, hy, ft], i) => {
    const [kx, ky, ax, ay] = ik(hx, hy, ft[0], ft[1] - 14, S.thigh, S.shin, P.kneeBend ?? 1);
    const pc = i === 0 ? mixDark(S.pants) : S.pants;
    limb(ctx, hx, hy, kx, ky, S.lw, pc);
    limb(ctx, kx, ky, ax, ay, S.lw * 0.9, pc);
    const shinA = Math.atan2(ay - ky, ax - kx) - Math.PI / 2;
    const fa = ft[1] < -3 ? clamp(shinA * 0.6, -0.6, 0.6) : (P.footRot?.[i] || 0);
    shoe(ctx, ax, ay + 8, fa, S);
  });

  // torso
  ctx.save(); torsoT();
  const tp = new Path2D();
  tp.moveTo(-hw, 10);
  tp.quadraticCurveTo(-hw - 8, -th * 0.5, -sw, -th + 22);
  tp.quadraticCurveTo(-sw + 4, -th - 4, -sw + 32, -th - 6);
  tp.lineTo(sw - 32, -th - 6);
  tp.quadraticCurveTo(sw - 2, -th - 4, sw, -th + 22);
  tp.quadraticCurveTo(hw + 10, -th * 0.5, hw, 10);
  tp.quadraticCurveTo(0, 22, -hw, 10); tp.closePath();
  paint(ctx, tp, S.hoodie, { lw: 8, sx: 14, sy: -8 });
  // hem band + pocket
  ctx.save(); ctx.clip(tp);
  ctx.fillStyle = S.hood2; ctx.fillRect(-hw - 20, -8, hw * 2 + 40, 30);
  ctx.restore();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-hw - 2, -8); ctx.quadraticCurveTo(0, 2, hw + 2, -8); ctx.stroke();
  const pk = new Path2D(); pk.moveTo(-hw * 0.55, -14); pk.lineTo(-hw * 0.38, -th * 0.42); pk.lineTo(hw * 0.5, -th * 0.42); pk.lineTo(hw * 0.68, -14); pk.closePath();
  ctx.fillStyle = S.hood2; ctx.fill(pk); ctx.lineWidth = 4.5; ctx.stroke(pk);
  if (P.pockets) {
    // pockets turned inside out (white flaps)
    for (const sgn of [-1, 1]) {
      ctx.save(); ctx.translate(sgn < 0 ? -hw * 0.5 : hw * 0.62, -th * 0.25); ctx.rotate(sgn * 0.25 + Math.sin(t * 3 + sgn) * 0.06);
      const fp = new Path2D(); fp.moveTo(-14, 0); fp.quadraticCurveTo(-20 * sgn * -1, 40, 0, 52); fp.quadraticCurveTo(18, 40, 14, 0); fp.closePath();
      paint(ctx, fp, '#efece2', { lw: 4.5, sx: 4, sy: -4, hl: false });
      ctx.restore();
    }
  }
  // hood bunched at the neck (behind head)
  const hd = new Path2D(); hd.ellipse(-14, -th - 4, sw * 0.72, 30, -0.05, 0, TAU);
  paint(ctx, hd, S.hood2, { lw: 6, sx: 6, sy: -6, hl: false });
  // drawstrings (lag with the torso)
  const ds = P.strings || 0;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const xo of [sw * 0.05, sw * 0.38]) {
    ctx.beginPath(); ctx.moveTo(xo, -th + 4); ctx.lineTo(xo + Math.sin(ds) * 34, -th + 4 + Math.cos(ds) * 38); ctx.stroke();
  }
  // head
  ctx.save();
  ctx.translate(4, -th - 8);
  ctx.rotate(P.headRot || 0);
  ctx.translate(P.headDX || 0, P.headDY || 0);
  ctx.translate(0, -R * 0.92);
  if (S.kind === 'mom') ponytail(ctx, S, R, P.pony || 0);
  const hp = new Path2D();
  if (S.kind === 'dad') { hp.roundRect(-R * 0.98, -R * 1.02, R * 1.98, R * 2.08, R * 0.72); }
  else hp.ellipse(0, 0, R * (S.kind === 'kid' ? 1.04 : 0.98), R * 1.04, 0, 0, TAU);
  paint(ctx, hp, S.skin, { lw: 7, sx: 12, sy: -6, shadeCol: 'rgba(90,30,20,0.35)', hl: false });
  // ear
  const ep = new Path2D(); ep.ellipse(-R * 0.5, R * 0.08, R * 0.17, R * 0.24, 0, 0, TAU);
  paint(ctx, ep, S.skin, { lw: 5, shade: false });
  hair(ctx, S, R, P, t);
  const E = { _skin: S.skin, ...(P.expr || {}) };
  // cheeks
  ctx.fillStyle = halftone(ctx, 'rgba(255,60,110,0.55)', 7, 2.4);
  ctx.beginPath(); ctx.ellipse(R * 0.6, R * 0.38, R * 0.2, R * 0.12, 0, 0, TAU); ctx.fill();
  eye(ctx, R * 0.08, -R * 0.08, R * 0.22, R * 0.28, E, true);
  eye(ctx, R * 0.6, -R * 0.08, R * 0.25, R * 0.31, E, false);
  brows(ctx, R, E, R * 0.08, R * 0.6, -R * 0.5);
  // nose
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(R * 0.86, R * 0.02); ctx.quadraticCurveTo(R * 1.06, R * 0.22, R * 0.82, R * 0.28); ctx.stroke();
  mouth(ctx, R * 0.42, R * 0.52, R, E, { open: P.mouthOpen });
  if (S.kind === 'analyst' && P.glassesOn !== false) glasses(ctx, R, P.glint || 0);
  sweat(ctx, R, t, E.sweat || 0, S.R);
  if (E.tear) {
    ctx.fillStyle = '#9fe6ff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    const ty = R * 0.12 + E.tear * R * 0.5;
    ctx.beginPath(); ctx.ellipse(R * 0.62, ty, 6, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // front arm (+ held prop)
  arm(shF, armF, false, P.holdF, P.handF);
  ctx.restore();
  ctx.restore();
}
function mixDark(h) { return shade(h, 0.75); }
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// World position of a hand for a pose (same FK as drawHuman / drawBanker).
export function handPos(S, P, side = 'F', banker = false) {
  const f = P.f ?? 1, sq = P.sq ?? 1, s = (banker ? 1 : S.s) * (P.scale ?? 1);
  const sx = f * s * (1 + (1 - sq) * 0.6), sy = s * sq;
  let hip, sh, up, fo, a;
  if (banker) {
    const L = BANKER.thigh + BANKER.shin; hip = P.hip || [0, -(L * 0.98 + 12)];
    const bh = 138 * (1 - (P.belly || 0) * 0.06), cy = -bh + 18;
    sh = side === 'F' ? [44, cy - bh * 0.72] : [-70, cy - bh * 0.7]; up = BANKER.up; fo = BANKER.fo + 12;
    a = side === 'F' ? (P.armF || [-0.2, 0.5]) : (P.armB || [0.25, -0.4]);
  } else {
    const L = S.thigh + S.shin; hip = P.hip || [0, -(L * 0.985 + 12)];
    const sw = S.shW / 2; sh = side === 'F' ? [sw * 0.34, -S.th + 28] : [-sw * 0.42, -S.th + 26]; up = S.up; fo = S.fo + 8;
    a = side === 'F' ? (P.armF || [-0.1, 0.25]) : (P.armB || [0.12, -0.2]);
  }
  const d1 = dir(a[0]), d2 = dir(a[0] + a[1]);
  const lx = sh[0] + d1[0] * up + d2[0] * fo, ly = sh[1] + d1[1] * up + d2[1] * fo;
  const l = P.lean || 0, c = Math.cos(l), si = Math.sin(l);
  const wx = hip[0] + lx * c - ly * si, wy = hip[1] + lx * si + ly * c;
  return [P.x + sx * wx, P.y + sy * wy];
}

// Arm angles [shoulder, elbow] that put the hand on a world target.
export function armTo(sx, sy, tx, ty, l1, l2, f = 1, bend = -1) {
  const dx = (tx - sx) * f, dy = ty - sy;
  const [ex, ey] = ik(0, 0, dx, dy, l1, l2, bend);
  const a0 = Math.atan2(ex, ey), a1 = Math.atan2(dx - ex, dy - ey) - a0;
  return [a0, a1];
}

// ---------------------------------------------------------------- banker
export const BANKER = { s: 1, R: 60, thigh: 64, shin: 60, up: 70, fo: 62, aw: 42, lw: 48, hand: 21,
  suit: '#3b2550', suit2: '#2a1a3b', stripe: 'rgba(255,46,136,0.55)', skin: '#efb48a', tie: C.org, hat: '#141417', band: C.mag };

export function drawBanker(ctx, P, t) {
  const B = BANKER, f = P.f ?? 1, sq = P.sq ?? 1, s = (P.scale ?? 1);
  ctx.save();
  ctx.translate(P.x, P.y);
  ctx.scale(f * s * (1 + (1 - sq) * 0.6), s * sq);
  const L = B.thigh + B.shin;
  const hip = P.hip || [0, -(L * 0.98 + 12)];
  const feet = P.feet || [[-26, 0], [26, 0]];
  const lean = P.lean || 0, R = B.R;
  const belly = P.belly || 0; // secondary bounce
  const bw = 128 * (1 + belly * 0.07), bh = 138 * (1 - belly * 0.06);
  const cy = -bh + 18; // belly centre in torso frame
  const shB = [-70, cy - bh * 0.7], shF = [44, cy - bh * 0.72];
  const armB = P.armB || [0.25, -0.4], armF = P.armF || [-0.2, 0.5];
  const torsoT = () => { ctx.translate(hip[0], hip[1]); ctx.rotate(lean); };
  const arm = (sh, a, back, holdFn, kind) => {
    const [ax, ay] = sh, d1 = dir(a[0]), d2 = dir(a[0] + a[1]);
    const ex = ax + d1[0] * B.up, ey = ay + d1[1] * B.up, hx = ex + d2[0] * B.fo, hy = ey + d2[1] * B.fo;
    const col = back ? B.suit2 : B.suit;
    limb(ctx, ax, ay, ex, ey, B.aw, col); limb(ctx, ex, ey, hx, hy, B.aw * 0.92, col);
    // white cuff
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(d2[1], d2[0]));
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-8, -B.aw * 0.5, 14, B.aw, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
    const ha = -(a[0] + a[1]);
    hand(ctx, hx + d2[0] * 10, hy + d2[1] * 10, B.hand, B.skin, ha, kind);
    if (holdFn) holdFn(ctx, hx + d2[0] * 12, hy + d2[1] * 12, ha);
  };
  ctx.save(); torsoT(); arm(shB, armB, true, P.holdB, P.handB); ctx.restore();
  // legs
  [[hip[0] - 34, hip[1], feet[0]], [hip[0] + 30, hip[1], feet[1]]].forEach(([hx, hy, ft], i) => {
    const [kx, ky, ax, ay] = ik(hx, hy, ft[0], ft[1] - 14, B.thigh, B.shin, 1);
    const col = i ? B.suit : B.suit2;
    limb(ctx, hx, hy, kx, ky, B.lw, col); limb(ctx, kx, ky, ax, ay, B.lw * 0.92, col);
    ctx.save(); ctx.translate(ax, ay + 8); ctx.rotate(ft[1] < -3 ? -0.25 : 0);
    const sp = new Path2D(); sp.moveTo(-18, -14); sp.quadraticCurveTo(-24, 10, -12, 10); sp.lineTo(44, 10); sp.quadraticCurveTo(54, 0, 36, -10); sp.quadraticCurveTo(14, -18, -18, -14); sp.closePath();
    paint(ctx, sp, '#16161a', { lw: 6, sx: 5, sy: -5, hlCol: 'rgba(255,255,255,0.7)', hlDash: [20, 40] });
    ctx.restore();
  });
  // torso: round belly in pinstripes
  ctx.save(); torsoT();
  const bp = new Path2D(); bp.ellipse(6, cy, bw, bh, 0, 0, TAU);
  ctx.fillStyle = B.suit; ctx.fill(bp);
  ctx.save(); ctx.clip(bp);
  ctx.strokeStyle = B.stripe; ctx.lineWidth = 3;
  for (let x = -bw - 20; x < bw + 30; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, cy - bh); ctx.quadraticCurveTo(x + (x - 6) * 0.28, cy, x, cy + bh); ctx.stroke();
  }
  // shirt V + tie
  ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.moveTo(-28, cy - bh - 4); ctx.lineTo(62, cy - bh - 4); ctx.lineTo(24, cy + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = halftone(ctx, 'rgba(0,0,0,0.45)', 9, 3); ctx.beginPath(); ctx.ellipse(-50, cy + 30, bw * 0.8, bh * 0.95, 0, 0, TAU); ctx.rect(-400, -600, 800, 1000); ctx.fill('evenodd');
  ctx.restore();
  ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.stroke(bp);
  // lapels
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-28, cy - bh - 2); ctx.lineTo(18, cy + 24); ctx.lineTo(62, cy - bh - 2); ctx.stroke();
  // buttons
  ctx.fillStyle = C.gold; for (const by of [cy + 40, cy + 82]) { ctx.beginPath(); ctx.arc(30, by, 7, 0, TAU); ctx.fill(); ctx.stroke(); }
  // pockets overflowing with cash
  const cash = (x, y, n, a0) => {
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.translate(x + i * 9, y); ctx.rotate(a0 + i * 0.18 + Math.sin(t * 7 + i * 1.7) * 0.05);
      const cp = new Path2D(); cp.rect(-14, -46, 30, 50);
      paint(ctx, cp, C.green, { lw: 4, sx: 3, sy: -3, hl: false });
      ctx.fillStyle = '#d6ffe6'; ctx.font = `bold 20px ${'Anton'}`; ctx.textAlign = 'center'; ctx.fillText('$', 1, -16);
      ctx.restore();
    }
    ctx.fillStyle = B.suit2; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(x - 22, y - 6, 62, 20, 4); ctx.fill(); ctx.stroke();
  };
  cash(-86, cy + 56, 3, -0.45);
  cash(56, cy - 62, 2, 0.2);
  // tie (follow-through hinge at the collar)
  ctx.save(); ctx.translate(20, cy - bh + 4); ctx.rotate(P.tie || 0);
  const tp = new Path2D(); tp.moveTo(-11, 0); tp.lineTo(11, 0); tp.lineTo(7, 12); tp.lineTo(18, 92); tp.lineTo(0, 112); tp.lineTo(-18, 92); tp.lineTo(-7, 12); tp.closePath();
  paint(ctx, tp, B.tie, { lw: 5, sx: 5, sy: -3, hl: false });
  ctx.strokeStyle = 'rgba(232,255,58,0.85)'; ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-12, 30 + i * 18); ctx.lineTo(12, 22 + i * 18); ctx.stroke(); }
  ctx.restore();
  // head
  ctx.save();
  ctx.translate(16, cy - bh - 2); ctx.rotate(P.headRot || 0); ctx.translate(P.headDX || 0, -R * 0.78 + (P.headDY || 0));
  const hp = new Path2D(); hp.ellipse(0, 0, R * 1.05, R * 0.98, 0, 0, TAU);
  // jowls
  hp.moveTo(-R * 0.6, R * 0.5); hp.ellipse(R * 0.1, R * 0.62, R * 0.8, R * 0.42, 0, 0, TAU);
  paint(ctx, hp, B.skin, { lw: 7, sx: 12, sy: -6, shadeCol: 'rgba(140,40,30,0.35)', hl: false });
  const E = { _skin: B.skin, ...(P.expr || { eyes: 'half', brows: 'smug', mouth: 'grin' }) };
  ctx.fillStyle = halftone(ctx, 'rgba(255,40,80,0.55)', 7, 2.6);
  ctx.beginPath(); ctx.ellipse(R * 0.62, R * 0.28, R * 0.22, R * 0.14, 0, 0, TAU); ctx.fill();
  eye(ctx, R * 0.08, -R * 0.12, R * 0.16, R * 0.2, E, true);
  eye(ctx, R * 0.56, -R * 0.12, R * 0.19, R * 0.23, E, false);
  brows(ctx, R, E, R * 0.08, R * 0.56, -R * 0.45);
  // nose
  const np = new Path2D(); np.ellipse(R * 0.86, R * 0.12, R * 0.2, R * 0.16, 0, 0, TAU);
  paint(ctx, np, '#f29a86', { lw: 5, shade: false });
  // moustache
  ctx.fillStyle = '#2b1c14'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(R * 0.2, R * 0.36); ctx.quadraticCurveTo(R * 0.55, R * 0.18, R * 0.9, R * 0.32); ctx.quadraticCurveTo(R * 1.2, R * 0.42, R * 1.22, R * 0.2); ctx.quadraticCurveTo(R * 1.1, R * 0.5, R * 0.7, R * 0.42); ctx.quadraticCurveTo(R * 0.4, R * 0.5, R * 0.2, R * 0.36); ctx.fill(); ctx.stroke();
  mouth(ctx, R * 0.62, R * 0.62, R * 1.05, E, { open: P.mouthOpen });
  // gold-tooth sparkle
  if (P.sparkle > 0 && P.sparkle < 1) star(ctx, R * 0.86, R * 0.5, 34 * Math.sin(P.sparkle * Math.PI), P.sparkle * 2, '#fffbe0');
  // cigar + ember + smoke
  if (P.cigar !== false) {
    ctx.save(); ctx.translate(R * 0.28, R * 0.66); ctx.rotate(0.25);
    ctx.fillStyle = '#6b3b1f'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-58, -8, 58, 16, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.gold; ctx.fillRect(-18, -8, 7, 16);
    const eg = ctx.createRadialGradient(-58, 0, 0, -58, 0, 18); eg.addColorStop(0, 'rgba(255,140,40,1)'); eg.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(-58, 0, 18, 0, TAU); ctx.fill();
    ctx.restore();
  }
  sweat(ctx, R, t, E.sweat || 0, 3);
  // top hat with lag
  ctx.save(); ctx.translate(-R * 0.05, -R * 0.78); ctx.rotate(-0.08 + (P.hat || 0)); ctx.translate(0, P.hatDY || 0);
  if (P.hatOn !== false) {
    const hb = new Path2D(); hb.ellipse(0, 4, R * 1.15, R * 0.2, 0, 0, TAU);
    paint(ctx, hb, B.hat, { lw: 6, shade: false });
    const hc = new Path2D(); hc.moveTo(-R * 0.72, 0); hc.lineTo(-R * 0.78, -R * 1.65); hc.quadraticCurveTo(0, -R * 1.8, R * 0.8, -R * 1.65); hc.lineTo(R * 0.72, 0); hc.quadraticCurveTo(0, R * 0.16, -R * 0.72, 0); hc.closePath();
    paint(ctx, hc, B.hat, { lw: 7, sx: 10, sy: 0, shadeCol: 'rgba(255,255,255,0.12)', hlCol: 'rgba(255,255,255,0.45)' });
    ctx.fillStyle = B.band; ctx.fillRect(-R * 0.74, -R * 0.42, R * 1.5, R * 0.3);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(-R * 0.74, -R * 0.42, R * 1.5, R * 0.3);
  }
  ctx.restore();
  ctx.restore(); // head
  arm(shF, armF, false, P.holdF, P.handF);
  ctx.restore();
  ctx.restore();
  // smoke (world space so it drifts naturally) – drawn by caller via cigarSmoke
}

export function cigarSmoke(ctx, x, y, t, amt = 1) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const per = 1.6, ph = ((t + i * per / 9) % per) / per;
    const px = x - 20 - ph * 40 + Math.sin(ph * 7 + i) * 18 * ph, py = y - ph * 170;
    const r = 6 + ph * 26;
    ctx.globalAlpha = amt * 0.45 * Math.sin(ph * Math.PI);
    ctx.strokeStyle = '#e8e6f0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(px, py, r, ph * 6 + i, ph * 6 + i + 4.2); ctx.stroke();
  }
  ctx.restore();
}

export function star(ctx, x, y, s, rot = 0, col = '#fff') {
  if (s <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0); ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s); ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0); ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- crowd
// Simple spray-painted silhouettes. mode: laugh | awe | scream | cheer | run
export function drawCrowd(ctx, x, y, s, col, t, o = {}) {
  const mode = o.mode || 'laugh', seed = o.seed || 0, f = o.f ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * f, s);
  // shoulder shake synced to laughter rhythm
  let bob = 0, sh = 0;
  if (mode === 'laugh') { const k = o.beat ? o.beat(t) : Math.abs(Math.sin(t * 15 + seed)); bob = -k * 9; sh = Math.sin(t * 30 + seed) * 2.5 * k; }
  if (mode === 'cheer') bob = -Math.abs(Math.sin(t * 9 + seed)) * 26;
  if (mode === 'scream' || mode === 'run') { const j = [Math.sin(t * 57 + seed) * 2.5, Math.cos(t * 49 + seed) * 2.5]; sh = j[0]; bob = j[1]; }
  if (mode === 'awe') bob = Math.sin(t * 2 + seed) * 2;
  let run = 0;
  if (mode === 'run') run = t * 11 + seed;
  ctx.translate(sh, bob);
  const lean = mode === 'laugh' ? Math.sin(t * 15 + seed) * 0.05 - 0.1 : mode === 'run' ? 0.25 : mode === 'awe' ? -0.12 : 0;
  // legs
  ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
  for (const i of [0, 1]) {
    const a = mode === 'run' ? Math.sin(run + i * Math.PI) * 0.8 : (i ? 0.12 : -0.12);
    const kx = Math.sin(a) * 62, ky = Math.cos(a) * 66;
    const lx0 = i * 40 - 20;
    ctx.lineWidth = 50; ctx.beginPath(); ctx.moveTo(lx0, -140); ctx.lineTo(lx0 + kx, -140 + ky + 4); ctx.lineTo(lx0 + kx + (mode === 'run' ? Math.max(0, -Math.sin(run + i * Math.PI)) * 40 : 0), -6); ctx.stroke();
    ctx.lineWidth = 36; ctx.strokeStyle = shade(col, 0.72); ctx.stroke(); ctx.strokeStyle = C.ink;
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.ellipse(lx0 + kx + 12, -6, 30, 14, 0, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(0, -140); ctx.rotate(lean);
  // body blob
  const bw = o.w ?? 1;
  const bp = new Path2D(); bp.moveTo(-64 * bw, 6); bp.quadraticCurveTo(-86 * bw, -110, -40 * bw, -158); bp.lineTo(46 * bw, -158); bp.quadraticCurveTo(90 * bw, -104, 64 * bw, 6); bp.quadraticCurveTo(0, 22, -64 * bw, 6); bp.closePath();
  paint(ctx, bp, col, { lw: 7, sx: 10, sy: -6, hl: false });
  // arms
  const armA = mode === 'cheer' ? [-2.6, 2.7] : mode === 'scream' ? [-2.9 + Math.sin(t * 20 + seed) * 0.3, 2.9] : mode === 'awe' ? [0.3, -0.25] : mode === 'run' ? [Math.sin(run) * 1.2 - 0.3, -Math.sin(run) * 1.2 - 0.3] : [1.5, -0.4];
  for (const [i, a] of armA.entries()) {
    const sx = i ? 44 * bw : -40 * bw, sy = -134;
    const ex = sx + Math.sin(a) * 96, ey = sy + Math.cos(a) * 96;
    limb(ctx, sx, sy, ex, ey, 34, i ? col : shade(col, 0.8), { shade: false });
    ctx.fillStyle = i ? col : shade(col, 0.8); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(ex, ey, 19, 0, TAU); ctx.fill(); ctx.stroke();
    if (mode === 'laugh' && i === 0) {
      // pointing finger
      ctx.strokeStyle = C.ink; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.sin(a) * 34, ey + Math.cos(a) * 34); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
    }
  }
  // head
  ctx.translate(6, -200);
  ctx.scale(1.18, 1.18);
  if (o.hat) {
    ctx.fillStyle = C.ink; ctx.fillRect(-36, -82, 72, 52); ctx.fillRect(-54, -36, 108, 12);
    ctx.fillStyle = C.gold; ctx.fillRect(-36, -46, 72, 9);
  }
  const hp = new Path2D(); hp.arc(0, 0, 44, 0, TAU);
  paint(ctx, hp, col, { lw: 7, sx: 8, sy: -6, hl: false });
  // face: just eyes + mouth in chalk
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.fillStyle = '#fff';
  if (mode === 'laugh' || mode === 'cheer') {
    for (const ex of [-2, 22]) { ctx.beginPath(); ctx.arc(ex, -8, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    const open = mode === 'laugh' ? 0.6 + 0.4 * Math.abs(Math.sin(t * 15 + seed)) : 1;
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(34, 8); ctx.quadraticCurveTo(28, 10 + 26 * open, 12, 10 + 26 * open); ctx.quadraticCurveTo(-4, 10 + 20 * open, -6, 10); ctx.closePath();
    ctx.fillStyle = '#2a0610'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, 10, 30, 5);
  } else if (mode === 'awe') {
    for (const ex of [-2, 22]) { ctx.beginPath(); ctx.arc(ex, -10, 9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(ex + 1, -14, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; }
    ctx.fillStyle = '#2a0610'; ctx.beginPath(); ctx.ellipse(12, 18, 8, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    for (const ex of [-4, 24]) { ctx.beginPath(); ctx.arc(ex, -12, 11, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(ex + Math.sin(t * 40 + seed) * 4, -12, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; }
    ctx.fillStyle = '#2a0610'; ctx.beginPath(); ctx.ellipse(10, 22, 13, 19, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
