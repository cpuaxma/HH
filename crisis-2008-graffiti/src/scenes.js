// The film: 10 scenes on the alley wall + transitions + narration cards.
// All times are absolute seconds. SFX cues are registered next to the motion
// they belong to, so sound stays frame-synced with the picture.
import { W, H, C, FONT, TAU, clamp, lerp, inv, ease, prog, kf, follow, lagOffset, hash, rng, noise1, jitter,
  reveal, mist, overspray, drip, drips, sprayLine, polyPart, polyAt, polyLen, dust, dustPuffs, puffs, simulate, sample, tagText, hexA, roughRect, cue, halftone, paint, withT } from './core.js';
import { buildWall, PAINT_FLOOR, BASE_Y, drawDebris } from './wall.js';
import { SPEC, BANKER, drawHuman, drawBanker, drawCrowd, gait, cigarSmoke, star, shade, handPos, armTo } from './chars.js';
import { drawCard, cardCues, arLabel } from './text.js';
import * as P from './props.js';

const G0 = PAINT_FLOOR; // painted ground line on the wall

// ------------------------------------------------------------------ helpers
// Accent queue: things painted in the main pass that must stay saturated
// (blood red, gold) are replayed after the mood grade with the same transform.
function makeAccent() {
  const q = [];
  return {
    add(ctx, fn) { q.push({ m: ctx.getTransform(), fn }); },
    flush(ctx) { for (const it of q) { ctx.save(); ctx.setTransform(it.m); it.fn(ctx); ctx.restore(); } q.length = 0; },
  };
}
const pop = (t, t0, d = 0.35, e = 'back.out(2.2)') => ease(e)(clamp((t - t0) / d));
const elasticPop = (t, t0, d = 0.6) => ease('elastic.out(1,0.4)')(clamp((t - t0) / d));

// Stand pose feet for a character at rest
const STAND = [[-18, 0], [22, 0]];

// Walk sampler: x(t) keyframes -> {x, feet, bob, swing, v}
function walker(keys, Ls, scale = 1, f = 1, o = {}) {
  const X = (t) => kf(t, keys);
  const x0 = keys[0][1];
  return (t) => {
    const x = X(t);
    const d = Math.abs(x - x0) / scale;
    const g = gait(d, Ls, o);
    const v = Math.abs(X(t + 0.02) - X(t - 0.02)) / 0.04 / scale;
    const moving = clamp(v / 60);
    const feet = g.feet.map((ft, i) => [lerp(STAND[i][0], ft[0], moving), lerp(0, ft[1], moving)]);
    return { x, feet, bob: g.bob * moving, swing: g.swing * moving, moving, ph: g.ph };
  };
}
// Footstep cue times for a walker between t0..t1 (one per foot contact)
function stepCues(wk, t0, t1, name = 'step', gain = 0.5) {
  let last = wk(t0).ph * 2;
  for (let t = t0; t <= t1; t += 1 / 120) {
    const s = wk(t), k = s.ph * 2;
    if (Math.floor(k) > Math.floor(last) && s.moving > 0.3) cue(t, name, gain);
    last = k;
  }
}

function sceneBase(o) {
  return { push: 0.04, ambient: 0.5, sat: () => 1, ...o };
}

// ==================================================================== 1. HOOK
function hookScene() {
  const wall = buildWall(1);
  const G = P.towerGeom(540, G0, { w: 440, floors: 8, fh: 76, porch: 200 });
  const top = G.top - 50;
  const outline = [
    [G.x - G.w / 2 - 55, G.base], [G.x - G.w / 2 - 45, G.base - G.porch], [G.x - G.w / 2, G.base - G.porch - 30], [G.x - G.w / 2, G.top],
    [G.x - G.w * 0.37, top], [G.x + G.w * 0.37, top], [G.x + G.w / 2, G.top], [G.x + G.w / 2, G.base - G.porch - 30],
    [G.x + G.w / 2 + 45, G.base - G.porch], [G.x + G.w / 2 + 55, G.base],
  ];
  const crack = P.crackPts(G.x + 10, G.base - 30, G.top - 10, 5, 50);
  const crack2 = P.crackPts(G.x - 120, G.base - G.porch - 60, G.base - G.porch - 380, 9, 26);
  const accent = makeAccent();
  // bricks shaken loose by the crack
  const bricks = Array.from({ length: 9 }, (_, i) => {
    const r = rng(100 + i);
    return simulate({ t0: 1.5 + i * 0.22, x: G.x + (r() - 0.5) * 160, y: G.base - 300 - r() * 400, vx: (r() - 0.5) * 500, vy: -200 - r() * 200, r: 0, vr: (r() - 0.5) * 14, ground: G0 + 20 + r() * 50, e: 0.35 }, 4.3);
  });
  const shards = Array.from({ length: 18 }, (_, i) => {
    const r = rng(300 + i);
    return simulate({ t0: 3.05 + (i % 2) * 0.12, x: G.x + (i % 2 ? 90 : -70), y: G.top + 120 + (i % 3) * 20, vx: (r() - 0.5) * 900, vy: -300 - r() * 500, r: 0, vr: (r() - 0.5) * 20, ground: G0 + 40 + r() * 60, e: 0.3 }, 4.3);
  });
  const canPath = (t) => {
    // nozzle follows the outline while drawing, then the fill sweep
    if (t < 0.38) return null;
    if (t < 0.98) return polyAt(outline, prog(t, 0.38, 0.98, 'power1.inOut'));
    const u = prog(t, 0.98, 1.38, 'power1.inOut');
    const rows = 6, row = Math.min(rows - 1, Math.floor(u * rows)), fr = u * rows - row;
    const y = lerp(G.top - 30, G.base - 40, (row + 0.5) / rows);
    const x = row % 2 ? lerp(G.x + 230, G.x - 230, fr) : lerp(G.x - 230, G.x + 230, fr);
    return [x, y];
  };
  // cues
  cue(0.0, 'rattle', 1, { dur: 0.42 });
  cue(0.12, 'lampBuzz', 0.6);
  cue(0.38, 'spray', 0.9, { dur: 1.0 });
  cue(1.12, 'pop', 0.6);
  cue(1.36, 'crack', 1); cue(1.36, 'rumble', 0.9, { dur: 2.4 }); cue(1.36, 'impact', 0.7);
  for (let k = 0; k < 4; k++) cue(1.5 + k * 0.5, 'alarm', 0.55);
  cue(2.62, 'impact', 0.5);
  cue(3.05, 'glass', 0.8); cue(3.17, 'glass', 0.6);
  cue(3.05, 'crack', 0.6);
  return sceneBase({
    id: 'hook', t0: 0, t1: 4, wall, focus: [540, 860], push: 0.05, ambient: 0.48,
    shakes: [[1.36, 7], [2.62, 4], [3.05, 5]],
    alarm: (t) => (t < 1.45 ? 0 : 0.55 * Math.pow(Math.max(0, Math.sin((t - 1.45) * Math.PI * 2)), 2)),
    drawWall(x, t) {
      // the tower is painted live: outline, then a zig-zag fill sweep
      const shakeX = t > 1.36 ? jitter(t, 2.5, 3)[0] + Math.sin(t * 40) * 1.5 * Math.exp(-(t - 1.36) * 0.4) : 0;
      const fillP = prog(t, 0.95, 1.4, 'none');
      if (fillP > 0) {
        overspray(x, G.x - 260, G.top - 120, 520, G.base - G.top + 120, C.mag, 0.18 * clamp(fillP * 2));
        reveal(x, fillP, [G.x - 260, top - 30, 520, G.base - top + 40], (c) => {
          P.drawTower(c, G, t, { sign: 'clock', clockT: prog(t, 1.12, 1.45, 'none'), shakeX, broken: (id) => t > 3.05 && (id === 51 || id === 52 || id === 62), lights: t > 1.36 ? 0.6 + 0.4 * noise1(t * 9, 2) : 1, portico: 'BANK' });
        }, { rows: 6, brush: 200, mist: false });
      }
      // outline stroke (stays as a hot magenta "first pass" under the fill)
      const op = prog(t, 0.38, 0.98, 'power1.inOut');
      if (op > 0 && fillP < 1) sprayLine(x, polyPart(outline, op), 12, C.mag, { seed: 2, speck: 80 });
      drips(x, t, { x0: G.x - G.w / 2 - 40, x1: G.x + G.w / 2 + 40, y: G.base + 2, t0: 1.45, n: 6, seed: 4, col: '#bfb9ad', w: 10, len: 50 });
      drips(x, t, { x0: G.x - G.w / 2 + 20, x1: G.x + G.w / 2 - 20, y: G.base - G.porch - 6, t0: 1.4, n: 4, seed: 7, col: '#2d2366', w: 9, len: 40 });
      if (t > 1.36) accent.add(x, (c) => { P.drawCrack(c, crack, prog(t, 1.36, 1.68, 'power2.out'), 13); P.drawCrack(c, crack2, prog(t, 3.0, 3.25, 'power2.out'), 8); });
    },
    drawMain(x, t) {
      for (const b of bricks) {
        if (t < b.t0) continue;
        const [bx, by, br] = sample(b, t);
        withT(x, bx, by, br, 1, 1, () => { const p = new Path2D(); p.rect(-26, -12, 52, 24); paint(x, p, '#9a3e2f', { lw: 5, shade: false }); });
      }
      for (const s of shards) {
        if (t < s.t0) continue;
        const [sx, sy, sr] = sample(s, t);
        withT(x, sx, sy, sr, 1, 1, () => { x.fillStyle = 'rgba(190,240,255,0.9)'; x.beginPath(); x.moveTo(-10, -6); x.lineTo(12, -2); x.lineTo(-2, 9); x.closePath(); x.fill(); });
      }
    },
    drawFg(x, t) {
      dustPuffs(x, G.x, G.base + 30, t, 1.38, { r: 90, n: 10, life: 1.5, seed: 4 });
      dustPuffs(x, G.x + 60, G.base + 30, t, 3.06, { r: 60, n: 7, life: 1.1, seed: 8 });
      drawDebris(x, t, 3);
    },
    drawAccent(x, t) {
      accent.flush(x);
      // the spray can: neon-lit even in the dark, rattling, then painting
      if (t < 1.72) {
        let cx, cy, rot;
        if (t < 0.38) {
          const sh = Math.sin(t * 2 * Math.PI * 9);
          cx = 560 + sh * 30; cy = 1060 - Math.abs(sh) * 18; rot = sh * 0.22;
          // motion ghosts
          for (let g = 1; g <= 2; g++) { x.globalAlpha = 0.18 / g; P.drawCan(x, 560 + Math.sin((t - g * 0.012) * 2 * Math.PI * 9) * 30, cy, Math.sin((t - g * 0.012) * 2 * Math.PI * 9) * 0.22, C.mag, { s: 1.55 }); }
          x.globalAlpha = 1;
          x.strokeStyle = hexA(C.chalk, 0.7); x.lineWidth = 6; x.lineCap = 'round';
          for (const s of [-1, 1]) for (const rr of [250, 290]) { x.beginPath(); x.arc(560, 1060, rr, -Math.PI / 2 + s * 0.55 - 0.22, -Math.PI / 2 + s * 0.55 + 0.22); x.stroke(); }
          const g2 = x.createRadialGradient(cx, cy, 20, cx, cy, 340);
          g2.addColorStop(0, hexA(C.mag, 0.35)); g2.addColorStop(1, hexA(C.mag, 0));
          x.fillStyle = g2; x.fillRect(cx - 340, cy - 340, 680, 680);
          P.drawCan(x, cx, cy, rot, C.mag, { s: 1.55 });
        } else {
          const head = canPath(Math.min(t, 1.38));
          const out = prog(t, 1.38, 1.72, 'power2.in');
          cx = head[0] + 70 + out * 700; cy = head[1] + 200 + out * 500 - Math.sin(out * Math.PI) * 220; rot = -0.5 + out * 3;
          if (t < 1.4) mist(x, head[0], head[1], t < 0.98 ? C.mag : '#7a6cff', 52, 3, t);
          P.drawCan(x, cx, cy, rot, C.mag, { s: 0.85 });
        }
      }
    },
  });
}

