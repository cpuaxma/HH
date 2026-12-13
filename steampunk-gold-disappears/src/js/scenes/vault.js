// 0:10-0:17 SCENE 2 — a grand brass bank vault. Locking bolts retract one by one, the round
// door swings open on shelves of gold bars, and the bars dissolve into rising golden dust.
// The clerk automatons freeze in a shower of sparks.
'use strict';

const VaultScene = (() => {
  const B = TL.B;
  const MG = 140;
  const C = { x: 540, y: 840 }, DR = 380; // door centre and radius
  const HINGE = C.x + DR + 34;
  let bg, interior, bars = [];

  function bake(fn) {
    const c = makeCanvas(W + MG * 2, H + MG * 2);
    const g = c.getContext('2d');
    g.translate(MG, MG);
    fn(g);
    return c;
  }

  function init() {
    bg = bake((g) => {
      g.fillStyle = '#0f0a06';
      g.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
      drawPlateWall(g, -MG, -MG, W + MG * 2, H + MG * 2, { M: dimMetal(METALS.brass, 0.42), cols: 5, rows: 9, seed: 12, rivetGap: 48, drips: 26 });
      // fluted pillars
      for (const px of [-20, W - 110]) {
        const pg = g.createLinearGradient(px, 0, px + 130, 0);
        pg.addColorStop(0, '#1a1209'); pg.addColorStop(0.35, '#7a5a2c'); pg.addColorStop(0.5, '#c89a50'); pg.addColorStop(0.7, '#5a401e'); pg.addColorStop(1, '#120c06');
        g.fillStyle = pg;
        g.fillRect(px, -MG, 130, H + MG * 2);
        g.strokeStyle = 'rgba(10,6,2,0.5)'; g.lineWidth = 3;
        for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(px + k * 22, -MG); g.lineTo(px + k * 22, H + MG); g.stroke(); }
        for (const by of [180, 1640]) { g.fillStyle = litGrad(g, METALS.brass, px - 14, by, 158, 46, 'v'); g.fillRect(px - 14, by, 158, 46); }
      }
      // ceiling pipes
      drawPipe(g, [[-MG, 90], [W + MG, 90]], 26, dimMetal(METALS.copper, 0.6), { noEnds: true });
      drawPipe(g, [[-MG, 150], [300, 150], [360, 210], [W + MG, 210]], 18, dimMetal(METALS.brass, 0.55), { noEnds: true });
      // floor
      const fl = g.createLinearGradient(0, 1500, 0, H + MG);
      fl.addColorStop(0, '#20160d'); fl.addColorStop(1, '#090604');
      g.fillStyle = fl; g.fillRect(-MG, 1520, W + MG * 2, H);
      g.strokeStyle = 'rgba(200,150,80,0.12)'; g.lineWidth = 2;
      for (let k = -12; k < 14; k++) { g.beginPath(); g.moveTo(540 + k * 40, 1520); g.lineTo(540 + k * 160, H + MG); g.stroke(); }
      // the vault frame: a massive riveted square ring around the opening
      const F = 470;
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(C.x - F + 16, C.y - F + 24, F * 2, F * 2);
      g.fillStyle = litGrad(g, dimMetal(METALS.steel, 0.75), C.x - F, C.y - F, F * 2, F * 2);
      g.fillRect(C.x - F, C.y - F, F * 2, F * 2);
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.7; g.drawImage(TEX.grime, C.x - F, C.y - F, F * 2, F * 2); g.restore();
      g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 4; g.strokeRect(C.x - F, C.y - F, F * 2, F * 2);
      g.strokeStyle = 'rgba(220,210,190,0.25)'; g.lineWidth = 2; g.strokeRect(C.x - F + 4, C.y - F + 4, F * 2 - 8, F * 2 - 8);
      for (let i = 0; i < 14; i++) {
        const k = i / 13;
        for (const [x, y] of [[C.x - F + 20 + k * (F * 2 - 40), C.y - F + 20], [C.x - F + 20 + k * (F * 2 - 40), C.y + F - 20], [C.x - F + 20, C.y - F + 20 + k * (F * 2 - 40)], [C.x + F - 20, C.y - F + 20 + k * (F * 2 - 40)]]) rivet(g, x, y, 6, METALS.steel);
      }
      // the opening's thick bezel ring (where the bolts lock)
      const ring = g.createLinearGradient(C.x - DR, C.y - DR, C.x + DR, C.y + DR);
      ring.addColorStop(0, rgba(METALS.brass.hi)); ring.addColorStop(0.4, rgba(METALS.brass.base)); ring.addColorStop(1, rgba(METALS.brass.edge));
      g.fillStyle = ring;
      g.beginPath(); g.arc(C.x, C.y, DR + 60, 0, TAU); g.fill();
      g.fillStyle = '#060403';
      g.beginPath(); g.arc(C.x, C.y, DR + 6, 0, TAU); g.fill();
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; rivet(g, C.x + Math.cos(a) * (DR + 36), C.y + Math.sin(a) * (DR + 36), 5, METALS.brass); }
      // bolt sockets
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.PI / 8;
        g.fillStyle = '#050302';
        g.beginPath(); g.arc(C.x + Math.cos(a) * (DR + 38), C.y + Math.sin(a) * (DR + 38), 19, 0, TAU); g.fill();
      }
    });

    // interior behind the door: shelves of gold bars, lit warm
    interior = bake((g) => {
      const ig = g.createRadialGradient(C.x, C.y - 60, 40, C.x, C.y, DR);
      ig.addColorStop(0, '#5a3a14'); ig.addColorStop(1, '#120a04');
      g.fillStyle = ig;
      g.beginPath(); g.arc(C.x, C.y, DR + 6, 0, TAU); g.fill();
      // tunnel depth ring
      const tr = g.createRadialGradient(C.x, C.y, DR * 0.78, C.x, C.y, DR + 6);
      tr.addColorStop(0, 'rgba(0,0,0,0)'); tr.addColorStop(1, 'rgba(0,0,0,0.85)');
      g.fillStyle = tr;
      g.beginPath(); g.arc(C.x, C.y, DR + 6, 0, TAU); g.fill();
      // shelves
      for (const sy of [700, 860, 1020]) {
        g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.7), C.x - 330, sy, 660, 16, 'v');
        g.fillRect(C.x - 330, sy, 660, 16);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(C.x - 330, sy + 16, 660, 12);
      }
    });
    // bar layout (dynamic so each can dissolve)
    const rnd = mulberry32(77);
    for (const sy of [700, 860, 1020]) {
      for (let st = 0; st < 4; st++) {
        const sx = C.x - 250 + st * 168;
        const rows = [[0, 1, 2], [0.5, 1.5], [1]];
        rows.forEach((row, ri) => row.forEach((k) => {
          const bw = 50, bh = 25;
          const x = sx + k * bw - bw * 1.0, y = sy - (ri + 1) * bh;
          if (Math.hypot(x + bw / 2 - C.x, y - C.y) > DR - 30) return;
          bars.push({ x, y, w: bw, h: bh, t0: lerp(B.vaultDissolve[0], B.vaultDissolve[1] - 0.9, (1 - (sy - 700) / 400) * 0.35 + rnd() * 0.65), seed: rnd() * 100 });
        }));
      }
    }
  }

  function drawBar(ctx, b, a, glow) {
    const { x, y, w, h } = b;
    ctx.globalAlpha = a;
    // trapezoid ingot: top face narrower
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - 6, y + 3); ctx.lineTo(x + 6, y + 3); ctx.closePath();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#FFE9A8'); g.addColorStop(0.35, '#E8B84A'); g.addColorStop(1, '#8A5A16');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,220,0.85)';
    ctx.fillRect(x + 6, y + 3, w - 12, 3);
    ctx.strokeStyle = 'rgba(80,45,8,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (glow > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * glow;
      ctx.fillStyle = '#FFD27A';
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function goldDust(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of bars) {
      for (let i = 0; i < 26; i++) {
        const h1 = hash1(b.seed + i * 1.31), h2 = hash1(b.seed * 2 + i * 2.7), h3 = hash1(b.seed * 3 + i * 0.77);
        const born = b.t0 + h1 * 0.5;
        const age = t - born;
        const life = 1.3 + h3 * 0.9;
        if (age < 0 || age > life) continue;
        const u = age / life;
        const x0 = b.x + h2 * b.w, y0 = b.y + 3 + h3 * (b.h - 3);
        const px = x0 + noise1(age * 1.6 + i, b.seed) * 40 * u + (h2 - 0.5) * 30 * age;
        const py = y0 - (40 * age + 120 * age * age) - noise1(age * 2 + i, 3) * 10;
        const r = 1.2 + h1 * 2.4;
        ctx.globalAlpha = (1 - u) * Math.min(1, age / 0.1) * 0.95;
        ctx.fillStyle = u < 0.5 ? '#FFE7A0' : '#E8B84A';
        ctx.beginPath(); ctx.arc(px, py, r * (1 - u * 0.5), 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.06, seg(t, 10, 17, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(-8, 8, seg(t, 10, 17, 'sine.inOut')), lerp(10, -14, seg(t, 10, 17, 'sine.inOut')), shake);
    const cold = seg(t, B.vaultFreeze, B.vaultDissolve[1] + 0.2, 'power2.inOut');
    const openA = seg(t, B.vaultDoor[0], B.vaultDoor[1], 'power2.inOut') * 1.32 + shudder(t, B.vaultDoor[1], 0.025, 6, 8);
    const alarmOn = t >= B.vaultAlarm[0];

    layer(ctx, cam, 0.45, () => {
      ctx.drawImage(bg, -MG, -MG);
      // wall gas lamps
      for (const [lx, ly] of [[150, 560], [930, 560]]) {
        const fl = 0.85 + 0.15 * noise1(t * 6 + lx, 2);
        const dim = 1 - cold * 0.55;
        ctx.fillStyle = rgba(METALS.brass.dk);
        ctx.fillRect(lx - 4, ly, 8, 60);
        const lg = ctx.createRadialGradient(lx, ly - 8, 2, lx, ly - 8, 22);
        lg.addColorStop(0, rgba(mixc([200, 210, 210], [255, 240, 190], dim))); lg.addColorStop(1, rgba(mixc([60, 70, 72], [230, 140, 50], dim)));
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.ellipse(lx, ly - 8, 14, 22, 0, 0, TAU); ctx.fill();
        drawGlow(ctx, lx, ly - 8, 260, [255, 170, 70], 0.5 * fl * dim);
      }
      // pressure gauge: steady, then drops in mechanical steps as the reserves vanish
      const steps = B.vaultGaugeTicks.filter((x) => x <= t).length;
      let target = 0.72 - steps * 0.105;
      const lastTick = B.vaultGaugeTicks[steps - 1];
      const needle = steps ? lerp(target + 0.105, target, EZ('power3.out')(inv(lastTick, lastTick + 0.12, t))) + shudder(t, lastTick + 0.1, 0.012, 9, 12) : 0.72 + noise1(t * 6, 1) * 0.01;
      drawGauge(ctx, 905, 300, 74, needle, METALS.brass);
      // alarm beacon
      const by = 250;
      ctx.fillStyle = litGrad(ctx, METALS.brass, 500, by - 10, 80, 50);
      ctx.fillRect(505, by + 12, 70, 22);
      const bc = alarmOn ? [255, 120, 50] : [110, 70, 40];
      const pulse = alarmOn ? 0.6 + 0.4 * Math.sin((t - B.vaultAlarm[0]) * 9) * (1 - inv(B.vaultAlarm[0], B.vaultAlarm[1] + 0.8, t) * 0.6) : 0.2;
      const bg2 = ctx.createRadialGradient(540, by, 2, 540, by, 34);
      bg2.addColorStop(0, rgba(mixc(bc, [255, 230, 200], 0.4 * pulse))); bg2.addColorStop(1, rgba(shade(bc, 0.5)));
      ctx.fillStyle = bg2;
      ctx.beginPath(); ctx.arc(540, by, 34, Math.PI, 0); ctx.lineTo(574, by + 12); ctx.lineTo(506, by + 12); ctx.closePath(); ctx.fill();
      if (alarmOn) {
        drawGlow(ctx, 540, by, 260, [255, 110, 40], 0.45 * pulse);
        const ra = (t - B.vaultAlarm[0]) * 5.5;
        godRays(ctx, 540, by, ra, 900, 120, [255, 120, 50], 0.18 * pulse, 1, 4, 0);
        godRays(ctx, 540, by, ra + Math.PI, 900, 120, [255, 120, 50], 0.18 * pulse, 1, 6, 0);
      }
    });

    layer(ctx, cam, 1.0, () => {
      // interior + bars (visible once the door moves)
      if (openA > 0.001) {
        ctx.save();
        ctx.beginPath(); ctx.arc(C.x, C.y, DR + 6, 0, TAU); ctx.clip();
        ctx.drawImage(interior, -MG, -MG);
        const warm = 1 - cold;
        drawGlow(ctx, C.x, C.y - 40, DR * 1.2, [255, 180, 70], 0.55 * warm * seg(t, B.vaultDoor[0], B.vaultDoor[1]));
        for (const b of bars) {
          const u = inv(b.t0, b.t0 + 0.55, t);
          if (u >= 1) continue;
          drawBar(ctx, b, 1 - EZ('power2.in')(u), Math.sin(u * Math.PI) * 0.8 + 0.12 * Math.sin(t * 4 + b.seed));
        }
        // glints on the stacks before they go
        if (t < B.vaultDissolve[0] + 0.3) for (let i = 0; i < 6; i++) {
          const b = bars[(i * 11) % bars.length];
          const tw = Math.max(0, Math.sin(t * 3.1 + i * 1.7));
          flare(ctx, b.x + b.w * 0.7, b.y + 4, 40, [255, 230, 170], 0.6 * tw * seg(t, B.vaultDoor[0] + 0.4, B.vaultDoor[1]));
        }
        goldDust(ctx, t);
        ctx.restore();
      }
      // locking bolts (behind the door face, sliding into the door body)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.PI / 8;
        const tb = B.vaultBolts[i];
        const out = 1 - seg(t, tb, tb + 0.13, 'power3.in') + (t > tb + 0.13 ? shudder(t, tb + 0.13, 0.06, 12, 14) : 0);
        if (openA > 0.02) continue;
        const r0 = DR - 40, r1 = DR + 4 + out * 52;
        const ux = Math.cos(a), uy = Math.sin(a);
        ctx.save();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 34;
        ctx.beginPath(); ctx.moveTo(C.x + ux * r0 + 5, C.y + uy * r0 + 7); ctx.lineTo(C.x + ux * r1 + 5, C.y + uy * r1 + 7); ctx.stroke();
        ctx.strokeStyle = cylGrad(ctx, METALS.steel, C.x + ux * r1 - uy * 17, C.y + uy * r1 + ux * 17, C.x + ux * r1 + uy * 17, C.y + uy * r1 - ux * 17);
        ctx.lineWidth = 32;
        ctx.beginPath(); ctx.moveTo(C.x + ux * r0, C.y + uy * r0); ctx.lineTo(C.x + ux * r1, C.y + uy * r1); ctx.stroke();
        ctx.restore();
        rivet(ctx, C.x + ux * r1, C.y + uy * r1, 15, METALS.steel);
      }
      // the door
      ctx.save();
      const ca = Math.cos(openA), sa = Math.sin(openA);
      if (openA > 0.001) {
        // the door's thickness: its rim shows beside the face as it swings toward us
        const edge = 120 * sa;
        const fx = HINGE - (DR + 34) * ca;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath(); ctx.ellipse(fx - edge + 18, C.y + 24, Math.max(1, DR * ca), DR, 0, 0, TAU); ctx.fill();
        const eg = ctx.createLinearGradient(fx - DR * ca - edge, 0, fx + DR * ca, 0);
        eg.addColorStop(0, rgba(METALS.steel.edge)); eg.addColorStop(0.12, rgba(METALS.steel.base)); eg.addColorStop(0.4, rgba(METALS.steel.dk)); eg.addColorStop(1, rgba(METALS.steel.edge));
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.ellipse(fx - edge * 0.5, C.y, Math.max(1, DR * ca) + edge * 0.5, DR, 0, 0, TAU);
        ctx.fill();
        for (let k = 0; k < 6; k++) {
          const yy = C.y - DR * 0.75 + k * DR * 0.3;
          const half = Math.sqrt(Math.max(0, 1 - ((yy - C.y) / DR) ** 2));
          ctx.strokeStyle = 'rgba(20,20,20,0.5)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(fx - DR * ca * half - edge, yy); ctx.lineTo(fx - DR * ca * half, yy); ctx.stroke();
        }
      }
      ctx.translate(HINGE, C.y); ctx.scale(Math.max(0.02, ca), 1); ctx.translate(-HINGE, -C.y);
      drawDoorFace(ctx, t, openA);
      ctx.restore();
      // hinge
      ctx.fillStyle = cylGrad(ctx, METALS.steel, HINGE - 22, 0, HINGE + 22, 0);
      ctx.fillRect(HINGE - 20, C.y - 260, 40, 140);
      ctx.fillRect(HINGE - 20, C.y + 120, 40, 140);
    });

    // clerk automatons in the foreground
    layer(ctx, cam, 1.25, () => {
      const frozen = t >= B.vaultFreeze;
      const ft = frozen ? B.vaultFreeze : t;
      const sh = frozen ? shudder(t, B.vaultFreeze, 0.05, 11, 9) : 0;
      const eye = frozen ? (t < B.vaultFreeze + 0.5 ? (noise1(t * 30, 3) > 0 ? 0.8 : 0.1) * (1 - inv(B.vaultFreeze, B.vaultFreeze + 0.5, t)) : 0) : 1;
      // left: writing in a ledger
      const L = drawAutomaton(ctx, 120, 1450, {
        s: 0.82, M: metal('brass', 'dull', cold * 0.6), eye, eyeCol: [255, 190, 90],
        armL: [-0.55 + Math.sin(ft * 9) * 0.06 + sh, -1.1 + Math.sin(ft * 13) * 0.08], armR: [0.25, 0.35], head: 0.12 + sh, hat: 'top', gauge: 0.6 - cold * 0.5,
      });
      // ledger on a lectern
      ctx.fillStyle = '#2a1a10';
      ctx.fillRect(170, 1330, 170, 18);
      ctx.fillStyle = rgba(mixc(PAL.parchment, [170, 175, 170], cold));
      ctx.beginPath(); ctx.moveTo(165, 1330); ctx.lineTo(345, 1330); ctx.lineTo(335, 1306); ctx.lineTo(175, 1306); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,20,0.5)'; ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(185, 1312 + k * 5); ctx.lineTo(240 + (k % 2) * 20, 1312 + k * 5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(262, 1312 + k * 5); ctx.lineTo(320 - (k % 3) * 12, 1312 + k * 5); ctx.stroke(); }
      // right: stamping
      const stampY = frozen ? 0.2 : Math.max(0, Math.sin(ft * 5.2));
      const Rr = drawAutomaton(ctx, 960, 1450, {
        s: 0.82, M: metal('brass', 'dull', cold * 0.6), eye, eyeCol: [255, 190, 90], flip: true,
        armL: [-0.7 - stampY * 0.35 + sh, -0.9 + stampY * 0.2], armR: [0.2, 0.3], head: -0.08 - sh, hat: null, gauge: 0.6 - cold * 0.5,
      });
      // sparks from neck joints as they seize
      sparks(ctx, t, B.vaultFreeze, L.neck[0], L.neck[1], 26, 3, { dir: -1.2, speed: 480 });
      sparks(ctx, t, B.vaultFreeze + 0.09, Rr.neck[0], Rr.neck[1], 24, 8, { dir: -1.9, speed: 460 });
      sparks(ctx, t, B.vaultFreeze + 0.22, L.shoulderL[0], L.shoulderL[1], 14, 13, { dir: -0.8, speed: 380 });
      // steam from their backs while alive
      steam(ctx, t, { x: L.back[0] - 10, y: L.back[1] - 40, dir: -1.9, speed: 60, spread: 0.4, rate: 5, life: 1.8, r0: 10, r1: 70, t0: 9.8, t1: B.vaultFreeze, seed: 4, alpha: 0.3, buoy: 30 });
      steam(ctx, t, { x: Rr.back[0] + 10, y: Rr.back[1] - 40, dir: -1.3, speed: 60, spread: 0.4, rate: 5, life: 1.8, r0: 10, r1: 70, t0: 9.8, t1: B.vaultFreeze, seed: 7, alpha: 0.3, buoy: 30 });
      dust(ctx, t, { x: 0, y: 200, w: W, h: 1500 }, 50, 21, mixc([255, 205, 140], [180, 200, 200], cold), 2.0, 0.5);
    });

    lightPool(ctx, 540, 820, 300, 1500, [70, 52, 38], 0.9);
    applyGrade(ctx, cold * 0.8, (1 - cold) * 0.55, null);
  }

  function drawDoorFace(ctx, t, openA) {
    const M = METALS.brass, S = METALS.steel;
    const x = C.x, y = C.y;
    // body
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(x + 10, y + 16, DR, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(x - DR, y - DR, x + DR, y + DR);
    g.addColorStop(0, rgba(S.hi)); g.addColorStop(0.35, rgba(S.lt)); g.addColorStop(0.7, rgba(S.dk)); g.addColorStop(1, rgba(S.edge));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, DR, 0, TAU); ctx.fill();
    // concentric stepped rings
    const rings = [[0.92, M], [0.8, S], [0.66, M], [0.42, S]];
    for (const [k, MM] of rings) {
      const rg = ctx.createConicGradient(-Math.PI * 0.75, x, y);
      rg.addColorStop(0, rgba(MM.hi)); rg.addColorStop(0.25, rgba(MM.dk)); rg.addColorStop(0.5, rgba(MM.lt)); rg.addColorStop(0.75, rgba(MM.dk)); rg.addColorStop(1, rgba(MM.hi));
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.arc(x + 3, y + 5, DR * k, 0, TAU); ctx.fill();
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, DR * k, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(MM.edge, 0.8); ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = rgba(MM.hi, 0.4); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, DR * k - 4, Math.PI * 1.0, Math.PI * 1.6); ctx.stroke();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, DR, 0, TAU); ctx.clip();
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.25; ctx.drawImage(TEX.brushed, x - DR, y - DR, DR * 2, DR * 2);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.5; ctx.drawImage(TEX.grime, x - DR, y - DR, DR * 2, DR * 2);
    ctx.restore();
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; rivet(ctx, x + Math.cos(a) * DR * 0.86, y + Math.sin(a) * DR * 0.86, 5.5, M); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; rivet(ctx, x + Math.cos(a) * DR * 0.54, y + Math.sin(a) * DR * 0.54, 4.5, S); }
    // engraved radial sunburst on the inner disc
    ctx.strokeStyle = 'rgba(30,30,30,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * DR * 0.18, y + Math.sin(a) * DR * 0.18); ctx.lineTo(x + Math.cos(a) * DR * 0.4, y + Math.sin(a) * DR * 0.4); ctx.stroke(); }
    // dial lock (combination ring) at upper left of the centre
    const dialA = seg(t, 10.25, B.vaultWheel[0], 'power2.inOut') * -2.4;
    ctx.save(); ctx.translate(x - DR * 0.5, y - DR * 0.5);
    ctx.fillStyle = cylGrad(ctx, M, -40, 0, 40, 0); ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(M.edge); ctx.lineWidth = 2; ctx.stroke();
    ctx.rotate(dialA);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; ctx.strokeStyle = rgba(M.edge, 0.8); ctx.lineWidth = i % 5 ? 1 : 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * 37, Math.sin(a) * 37); ctx.stroke(); }
    rivet(ctx, 0, 0, 14, M);
    ctx.restore();
    // the spoked wheel handle
    const wa = seg(t, B.vaultWheel[0], B.vaultWheel[1], 'power2.inOut') * TAU * 1.25 + shudder(t, B.vaultWheel[1], 0.04, 8, 10);
    drawValveWheel(ctx, x, y, DR * 0.34, wa, M, 6);
    for (let i = 0; i < 6; i++) {
      const a = wa + i / 6 * TAU;
      const kx = x + Math.cos(a) * DR * 0.34, ky = y + Math.sin(a) * DR * 0.34;
      ctx.fillStyle = cylGrad(ctx, M, kx - 14, ky, kx + 14, ky);
      ctx.beginPath(); ctx.arc(kx, ky, 13, 0, TAU); ctx.fill();
    }
    // shading as the door turns away from the light
    if (openA > 0.01) {
      ctx.fillStyle = `rgba(0,0,0,${0.5 * Math.sin(openA)})`;
      ctx.beginPath(); ctx.arc(x, y, DR, 0, TAU); ctx.fill();
    }
  }

  return { init, draw };
})();
