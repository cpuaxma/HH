// 0:30-0:34 CLOSING — back at the dark city clock. A thin beam of warm golden light re-ignites
// the core; the gears catch, start slowly and accelerate, and warmth rolls back over everything.
'use strict';

const ClosingScene = (() => {
  const B = TL.B;
  const MG = 140;
  const C = { x: 540, y: 800 }, R = 360;
  const train = makeClockTrain('closing.clock', C.x, C.y, R);
  let bg, housing, drive, pendDrive;

  // gears catch at clSpin[0], then accelerate (power2.in) to full speed
  const omega = (t) => (t < B.clSpin[0] ? 0 : 1.5 * EZ('power2.in')(inv(B.clSpin[0], B.clSpin[1], t)) + 0.08);

  function bake(fn) {
    const c = makeCanvas(W + MG * 2, H + MG * 2);
    const g = c.getContext('2d');
    g.translate(MG, MG);
    fn(g);
    return c;
  }

  function init() {
    drive = integrator(omega, 30, 34.5);
    bg = bake((g) => {
      const s = g.createLinearGradient(0, -MG, 0, H);
      s.addColorStop(0, '#1b2a31'); s.addColorStop(0.5, '#7a5e48'); s.addColorStop(1, '#e0a464');
      g.fillStyle = s; g.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
      const rnd = mulberry32(61);
      for (let i = 0; i < 40; i++) {
        const cy = 60 + rnd() * 700, cx = -100 + rnd() * 1300, r = 60 + rnd() * 120;
        g.globalAlpha = 0.25 + rnd() * 0.3;
        g.save(); g.translate(cx, cy); g.scale(2.6, 0.55);
        g.drawImage(tintedPuff(i % 6, mixc([90, 96, 106], [240, 170, 110], inv(60, 760, cy))), -r, -r, r * 2, r * 2);
        g.restore();
      }
      g.globalAlpha = 1;
    });
    housing = bake((g) => {
      // the tower around the clock face: stone courses and a heavy brass surround
      const sg = g.createLinearGradient(80, 0, 1000, 0);
      sg.addColorStop(0, '#2a1d15'); sg.addColorStop(0.5, '#4e3828'); sg.addColorStop(0.9, '#6a4a32'); sg.addColorStop(1, '#a8744a');
      g.fillStyle = sg;
      g.fillRect(90, 300, 900, H + MG);
      g.strokeStyle = 'rgba(15,8,4,0.45)'; g.lineWidth = 2;
      for (let yy = 320; yy < H + MG; yy += 30) {
        g.beginPath(); g.moveTo(90, yy); g.lineTo(990, yy); g.stroke();
        const off = ((yy - 320) / 30) % 2 ? 0 : 34;
        for (let xx = 90 + off; xx < 990; xx += 68) { g.beginPath(); g.moveTo(xx, yy - 30); g.lineTo(xx, yy); g.stroke(); }
      }
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.6; g.drawImage(TEX.grime, 90, 300, 900, H); g.restore();
      // cornice
      g.fillStyle = litGrad(g, METALS.brass, 60, 270, 960, 50, 'v');
      g.fillRect(60, 270, 960, 50);
      for (let x = 80; x < 1010; x += 40) rivet(g, x, 295, 5, METALS.brass);
      // square brass surround with corner medallions
      const F = R + 90;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(C.x - F + 14, C.y - F + 20, F * 2, F * 2);
      g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.85), C.x - F, C.y - F, F * 2, F * 2);
      g.fillRect(C.x - F, C.y - F, F * 2, F * 2);
      g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.3; g.drawImage(TEX.brushed, C.x - F, C.y - F, F * 2, F * 2); g.restore();
      g.strokeStyle = rgba(METALS.brass.edge); g.lineWidth = 4; g.strokeRect(C.x - F, C.y - F, F * 2, F * 2);
      for (let i = 0; i < 18; i++) {
        const k = i / 17;
        for (const [x, y] of [[C.x - F + 18 + k * (F * 2 - 36), C.y - F + 18], [C.x - F + 18 + k * (F * 2 - 36), C.y + F - 18], [C.x - F + 18, C.y - F + 18 + k * (F * 2 - 36)], [C.x + F - 18, C.y - F + 18 + k * (F * 2 - 36)]]) rivet(g, x, y, 5, METALS.brass);
      }
      for (const [x, y] of [[C.x - F + 60, C.y - F + 60], [C.x + F - 60, C.y - F + 60], [C.x - F + 60, C.y + F - 60], [C.x + F - 60, C.y + F - 60]]) {
        drawGear(g, { N: 14, m: 5.5, r: 38.5, style: 'holes', spokes: 5 }, { x, y, ang: x * 0.01, M: METALS.copper, detail: 0.6 });
      }
      // lower porthole for the pendulum
      g.fillStyle = '#0a0604';
      g.beginPath(); g.arc(C.x, 1420, 120, 0, TAU); g.fill();
      g.fillStyle = litGrad(g, METALS.brass, 380, 1240, 320, 26, 'v');
      g.fillRect(380, 1250, 320, 24);
    });
    pendDrive = null;
  }

  const coreAt = (t) => {
    if (t < B.clSpark) return 0;
    const u = t - B.clSpark;
    // a warming filament: two stutters, then steady
    const stut = u < 0.08 ? 0.7 : u < 0.16 ? 0.15 : u < 0.24 ? 0.85 : u < 0.3 ? 0.4 : 1;
    return stut * seg(t, B.clSpark, B.clSpark + 0.55, 'power2.out');
  };

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.06, seg(t, 30, 34, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(-6, 6, seg(t, 30, 34, 'sine.inOut')), lerp(10, -10, seg(t, 30, 34, 'sine.inOut')), shake);
    const core = coreAt(t);
    const warmP = seg(t, B.clWarm[0], B.clWarm[1], 'power1.inOut');
    const Rw = lerp(-340, 2300, warmP);
    const d = drive(t);
    const dSteam = drive(B.clSteam);

    layer(ctx, cam, 0.25, () => {
      ctx.drawImage(bg, -MG, -MG);
      drawGlow(ctx, 1040, 140, 420, [255, 220, 150], 0.5 + 0.3 * warmP);
    });
    layer(ctx, cam, 1.0, () => {
      ctx.drawImage(housing, -MG, -MG);
      // pendulum: starts from rest when the gears catch, amplitude builds up
      ctx.save();
      ctx.beginPath(); ctx.arc(C.x, 1420, 116, 0, TAU); ctx.clip();
      const amp = 0.26 * seg(t, B.clSpin[0], B.clSpin[1] + 0.6, 'power2.inOut');
      const pa = amp * Math.sin((t - B.clSpin[0]) * Math.PI * 2 * 0.95);
      ctx.translate(C.x, 1300);
      ctx.rotate(t > B.clSpin[0] ? pa : 0);
      ctx.fillStyle = cylGrad(ctx, METALS.brass, -5, 0, 5, 0);
      ctx.fillRect(-4, 0, 8, 190);
      const bob = ctx.createRadialGradient(-8, 186, 3, 0, 194, 40);
      const bm = metal('dull', 'gold', warmP);
      bob.addColorStop(0, rgba(bm.hi)); bob.addColorStop(0.5, rgba(bm.base)); bob.addColorStop(1, rgba(bm.edge));
      ctx.fillStyle = bob;
      ctx.beginPath(); ctx.arc(0, 196, 38, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = litGrad(ctx, METALS.brass, C.x - 120, 1300, 240, 240);
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(C.x, 1420, 124, 0, TAU); ctx.stroke();
      // the clock face itself
      const minute = t < B.clSteam ? -Math.PI / 2 - 0.09 * (1 - d / dSteam) : -Math.PI / 2 + (d - dSteam) * 0.004;
      drawClockFace(ctx, C.x, C.y, R, {
        train, drive: d + shudder(t, B.clSpin[0], 0.03, 9, 10), core, dull: 1 - warmP * 0.95 - core * 0.05,
        hour: Math.PI / 2 - 0.02, minute, t,
      });
      // the beam of warm light that finds the core
      if (t >= B.clBeam[0] - 0.05) {
        const u = seg(t, B.clBeam[0], B.clBeam[1], 'power2.in');
        const sx = 1120, sy = -120;
        const ex = lerp(sx, C.x, u), ey = lerp(sy, C.y, u);
        const fade = 1 - seg(t, B.clSpark + 0.4, B.clSpark + 1.4, 'power2.in') * 0.75;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ang = Math.atan2(ey - sy, ex - sx), len = Math.hypot(ex - sx, ey - sy);
        ctx.translate(sx, sy); ctx.rotate(ang);
        const bgd = ctx.createLinearGradient(0, 0, len, 0);
        bgd.addColorStop(0, `rgba(255,220,150,${0.15 * fade})`); bgd.addColorStop(1, `rgba(255,236,190,${0.9 * fade})`);
        ctx.fillStyle = bgd;
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(len, -4); ctx.lineTo(len, 4); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,250,230,${0.85 * fade})`;
        ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(len, -1.2); ctx.lineTo(len, 1.2); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
        drawGlow(ctx, ex, ey, 60, [255, 230, 170], 0.8 * fade);
      }
      sparks(ctx, t, B.clSpark, C.x, C.y, 34, 77, { speed: 600, life: 0.8, flash: 2.2 });
      drawGlow(ctx, C.x, C.y, 700, [255, 180, 80], 0.32 * core);
    });
    layer(ctx, cam, 1.4, () => {
      // side pipes that vent steam when the mechanism comes up to pressure
      drawPipe(ctx, [[30, -MG], [30, 1100], [130, 1200], [130, H + MG]], 30, METALS.copper, { noEnds: true });
      drawPipe(ctx, [[1050, -MG], [1050, 1000], [950, 1100], [950, H + MG]], 30, METALS.copper, { noEnds: true });
      drawValveWheel(ctx, 30, 980, 54, 0.3, METALS.brass, 5);
      drawValveWheel(ctx, 1050, 880, 54, 1.1, METALS.brass, 5);
      steam(ctx, t, { x: 70, y: 1020, dir: -0.6, speed: 640, spread: 0.3, rate: 26, life: 1.8, r0: 18, r1: 210, t0: B.clSteam, t1: B.clSteam + 0.7, seed: 3, alpha: 0.5, buoy: 70 });
      steam(ctx, t, { x: 1010, y: 920, dir: -2.55, speed: 640, spread: 0.3, rate: 26, life: 1.8, r0: 18, r1: 210, t0: B.clSteam + 0.05, t1: B.clSteam + 0.75, seed: 8, alpha: 0.5, buoy: 70 });
      dust(ctx, t, { x: 0, y: 0, w: W, h: H }, 60, 51, mixc([185, 200, 200], [255, 210, 150], warmP), 2.2, 0.5);
    });
    lightPool(ctx, C.x, C.y, 300, 1500, [56, 44, 36], 0.85);

    // cold everywhere at first; warmth spreads back out from the core
    applyGrade(ctx, 0, 0.55 * warmP, null);
    const z = cam.zoom;
    const sx = W / 2 + (C.x - W / 2 - cam.x) * z, sy = H / 2 + (C.y - H / 2 - cam.y) * z;
    applyGrade(ctx, 0.82, 0, (g) => {
      const r1 = Rw + 320;
      if (r1 <= 1) g.fillStyle = '#000';
      else {
        const rg = g.createRadialGradient(sx, sy, 0, sx, sy, r1);
        const k = Math.max(0, Rw) / r1;
        rg.addColorStop(0, `rgba(0,0,0,${clamp(-Rw / 320)})`);
        if (k > 0) rg.addColorStop(k, 'rgba(0,0,0,0)');
        rg.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = rg;
      }
      g.fillRect(0, 0, W, H);
    });
  }

  return { init, draw };
})();