// ==================================================================== 2a. THE LOAN
function loanScene() {
  const wall = buildWall(2);
  const accent = makeAccent();
  const bw = walker([[3.6, -260], [4.62, 390, 'power1.out']], 65, 1, 1, { lift: 32 });
  stepCues(bw, 3.85, 4.66, 'stepHeavy', 0.55);
  const dad = { x: 715, f: -1 }, kid = { x: 578, f: -1 }, mom = { x: 905, f: -1 };
  // banker's shoulder (world) once he has stopped, for aiming the pats
  const bSh = [390 + 44 + 4, G0 - 131.6 - 219];
  const patUp = armTo(bSh[0], bSh[1], 560, 955, BANKER.up, BANKER.fo + 22, 1, -1);
  const patDn = armTo(bSh[0], bSh[1], 566, 1044, BANKER.up, BANKER.fo + 22, 1, -1);
  const bobY = (t) => bw(t).bob * 12;
  const dadArmF = (t) => kf(t, [[4, [-0.05, 0.25]], [4.45, [-0.05, 0.25]], [4.62, [0.85, 1.95], 'back.out(1.5)'], [5.04, [0.85, 1.95]], [5.16, [0.2, 0.5], 'power2.in'], [5.42, [1.25, 0.25], 'back.out(1.6)'], [5.62, [1.2, 0.3]], [5.85, [0.55, 1.8], 'power2.inOut']]);
  const dadPose = (t) => ({ x: dad.x, y: G0, f: -1, armF: dadArmF(t) });
  const wStart = handPos(SPEC.dad, dadPose(5.1), 'F');
  const walletSim = simulate({ t0: 5.1, x: wStart[0], y: wStart[1] - 20, vx: 60, vy: -150, r: 0, vr: 3, ground: G0 + 70, e: 0.3, flat: Math.PI }, 7.4);
  cue(5.38, 'thud', 0.3);
  const m0 = handPos(SPEC.dad, dadPose(4.8), 'F'); // eslint-disable-line
  const mothPath = (t) => {
    const a = t - 4.8;
    return [m0[0] + a * 230 + Math.sin(a * 9) * 34, m0[1] - 50 - a * 360 + Math.cos(a * 7) * 26];
  };
  cue(4.68, 'wallet', 0.7); cue(4.8, 'moth', 0.6, { dur: 1.4 });
  cue(5.12, 'whoosh', 0.35); cue(5.3, 'paper', 0.6); cue(5.32, 'keys', 0.7);
  cue(5.9, 'pat', 0.6); cue(6.16, 'pat', 0.6); cue(6.36, 'ting', 0.7);
  return sceneBase({
    id: 'loan', t0: 4, t1: 7, wall, focus: [540, 1000], push: 0.045, ambient: 0.62, drift: [-14, 0],
    drawWall(x, t) {
      // the dream house sprayed on the wall, with a price tag
      x.save(); x.translate(800, 690);
      overspray(x, -220, -220, 440, 400, C.yel, 0.16);
      const hp = new Path2D(); hp.moveTo(-170, -40); hp.lineTo(0, -190); hp.lineTo(170, -40); hp.lineTo(170, 150); hp.lineTo(-170, 150); hp.closePath();
      paint(x, hp, '#ffd36b', { lw: 9, sx: 16, sy: -6 });
      const rf = new Path2D(); rf.moveTo(-200, -30); rf.lineTo(0, -215); rf.lineTo(200, -30); rf.lineTo(170, -10); rf.lineTo(0, -170); rf.lineTo(-170, -10); rf.closePath();
      paint(x, rf, C.blood, { lw: 8, shade: false });
      const dr = new Path2D(); dr.roundRect(-40, 40, 80, 110, 10); paint(x, dr, C.cyan, { lw: 7, shade: false });
      for (const wx of [-120, 70]) { const wp = new Path2D(); wp.rect(wx, -20, 56, 56); paint(x, wp, '#bff6ff', { lw: 7, shade: false }); x.strokeStyle = C.ink; x.lineWidth = 4; x.beginPath(); x.moveTo(wx + 28, -20); x.lineTo(wx + 28, 36); x.moveTo(wx, 8); x.lineTo(wx + 56, 8); x.stroke(); }
      // heart puff from chimney
      x.restore();
      drips(x, t, { x0: 640, x1: 960, y: 842, t0: 4.0, n: 5, seed: 21, col: '#ffd36b', w: 9, len: 46 });
      // price tag sticker
      const pt = pop(t, 4.15, 0.3);
      x.save(); x.translate(985, 520); x.rotate(0.2); x.scale(pt, pt);
      const tg = new Path2D(); tg.moveTo(-60, -40); tg.lineTo(50, -40); tg.lineTo(80, 0); tg.lineTo(50, 40); tg.lineTo(-60, 40); tg.closePath();
      paint(x, tg, C.green, { lw: 7, shade: false });
      tagText(x, '$$$', -6, 2, 48, '#fff', { font: FONT.comic, lw: 7 });
      x.restore();
    },
    drawMain(x, t) {
      const b = bw(t);
      // --- family
      const worried = t > 4.78;
      const hopeful = !worried;
      const lookUp = hopeful ? [-0.3, -0.9] : [-0.6, 0.1];
      const famE = (seed) => ({
        eyes: worried ? (t > 5.6 ? 'open' : 'wide') : 'open',
        brows: worried ? 'worry' : 'up', mouth: worried ? (t > 5.6 ? 'worry' : 'o') : 'smile',
        look: hopeful ? [0.6, -0.8] : t < 5.6 ? [0.2, -0.4] : [-0.8, 0.2], sweat: t > 5.2 ? 1 : 0,
        blink: (Math.abs(t - 4.4 - seed * 0.1) < 0.05) ? 1 : 0,
      });
      const headTurn = (t0) => kf(t, [[4, 0.2], [4.7, 0.2], [4.9, -0.12, 'power2.out']]);
      // mom
      const momBreath = Math.sin(t * 3) * 1.5; // eslint-disable-line
      drawHuman(x, SPEC.mom, { x: mom.x, y: G0, f: -1, headRot: headTurn() - 0.05, hip: [0, -(SPEC.mom.thigh + SPEC.mom.shin) * 0.985 - 12 + momBreath],
        pony: lagOffset((tt) => kf(tt, [[4, 0.2], [4.85, 0.2], [5.05, -0.12, 'power2.out']]), t, 60, 5) * -3 + 0.15 + Math.sin(t * 2) * 0.03,
        armF: kf(t, [[4, [-0.1, 0.3]], [4.9, [-0.1, 0.3]], [5.1, [0.9, 1.4], 'back.out(2)']]), armB: [0.1, -0.2], expr: famE(1) }, t);
      // dad: wallet in the back hand, takes the loan with the front hand
      const take = prog(t, 5.25, 5.45, 'power2.out');
      const walletOpen = prog(t, 4.68, 4.84, 'back.out(3)');
      drawHuman(x, SPEC.dad, { x: dad.x, y: G0, f: -1, headRot: headTurn() + kf(t, [[4.55, 0], [4.7, 0.28], [5.15, 0.28], [5.3, -0.05]]),
        armB: kf(t, [[4, [0.1, -0.2]], [4.9, [0.1, -0.2]], [5.05, [-0.2, 0.3]]]),
        armF: dadArmF(t),
        holdF0: null,
        holdF: (c, hx, hy) => { if (t > 4.45 && t < 5.1) P.wallet(c, hx, hy - 34, walletOpen, 0); if (t > 5.42) { c.save(); c.translate(hx, hy); c.scale(-1, 1); P.loanPaper(c, 10, -40, -0.15, 0.62); P.keys(c, -24, 0, Math.sin((t - 5.42) * 9) * 0.6 * Math.exp(-(t - 5.42) * 2.5), 0.7); c.restore(); } },
        expr: famE(0) }, t);
      // kid (gets the pat on the head)
      const pats = [5.9, 6.16];
      let squash = 1; for (const pt of pats) { const a = t - pt; if (a > 0 && a < 0.25) squash = Math.min(squash, 1 - 0.1 * Math.sin(a / 0.25 * Math.PI)); }
      drawHuman(x, SPEC.kid, { x: kid.x, y: G0, f: -1, sq: squash, headRot: kf(t, [[4, 0.15], [4.9, 0.15], [5.1, -0.25]]),
        tuft: lagOffset((tt) => { let s = 0; for (const pt of pats) { const a = tt - pt; if (a > 0 && a < 0.25) s += Math.sin(a / 0.25 * Math.PI); } return s; }, t, 120, 6) * -1.5 + Math.sin(t * 3) * 0.05,
        armF: [-0.05, 0.3], armB: [0.05, -0.1],
        expr: { ...famE(2), mouth: t > 5.85 ? 'flat' : famE(2).mouth, eyes: t > 5.85 && t < 6.4 ? 'closed' : famE(2).eyes } }, t);
      // the dropped wallet + the moth escaping it
      if (t >= 5.1) { const [wx, wy, wr] = sample(walletSim, t); P.wallet(x, wx, wy, 1, wr); }
      if (t > 4.8 && t < 6.9) P.moth(x, ...mothPath(t), t, 1.05);
      // --- banker
      const hipBase = -(BANKER.thigh + BANKER.shin) * 0.98 - 12;
      const stopLean = kf(t, [[4.5, 0.05], [4.68, 0.14, 'power2.out'], [4.86, -0.03, 'power2.inOut'], [5.0, 0]]);
      const give = kf(t, [[4.62, [-0.1, 0.7]], [5.0, [-0.1, 0.7]], [5.14, [-0.55, 1.9], 'power2.out'], [5.3, [1.45, 0.05], 'back.out(1.8)'], [5.5, [1.35, 0.1]], [5.64, [0.5, 0.6], 'power2.inOut'],
        [5.78, patUp, 'power2.out'], [5.9, patDn, 'power2.in'], [6.04, patUp, 'power2.out'], [6.16, patDn, 'power2.in'], [6.42, [0.4, 0.5], 'power2.inOut']]);
      const walkArm = b.swing * 0.5;
      const bodyBob = (tt) => bw(tt).bob * 10;
      drawBanker(x, {
        x: b.x, y: G0, f: 1, feet: b.feet, hip: [0, hipBase + bodyBob(t)], lean: 0.04 + stopLean,
        belly: lagOffset(bodyBob, t, 160, 6) / 6,
        tie: -lagOffset((tt) => bw(tt).x / 100, t, 80, 6) * 1.3,
        hat: lagOffset(bodyBob, t, 120, 7) * 0.02,
        armB: [0.2 + walkArm, -0.35], armF: t < 4.62 ? [-walkArm * 0.3 - 0.1, 0.7] : give,
        holdF: (c, hx, hy) => { if (t < 5.42) { P.loanPaper(c, hx + 20, hy - 46, 0.1, 0.62); P.keys(c, hx - 6, hy, Math.sin(t * 8) * 0.25, 0.7); } },
        sparkle: inv(6.32, 6.65, t), expr: { eyes: t > 6.3 && t < 6.6 ? 'half' : 'half', brows: 'smug', mouth: 'grin', look: [0.8, 0.1] },
      }, t);
      cigarSmoke(x, b.x + 60, G0 - 450 + bodyBob(t), t);
    },
    drawFg(x, t) { drawDebris(x, t, 5); },
    drawAccent(x, t) { accent.flush(x); },
  });
}

