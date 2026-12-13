// 0:00-0:04 HOOK — extreme close-up of a huge golden gear. It jams mid-turn and its golden
// glow drains away into dull grey.
'use strict';

const HookScene = (() => {
  const B = TL.B;
  let bg, fgBlur;
  const OMEGA = 0.42; // rad/s, clockwise

  // driver angular speed: constant, then a sudden jam at B.hookStop
  const omega = (t) => (t < B.hookStop - 0.07 ? OMEGA : OMEGA * (1 - EZ('power2.out')(inv(B.hookStop - 0.07, B.hookStop, t))));
  let drive;

  // Hero train (one module throughout each meshing pair)
  const hero = makeTrain('hook.hero', [
    { id: 'hero', N: 40, m: 26, x: 610, y: 1010, metal: 'gold', spokes: 6, filigree: true, bolts: 8 },
    { id: 'upL', N: 20, mesh: 'hero', dir: -2.3, metal: 'brass', spokes: 5 },
    { id: 'pin', N: 12, m: 18, axle: 'upL', style: 'solid' },
    { id: 'top', N: 30, mesh: 'pin', dir: -0.9, metal: 'brass', style: 'holes', spokes: 7 },
    { id: 'lowR', N: 16, mesh: 'hero', dir: 0.62, metal: 'copper', spokes: 4 },
  ]);
  // A slower train deep in the background
  const back = makeTrain('hook.back', [
    { id: 'b1', N: 36, m: 14, x: 880, y: 300, style: 'spokes', spokes: 6 },
    { id: 'b2', N: 18, mesh: 'b1', dir: 2.2, style: 'holes', spokes: 5 },
    { id: 'b3', N: 26, mesh: 'b2', dir: 1.75, style: 'spokes', spokes: 5 },
    { id: 'b4', N: 22, mesh: 'b3', dir: 0.9, style: 'holes' },
  ]);
  const fgGear = { N: 24, m: 24, r: 288, style: 'spokes', spokes: 5 };

  function init() {
    drive = integrator(omega, 0, 4.5);
    // background wall, pipes (baked, with parallax margin)
    bg = makeCanvas(1300, 2300);
    const g = bg.getContext('2d');
    g.fillStyle = '#120c07';
    g.fillRect(0, 0, 1300, 2300);
    drawPlateWall(g, 0, 0, 1300, 2300, { M: dimMetal(METALS.bronze, 0.6), cols: 4, rows: 7, seed: 3, rivetGap: 52, drips: 20 });
    drawPipe(g, [[1140, -40], [1140, 900], [1240, 1000], [1240, 2400]], 34, dimMetal(METALS.copper, 0.7));
    drawPipe(g, [[-40, 2040], [700, 2040], [800, 2140], [1400, 2140]], 28, dimMetal(METALS.brass, 0.6));
    drawPipe(g, [[60, -40], [60, 700]], 22, dimMetal(METALS.brass, 0.55), { noEnds: true });
    // light pool from the warm key light
    const lg = g.createRadialGradient(900, 500, 50, 900, 500, 1100);
    lg.addColorStop(0, 'rgba(255,190,100,0.22)');
    lg.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = lg;
    g.globalCompositeOperation = 'lighter';
    g.fillRect(0, 0, 1300, 2300);
    // blurred foreground gear sprite
    const s = makeCanvas(700, 700), sg = s.getContext('2d');
    drawGear(sg, fgGear, { x: 350, y: 350, ang: 0, M: dimMetal(METALS.bronze, 0.9), shadow: 0 });
    fgBlur = makeCanvas(700, 700);
    const fg = fgBlur.getContext('2d');
    fg.filter = 'blur(10px)';
    fg.drawImage(s, 0, 0);
  }

  /** gold -> dull amount: 0 before the jam, 1 when fully drained. */
  const drainAt = (t) => seg(t, B.hookDrain[0], B.hookDrain[1], 'power2.inOut');

  let goldBuf = null;
  function drawHero(ctx, g, t) {
    const d = drainAt(t);
    const dull = METALS.dull;
    // backlight through the spoke windows (a furnace glow behind the gear)
    const back = 1 - d;
    if (back > 0.01) {
      const flick = 0.9 + 0.1 * noise1(t * 7, 4);
      drawGlow(ctx, g.x, g.y, g.r * 1.05, [255, 170, 60], 0.55 * back * flick, 1.6);
      drawGlow(ctx, g.x, g.y, g.r * 0.5, [255, 220, 140], 0.5 * back * flick, 1.8);
    }
    if (d >= 1) {
      drawGear(ctx, g, { M: dull, detail: 1 });
      return;
    }
    if (d <= 0) {
      drawGear(ctx, g, { M: METALS.gold, detail: 1 });
    } else {
      // dull gear underneath, gold on top masked by a ring that shrinks toward the hub
      drawGear(ctx, g, { M: dull, detail: 1 });
      const S = Math.ceil((g.r + g.m * 3) * 2);
      if (!goldBuf || goldBuf.width !== S) goldBuf = makeCanvas(S, S);
      const b = goldBuf.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.clearRect(0, 0, S, S);
      drawGear(b, g, { M: METALS.gold, detail: 1, x: S / 2, y: S / 2, shadow: 0 });
      const R = (1 - d) * (g.r + g.m * 2);
      const mg = b.createRadialGradient(S / 2, S / 2, Math.max(0, R - 140), S / 2, S / 2, R + 1);
      mg.addColorStop(0, 'rgba(0,0,0,1)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      b.globalCompositeOperation = 'destination-in';
      b.fillStyle = mg;
      b.fillRect(0, 0, S, S);
      b.globalCompositeOperation = 'source-over';
      ctx.drawImage(goldBuf, g.x - S / 2, g.y - S / 2);
      // golden motes escaping from the drain front
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) {
        const h = hash1(i * 3.7), born = lerp(B.hookDrain[0], B.hookDrain[1] - 0.2, hash1(i * 1.9));
        const age = t - born;
        if (age < 0 || age > 0.9) continue;
        const dr = (1 - drainAt(born)) * (g.r + g.m);
        const a = h * TAU;
        const px = g.x + Math.cos(a) * dr + noise1(age * 3 + i, 2) * 12;
        const py = g.y + Math.sin(a) * dr - age * age * 260 - age * 60;
        ctx.globalAlpha = (1 - age / 0.9) * 0.9;
        ctx.fillStyle = 'rgb(255,214,120)';
        ctx.beginPath(); ctx.arc(px, py, 2 + h * 2.5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    // warm specular glints that ride the teeth while it's still gold
    if (d < 1) {
      const k = 1 - d;
      flare(ctx, g.x - g.r * 0.68, g.y - g.r * 0.74, 90, [255, 214, 140], 0.55 * k * (0.7 + 0.3 * Math.sin(t * 3)));
      drawGlow(ctx, g.x - g.r * 0.2, g.y - g.r * 0.95, 200, [255, 190, 90], 0.25 * k);
    }
  }

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.055, seg(t, 0, 4.2, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(0, -14, seg(t, 0, 4.2, 'sine.inOut')), lerp(0, -22, seg(t, 0, 4.2, 'sine.inOut')), shake);
    const a = drive(t) + shudder(t, B.hookStop, 0.016, 12, 11);
    hero.update(a);
    back.update(-a * 0.55);
    const d = drainAt(t);

    // BACKGROUND
    layer(ctx, cam, 0.35, () => {
      ctx.drawImage(bg, -110, -190);
    });
    layer(ctx, cam, 0.55, () => {
      const Mb = dimMetal(metal('brass', 'dull', d * 0.8), 0.42);
      for (const g of back.gears) drawGear(ctx, g, { M: Mb, detail: 0.5, shadow: 6 });
      // pressure gauge on the wall: trembles while running, falls when the gear jams
      const run = t < B.hookStop ? 0.66 + noise1(t * 9, 3) * 0.025 : lerp(0.66, 0.06, EZ('power3.out')(inv(B.hookStop, B.hookStop + 0.9, t)));
      const needle = run + shudder(t, B.hookStop + 0.9, 0.02, 5, 6);
      drawGauge(ctx, 175, 1590, 92, needle, dimMetal(METALS.brass, 0.85));
    });

    // MIDGROUND: the mechanism
    layer(ctx, cam, 1.0, () => {
      const Mb = metal('brass', 'dull', d * 0.9), Mc = metal('copper', 'dull', d * 0.85);
      const G = hero.byId;
      drawGear(ctx, G.top, { M: dimMetal(Mb, 0.8) });
      drawGear(ctx, G.pin, { M: Mb });
      drawGear(ctx, G.upL, { M: Mb });
      drawGear(ctx, G.lowR, { M: Mc });
      drawHero(ctx, G.hero, t);
      lightPool(ctx, 940, 330, 220, 1750, [58, 44, 34]);
      // warm key light
      drawGlow(ctx, 980, 260, 520, [255, 176, 80], 0.32 * (1 - d * 0.85));
    });

    // FOREGROUND: steam valve, out-of-focus gear, dust
    layer(ctx, cam, 1.5, () => {
      const fgA = a * (40 / 24) + 0.3; // same mechanism: driven by the hero through a hidden idler (same direction, 40:24)
      ctx.save();
      ctx.translate(-90, 1880);
      ctx.rotate(fgA);
      ctx.globalAlpha = 0.95;
      ctx.drawImage(fgBlur, -350, -350);
      ctx.restore();
      steam(ctx, t, { x: 1010, y: 1500, dir: -2.1, speed: 520, spread: 0.35, rate: 22, life: 1.6, r0: 18, r1: 170, t0: B.hookSteam[0], t1: B.hookSteam[0] + 0.55, seed: 2, alpha: 0.42, buoy: 60 });
      steam(ctx, t, { x: 1010, y: 1500, dir: -2.0, speed: 380, spread: 0.4, rate: 18, life: 1.4, r0: 14, r1: 140, t0: B.hookSteam[1], t1: B.hookSteam[1] + 0.3, seed: 5, alpha: 0.36, buoy: 60 });
      // thin continuous wisp until the jam
      steam(ctx, t, { x: 1030, y: 1515, dir: -1.8, speed: 90, spread: 0.6, rate: 9, life: 2.2, r0: 10, r1: 90, t0: -2, t1: B.hookStop, seed: 9, alpha: 0.22, buoy: 30 });
      drawPipe(ctx, [[1200, 1530], [1030, 1530]], 26, metal('brass', 'dull', d * 0.7), { noEnds: false });
      drawValveWheel(ctx, 1090, 1460, 62, 0.4, metal('brass', 'dull', d * 0.7), 5);
    });
    layer(ctx, cam, 1.2, () => {
      const col = mixc([255, 200, 120], [180, 200, 200], d);
      dust(ctx, t, { x: -40, y: -40, w: 1160, h: 2000 }, 70, 3, col, 2.4, 0.55);
    });

    applyGrade(ctx, d * 0.85, 1 - d, null);
  }

  return { init, draw, hero };
})();
