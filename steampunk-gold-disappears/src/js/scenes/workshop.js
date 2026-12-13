// 0:17-0:24 SCENE 3 — an inventor's workshop. A steam-powered inventor opens a phone under a
// brass magnifier: the golden connector pins fade away, the screens die, and the satellite
// contraption outside the window spins down.
'use strict';

const WorkshopScene = (() => {
  const B = TL.B;
  const MG = 140;
  const WIN = { x: 600, y: 110, w: 420, h: 470 };
  const LENS = { x: 700, y: 1060, r: 190 };
  const BOARD = { x: 500, y: 1214, w: 300, h: 70 }; // circuit board lying on the bench
  const PINS = 12;
  let wall, view, bench;
  let satDrive, fgGear;

  function bake(fn) {
    const c = makeCanvas(W + MG * 2, H + MG * 2);
    const g = c.getContext('2d');
    g.translate(MG, MG);
    fn(g);
    return c;
  }

  function init() {
    fgGear = blurredGearSprite(22, 24, dimMetal(METALS.bronze, 0.8), 12);
    satDrive = integrator((t) => 3.2 * (1 - EZ('power2.out')(inv(B.wsSatellite[0], B.wsSatellite[1], t))), 17, 24.5);
    // dawn view through the window
    view = bake((g) => {
      const s = g.createLinearGradient(0, WIN.y, 0, WIN.y + WIN.h);
      s.addColorStop(0, '#3d4d52'); s.addColorStop(0.55, '#c98a56'); s.addColorStop(1, '#f2c47e');
      g.fillStyle = s; g.fillRect(WIN.x - 40, WIN.y - 40, WIN.w + 80, WIN.h + 80);
      drawGlow(g, WIN.x + 330, WIN.y + 500, 260, [255, 230, 170], 0.7);
      const rnd = mulberry32(31);
      for (let i = 0; i < 12; i++) {
        const bx = WIN.x - 40 + i * 44, bh = 60 + rnd() * 140;
        g.fillStyle = '#4a3428';
        g.fillRect(bx, WIN.y + WIN.h - bh, 46, bh + 40);
        if (rnd() < 0.5) g.fillRect(bx + 10, WIN.y + WIN.h - bh - 30, 10, 30);
      }
      // the rooftop the satellite mast stands on
      g.fillStyle = '#2b1e16';
      g.beginPath(); g.moveTo(WIN.x - 40, WIN.y + WIN.h - 40); g.lineTo(WIN.x + 260, WIN.y + WIN.h - 110); g.lineTo(WIN.x + WIN.w + 40, WIN.y + WIN.h - 60); g.lineTo(WIN.x + WIN.w + 40, WIN.y + WIN.h + 40); g.lineTo(WIN.x - 40, WIN.y + WIN.h + 40); g.fill();
    });
    wall = bake((g) => {
      // wood planks
      for (let i = -4; i < 16; i++) {
        const x = i * 90;
        const pg = g.createLinearGradient(x, 0, x + 90, 0);
        const k = 0.8 + hash1(i) * 0.35;
        pg.addColorStop(0, rgba(shade([60, 38, 24], k))); pg.addColorStop(0.5, rgba(shade([84, 54, 34], k))); pg.addColorStop(1, rgba(shade([44, 28, 18], k)));
        g.fillStyle = pg; g.fillRect(x, -MG, 90, H + MG * 2);
        g.strokeStyle = 'rgba(20,10,4,0.35)'; g.lineWidth = 1;
        for (let k2 = 0; k2 < 10; k2++) { g.beginPath(); g.moveTo(x + 8 + k2 * 8, -MG); g.bezierCurveTo(x + 14 + k2 * 8, 500, x + 2 + k2 * 8, 1200, x + 9 + k2 * 8, H + MG); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 88, -MG, 3, H + MG * 2);
      }
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.6; g.drawImage(TEX.grime, -MG, -MG, W + MG * 2, H + MG * 2); g.restore();
      // window opening (the view is drawn separately, behind this layer's hole)
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
      g.restore();
      // window frame + mullions
      const fr = (x, y, w, h) => { g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.8), x, y, w, h); g.fillRect(x, y, w, h); };
      fr(WIN.x - 22, WIN.y - 22, WIN.w + 44, 22); fr(WIN.x - 22, WIN.y + WIN.h, WIN.w + 44, 30);
      fr(WIN.x - 22, WIN.y, 22, WIN.h); fr(WIN.x + WIN.w, WIN.y, 22, WIN.h);
      fr(WIN.x + WIN.w / 2 - 7, WIN.y, 14, WIN.h); fr(WIN.x, WIN.y + WIN.h * 0.42 - 7, WIN.w, 14);
      for (let i = 0; i < 9; i++) rivet(g, WIN.x - 11, WIN.y + 20 + i * 64, 4, METALS.brass);
      // blueprints pinned to the wall
      const print = (x, y, w, h, rot, seed) => {
        g.save(); g.translate(x, y); g.rotate(rot);
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(6, 8, w, h);
        g.fillStyle = '#d9c9a2'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(60,40,20,0.55)'; g.lineWidth = 1.5;
        const r = mulberry32(seed);
        for (let k = 0; k < 4; k++) { const cx = 30 + r() * (w - 60), cy = 30 + r() * (h - 60), rr = 14 + r() * 34; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, rr * 0.3, 0, TAU); g.stroke(); for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.lineTo(cx + Math.cos(a) * (rr + 6), cy + Math.sin(a) * (rr + 6)); g.stroke(); } }
        for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(14, 14 + k * (h - 28) / 5); g.lineTo(14 + r() * 40, 14 + k * (h - 28) / 5); g.stroke(); }
        rivet(g, w / 2, 10, 5, METALS.copper);
        g.restore();
      };
      print(60, 220, 230, 300, -0.05, 3);
      print(320, 300, 200, 250, 0.04, 8);
      // tool rack with wrenches & calipers silhouettes
      g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.7), 40, 600, 520, 18, 'v');
      g.fillRect(40, 600, 520, 18);
      for (let i = 0; i < 7; i++) {
        const tx = 70 + i * 70;
        g.save(); g.translate(tx, 622); g.rotate((hash1(i * 3) - 0.5) * 0.1);
        const M = i % 3 === 0 ? METALS.steel : METALS.brass;
        g.fillStyle = cylGrad(g, dimMetal(M, 0.8), -6, 0, 6, 0);
        g.fillRect(-6, 0, 12, 110 + (i % 3) * 30);
        g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
        g.fillStyle = '#1a110a'; g.beginPath(); g.arc(0, -4, 7, 0, TAU); g.fill();
        g.restore();
      }
      // shelf with jars
      g.fillStyle = '#2a1a10'; g.fillRect(30, 820, 300, 16);
      for (let i = 0; i < 5; i++) {
        const jx = 50 + i * 56, jh = 60 + (i % 2) * 25;
        const jg = g.createLinearGradient(jx, 0, jx + 40, 0);
        const lc = [[220, 150, 60], [120, 150, 130], [200, 110, 60], [230, 190, 120], [150, 90, 50]][i];
        jg.addColorStop(0, rgba(shade(lc, 0.5), 0.8)); jg.addColorStop(0.4, rgba(lc, 0.85)); jg.addColorStop(1, rgba(shade(lc, 0.35), 0.8));
        g.fillStyle = jg; g.fillRect(jx, 820 - jh, 40, jh);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(jx + 6, 820 - jh + 6, 5, jh - 12);
        g.fillStyle = rgba(METALS.brass.base); g.fillRect(jx - 2, 820 - jh - 8, 44, 10);
      }
      drawPipe(g, [[W + MG, 780], [1040, 780], [1040, 1200]], 16, dimMetal(METALS.copper, 0.6));
    });
    bench = bake((g) => {
      // bench top: thick oak with a brass edge trim
      const tg = g.createLinearGradient(0, 1235, 0, 1300);
      tg.addColorStop(0, '#6a4428'); tg.addColorStop(1, '#8a5c36');
      g.fillStyle = tg;
      g.beginPath(); g.moveTo(-MG, 1240); g.lineTo(W + MG, 1230); g.lineTo(W + MG, 1296); g.lineTo(-MG, 1306); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,20,8,0.35)'; g.lineWidth = 1.2;
      for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(-MG, 1244 + k * 6); g.bezierCurveTo(300, 1240 + k * 6, 700, 1236 + k * 6, W + MG, 1234 + k * 6); g.stroke(); }
      g.fillStyle = litGrad(g, METALS.brass, 0, 1296, W, 28, 'v');
      g.beginPath(); g.moveTo(-MG, 1306); g.lineTo(W + MG, 1296); g.lineTo(W + MG, 1324); g.lineTo(-MG, 1334); g.closePath(); g.fill();
      for (let x = 0; x < W; x += 60) rivet(g, x + 20, 1318 - x * 0.009, 4, METALS.brass);
      // bench front: drawers
      const fgd = g.createLinearGradient(0, 1330, 0, H + MG);
      fgd.addColorStop(0, '#3a2414'); fgd.addColorStop(1, '#120a05');
      g.fillStyle = fgd; g.fillRect(-MG, 1330, W + MG * 2, H);
      for (let i = 0; i < 4; i++) {
        const dx = 30 + i * 260;
        for (const dy of [1600, 1770]) {
          g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3; g.strokeRect(dx, dy, 230, 150);
          g.fillStyle = litGrad(g, METALS.brass, dx + 85, dy + 62, 60, 22); g.fillRect(dx + 85, dy + 64, 60, 18);
        }
      }
      // scattered parts on the bench
      for (let i = 0; i < 9; i++) {
        const px = 40 + i * 50 + hash1(i) * 20;
        if (px > 40 && px < 220) continue;
        rivet(g, px, 1262 + hash1(i * 2) * 24, 4 + hash1(i * 3) * 4, i % 2 ? METALS.brass : METALS.steel);
      }
    });
  }

  // ---- devices ---------------------------------------------------------------------------
  const pinFade = (i, t) => seg(t, B.wsPins[0] + (i / PINS) * (B.wsPins[1] - B.wsPins[0] - 0.35), B.wsPins[0] + (i / PINS) * (B.wsPins[1] - B.wsPins[0] - 0.35) + 0.35, 'power2.in');

  function drawBoard(ctx, x, y, w, h, t, detail) {
    // PCB
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 4, y + 6, w, h);
    const pg = ctx.createLinearGradient(x, y, x, y + h);
    pg.addColorStop(0, '#24504a'); pg.addColorStop(1, '#14302c');
    ctx.fillStyle = pg;
    ctx.fillRect(x, y, w, h);
    // gold traces & pads
    const goldA = 1 - seg(t, B.wsPins[0], B.wsPins[1], 'power1.in');
    const traceCol = mixc([80, 110, 104], [232, 184, 74], goldA);
    ctx.strokeStyle = rgba(traceCol, 0.85);
    ctx.lineWidth = Math.max(0.8, w * 0.004);
    for (let k = 0; k < 9; k++) {
      const yy = y + h * (0.15 + k * 0.08);
      ctx.beginPath(); ctx.moveTo(x + w * 0.12, yy); ctx.lineTo(x + w * (0.3 + hash1(k) * 0.2), yy); ctx.lineTo(x + w * (0.36 + hash1(k) * 0.2), yy + h * 0.06); ctx.lineTo(x + w * 0.78, yy + h * 0.06); ctx.stroke();
    }
    // chips
    ctx.fillStyle = '#0d0f10';
    ctx.fillRect(x + w * 0.42, y + h * 0.12, w * 0.24, h * 0.42);
    ctx.fillRect(x + w * 0.14, y + h * 0.58, w * 0.18, h * 0.26);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + w * 0.42, y + h * 0.12, w * 0.24, h * 0.05);
    if (detail) {
      ctx.fillStyle = rgba(traceCol);
      for (let k = 0; k < 10; k++) { ctx.fillRect(x + w * 0.42 + k * w * 0.024, y + h * 0.08, w * 0.01, h * 0.04); ctx.fillRect(x + w * 0.42 + k * w * 0.024, y + h * 0.54, w * 0.01, h * 0.04); }
      for (let k = 0; k < 16; k++) { ctx.fillStyle = k % 3 ? '#6a4a2a' : '#c8c0b0'; ctx.fillRect(x + w * (0.7 + (k % 4) * 0.05), y + h * (0.2 + Math.floor(k / 4) * 0.15), w * 0.03, h * 0.06); }
    }
    // the gold connector pins along the right edge
    const px = x + w * 0.86, pw = w * 0.1;
    for (let i = 0; i < PINS; i++) {
      const py = y + h * 0.06 + i * (h * 0.88 / PINS);
      const ph = h * 0.88 / PINS * 0.6;
      const f = pinFade(i, t);
      // bare pad left behind
      ctx.fillStyle = '#2f3a38';
      ctx.fillRect(px, py, pw, ph);
      if (f < 1) {
        ctx.globalAlpha = 1 - f;
        const gg = ctx.createLinearGradient(0, py, 0, py + ph);
        gg.addColorStop(0, '#FFF0B8'); gg.addColorStop(0.5, '#E8B84A'); gg.addColorStop(1, '#9A6A1E');
        ctx.fillStyle = gg;
        ctx.fillRect(px, py, pw, ph);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawCRT(ctx, t) {
    const x = 700, y = 610, w = 320, h = 300;
    // bracket shelf
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(670, y + h, 380, 18);
    ctx.fillStyle = rgba(METALS.brass.dk);
    for (const bx of [700, 990]) { ctx.beginPath(); ctx.moveTo(bx, y + h + 18); ctx.lineTo(bx + 24, y + h + 18); ctx.lineTo(bx, y + h + 90); ctx.closePath(); ctx.fill(); }
    // casing
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); roundRect(ctx, x + 14, y + 20, w, h, 40); ctx.fill();
    ctx.fillStyle = litGrad(ctx, METALS.brass, x, y, w, h);
    ctx.beginPath(); roundRect(ctx, x, y, w, h, 40); ctx.fill();
    ctx.strokeStyle = rgba(METALS.brass.edge); ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 8; i++) { rivet(ctx, x + 20 + i * 41, y + 16, 4, METALS.brass); rivet(ctx, x + 20 + i * 41, y + h - 16, 4, METALS.brass); }
    // knobs
    for (let i = 0; i < 2; i++) drawValveWheel(ctx, x + w - 46, y + h - 120 + i * 60, 18, i * 0.7, METALS.copper, 4);
    // screen (bulged glass)
    const sx = x + 34, sy = y + 40, sw = w - 120, sh = h - 80;
    ctx.fillStyle = '#060605';
    ctx.beginPath(); roundRect(ctx, sx, sy, sw, sh, 30); ctx.fill();
    const off = B.wsScreensOff;
    const u = t - off;
    ctx.save();
    ctx.beginPath(); roundRect(ctx, sx, sy, sw, sh, 30); ctx.clip();
    const cx = sx + sw / 2, cy = sy + sh / 2;
    if (u < 0) {
      // amber phosphor price chart, flickering more as the buzz starts
      const fl = t > B.wsBuzz[0] ? 0.75 + 0.25 * (noise1(t * 40, 2) > -0.2 ? 1 : 0.3) : 0.95 + 0.05 * noise1(t * 20, 1);
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, sw * 0.7);
      bg.addColorStop(0, `rgba(90,52,10,${fl})`); bg.addColorStop(1, `rgba(30,16,4,${fl})`);
      ctx.fillStyle = bg; ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = `rgba(255,190,90,${0.18 * fl})`; ctx.lineWidth = 1;
      for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(sx, sy + k * sh / 6); ctx.lineTo(sx + sw, sy + k * sh / 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx + k * sw / 6, sy); ctx.lineTo(sx + k * sw / 6, sy + sh); ctx.stroke(); }
      ctx.strokeStyle = `rgba(255,214,120,${fl})`; ctx.lineWidth = 3;
      ctx.beginPath();
      const scroll = t * 18;
      for (let k = 0; k <= 40; k++) {
        const px = sx + 10 + k * (sw - 20) / 40;
        const v = 0.25 + k / 40 * 0.5 + noise1((k + scroll) * 0.35, 4) * 0.1;
        const py = sy + sh * (1 - v);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      drawGlow(ctx, cx, cy, sw * 0.6, [255, 170, 60], 0.25 * fl);
      // scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let yy = sy; yy < sy + sh; yy += 4) ctx.fillRect(sx, yy + ((t * 60) % 4), sw, 1.5);
    } else {
      // CRT power-off: collapse to a line, then to a dot, then fade
      const k1 = clamp(u / 0.12), k2 = clamp((u - 0.12) / 0.16), k3 = clamp((u - 0.28) / 0.5);
      const lw = sw * (1 - EZ('power2.in')(k2) * 0.98), lh = Math.max(3, sh * (1 - EZ('power3.in')(k1)));
      const a = 1 - k3;
      if (a > 0) {
        ctx.fillStyle = `rgba(255,236,190,${a})`;
        ctx.fillRect(cx - lw / 2, cy - lh / 2, lw, lh);
        drawGlow(ctx, cx, cy, 80 * (1 - k3 * 0.5), [255, 210, 150], a * 0.8);
      }
    }
    ctx.restore();
    // glass glare
    const gl = ctx.createLinearGradient(sx, sy, sx + sw * 0.6, sy + sh * 0.6);
    gl.addColorStop(0, 'rgba(255,250,235,0.22)'); gl.addColorStop(0.5, 'rgba(255,250,235,0.03)'); gl.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); roundRect(ctx, sx, sy, sw, sh, 30); ctx.fill();
  }

  function drawPhoneScreen(ctx, t) {
    // the phone's screen module, detached and propped in a brass clamp, still wired to the board
    const x = 70, y = 990, w = 130, h = 250;
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); roundRect(ctx, -w / 2 + 10, -h + 10, w, h, 16); ctx.fill();
    ctx.fillStyle = '#101214';
    ctx.beginPath(); roundRect(ctx, -w / 2, -h, w, h, 16); ctx.fill();
    ctx.strokeStyle = '#3a3e40'; ctx.lineWidth = 2; ctx.stroke();
    const u = t - (B.wsScreensOff + 0.1);
    const on = u < 0 ? (t > B.wsBuzz[0] + 0.6 && noise1(t * 35, 9) < -0.55 ? 0.35 : 1) : Math.max(0, 1 - u / 0.15);
    if (on > 0) {
      const sx = -w / 2 + 8, sy = -h + 14, sw = w - 16, sh = h - 28;
      const bg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      bg.addColorStop(0, `rgba(36,28,16,${on})`); bg.addColorStop(1, `rgba(16,12,8,${on})`);
      ctx.fillStyle = bg; ctx.fillRect(sx, sy, sw, sh);
      // candlestick UI
      for (let k = 0; k < 8; k++) {
        const bx = sx + 10 + k * 12, up = k % 3 !== 1;
        const top = sy + sh * (0.62 - k * 0.05 + (up ? 0 : 0.04)), bh = 14 + hash1(k) * 18;
        ctx.fillStyle = up ? `rgba(232,184,74,${on})` : `rgba(184,100,58,${on})`;
        ctx.fillRect(bx, top, 7, bh);
        ctx.fillRect(bx + 3, top - 6, 1.5, bh + 12);
      }
      ctx.fillStyle = `rgba(233,216,180,${0.5 * on})`;
      for (let k = 0; k < 3; k++) ctx.fillRect(sx + 10, sy + 12 + k * 10, 40 + k * 14, 4);
      ctx.fillStyle = `rgba(232,184,74,${0.8 * on})`;
      ctx.beginPath(); roundRect(ctx, sx + 10, sy + sh - 34, sw - 20, 22, 11); ctx.fill();
      drawGlow(ctx, 0, -h / 2, 150, [255, 190, 110], 0.3 * on);
    }
    ctx.restore();
    // clamp
    ctx.fillStyle = litGrad(ctx, METALS.brass, x - 10, y + h - 30, w + 30, 40);
    ctx.fillRect(x - 6, y + h - 26, w + 26, 30);
    // ribbon cable to the board
    ctx.strokeStyle = '#b8763a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x + w - 10, y + h - 10); ctx.bezierCurveTo(x + w + 20, y + h + 10, BOARD.x - 30, BOARD.y + 50, BOARD.x + 6, BOARD.y + 30); ctx.stroke();
  }

  function drawSatellite(ctx, t) {
    const mx = WIN.x + 270, my = WIN.y + WIN.h - 110;
    // mast
    ctx.fillStyle = cylGrad(ctx, METALS.brass, mx - 6, 0, mx + 6, 0);
    ctx.fillRect(mx - 5, my - 250, 10, 250);
    ctx.strokeStyle = rgba(METALS.brass.dk); ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(mx - 5, my - k * 40); ctx.lineTo(mx + 5, my - k * 40 - 20); ctx.stroke(); }
    const cx = mx, cy = my - 290;
    const a = satDrive(t) + shudder(t, B.wsSatellite[1], 0.05, 4, 5);
    // vanes rotating about the vertical axis (back ones first)
    const vanes = [0, 1, 2, 3].map((k) => ({ k, ph: a + k * Math.PI / 2 }));
    vanes.sort((p, q) => Math.sin(p.ph) - Math.sin(q.ph));
    const body = () => {
      const bg = ctx.createRadialGradient(cx - 12, cy - 14, 4, cx, cy, 40);
      bg.addColorStop(0, rgba(METALS.gold.hi)); bg.addColorStop(0.5, rgba(METALS.brass.base)); bg.addColorStop(1, rgba(METALS.brass.edge));
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(cx, cy, 38, 0, TAU); ctx.fill();
      // rotating seam lines on the sphere
      ctx.strokeStyle = rgba(METALS.brass.edge, 0.7); ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const ph = a + k * TAU / 3; const ex = Math.sin(ph) * 38; if (Math.cos(ph) > 0) { ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(ex) + 0.5, 38, 0, 0, TAU); ctx.stroke(); } }
      // dish on top + blinking beacon
      ctx.fillStyle = litGrad(ctx, METALS.copper, cx - 30, cy - 80, 60, 30);
      ctx.beginPath(); ctx.ellipse(cx, cy - 58, 30, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(METALS.brass.dk); ctx.fillRect(cx - 2, cy - 58, 4, 22);
      const blinkOn = t < B.wsSatellite[0] + 0.5 && Math.sin(t * 6) > 0.6;
      ctx.fillStyle = blinkOn ? '#ffcf70' : '#4a4038';
      ctx.beginPath(); ctx.arc(cx, cy - 78, 6, 0, TAU); ctx.fill();
      if (blinkOn) drawGlow(ctx, cx, cy - 78, 50, [255, 200, 110], 0.7);
    };
    let drewBody = false;
    for (const v of vanes) {
      if (!drewBody && Math.sin(v.ph) > 0) { body(); drewBody = true; }
      const ext = Math.cos(v.ph) * 120;
      const depth = Math.sin(v.ph);
      const x0 = cx, x1 = cx + ext;
      const shadeK = 0.55 + 0.45 * (1 - Math.abs(Math.cos(v.ph))) * 0.5 + 0.25 * depth;
      ctx.fillStyle = rgba(shade(METALS.copper.base, clamp(shadeK, 0.35, 1.2)));
      ctx.fillRect(Math.min(x0, x1), cy - 22, Math.abs(ext), 44);
      // gold cells on the panel face
      ctx.fillStyle = rgba(shade(METALS.gold.base, clamp(shadeK + 0.1, 0.35, 1.25)), 0.85);
      for (let c = 0; c < 4; c++) { const f0 = 0.2 + c * 0.2; ctx.fillRect(Math.min(cx + ext * f0, cx + ext * (f0 + 0.15)), cy - 17, Math.abs(ext * 0.15), 34); }
    }
    if (!drewBody) body();
  }

  /** Two-link IK in the automaton's arm convention (angles from straight down). */
  function ik(sx, sy, tx, ty, L1 = 120, L2 = 110, s = 1) {
    const dx = (tx - sx) / s, dy = (ty - sy) / s;
    const d = clamp(Math.hypot(dx, dy), 20, L1 + L2 - 1);
    const base = Math.atan2(dx, dy);
    const al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const a1 = base + al;
    const ex = Math.sin(a1) * L1, ey = Math.cos(a1) * L1;
    const a2 = Math.atan2(dx - ex, dy - ey) - a1;
    return [a1, a2];
  }

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.05, seg(t, 17, 24, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(-12, 10, seg(t, 17, 24, 'sine.inOut')), lerp(6, -10, seg(t, 17, 24, 'sine.inOut')), shake);
    const cold = seg(t, B.wsScreensOff, B.wsScreensOff + 1.8, 'power2.inOut');

    layer(ctx, cam, 0.25, () => {
      ctx.drawImage(view, -MG, -MG);
      drawSatellite(ctx, t);
    });
    layer(ctx, cam, 0.45, () => {
      ctx.drawImage(wall, -MG, -MG);
      // window light falling into the room
      godRays(ctx, WIN.x + 200, WIN.y + 200, 2.2, 1300, 160, [255, 196, 130], 0.12, 4, 9, t);
      // hanging work lamp (gas), always on
      const lx = 250, ly = 120;
      ctx.strokeStyle = '#1a120a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, -MG); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.fillStyle = litGrad(ctx, METALS.brass, lx - 70, ly, 140, 60);
      ctx.beginPath(); ctx.moveTo(lx - 20, ly); ctx.lineTo(lx + 20, ly); ctx.lineTo(lx + 75, ly + 60); ctx.lineTo(lx - 75, ly + 60); ctx.closePath(); ctx.fill();
      const fl = 0.9 + 0.1 * noise1(t * 7, 5);
      drawGlow(ctx, lx, ly + 66, 480, [255, 170, 70], 0.55 * fl);
      drawGlow(ctx, lx, ly + 60, 60, [255, 236, 190], 0.9 * fl);
    });

    layer(ctx, cam, 1.0, () => {
      // the inventor, behind the bench
      const work = t < B.wsScreensOff + 0.6;
      const look = seg(t, B.wsSatellite[0] + 0.1, B.wsSatellite[0] + 0.7, 'power3.inOut');
      const dip = Math.sin(clamp((t - B.wsSatellite[0]) / 0.35) * Math.PI) * 0.06; // anticipation
      const head = lerp(0.22, -0.28, look) + dip + (work ? Math.sin(t * 1.3) * 0.02 : 0);
      const target = [BOARD.x + BOARD.w * 0.88 - 6 + Math.sin(t * 2.2) * 6 * (work ? 1 : 0), BOARD.y + 14 + Math.sin(t * 3.1) * 4 * (work ? 1 : 0) - look * 40];
      const ax = 330, ay = 1420, s = 1.22;
      const hand = [target[0] - 70, target[1] - 70];
      const aL = ik(ax + 92 * s, ay - 250 * s, hand[0], hand[1] - 54 * s, 120, 110, s);
      const inv0 = drawAutomaton(ctx, ax, ay, {
        s, M: metal('brass', 'dull', cold * 0.5), eye: 1, eyeCol: [255, 200, 110], hat: 'goggles', eyeX: 22,
        armL: aL, armR: [0.45 + Math.sin(t * 0.8) * 0.03, 0.9], head, gauge: 0.55,
      });
      // tweezers from the hand
      ctx.strokeStyle = rgba(METALS.steel.lt); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(inv0.handL[0], inv0.handL[1] + 40); ctx.lineTo(target[0], target[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(inv0.handL[0] + 6, inv0.handL[1] + 40); ctx.lineTo(target[0] + 3, target[1] + 2); ctx.stroke();
      // the inventor runs on steam: a stovepipe on its back keeps puffing
      steam(ctx, t, { x: inv0.back[0] - 30, y: inv0.back[1] - 140, dir: -1.75, speed: 70, spread: 0.35, rate: 6, life: 2.4, r0: 10, r1: 90, t0: 16.5, seed: 12, alpha: 0.35, buoy: 26, wind: 10 });
      ctx.fillStyle = cylGrad(ctx, METALS.copper, inv0.back[0] - 44, 0, inv0.back[0] - 16, 0);
      ctx.fillRect(inv0.back[0] - 44, inv0.back[1] - 140, 28, 120);

      ctx.drawImage(bench, -MG, -MG);
      drawCRT(ctx, t);
      drawPhoneScreen(ctx, t);
      drawBoard(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, t, false);
      // the magnifier: articulated brass arm from the bench, lens over the connector
      const ar = [[1010, 1262], [960, 1120], [LENS.x + LENS.r * 0.72, LENS.y + LENS.r * 0.62]];
      drawPipe(ctx, ar, 11, METALS.brass);
      ctx.save();
      ctx.beginPath(); ctx.arc(LENS.x, LENS.y, LENS.r, 0, TAU); ctx.clip();
      // magnified view (2.6x) of the connector edge
      const Z = 2.6, fx = BOARD.x + BOARD.w * 0.8, fy = BOARD.y + BOARD.h * 0.5;
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(LENS.x - LENS.r, LENS.y - LENS.r, LENS.r * 2, LENS.r * 2);
      ctx.translate(LENS.x, LENS.y); ctx.scale(Z, Z); ctx.translate(-fx, -fy);
      drawBoard(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, t, true);
      ctx.restore();
      // tiny glitter where a pin vanishes (in the lens)
      ctx.save();
      ctx.beginPath(); ctx.arc(LENS.x, LENS.y, LENS.r, 0, TAU); ctx.clip();
      for (let i = 0; i < PINS; i++) {
        const t0 = B.wsPins[0] + (i / PINS) * (B.wsPins[1] - B.wsPins[0] - 0.35);
        const py = LENS.y + ((BOARD.y + BOARD.h * 0.06 + i * (BOARD.h * 0.88 / PINS) + BOARD.h * 0.88 / PINS * 0.3) - fy) * Z;
        const pxl = LENS.x + ((BOARD.x + BOARD.w * 0.91) - fx) * Z;
        for (let k = 0; k < 6; k++) {
          const age = t - t0 - hash1(i * 7 + k) * 0.3;
          if (age < 0 || age > 0.7) continue;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (1 - age / 0.7);
          ctx.fillStyle = '#FFE39A';
          ctx.beginPath(); ctx.arc(pxl + (hash1(k + i) - 0.5) * 40, py - age * 60 - k * 4, 2.2, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
      // lens: refraction rim, glare and the brass bezel
      ctx.save();
      const rg = ctx.createRadialGradient(LENS.x, LENS.y, LENS.r * 0.75, LENS.x, LENS.y, LENS.r);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(LENS.x, LENS.y, LENS.r, 0, TAU); ctx.fill();
      const gl = ctx.createLinearGradient(LENS.x - LENS.r, LENS.y - LENS.r, LENS.x, LENS.y);
      gl.addColorStop(0, 'rgba(255,250,235,0.35)'); gl.addColorStop(1, 'rgba(255,250,235,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(LENS.x - LENS.r * 0.35, LENS.y - LENS.r * 0.4, LENS.r * 0.42, LENS.r * 0.22, -0.7, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = litGrad(ctx, METALS.brass, LENS.x - LENS.r, LENS.y - LENS.r, LENS.r * 2, LENS.r * 2);
      ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(LENS.x, LENS.y, LENS.r + 8, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(METALS.brass.edge); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(LENS.x, LENS.y, LENS.r + 17, 0, TAU); ctx.stroke();
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; ctx.strokeStyle = rgba(METALS.brass.edge, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(LENS.x + Math.cos(a) * (LENS.r + 10), LENS.y + Math.sin(a) * (LENS.r + 10)); ctx.lineTo(LENS.x + Math.cos(a) * (LENS.r + 16), LENS.y + Math.sin(a) * (LENS.r + 16)); ctx.stroke(); }
      // electric arcs while the buzz runs
      if (t > B.wsBuzz[0] && t < B.wsBuzz[1]) {
        const k = Math.floor(t * 30);
        if (hash1(k) > 0.45) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(170,230,255,0.9)'; ctx.lineWidth = 2;
          ctx.beginPath();
          let ex = BOARD.x + BOARD.w * 0.5, ey = BOARD.y + 10;
          ctx.moveTo(ex, ey);
          for (let q = 0; q < 6; q++) { ex += (hash1(k * 3 + q) - 0.5) * 50; ey -= 12 + hash1(k + q) * 14; ctx.lineTo(ex, ey); }
          ctx.stroke();
          drawGlow(ctx, ex, ey, 40, [170, 220, 255], 0.5);
          ctx.restore();
        }
      }
      sparks(ctx, t, B.wsScreensOff, BOARD.x + BOARD.w * 0.5, BOARD.y + 8, 18, 41, { speed: 320, life: 0.6 });
      // the CRT's own glow on the bench and the inventor
      const crtOn = t < B.wsScreensOff ? 1 : 0;
      drawGlow(ctx, 820, 760, 380, [255, 170, 60], 0.2 * crtOn);
    });
    layer(ctx, cam, 1.3, () => {
      dust(ctx, t, { x: 0, y: 0, w: W, h: 1300 }, 55, 31, mixc([255, 210, 150], [180, 200, 200], cold), 2.0, 0.5);
    });
    layer(ctx, cam, 1.6, () => {
      // out-of-focus cog of a foreground machine (it runs on steam, so it keeps turning)
      ctx.save();
      ctx.translate(-40, 1930);
      ctx.rotate(-t * 0.35);
      ctx.drawImage(fgGear, -fgGear.width / 2, -fgGear.height / 2);
      ctx.restore();
    });
    lightPool(ctx, 560, 1000, 300, 1500, [62, 46, 34], 0.85);
    applyGrade(ctx, cold * 0.78, (1 - cold) * 0.5, null);
  }

  return { init, draw };
})();