// ==================================================================== 2b. PACKAGED AS "SAFE"
function packScene() {
  const wall = buildWall(3, { var: 1.2 });
  const box = { x: 560, y: G0 + 2 };
  const papers = Array.from({ length: 8 }, (_, i) => {
    const r = rng(500 + i), t0 = 7.22 + (i < 4 ? i * 0.07 : 0.5 + (i - 4) * 0.07);
    return { t0, t1: t0 + 0.42, x0: 200 + r() * 40, y0: G0 - 220 - r() * 60, x1: box.x - 30 + r() * 60, y1: box.y - 160, h: 160 + r() * 120, r0: r() * 6 };
  });
  const spots = ['na', 'eu', 'as', 'sa', 'af'];
  const MAPC = [540, 520], MS = 1.2;
  const throws = spots.map((k, i) => {
    const [sx, sy] = P.MAP_SPOTS[k];
    return { t0: 8.72 + i * 0.1, t1: 8.72 + i * 0.1 + 0.5, x0: box.x, y0: box.y - 80, x1: MAPC[0] + sx * MS, y1: MAPC[1] + sy * MS, k, s1: 0.32 };
  });
  cue(7.2, 'whoosh', 0.4); cue(7.7, 'whoosh', 0.4); cue(7.25, 'paper', 0.5); cue(7.75, 'paper', 0.5);
  cue(7.97, 'thump', 0.6); cue(8.02, 'boing', 0.5);
  cue(8.27, 'stamp', 1); cue(8.38, 'squish', 0.45);
  cue(8.72, 'kick', 0.9);
  throws.forEach((th, i) => { cue(th.t0, 'whoosh', 0.45 - i * 0.04); cue(th.t1, 'cheer', 0.5 - i * 0.05, { dur: 0.9 }); });
  const lidOpen = (t) => kf(t, [[7, 1], [7.85, 1], [7.97, 0, 'power3.in']]);
  const squash = (t) => {
    let s = 0;
    for (const [tt, a] of [[7.97, 0.12], [8.27, 0.2]]) { const d = t - tt; if (d > 0 && d < 0.5) s += a * Math.exp(-d * 9) * Math.cos(d * 30); }
    return s;
  };
  return sceneBase({
    id: 'pack', t0: 7, t1: 10, wall, focus: [540, 820], push: 0.04, ambient: 0.62, drift: [0, -10],
    shakes: [[8.27, 6], [8.72, 3]],
    drawWall(x, t) {
      const mp = prog(t, 6.9, 7.6, 'power1.out');
      overspray(x, 120, 220, 840, 600, C.cyan, 0.12);
      P.worldMap(x, MAPC[0], MAPC[1], mp, t, MS);
      // investors on the continents
      throws.forEach((th, i) => {
        const pp = pop(t, 7.35 + i * 0.08, 0.3);
        if (pp <= 0) return;
        const cheer = t > th.t1;
        drawCrowd(x, th.x1 + 8, th.y1 + 4, 0.36 * pp, [C.org, C.mag, C.yel, C.green, C.cyan][i], t, { mode: cheer ? 'cheer' : 'awe', seed: i * 3, hat: true });
      });
    },
    drawMain(x, t) {
      // pile of house papers next to the banker
      for (let i = 0; i < 6; i++) if (t < 7.22 + i * 0.12) P.housePaper(x, 190 + i * 12, G0 - 20 - i * 9, (i - 3) * 0.2, 1.1);
      // box
      const sq = squash(t);
      const kicked = t > 8.72;
      if (!kicked) {
        P.giftBox(x, box.x, box.y, 0, 1, t, { lidOpen: lidOpen(t), bow: prog(t, 7.98, 8.5, 'none') > 0 ? prog(t, 7.98, 8.5, 'none') : 0, sticker: t > 8.13 ? clamp((t - 8.13) / 0.14) : 0, sx: 1 + sq, sy: 1 - sq });
        P.stink(x, box.x - 40, box.y - 175, t, prog(t, 8.3, 8.45, 'none'));
        P.worm(x, box.x + 64, box.y - 150, kf(t, [[8.32, 0], [8.45, 1, 'back.out(2)'], [8.62, 1], [8.7, 0]]), t);
      }
      // flying papers (arcs into the box)
      for (const p of papers) {
        if (t < p.t0 || t > p.t1 + 0.02) continue;
        const u = clamp((t - p.t0) / (p.t1 - p.t0));
        P.housePaper(x, lerp(p.x0, p.x1, u), lerp(p.y0, p.y1, u) - p.h * 4 * u * (1 - u), p.r0 + u * 8, 1.1 - u * 0.3);
      }
      // thrown boxes fly in arcs to the investors, shrinking into the wall
      for (const th of throws) {
        if (t < th.t0) continue;
        const u = ease('power1.inOut')(clamp((t - th.t0) / (th.t1 - th.t0)));
        if (u >= 1) { P.giftBox(x, th.x1 - 34, th.y1 + 26, 0, 0.28, t, { bow: 1, sticker: 1 }); continue; }
        const s = lerp(0.9, th.s1, u);
        P.giftBox(x, lerp(th.x0, th.x1 - 34, u), lerp(th.y0, th.y1 + 26, u) - 420 * Math.sin(u * Math.PI), u * 7, s, t, { bow: 1, sticker: 1 });
      }
      // banker: sweeps papers in, stamps, kicks
      const armF = kf(t, [[7, [0.2, 0.4]], [7.12, [-0.4, 0.3], 'power2.out'], [7.28, [1.4, 0.4], 'power2.in'], [7.5, [-0.3, 0.4], 'power2.inOut'], [7.66, [1.5, 0.3], 'power2.in'],
        [7.88, [0.6, 0.6]], [8.08, [2.8, 0.4], 'power2.out'], [8.25, [1.3, 0.2], 'power4.in'], [8.45, [1.2, 0.25]], [8.6, [0.2, 0.6], 'power2.inOut']]);
      const lean = kf(t, [[7, 0], [7.12, -0.06], [7.28, 0.12, 'power2.in'], [7.5, -0.04], [7.66, 0.12, 'power2.in'], [7.9, 0], [8.08, -0.1, 'power2.out'], [8.25, 0.16, 'power4.in'], [8.5, 0.02], [8.6, -0.12, 'power2.out'], [8.72, 0.1, 'power4.in'], [9.1, 0]]);
      const kickFoot = kf(t, [[8.45, [26, 0]], [8.6, [-60, -30], 'power2.out'], [8.72, [110, -60], 'power4.in'], [8.9, [70, -20], 'power2.out'], [9.15, [26, 0], 'power2.inOut']]);
      const hipBase = -(BANKER.thigh + BANKER.shin) * 0.98 - 12;
      const hop = kf(t, [[8.25, 0], [8.3, 8], [8.45, 0]]);
      drawBanker(x, {
        x: 330, y: G0, f: 1, feet: [[-26, 0], kickFoot], hip: [0, hipBase + hop], lean,
        belly: squash(t) * 4 + lagOffset((tt) => kf(tt, [[8.25, 0], [8.3, 8], [8.45, 0]]), t, 140, 6) / 5,
        tie: -lagOffset((tt) => kf(tt, [[7, 0], [7.12, -0.06], [7.28, 0.12, 'power2.in'], [7.5, -0.04], [7.66, 0.12, 'power2.in'], [7.9, 0], [8.08, -0.1, 'power2.out'], [8.25, 0.16, 'power4.in'], [8.5, 0.02], [8.6, -0.12, 'power2.out'], [8.72, 0.1, 'power4.in'], [9.1, 0]]), t, 90, 6) * 4,
        armF, armB: [0.3, -0.4], handF: t > 8.02 && t < 8.5 ? 'fist' : 'mitt',
        sparkle: inv(9.3, 9.65, t),
        expr: { eyes: t > 8.72 && t < 9.2 ? 'happy' : 'half', brows: 'smug', mouth: t > 8.6 && t < 9.3 ? 'cheer' : 'grin', look: [0.7, -0.2] },
      }, t);
      cigarSmoke(x, 400, G0 - 450, t);
      // sticker stamp burst
      if (t > 8.27 && t < 8.6) { const a = (t - 8.27) / 0.33; x.save(); x.strokeStyle = hexA(C.chalk, 1 - a); x.lineWidth = 6; for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; x.beginPath(); x.moveTo(box.x + 28 + Math.cos(an) * (90 + a * 60), box.y - 78 + Math.sin(an) * (60 + a * 50)); x.lineTo(box.x + 28 + Math.cos(an) * (120 + a * 90), box.y - 78 + Math.sin(an) * (80 + a * 70)); x.stroke(); } x.restore(); }
    },
    drawFg(x, t) { drawDebris(x, t, 6); },
  });
}

// ==================================================================== 2c. HOUSE OF CARDS
function cardsScene() {
  const wall = buildWall(4);
  const accent = makeAccent();
  const base = G0 - 4, cx = 760, CW = 76, CH = 118, A = 0.3;
  const cardsL = [];
  const tierH = CH * Math.cos(A) + 8;
  const tiers = 5;
  for (let k = 0; k < tiers; k++) {
    const n = tiers - k, y = base - k * tierH;
    const span = 98;
    for (let i = 0; i < n; i++) {
      const ax = cx + (i - (n - 1) / 2) * span;
      const half = CH / 2 * Math.sin(A);
      cardsL.push({ x: ax - half, y: y - tierH / 2 + 4, r: A, k, i, n });
      cardsL.push({ x: ax + half, y: y - tierH / 2 + 4, r: -A, k, i, n });
      if (i < n - 1) cardsL.push({ x: ax + span / 2, y: y - tierH - 2, r: Math.PI / 2, k, i: i + 0.5, n, flat: true });
    }
  }
  const slipT = 11.45, chainT = 11.62;
  const sims = cardsL.map((c, j) => {
    const r = rng(700 + j);
    const isSlip = c.k === 0 && c.i === 4 && c.r < 0;
    const delay = isSlip ? 0 : 0.05 * Math.abs(c.i - 4) + 0.085 * c.k + r() * 0.04;
    const t0 = isSlip ? slipT : chainT + delay;
    const dirx = c.x < cx ? -1 : 1;
    return simulate({ t0, x: c.x, y: c.y, vx: isSlip ? 520 : dirx * (60 + r() * 260) + (r() - 0.5) * 100, vy: isSlip ? -40 : -60 - r() * 160, r: c.r, vr: isSlip ? 6 : (r() - 0.5) * 9 + dirx * 3, ground: base - 6 + r() * 10, e: 0.25, flat: Math.PI, fr: 0.5 }, 14.4);
  });
  // unpaid bills flutter down onto a growing pile
  const bills = Array.from({ length: 11 }, (_, i) => {
    const r = rng(900 + i), t0 = 10.15 + i * 0.11;
    return { t0, land: t0 + 0.55, x0: 90 + (r() - 0.5) * 260, x1: 82 + (r() - 0.5) * 50, y1: base - 12 - i * 13, r1: (r() - 0.5) * 0.4, ph: r() * 6 };
  });
  bills.forEach((b, i) => { if (i % 2 === 0) cue(b.land, 'paperLand', 0.35); });
  cue(10.15, 'paper', 0.4); cue(10.6, 'paper', 0.35);
  cue(11.32, 'cardWobble', 0.6); cue(slipT, 'cardSlip', 0.8);
  cue(chainT, 'cardShuffle', 0.8, { dur: 0.9 }); cue(11.78, 'collapse', 1, { dur: 2 });
  cue(12.12, 'impact', 0.8); cue(11.85, 'gasp', 0.6);
  const sway = (t) => (t < chainT ? Math.sin(t * 5.2) * 0.006 * (1 + clamp((t - 10) / 1.4) * 2.5) + (t > slipT ? (t - slipT) * 0.18 : 0) : 0);
  return sceneBase({
    id: 'cards', t0: 10, t1: 14, wall, focus: [600, 900], push: 0.05, ambient: 0.58,
    shakes: [[11.8, 5], [12.12, 8], [12.5, 4]],
    sat: (t) => lerp(1, 0.38, prog(t, 12.1, 13.6, 'power1.inOut')),
    rain: (t) => prog(t, 12.4, 13.4, 'none') * 0.6,
    drawWall(x, t) {
      overspray(x, 330, 450, 640, 820, C.mag, 0.14);
    },
    drawMain(x, t) {
      // house of cards (wobbling, then chain-reaction collapse)
      const sw = sway(t);
      cardsL.forEach((c, j) => {
        const s = sims[j];
        if (t < s.t0) {
          const lift = (base - c.y) / 600;
          const wob = sw * (1 + lift * 3);
          const px = cx + (c.x - cx) + Math.sin(wob) * (base - c.y);
          P.card(x, px, c.y, c.r + wob, CW, CH, j);
        } else {
          const [px, py, pr] = sample(s, t);
          P.card(x, px, py, pr, CW, CH, j);
        }
      });
      // bill pile
      for (const b of bills) {
        if (t < b.t0) continue;
        const u = clamp((t - b.t0) / (b.land - b.t0));
        const y0 = 120;
        const px = u < 1 ? lerp(b.x0, b.x1, u) + Math.sin(u * 9 + b.ph) * 50 * (1 - u) : b.x1;
        const py = u < 1 ? lerp(y0, b.y1, ease('sine.in')(u)) : b.y1;
        const pr = u < 1 ? Math.sin(u * 7 + b.ph) * 0.8 : b.r1;
        P.bill(x, px, py, pr, 1.05);
      }
      // the family, sitting on the curb with empty pockets
      const shocked = t > 11.7, broken = t > 12.55;
      const E = (seed) => ({
        eyes: shocked ? (broken ? 'tired' : 'wide') : 'open', brows: shocked ? 'sad' : 'worry',
        mouth: shocked ? (broken ? 'frown' : (seed === 2 ? 'scream' : 'o')) : 'worry',
        look: shocked ? (broken ? [0.1, 0.9] : [0.8, -0.5]) : [0.2, 0.9], sweat: shocked ? 1 : 0.6, tear: broken && seed === 2 ? clamp((t - 12.7) / 1) : 0,
      });
      const droop = prog(t, 12.4, 13.2, 'power2.inOut');
      const jump = (tt) => kf(tt, [[11.66, 0], [11.74, -18, 'power2.out'], [11.9, 0, 'power2.in']]);
      const sit = (S, X, f, seed, extra = {}) => {
        const L = S.thigh + S.shin;
        drawHuman(x, S, {
          x: X, y: G0, f, hip: [0, -L * 0.32 + jump(t) * (seed === 2 ? 1.5 : 1)], feet: [[L * 0.55, 0], [L * 0.7, 0]],
          lean: kf(t, [[10, 0.18], [11.66, 0.18], [11.76, -0.12, 'power2.out'], [12.2, 0.0], [13.2, 0.38 * droop + 0.05]]),
          headRot: lerp(kf(t, [[10, 0.35], [11.6, 0.35], [11.75, -0.35, 'power3.out']]), 0.42, droop),
          armB: [lerp(0.4, 0.1, droop), lerp(0.9, 0.2, droop)], armF: kf(t, [[10, [0.5, 1.1]], [11.66, [0.5, 1.1]], [11.76, [2.3, 0.6], 'back.out(2)'], [12.3, [2.0, 0.8]], [13.0, [0.3, 0.3], 'power2.inOut']]),
          pockets: true, expr: E(seed), pony: lagOffset(jump, t, 90, 6) * -0.05 + 0.2, tuft: lagOffset(jump, t, 120, 6) * 0.05, ...extra,
        }, t);
      };
      sit(SPEC.dad, 190, 1, 0, { scale: 0.86 });
      sit(SPEC.mom, 395, 1, 1, { scale: 0.86 });
      sit(SPEC.kid, 300, 1, 2, { scale: 0.92 });
      // dust from impacts
      if (t > 11.75) accent.add(x, () => {});
    },
    drawFg(x, t) {
      dustPuffs(x, cx - 120, base + 30, t, 11.8, { r: 110, n: 10, life: 1.6, seed: 3 });
      dustPuffs(x, cx + 150, base + 30, t, 12.08, { r: 130, n: 11, life: 1.7, seed: 9 });
      dustPuffs(x, cx, base + 34, t, 12.32, { r: 100, n: 9, life: 1.4, seed: 13 });
      drawDebris(x, t, 7);
    },
    drawAccent(x, t) { accent.flush(x); },
  });
}

// ==================================================================== 3. THE ANALYST
function analystScene() {
  const wall = buildWall(5, { concrete: true });
  const accent = makeAccent();
  const AX = 650;
  const HAS = [14.45, 14.7, 14.95, 15.3, 15.6, 15.95, 16.35, 16.8, 17.25, 17.7, 18.7, 19.2, 19.75, 20.3, 20.9, 21.4];
  const HAPOS = [[150, 720], [900, 640], [300, 560], [820, 900], [130, 980], [960, 780], [240, 820], [860, 520], [420, 470], [990, 1000], [190, 640], [880, 700], [300, 900], [940, 560], [160, 520], [800, 980]];
  HAS.forEach((h, i) => cue(h, 'laugh', (h > 18.6 ? 0.42 : 0.7) * (0.8 + hash(i) * 0.3), { echo: h > 18.6 }));
  cue(14.38, 'paste', 0.7); cue(14.55, 'spray', 0.55, { dur: 0.6 });
  cue(16.32, 'cloth', 0.4); [16.5, 16.72, 16.94].forEach((s) => cue(s, 'squeak', 0.55));
  cue(17.44, 'ting', 0.6); cue(18.46, 'stamp', 1); cue(18.46, 'impact', 0.5);
  cue(18.6, 'drone', 0.8, { dur: 3.3 }); cue(18.7, 'spotlight', 0.6);
  const laughBeat = (t) => { let k = 0; for (const h of HAS) { const a = t - h; if (a > 0 && a < 1.2) k = Math.max(k, Math.exp(-a * 2.2)); } return k; };
  const crowd = [
    [110, G0 + 30, 0.95, '#7b4bd8', 1], [250, G0 - 10, 0.75, '#d84b8e', 1], [370, G0 + 40, 0.9, '#d8823b', 1],
    [900, G0 - 10, 0.78, '#3bb6d8', -1], [1010, G0 + 30, 0.95, '#d8c33b', -1], [790, G0 + 50, 0.86, '#4bd86b', -1],
  ];
  const spot = (t) => prog(t, 18.6, 20.4, 'power2.inOut');
  return sceneBase({
    id: 'analyst', t0: 14, t1: 22, wall, focus: [AX, 900], push: 0.05, ambient: 0.44, drift: [10, 0],
    sat: () => 0.4, rain: () => 0.45,
    shakes: [[18.46, 6]],
    drawWall(x, t) {
      // wheatpasted chart: slaps on, then the red arrow is sprayed down
      const sl = t - 14.38;
      if (sl > -0.2) {
        const s = sl < 0 ? lerp(2.2, 1, ease('power3.in')(clamp((sl + 0.2) / 0.2))) : 1 + 0.03 * Math.exp(-sl * 12) * Math.cos(sl * 40);
        x.save(); x.globalAlpha = clamp((sl + 0.2) / 0.08);
        P.chartPoster(x, 390, 880, -0.05, 0, t, 0.82 * s);
        x.restore();
        accent.add(x, (c) => P.chartPoster(c, 390, 880, -0.05, prog(t, 14.55, 15.15, 'power1.inOut'), t, 0.82 * s));
        accent.add(x, (c) => P.betIcon(c, 470, 935, clamp((t - 18.4) / 0.08), 0.62));
      }
    },
    drawMain(x, t) {
      const lb = laughBeat(t);
      // back crowd row
      crowd.forEach(([cx, cy, s, col, f], i) => {
        if (i === 1 || i === 3) drawCrowd(x, cx, cy, s, shade(col, 0.7), t, { mode: 'laugh', f, seed: i, beat: () => lb * Math.abs(Math.sin(t * 15 + i)) });
      });
      // the analyst
      const off = t > 16.3 && t < 17.42;
      const armF = kf(t, [[14, [0.9, 0.9]], [15.95, [0.9, 0.9]], [16.12, [0.6, 1.2], 'power2.inOut'], [16.3, [1.0, 2.2], 'power2.out'],
        [16.45, [0.8, 1.6]], [16.6, [0.6, 1.9]], [16.75, [0.85, 1.55]], [16.9, [0.6, 1.9]], [17.05, [0.8, 1.6]],
        [17.25, [1.0, 2.25], 'power2.inOut'], [17.42, [1.0, 2.25]], [17.62, [0.3, 0.6], 'power2.inOut'],
        [17.8, [0.1, 0.1]], [17.95, [0.1, 0.2]], [18.15, [-0.7, 2.6], 'power2.out'], [18.36, [-0.4, 2.8], 'power1.inOut'], [18.46, [1.45, 0.05], 'power4.in'],
        [18.8, [1.4, 0.1]], [19.2, [0.2, 0.4], 'power2.inOut']]);
      const armB = kf(t, [[14, [0.3, 1.3]], [15.95, [0.3, 1.3]], [16.15, [0.15, 1.6], 'power2.inOut']]);
      const lean = kf(t, [[18.1, 0], [18.36, -0.08, 'power2.out'], [18.46, 0.14, 'power4.in'], [18.8, 0.03], [19.2, 0]]);
      const nod = kf(t, [[17.42, 0], [17.55, 0.12, 'power2.out'], [17.75, -0.02], [17.9, 0]]);
      const blink = (Math.abs(t - 15.2) < 0.05 || Math.abs(t - 20.1) < 0.05) ? 1 : 0;
      drawHuman(x, SPEC.analyst, {
        x: AX, y: G0, f: -1, lean, headRot: 0.04 + nod + Math.sin(t * 1.3) * 0.015,
        hip: [0, -(SPEC.analyst.thigh + SPEC.analyst.shin) * 0.985 - 12 + Math.sin(t * 2.2) * 1.5],
        armF, armB, glassesOn: !off, glint: inv(17.44, 17.8, t) || inv(20.6, 21.0, t),
        holdB: (c, hx, hy) => { c.save(); c.translate(hx, hy); c.scale(-1, 1); P.laptop(c, 10, 20, t < 16.1 ? -0.15 : 0.6, 0.68, prog(t, 14.3, 15.0, 'power1.out')); c.restore(); },
        holdF: (c, hx, hy, ha) => {
          if (off) { c.save(); c.translate(hx, hy - 8); c.rotate(-ha); c.scale(0.9, 0.9); c.strokeStyle = C.ink; c.lineWidth = 6; c.fillStyle = 'rgba(180,230,255,0.4)'; c.beginPath(); c.roundRect(-36, -14, 30, 24, 6); c.roundRect(4, -14, 34, 24, 6); c.fill(); c.stroke(); c.restore(); }
          if (t > 17.9 && t < 19.2) P.stampTool(c, hx, hy, -ha + Math.PI / 2 * 0, 0.7);
        },
        expr: { eyes: off ? 'closed' : (t > 18.5 ? 'half' : 'open'), brows: 'flat', mouth: t > 17.5 ? 'smirk' : 'flat', look: [0.4, 0], blink },
      }, t);
      // front crowd row
      crowd.forEach(([cx, cy, s, col, f], i) => {
        if (i !== 1 && i !== 3) drawCrowd(x, cx, cy, s, col, t, { mode: 'laugh', f, seed: i, beat: () => lb * Math.abs(Math.sin(t * 15 + i)) });
      });
      // HA HA lettering pops
      HAS.forEach((h, i) => {
        const a = t - h; if (a < 0 || a > 1.1) return;
        const s = elasticPop(t, h, 0.55) * (a > 0.85 ? 1 - (a - 0.85) / 0.25 : 1);
        if (s <= 0) return;
        const [hx, hy] = HAPOS[i];
        x.save(); x.translate(hx, hy - a * 30); x.rotate((hash(i) - 0.5) * 0.5 + Math.sin(a * 20) * 0.04); x.scale(s, s);
        tagText(x, i % 3 === 0 ? 'HA HA!' : 'HA', 0, 0, i % 3 === 0 ? 92 : 110, [C.yel, C.chalk, C.mag, C.cyan][i % 4], { font: FONT.comic, lw: 14, shadow: C.ink });
        x.restore();
      });
    },
    drawFg(x, t) { drawDebris(x, t, 8); },
    drawAccent(x, t) {
      accent.flush(x);
      // spotlight narrows on the analyst
      const s = spot(t);
      if (s > 0) {
        const r = lerp(1100, 300, s);
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
        const g = x.createRadialGradient(AX - 10, 1040, r * 0.55, AX - 10, 1040, r);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(2,2,4,${0.86 * s})`);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        // beam
        const bg = x.createLinearGradient(0, 0, 0, 1350);
        bg.addColorStop(0, `rgba(255,250,230,${0.16 * s})`); bg.addColorStop(1, `rgba(255,250,230,${0.05 * s})`);
        x.fillStyle = bg; x.beginPath(); x.moveTo(AX - 60, 0); x.lineTo(AX + 40, 0); x.lineTo(AX + r * 0.5, 1360); x.lineTo(AX - r * 0.55, 1360); x.closePath(); x.fill();
        x.restore();
      }
    },
  });
}

// ==================================================================== 4a. TOO BIG TO FAIL
function giantScene() {
  const wall = buildWall(6);
  const accent = makeAccent();
  const GX = 540, GS = 0.94;
  const land = 22.48;
  cue(22.28, 'fallWhoosh', 0.6); cue(land, 'boom', 1); cue(land, 'impact', 0.9);
  cue(22.78, 'ooh', 0.75, { dur: 1.2 }); cue(23.32, 'kaching', 0.8); cue(23.36, 'coins', 0.5);
  cue(24.32, 'crack', 0.8); cue(24.5, 'crumble', 0.9, { dur: 1 }); cue(24.62, 'thud', 0.6);
  cue(24.92, 'slap', 1); cue(25.06, 'marker', 0.7, { dur: 0.3 });
  const release = { 5: 24.5, 3: 24.6, 7: 24.68, 9: 24.78 };
  const chunkSims = {};
  for (const [i, t0] of Object.entries(release)) {
    const r = rng(40 + +i);
    chunkSims[i] = simulate({ t0, x: 0, y: 0, vx: 60 + r() * 160, vy: -80, r: 0, vr: 1 + r() * 2, ground: 700, e: 0.2 }, 26);
  }
  const bricks = Array.from({ length: 14 }, (_, i) => {
    const r = rng(60 + i);
    return simulate({ t0: 24.4 + r() * 0.5, x: GX + 120 + (r() - 0.5) * 300, y: 520 + r() * 260, vx: (r() - 0.3) * 400, vy: -100 - r() * 300, r: 0, vr: (r() - 0.5) * 12, ground: G0 + 30 + r() * 60, e: 0.4 }, 26);
  });
  const crack = P.crackPts(GX + 24, 960, 560, 3, 40);
  const dropY = (t) => kf(t, [[22.1, -1500], [land, 0, 'power3.in']]);
  const sq = (t) => { const a = t - land; return a > 0 && a < 0.7 ? 0.12 * Math.exp(-a * 7) * Math.cos(a * 22) : 0; };
  const calS = (t) => (t < 24.9 ? 0 : t < 25.0 ? lerp(2.6, 1, ease('power4.in')((t - 24.9) / 0.1)) : 1 + 0.03 * Math.exp(-(t - 25) * 14) * Math.cos((t - 25) * 45));
  return sceneBase({
    id: 'giant', t0: 22, t1: 25.55, wall, focus: [540, 760], push: 0.045, ambient: 0.47,
    sat: () => 0.42, rain: () => 0.3,
    shakes: [[land, 8], [24.62, 4], [24.98, 5]],
    drawMain(x, t) {
      // crowd in awe (back)
      drawCrowd(x, 120, G0 + 10, 0.62, '#7b4bd8', t, { mode: 'awe', seed: 1 });
      drawCrowd(x, 240, G0 + 30, 0.68, '#d8823b', t, { mode: 'awe', seed: 2 });
      // the giant
      const s = sq(t);
      x.save(); x.translate(GX, G0 + dropY(t)); x.scale(GS * (1 + s * 0.6), GS * (1 - s)); x.translate(-GX, -G0);
      const breathe = Math.sin(t * 2.2) * 0.006;
      x.translate(GX, G0); x.scale(1, 1 + breathe); x.translate(-GX, -G0);
      P.giant(x, GX, G0, t, {
        eyeGlow: 0.6 + 0.4 * Math.sin(t * 3),
        chunk: (i) => { const sim = chunkSims[i]; if (!sim || t < sim.t0) return [0, 0, 0]; const [dx, dy, r] = sample(sim, t); return [dx, Math.min(dy, 1200), r]; },
      });
      // chest label (part of the art) – rides with the torso
      x.save(); x.translate(GX, G0 - 455); x.rotate(-0.03);
      arLabel(x, 'أكبر من أن يسقط', 0, 0, 62, { col: C.yel, seed: 9, lw: 7 });
      x.restore();
      if (t > 24.3) accent.add(x, (c) => P.drawCrack(c, crack, prog(t, 24.32, 24.55, 'power2.out'), 10));
      x.restore();
      for (const b of bricks) { if (t < b.t0) continue; const [bx, by, br] = sample(b, t); withT(x, bx, by, br, 1, 1, () => { const p = new Path2D(); p.rect(-24, -11, 48, 22); paint(x, p, '#a94a37', { lw: 5, shade: false }); }); }
      // banker toasting with cash (right)
      const toast = kf(t, [[22, [0.4, 0.5]], [23.1, [0.4, 0.5]], [23.28, [2.6, 0.3], 'back.out(2)']]);
      drawBanker(x, { x: 860, y: G0 + 20, f: -1, scale: 0.74, armF: toast, armB: [0.6 + Math.sin(t * 6) * 0.2, 1.2],
        holdF: (c, hx, hy) => { for (let i = 0; i < 4; i++) { c.save(); c.translate(hx, hy - 10); c.rotate(-0.6 + i * 0.35 + Math.sin(t * 8 + i) * 0.05); const p = new Path2D(); p.rect(-12, -70, 26, 70); paint(c, p, C.green, { lw: 4, shade: false }); c.restore(); } },
        holdB: (c, hx, hy) => { c.save(); c.translate(hx, hy - 20); c.strokeStyle = C.ink; c.lineWidth = 5; c.fillStyle = 'rgba(255,240,180,0.85)'; c.beginPath(); c.moveTo(-18, -60); c.lineTo(18, -60); c.lineTo(8, -10); c.lineTo(-8, -10); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 16); c.moveTo(-14, 16); c.lineTo(14, 16); c.stroke(); c.restore(); },
        sparkle: inv(23.4, 23.75, t), expr: { eyes: t > 24.4 ? 'wide' : 'happy', brows: t > 24.4 ? 'worry' : 'up', mouth: t > 24.4 ? 'o' : 'cheer', sweat: t > 24.5 ? 1 : 0 } }, t);
      // cash flying up at the toast
      for (let i = 0; i < 12; i++) {
        const t0 = 23.3 + i * 0.03; if (t < t0) continue; const a = t - t0, r = rng(i + 80);
        const px = 760 + (r() - 0.5) * 200 + a * (r() - 0.5) * 300 + Math.sin(a * 6 + i) * 20, py = 880 - (700 + r() * 300) * a + 900 * a * a * 0.9;
        if (py > G0 + 40) continue;
        withT(x, px, py, a * (4 + r() * 4) + i, 1, 1, () => { const p = new Path2D(); p.rect(-16, -8, 32, 16); paint(x, p, C.green, { lw: 3, shade: false }); });
      }
      drawCrowd(x, 370, G0 + 50, 0.74, '#3bb6d8', t, { mode: t > 24.5 ? 'scream' : 'awe', seed: 3 });
    },
    drawFg(x, t) {
      dustPuffs(x, GX - 260, G0 + 40, t, land, { r: 120, n: 10, life: 1.4, arc: 0.6, seed: 2 });
      dustPuffs(x, GX + 260, G0 + 40, t, land, { r: 120, n: 10, life: 1.4, arc: 0.6, seed: 7 });
      dustPuffs(x, GX + 300, G0 + 40, t, 24.82, { r: 80, n: 8, life: 1.0, seed: 3 });
      drawDebris(x, t, 9);
    },
    drawAccent(x, t) {
      accent.flush(x);
      // torn calendar page slaps onto the wall: 15 SEP 2008, circled in red
      const s = calS(t);
      if (s > 0) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); P.calendar(x, 540, 760, -0.05, 1.1 * s, prog(t, 25.06, 25.34, 'power1.inOut')); x.restore(); }
    },
  });
}

// ==================================================================== 4b. LEHMAN
function lehmanScene() {
  const wall = buildWall(7);
  const accent = makeAccent();
  const G = P.towerGeom(620, G0, { w: 400, floors: 9, fh: 78, porch: 190 });
  const crack = P.crackPts(G.x - 10, G.base - 60, G.top, 11, 58);
  const crushStart = 26.4, per = 0.13;
  const crushed = (t) => { let c = 0; for (let k = 0; k < G.floors; k++) c += ease('power2.in')(clamp((t - crushStart - k * per) / (per * 0.9))); return c; };
  for (let k = 0; k < G.floors; k++) cue(crushStart + k * per + per * 0.9, 'floorCrash', 0.45 + 0.05 * (k % 3));
  cue(25.92, 'crack', 1); cue(25.92, 'rumble', 0.9, { dur: 2.3 });
  cue(26.1, 'glass', 0.9); cue(26.22, 'glass', 0.8);
  cue(crushStart, 'collapse', 1, { dur: 2.2 }); cue(26.3, 'siren', 0.6, { dur: 1.9 });
  cue(26.55, 'paperRain', 0.6, { dur: 1.4 }); cue(26.5, 'screams', 0.5, { dur: 1.4 });
  const shards = Array.from({ length: 34 }, (_, i) => {
    const r = rng(1100 + i), row = 3 + (i % 5), col = i % 4;
    return simulate({ t0: 26.1 + (i % 2) * 0.12, x: G.x - 150 + col * 100, y: G.base - G.porch - row * G.fh - 40, vx: (col - 1.5) * 300 + (r() - 0.5) * 300, vy: -200 - r() * 400, r: 0, vr: (r() - 0.5) * 24, ground: G0 + 30 + r() * 80, e: 0.3 }, 28.4);
  });
  const sheets = Array.from({ length: 26 }, (_, i) => { const r = rng(1300 + i); return { t0: 26.4 + r() * 1.3, x: 100 + r() * 900, sp: 260 + r() * 200, ph: r() * 6, amp: 60 + r() * 80 }; });
  const runners = [[26.5, '#7b4bd8', 0], [26.75, '#d84b8e', 1], [27.05, '#3bb6d8', 2]];
  return sceneBase({
    id: 'lehman', t0: 25.55, t1: 28.05, wall, focus: [600, 800], push: 0.05, ambient: 0.4,
    sat: () => 0.22, rain: () => 0.5, contrast: () => 1.08,
    shakes: [[25.92, 5], [26.45, 8], [26.9, 7], [27.35, 6]],
    alarm: (t) => 0.6 * Math.pow(Math.max(0, Math.sin((t - 25.6) * Math.PI * 2.2)), 2),
    drawWall(x, t) {
      // calendar pinned in the corner (continuity from the slap)
      P.calendar(x, 200, 330, -0.1, 0.48, 1);
      accent.add(x, (c) => { c.save(); c.translate(200, 330); c.rotate(-0.1); c.scale(0.48, 0.48); c.strokeStyle = C.blood; c.lineWidth = 14; c.beginPath(); c.ellipse(0, 20, 158, 140, 0, 0, TAU); c.stroke(); c.restore(); });
    },
    drawMain(x, t) {
      const cr = crushed(t);
      const tilt = prog(t, 26.5, 27.6, 'power2.in') * 0.07;
      const sx = t > 25.92 ? jitter(t, 3, 1)[0] : 0;
      P.drawTower(x, G, t, { sign: 'lehman', crushed: cr, tilt, shakeX: sx, signRot: Math.sin(t * 20) * 0.03 * (t > 25.92 ? 1 : 0) + tilt * 2, portico: 'BANK',
        broken: (id) => (t > 26.1 && id % 3 === 0) || (t > 26.22 && id % 4 === 1), lights: t > 25.92 ? 0.5 + 0.5 * noise1(t * 12, 5) : 1, body: '#2b2a4a', body2: '#1b1a33' });
      if (t > 25.9 && cr < 0.5) accent.add(x, (c) => P.drawCrack(c, crack, prog(t, 25.92, 26.15, 'power2.out'), 12));
      // cartoon dust cloud swallowing the base as each floor crushes
      if (t > crushStart) {
        const list = [], rr = rng(77);
        const k = clamp((t - crushStart) / (G.floors * per));
        const fade = 1 - prog(t, 27.6, 28.2, 'none') * 0.4;
        for (let i = 0; i < 26; i++) {
          const born = crushStart + (i / 26) * G.floors * per;
          const a = t - born; const r1 = rr(), r2 = rr(), r3 = rr(); if (a < 0) continue;
          const grow = 1 - Math.exp(-a * 4);
          const px = G.x + (r1 - 0.5) * 760 * (0.4 + grow * 0.6), py = G.base - 30 - r2 * 260 * k - a * 30;
          list.push([px, py, (60 + r3 * 90) * (0.3 + grow * 0.7) * fade]);
        }
        puffs(x, list, '#8f8b86', { lw: 7 });
      }
      for (const s of shards) { if (t < s.t0) continue; const [a, b, r] = sample(s, t); withT(x, a, b, r, 1, 1, () => { x.fillStyle = 'rgba(200,240,255,0.9)'; x.beginPath(); x.moveTo(-11, -7); x.lineTo(13, -2); x.lineTo(-2, 10); x.closePath(); x.fill(); }); }
      // banker runs in circles holding his hat
      if (t > 26.55) {
        const a = (t - 26.55) * 6.2;
        const bx = 260 + Math.cos(a) * 150, depth = Math.sin(a);
        const f = -Math.sin(a) > 0 ? 1 : -1;
        const g = gait((t - 26.55) * 420, 46, { lift: 36 });
        drawBanker(x, { x: bx, y: G0 + 30 + depth * 26, f, scale: 0.72 + depth * 0.04, feet: g.feet, hip: [0, -(BANKER.thigh + BANKER.shin) * 0.98 - 12 + g.bob * 8], lean: 0.18,
          armF: [2.9, 0.5], armB: [Math.sin(t * 25) * 0.9 + 0.5, -0.4], tie: Math.sin(t * 28) * 0.7 - 0.5, hat: -0.15, hatDY: -6 + Math.sin(t * 25) * 3,
          belly: g.bob * 0.5, mouthOpen: 0.8 + 0.2 * Math.sin(t * 30), expr: { eyes: 'wide', brows: 'sad', mouth: 'scream', sweat: 1, look: [Math.sin(t * 17) * 0.9, 0] } }, t);
      }
      for (const [t0, col, i] of runners) {
        if (t < t0) continue;
        const u = (t - t0) / 1.3; if (u > 1) continue;
        drawCrowd(x, lerp(1180, -160, u), G0 + 70 + i * 12, 0.82, col, t, { mode: 'run', f: -1, seed: i * 2 });
      }
    },
    drawFg(x, t) {
      const cr = crushed(t);
      for (let k = 0; k < G.floors; k += 3) dustPuffs(x, G.x + (k % 2 ? 260 : -260), G.base + 50, t, crushStart + k * per, { r: 70, n: 7, life: 1.2, seed: 30 + k });
      // paper sheets raining down
      for (const s of sheets) {
        const a = t - s.t0; if (a < 0) continue;
        const py = -80 + a * s.sp, px = s.x + Math.sin(a * 3 + s.ph) * s.amp;
        if (py > G0 + 140) continue;
        withT(x, px, py, Math.sin(a * 4 + s.ph) * 0.9, 1, 1, () => {
          x.scale(1, Math.cos(a * 5 + s.ph) * 0.5 + 0.6);
          const p = new Path2D(); p.rect(-26, -34, 52, 68); paint(x, p, '#efebe0', { lw: 4, shade: false });
          x.fillStyle = 'rgba(0,0,0,0.4)'; for (let k = 0; k < 4; k++) x.fillRect(-18, -24 + k * 13, 34 - (k % 2) * 10, 5);
        });
      }
      drawDebris(x, t, 10);
    },
    drawAccent(x, t) { accent.flush(x); },
  });
}

// ==================================================================== 4c. THE BAILOUT
function bailoutScene() {
  const wall = buildWall(8);
  const accent = makeAccent();
  const hole = { x: 540, y: 1235, rx: 300, ry: 96 };
  const armIn = (t) => kf(t, [[28.12, 0], [28.48, 1.05, 'power3.out'], [28.66, 1, 'power2.inOut']]);
  const AX = (t) => lerp(1400, 770, armIn(t));
  const armState = (t) => ({ hx: AX(t), hy: lerp(-320, 450, armIn(t)), sway: -lagOffset((tt) => AX(tt) / 300, t, 40, 2.0) * 0.9 + Math.sin(t * 3.1) * 0.035 });
  const mouthAt = (t) => { const a = armState(t); return [a.hx - Math.sin(a.sway) * 330, a.hy + 20 + Math.cos(a.sway) * 330]; };
  const bags = Array.from({ length: 9 }, (_, i) => { const r = rng(1500 + i), t0 = 28.72 + i * 0.19, m = mouthAt(t0); return { t0, x0: m[0], y0: m[1] - 30, x1: hole.x + (r() - 0.5) * 260, r0: (r() - 0.5) * 0.5, vr: (r() - 0.5) * 6 }; });
  const fallT = Math.sqrt(2 * (hole.y + 40 - (mouthAt(28.8)[1] - 30)) / 2600);
  bags.forEach((b, i) => { cue(b.t0 + fallT, 'bagThud', 0.75 - (i % 3) * 0.08); if (i % 2 === 0) cue(b.t0 + fallT + 0.05, 'coins', 0.4); });
  cue(28.18, 'groundCrack', 0.9); cue(28.28, 'whoosh', 0.6);
  cue(28.62, 'ticks', 0.7, { dur: 1.6 }); cue(30.22, 'kaching', 0.6); cue(30.3, 'sprayShort', 0.5, { dur: 0.3 }); cue(30.4, 'stencil', 0.6);
  const coins = Array.from({ length: 30 }, (_, i) => { const r = rng(1700 + i), b = bags[i % bags.length]; return simulate({ t0: b.t0 + fallT + 0.03, x: b.x1 + (r() - 0.5) * 60, y: hole.y - 10, vx: (r() - 0.5) * 700, vy: -500 - r() * 500, r: 0, vr: (r() - 0.5) * 20, ground: hole.y + 40 + r() * 50, e: 0.45 }, 31.5); });
  const val = (t) => 700 * ease('power3.inOut')(clamp((t - 28.62) / 1.6));
  return sceneBase({
    id: 'bailout', t0: 28.05, t1: 31.05, wall, focus: [540, 760], push: 0.04, ambient: 0.47,
    sat: () => 0.3, rain: () => 0.35, shakes: [[28.2, 5], [28.72 + fallT, 3], [29.48 + fallT, 3], [30.24 + fallT, 3]],
    drawWall(x, t) {
      P.drawHole(x, hole.x, hole.y, hole.rx, hole.ry, prog(t, 28.15, 28.35, 'back.out(1.5)'), t);
    },
    drawMain(x, t) {
      for (const c of coins) { if (t < c.t0) continue; const [cx, cy, cr] = sample(c, t); withT(x, cx, cy, 0, Math.abs(Math.cos(cr)) * 0.9 + 0.1, 1, () => { const p = new Path2D(); p.arc(0, 0, 15, 0, TAU); paint(x, p, '#d8b04a', { lw: 4, shade: false }); }); }
      // the government's arm pours a giant sack (pendulum sway)
      const A = armState(t);
      P.govArm(x, 1300, -60, A.hx, A.hy, t, { sway: A.sway });
      // falling bags (behind the hole's front lip)
      x.save();
      const clip = new Path2D(); clip.rect(0, 0, W, hole.y); clip.addPath(P.holePath(hole.x, hole.y, hole.rx, hole.ry));
      x.clip(clip);
      for (const b of bags) {
        const a = t - b.t0; if (a < 0 || a > fallT + 0.25) continue;
        const u = Math.min(1, a / fallT);
        const y = b.y0 + 1300 * a * a;
        P.moneyBag(x, lerp(b.x0, b.x1, ease('sine.inOut')(u)), y, b.r0 + b.vr * a, lerp(0.45, 0.72, u));
      }
      x.restore();
    },
    drawFg(x, t) { drawDebris(x, t, 11); },
    drawAccent(x, t) {
      accent.flush(x);
      const p = pop(t, 28.5, 0.35);
      if (p > 0) {
        x.save(); x.translate(450, 250); x.scale(p, p); x.translate(-450, -250);
        P.odometer(x, 450, 250, val(t), 0.85);
        // spray-painted "$"
        const dp = prog(t, 30.25, 30.45, 'power2.out');
        if (dp > 0) { x.save(); x.translate(205, 250); x.scale(0.6 + dp * 0.4, 0.6 + dp * 0.4); x.globalAlpha = dp; overspray(x, -80, -100, 160, 200, C.gold, 0.35); tagText(x, '$', 0, 0, 220, C.gold, { font: FONT.sign, lw: 16 }); x.restore(); drip(x, 205, 315, t, 30.4, { len: 60, w: 10, col: C.gold }); }
        const lp = clamp((t - 30.35) / 0.12);
        if (lp > 0) { x.save(); x.translate(450, 405); const s = lerp(1.5, 1, ease('power4.in')(lp)); x.scale(s, s); arLabel(x, 'مليار دولار', 0, 0, 62, { col: C.gold, seed: 4 }); x.restore(); }
        x.restore();
      }
    },
  });
}

// ==================================================================== 5. CONCLUSION
function conclusionScene() {
  const wall = buildWall(9, { var: 0.6 });
  const accent = makeAccent();
  const G = P.towerGeom(800, G0, { w: 360, floors: 9, fh: 70, porch: 180 });
  const crack = P.crackPts(G.x, G.base - 40, G.base - 520, 21, 40);
  const lockFall = simulate({ t0: 31.95, x: 610, y: 690, vx: -90, vy: -320, r: 0, vr: -5, ground: BASE_Y + 22, e: 0.42, flat: Math.PI / 2 }, 34.5);
  cue(31.05, 'wind', 0.6, { dur: 3 }); cue(31.55, 'crackSmall', 0.7); cue(31.95, 'lockSnap', 1); cue(32.32, 'clank', 0.7);
  cue(32.45, 'sprayGentle', 0.5, { dur: 1.1 });
  const color = (t) => prog(t, 32.3, 33.8, 'power1.inOut');
  return sceneBase({
    id: 'concl', t0: 31.05, t1: 34.05, wall, focus: [540, 900], push: 0.035, ambient: 0.5,
    sat: (t) => lerp(0.2, 0.85, color(t)), rain: (t) => 0.3 * (1 - prog(t, 31.1, 32.4, 'none')),
    lampTint: '#ffd9a0',
    drawWall(x, t) {
      // gold sunrise + cyan sky sprayed back on (unfiltered accent so colour returns)
      accent.add(x, (c) => {
        const k = color(t); if (k <= 0) return;
        c.save(); c.globalAlpha = k;
        const g = c.createRadialGradient(G.x, G.base - 380, 40, G.x, G.base - 380, 560);
        g.addColorStop(0, hexA(C.gold, 0.75)); g.addColorStop(0.5, hexA(C.gold, 0.25)); g.addColorStop(1, hexA(C.gold, 0));
        c.fillStyle = g; c.fillRect(G.x - 600, G.base - 960, 1200, 1100);
        // sprayed sun rays (gold) with cyan rim strokes
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * (0.08 + i * 0.105), q = clamp(k * 1.6 - i * 0.07);
          if (q <= 0) continue;
          const r0 = 250, r1 = 250 + 330 * q;
          sprayLine(c, [[G.x + Math.cos(a) * r0, G.base - 380 + Math.sin(a) * r0], [G.x + Math.cos(a) * r1, G.base - 380 + Math.sin(a) * r1]], 16, i % 2 ? C.gold : C.cyan, { seed: 40 + i, haloA: 0.3, speck: 20 });
        }
        c.restore();
      });
      // ruined tower (stub)
      P.drawTower(x, G, t, { crushed: 4.4, tilt: -0.05, sign: 'none', portico: 'BANK', broken: (id) => id % 2 === 0, lights: 0.2, body: '#3a3946', body2: '#2a2934' });
      P.drawCrack(x, crack, 1, 9, '#5a1c22');
      // GUARANTEE tag with the padlock
      x.save(); x.translate(330, 560); x.rotate(-0.06);
      overspray(x, -260, -90, 520, 180, C.mag, 0.18);
      tagText(x, 'GUARANTEE', 0, 0, 104, '#e8e4f0', { font: FONT.comic, lw: 18, shadow: C.mag, inner: '#9a8fb0' });
      x.restore();
    },
    drawMain(x, t) {
      // padlock: cracks, snaps open, falls and bounces
      if (t < 31.95) {
        P.padlock(x, 610, 690, Math.sin(t * 3) * 0.05, 0, prog(t, 31.55, 31.8, 'power2.out'), 0.85);
      } else {
        const [lx, ly, lr] = sample(lockFall, t);
        P.padlock(x, lx, ly, lr, prog(t, 31.95, 32.05, 'back.out(3)'), 1, 0.85);
      }
      // family + analyst looking at the cracked tower
      const look = { eyes: 'open', brows: t > 32.6 ? 'flat' : 'worry', mouth: t > 32.8 ? 'flat' : 'frown', look: [0.9, -0.3] };
      drawHuman(x, SPEC.analyst, { x: 150, y: G0, f: 1, scale: 0.86, expr: { ...look, eyes: 'half' }, headRot: -0.06, armF: [0.1, 0.2], armB: [0.1, -0.1], glint: inv(33.2, 33.6, t) }, t);
      drawHuman(x, SPEC.mom, { x: 470, y: G0, f: 1, scale: 0.86, expr: look, headRot: -0.1, pony: Math.sin(t * 2.5) * 0.12 + 0.2, armF: [0.2, 0.1], armB: [-0.3, 0.3] }, t);
      drawHuman(x, SPEC.kid, { x: 370, y: G0, f: 1, scale: 0.9, expr: { ...look, mouth: t > 33 ? 'smile' : 'flat' }, headRot: -0.25, tuft: Math.sin(t * 3) * 0.1, armF: [0.4, 0.3], armB: [-0.4, 0.2] }, t);
      drawHuman(x, SPEC.dad, { x: 290, y: G0, f: 1, scale: 0.86, expr: look, headRot: -0.08, armF: [0.15, 0.2], armB: [-0.35, 0.2] }, t);
      // wind-blown papers
      for (let i = 0; i < 5; i++) {
        const a = ((t - 31 + i * 0.6) % 3) / 3, px = lerp(-80, 1160, a), py = 1100 + Math.sin(a * 9 + i) * 80 + i * 40;
        withT(x, px, py, a * 9 + i, 1, Math.cos(a * 12) * 0.5 + 0.5, () => { const p = new Path2D(); p.rect(-20, -26, 40, 52); paint(x, p, '#d9d5ca', { lw: 3, shade: false }); });
      }
    },
    drawFg(x, t) { drawDebris(x, t, 12, 2); },
    drawAccent(x, t) { accent.flush(x); },
  });
}

// ==================================================================== 6. OUTRO
function outroScene(logo) {
  const wall = buildWall(10);
  const LX = 540, LY = 700, LS = 540;
  cue(34.3, 'sprayFast', 0.9, { dur: 0.95 }); cue(35.02, 'spray', 0.6, { dur: 0.45 });
  cue(35.62, 'stencil', 1); cue(35.9, 'stencil', 0.8);
  cue(36.0, 'whoosh', 0.3); cue(36.72, 'ting', 0.9); cue(37.35, 'ting', 0.5);
  const ring = []; for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + i / 64 * TAU; ring.push([LX + Math.cos(a) * LS * 0.52, LY + Math.sin(a) * LS * 0.52]); }
  const planePath = (u) => { const a = u * TAU * 0.9; return [lerp(1150, 900, u) - Math.sin(a) * 140 * (1 - u), lerp(1560, 1395, u) + Math.cos(a) * 80 * (1 - u) - 60 * Math.sin(u * Math.PI)]; };
  return sceneBase({
    id: 'outro', t0: 34.05, t1: 38.1, wall, focus: [540, 900], push: 0.035, ambient: 0.6,
    sat: () => 1,
    drawWall(x, t) {
      // freshly buffed clean patch
      const p = roughRect(70, 200, 940, 1160, 14, 77, 14);
      x.fillStyle = '#121216'; x.fill(p);
      x.save(); x.clip(p); x.fillStyle = 'rgba(255,255,255,0.025)'; for (let i = 0; i < 14; i++) x.fillRect(70 + i * 70, 200, 30, 1160); x.restore();
      drips(x, t, { x0: 100, x1: 980, y: 1356, t0: 33.6, n: 9, seed: 31, col: '#121216', w: 12, len: 50 });
    },
    drawAccent(x, t) {
      // logo: marker ring drawn on, then the emblem is sprayed in
      const rp = prog(t, 34.3, 34.75, 'power2.inOut');
      const lp = prog(t, 34.45, 35.25, 'none');
      if (lp > 0) {
        overspray(x, LX - LS * 0.62, LY - LS * 0.62, LS * 1.24, LS * 1.24, C.gold, 0.32 * clamp(lp * 1.5));
        reveal(x, lp, [LX - LS / 2, LY - LS / 2, LS, LS], (c) => c.drawImage(logo, LX - LS / 2, LY - LS / 2, LS, LS), { rows: 5, brush: 170, mistCol: C.gold, mistR: 60 });
      }
      if (rp > 0) {
        const q = polyPart(ring, rp);
        x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
        x.strokeStyle = C.ink; x.lineWidth = 26; x.beginPath(); q.forEach((v, i) => i ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1])); x.stroke();
        x.strokeStyle = C.chalk; x.lineWidth = 7; x.stroke();
        x.restore();
        if (rp < 1) mist(x, q[q.length - 1][0], q[q.length - 1][1], C.chalk, 40, 7, rp);
      }
      // gold drips from the bottom of the ring
      drips(x, t, { x0: LX - 150, x1: LX + 150, y: (xx) => LY + Math.sqrt(Math.max(0, (LS * 0.52) ** 2 - (xx - LX) ** 2)) - 4, t0: 35.15, n: 5, seed: 41, col: C.gold, w: 12, len: 70 });
      drip(x, LX + 60, LY + LS * 0.51, t, 36.95, { len: 120, w: 14, col: C.gold, speed: 0.7 });
      // MIRAN GOLD wordmark (English), graffiti treatment
      const wp = prog(t, 35.0, 35.42, 'power2.out');
      if (wp > 0) {
        x.save();
        x.beginPath(); x.rect(0, 1040 - 120, 140 + 840 * wp, 240); x.clip();
        x.font = `132px ${FONT.comic}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.save(); x.letterSpacing = '6px';
        x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = C.ink; x.strokeText('MIRAN GOLD', 540, 1045);
        const g = x.createLinearGradient(0, 985, 0, 1105); g.addColorStop(0, '#fff3c4'); g.addColorStop(0.35, C.gold); g.addColorStop(1, '#b97a10');
        x.fillStyle = C.mag; x.fillText('MIRAN GOLD', 547, 1053);
        x.fillStyle = g; x.fillText('MIRAN GOLD', 540, 1045);
        x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.7)'; x.strokeText('MIRAN GOLD', 538, 1042);
        x.restore();
        x.restore();
        if (wp < 1) mist(x, 140 + 840 * wp, 1045, C.gold, 50, 9, wp);
        drips(x, t, { x0: 230, x1: 850, y: 1100, t0: 35.3, n: 5, seed: 51, col: C.gold, w: 9, len: 46 });
      }
      // sparkle glints
      const s1 = inv(36.72, 37.1, t), s2 = inv(37.35, 37.7, t);
      if (s1 > 0 && s1 < 1) star(x, LX + 170, LY - 190, 60 * Math.sin(s1 * Math.PI), s1 * 2);
      if (s2 > 0 && s2 < 1) star(x, 820, 1000, 40 * Math.sin(s2 * Math.PI), s2 * 2, '#fffbe0');
      // paper plane doodle
      const pu = prog(t, 35.95, 36.6, 'power2.out');
      if (pu > 0) { const [px, py] = planePath(pu); const [qx, qy] = planePath(Math.min(1, pu + 0.02)); P.paperPlane(x, px, py, Math.atan2(qy - py, qx - px) + 0.3, 0.7, C.cyan); }
    },
  });
}

// ==================================================================== build
export function buildScenes({ logo }) {
  const scenes = [hookScene(), loanScene(), packScene(), cardsScene(), analystScene(), giantScene(), lehmanScene(), bailoutScene(), conclusionScene(), outroScene(logo)];
  const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
  // narration cards (in-scene, so transitions paint over them), max 2 lines each
  const Y = 1575;
  const cards = [
    { scene: 'hook', t0: 1.5, t1: 4.3, y: 268, lines: ['بنك عمره 158 سنة...', 'ينهار في يوم واحد.'], at: [1.58, 1.98], size: 70, wipeDur: 0.38, accent: C.mag, hl: { '158': C.yel, 'ينهار': C.cyan }, seed: 3 },
    { scene: 'hook', t0: 2.5, t1: 4.3, y: 1575, lines: ['كيف حدث ذلك؟'], at: [2.5], mode: ['stencil'], size: 92, accent: C.blood, hl: { 'كيف': C.yel, 'حدث': C.yel, 'ذلك؟': C.yel }, seed: 4 },
    { scene: 'loan', t0: 4.3, t1: 7.3, y: Y, lines: ['بدأت القصة بقروض عقارية', 'مُنحت لمن لا يستطيع سدادها.'], accent: C.cyan, hl: { 'لا': C.yel, 'يستطيع': C.yel, 'سدادها': C.yel }, seed: 5 },
    { scene: 'pack', t0: 7.3, t1: 10.3, y: Y, lines: ['ثم بيعت هذه الديون للمستثمرين', 'حول العالم على أنها آمنة.'], accent: C.mag, hl: { 'آمنة': C.green }, seed: 7 },
    { scene: 'cards', t0: 10.3, t1: 14.3, y: Y, lines: ['وحين توقف الناس عن السداد،', 'انهار البيت من ورق.'], at: [10.42, 11.8], mode: ['wipe', 'stencil'], scale: [1, 1.15], accent: C.org, hl: { 'انهار': C.blood }, seed: 9 },
    { scene: 'analyst', t0: 14.35, t1: 18.1, tOut: 17.9, y: Y, lines: ['لكن قلّة رأت الخطر مبكرًا،', 'مثل المستثمر مايكل بيري.'], accent: '#5a5a66', hl: { 'مايكل': C.yel, 'بيري': C.yel }, seed: 11 },
    { scene: 'analyst', t0: 18.0, t1: 22.3, y: Y, lines: ['راهنوا ضد السوق،', 'بينما سخر منهم الجميع.'], accent: C.blood, hl: { 'ضد': C.blood, 'السوق': C.blood }, seed: 13 },
    { scene: 'giant', t0: 22.6, t1: 25.0, tOut: 24.82, y: Y, lines: ['فقد ساد الاعتقاد أن البنوك الكبرى', 'أكبر من أن تسقط.'], accent: '#5a5a66', hl: { 'أكبر': C.yel, 'من': C.yel, 'أن': C.yel, 'تسقط': C.yel }, seed: 15 },
    { global: true, t0: 25.05, t1: 27.9, tOut: 27.72, y: Y, lines: ['حتى أعلن Lehman Brothers إفلاسه', 'يوم 15 سبتمبر 2008.'], accent: C.blood, hl: { 'Lehman Brothers': '#ff5a6e', 'إفلاسه': '#ff5a6e', '15': C.yel, 'سبتمبر': C.yel, '2008': C.yel }, seed: 17 },
    { scene: 'bailout', t0: 28.45, t1: 31.3, y: Y, lines: ['فأقرّ الكونغرس خطة إنقاذ', 'بقيمة 700 مليار دولار.'], accent: C.gold, hl: { '700': C.gold, 'مليار': C.gold, 'دولار': C.gold }, seed: 19 },
    { scene: 'concl', t0: 31.35, t1: 34.3, y: Y, lines: ['ومنذ ذلك اليوم، عرف العالم', 'أن لا شيء مضمون.'], accent: C.cyan, hl: { 'لا': C.gold, 'شيء': C.gold, 'مضمون': C.gold }, seed: 21 },
    { scene: 'outro', t0: 35.5, t1: 99, y: 1335, lines: ['انضم إلى مجتمعنا على تيليجرام،', 'الرابط في البايو'], at: [35.5, 35.78], mode: ['stencil', 'stencil'], accent: C.cyan, hl: { 'تيليجرام': C.cyan, 'البايو': C.gold }, seed: 23 },
  ];
  for (const c of cards) cardCues(c);
  for (const s of scenes) {
    const mine = cards.filter((c) => c.scene === s.id);
    const prev = s.drawUI;
    s.drawUI = (x, t) => { prev?.(x, t); for (const c of mine) drawCard(x, t, c); };
  }
  const globals = cards.filter((c) => c.global);
  const transitions = [
    { t0: 3.75, dur: 0.5, type: 'splash', col: C.mag, a: byId.hook, b: byId.loan },
    { t0: 6.75, dur: 0.5, type: 'roller', col: C.yel, a: byId.loan, b: byId.pack },
    { t0: 9.75, dur: 0.5, type: 'flip', a: byId.pack, b: byId.cards },
    { t0: 13.72, dur: 0.55, type: 'splash', col: '#3a3a40', a: byId.cards, b: byId.analyst },
    { t0: 21.75, dur: 0.5, type: 'roller', col: '#55555c', a: byId.analyst, b: byId.giant },
    { t0: 25.3, dur: 0.5, type: 'flip', a: byId.giant, b: byId.lehman },
    { t0: 27.8, dur: 0.5, type: 'splash', col: '#5b1d25', a: byId.lehman, b: byId.bailout },
    { t0: 30.8, dur: 0.5, type: 'roller', col: '#6d6d74', a: byId.bailout, b: byId.concl },
    { t0: 33.8, dur: 0.5, type: 'splash', col: C.gold, a: byId.concl, b: byId.outro },
  ];
  for (const tr of transitions) cue(tr.t0, 'tr_' + tr.type, 0.8, { dur: tr.dur });
  return { scenes, transitions, globals, cards };
}
