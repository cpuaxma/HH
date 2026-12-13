// 0:04-0:10 SCENE 1 — a steampunk city at dawn. The clock tower's golden core flickers and
// dies, the ticking slows, and a cold wave rolls out over the rooftops, putting out the lights.
'use strict';

const CityScene = (() => {
  const B = TL.B;
  const MG = 140; // parallax margin of the baked layers
  const CORE = { x: 540, y: 640 };
  const FACE_R = 150;
  let sky, far, mid, tower, fg;
  let windows = [];
  const chimneys = [];
  const clockTrain = makeClockTrain('city.clock', CORE.x, CORE.y, FACE_R);

  // clock drive: steady, then winds down as the core dies, shudders and locks
  const omega = (t) => 0.9 * (1 - EZ('power2.out')(inv(B.cityFlicker[0], B.cityDark + 0.1, t)));
  let drive, propDrive;

  function bake(fn) {
    const c = makeCanvas(W + MG * 2, H + MG * 2);
    const g = c.getContext('2d');
    g.translate(MG, MG);
    fn(g);
    return c;
  }

  function building(g, x, w, top, base, rnd, col, opts) {
    const rim = opts.rim || 0;
    const grd = g.createLinearGradient(0, top, 0, base);
    grd.addColorStop(0, rgba(col[0]));
    grd.addColorStop(1, rgba(col[1]));
    g.fillStyle = grd;
    g.fillRect(x, top, w, base - top);
    // roof variants
    const kind = Math.floor(rnd() * 5);
    g.beginPath();
    if (kind === 0) { // pitched roof
      g.moveTo(x - 6, top); g.lineTo(x + w / 2, top - w * 0.45); g.lineTo(x + w + 6, top); g.closePath();
    } else if (kind === 1) { // dome
      g.ellipse(x + w / 2, top, w * 0.42, w * 0.38, 0, Math.PI, TAU); g.closePath();
      g.rect(x + w / 2 - 3, top - w * 0.38 - 30, 6, 30);
    } else if (kind === 2) { // mansard
      g.moveTo(x - 4, top); g.lineTo(x + w * 0.15, top - 40); g.lineTo(x + w * 0.85, top - 40); g.lineTo(x + w + 4, top); g.closePath();
    } else if (kind === 3) { // water tank on legs
      g.rect(x + w * 0.25, top - 60, w * 0.5, 44);
      g.rect(x + w * 0.3, top - 16, 4, 16); g.rect(x + w * 0.7 - 4, top - 16, 4, 16);
    } else { // spire
      g.moveTo(x + w * 0.3, top); g.lineTo(x + w / 2, top - w * 1.1); g.lineTo(x + w * 0.7, top); g.closePath();
    }
    g.fillStyle = rgba(col[0]);
    g.fill();
    // chimneys
    const nc = Math.floor(rnd() * 3);
    for (let i = 0; i < nc; i++) {
      const cx = x + 10 + rnd() * (w - 30), ch = 40 + rnd() * 70, cw = 12 + rnd() * 10;
      g.fillStyle = rgba(col[0]);
      g.fillRect(cx, top - ch, cw, ch);
      g.fillRect(cx - 3, top - ch, cw + 6, 7);
      if (opts.smoke && rnd() < 0.6) chimneys.push({ x: cx + cw / 2, y: top - ch, depth: opts.depth, s: opts.smokeScale || 1, seed: chimneys.length * 3.1 });
    }
    // rim light on the sunward (right) edge
    if (rim > 0) {
      const rg = g.createLinearGradient(x + w - 10, 0, x + w, 0);
      rg.addColorStop(0, 'rgba(255,190,110,0)');
      rg.addColorStop(1, `rgba(255,190,110,${rim})`);
      g.fillStyle = rg;
      g.fillRect(x + w - 10, top, 10, base - top);
    }
    // windows (dynamic lights are drawn later; here only dark frames)
    if (opts.windows) {
      const cols = Math.max(1, Math.floor(w / 34)), rows = Math.floor((base - top - 30) / 52);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (rnd() < 0.45) continue;
        const wx = x + 12 + c * ((w - 24) / cols), wy = top + 24 + r * 52;
        const ww = Math.min(14, (w - 24) / cols - 8), wh = 22;
        g.fillStyle = 'rgba(10,7,5,0.9)';
        g.fillRect(wx, wy, ww, wh);
        windows.push({ x: wx, y: wy, w: ww, h: wh, depth: opts.depth, seed: rnd(), warm: 0.6 + rnd() * 0.4 });
      }
    }
  }

  function bakeSky() {
    return bake((g) => {
      const s = g.createLinearGradient(0, -MG, 0, H + MG);
      s.addColorStop(0, '#16242b');
      s.addColorStop(0.25, '#3b4a4c');
      s.addColorStop(0.45, '#8a6a52');
      s.addColorStop(0.6, '#d48c4e');
      s.addColorStop(0.68, '#f3c27a');
      s.addColorStop(1, '#f6d496');
      g.fillStyle = s;
      g.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
      // sun
      const sg = g.createRadialGradient(800, 1230, 10, 800, 1230, 700);
      sg.addColorStop(0, 'rgba(255,246,210,1)');
      sg.addColorStop(0.08, 'rgba(255,226,150,0.85)');
      sg.addColorStop(0.35, 'rgba(255,180,90,0.25)');
      sg.addColorStop(1, 'rgba(255,160,80,0)');
      g.fillStyle = sg;
      g.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
      // cloud banks: stretched steam puffs, violet-grey on top, lit peach from the sun below
      const rnd = mulberry32(21);
      for (let i = 0; i < 70; i++) {
        const cy = 260 + rnd() * 820, cx = -150 + rnd() * 1400, r = 60 + rnd() * 140;
        const k = inv(260, 1080, cy);
        const col = mixc([92, 96, 108], [246, 170, 112], Math.pow(k, 1.3));
        g.globalAlpha = 0.3 + rnd() * 0.3;
        g.save();
        g.translate(cx, cy); g.scale(2.8, 0.55);
        g.drawImage(tintedPuff(i % PUFFS.length, col), -r, -r, r * 2, r * 2);
        g.restore();
        // lit underside
        g.globalAlpha = 0.3 * k;
        g.save();
        g.translate(cx, cy + r * 0.18); g.scale(2.6, 0.3);
        g.drawImage(tintedPuff((i + 2) % PUFFS.length, [255, 214, 160]), -r, -r, r * 2, r * 2);
        g.restore();
      }
      g.globalAlpha = 1;
    });
  }

  function bakeTower() {
    return bake((g) => {
      const cx = CORE.x;
      const stone = (x, y, w, h, k = 1) => {
        const sg = g.createLinearGradient(x, 0, x + w, 0);
        sg.addColorStop(0, rgba(shade([58, 42, 32], 0.7 * k)));
        sg.addColorStop(0.55, rgba(shade([82, 60, 44], k)));
        sg.addColorStop(0.92, rgba(shade([120, 84, 56], k)));
        sg.addColorStop(1, rgba(shade([230, 160, 96], k)));
        g.fillStyle = sg;
        g.fillRect(x, y, w, h);
        // brick courses
        g.strokeStyle = 'rgba(20,12,8,0.45)';
        g.lineWidth = 1.5;
        for (let yy = y + 14; yy < y + h; yy += 16) {
          g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke();
          const off = ((yy - y) / 16) % 2 ? 0 : 18;
          for (let xx = x + off; xx < x + w; xx += 36) { g.beginPath(); g.moveTo(xx, yy - 16); g.lineTo(xx, yy); g.stroke(); }
        }
      };
      const band = (y, w, h = 18) => {
        const Mb = METALS.brass;
        g.fillStyle = litGrad(g, Mb, cx - w / 2, y, w, h, 'v');
        g.fillRect(cx - w / 2, y, w, h);
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.fillRect(cx - w / 2, y + h, w, 6);
        for (let xx = cx - w / 2 + 12; xx < cx + w / 2; xx += 28) rivet(g, xx, y + h / 2, 3.2, Mb);
      };
      // base with buttresses
      stone(cx - 190, 1080, 380, 700);
      stone(cx - 240, 1300, 60, 480, 0.8);
      stone(cx + 180, 1300, 60, 480, 0.95);
      // mid shaft
      stone(cx - 160, 790, 320, 300);
      // clock housing
      stone(cx - 200, 450, 400, 345);
      // belfry
      stone(cx - 140, 330, 280, 125);
      for (let i = 0; i < 3; i++) {
        const ax = cx - 100 + i * 80;
        g.fillStyle = '#120c08';
        g.beginPath(); g.moveTo(ax - 24, 450); g.lineTo(ax - 24, 370); g.arc(ax, 370, 24, Math.PI, 0); g.lineTo(ax + 24, 450); g.closePath(); g.fill();
      }
      // spire: verdigris copper
      const sp = g.createLinearGradient(cx - 150, 0, cx + 150, 0);
      sp.addColorStop(0, '#1d3a38'); sp.addColorStop(0.55, '#3f6e68'); sp.addColorStop(0.9, '#6f9a8a'); sp.addColorStop(1, '#e7b98a');
      g.fillStyle = sp;
      g.beginPath(); g.moveTo(cx - 165, 335); g.lineTo(cx, 120); g.lineTo(cx + 165, 335); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(10,25,24,0.5)';
      g.lineWidth = 2;
      for (let k = 1; k < 8; k++) { const yy = lerp(335, 120, k / 8); const ww = lerp(165, 0, k / 8); g.beginPath(); g.moveTo(cx - ww, yy); g.lineTo(cx + ww, yy); g.stroke(); }
      // lightning rod + orb
      g.fillStyle = rgba(METALS.brass.dk);
      g.fillRect(cx - 3, 40, 6, 90);
      rivet(g, cx, 70, 13, METALS.brass);
      band(1080, 400); band(790, 340); band(450, 420, 22); band(330, 300);
      // porthole for the pendulum
      g.fillStyle = '#0c0805';
      g.beginPath(); g.arc(cx, 940, 82, 0, TAU); g.fill();
      // corner pilasters on the clock housing with gear medallions
      for (const sx of [-1, 1]) {
        const px = cx + sx * 182;
        g.fillStyle = litGrad(g, METALS.brass, px - 16, 470, 32, 300, 'h');
        g.fillRect(px - 16, 470, 32, 310);
      }
      // gas lamps on the base
      for (const sx of [-1, 1]) {
        g.fillStyle = rgba(METALS.brass.dk);
        g.fillRect(cx + sx * 150 - 4, 1180, 8, 60);
      }
    });
  }

  function init() {
    drive = integrator(omega, 4, 10.5);
    propDrive = integrator((t) => 14 * (1 - 0.6 * seg(t, B.cityWave[0], B.cityWave[1])), 4, 10.5);
    sky = bakeSky();
    far = bake((g) => {
      const rnd = mulberry32(5);
      let x = -MG;
      while (x < W + MG) {
        const w = 60 + rnd() * 110;
        building(g, x, w, 1180 + rnd() * 160, H + MG, rnd, [[150, 112, 92], [170, 128, 100]], { rim: 0.15, depth: 0.3 });
        x += w - 4;
      }
      // haze
      const hz = g.createLinearGradient(0, 1100, 0, 1500);
      hz.addColorStop(0, 'rgba(246,200,140,0.35)'); hz.addColorStop(1, 'rgba(246,200,140,0)');
      g.fillStyle = hz; g.fillRect(-MG, 1100, W + MG * 2, 400);
    });
    mid = bake((g) => {
      const rnd = mulberry32(9);
      let x = -MG;
      while (x < W + MG) {
        const w = 90 + rnd() * 130;
        const top = 1280 + rnd() * 200;
        building(g, x, w, top, H + MG, rnd, [[64, 44, 34], [36, 25, 19]], { rim: 0.5, windows: true, smoke: true, depth: 0.6, smokeScale: 0.8 });
        x += w + rnd() * 10;
      }
    });
    tower = bakeTower();
    fg = bake((g) => {
      // foreground rooftops: slate roof planes, chimney pots, a railing and pipes
      const roof = (pts, col) => {
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath();
        const rg = g.createLinearGradient(0, pts[0][1] - 200, 0, H + MG);
        rg.addColorStop(0, rgba(col[0])); rg.addColorStop(1, rgba(col[1]));
        g.fillStyle = rg; g.fill();
      };
      roof([[-MG, 1650], [380, 1560], [560, 1700], [560, H + MG], [-MG, H + MG]], [[46, 34, 28], [16, 11, 8]]);
      roof([[480, 1740], [820, 1610], [W + MG, 1690], [W + MG, H + MG], [480, H + MG]], [[40, 30, 24], [14, 10, 7]]);
      // slate courses
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 2;
      for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(-MG, 1680 + k * 26); g.lineTo(560, 1720 + k * 26); g.stroke(); }
      // warm rim on ridges
      g.strokeStyle = 'rgba(255,190,110,0.65)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-MG, 1650); g.lineTo(380, 1560); g.lineTo(560, 1700); g.stroke();
      g.beginPath(); g.moveTo(480, 1740); g.lineTo(820, 1610); g.lineTo(W + MG, 1690); g.stroke();
      // chimney stacks
      const stack = (x, y, w, h) => {
        const sg = g.createLinearGradient(x, 0, x + w, 0);
        sg.addColorStop(0, '#2a1a12'); sg.addColorStop(0.7, '#5a3a28'); sg.addColorStop(1, '#c48050');
        g.fillStyle = sg; g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5;
        for (let yy = y + 12; yy < y + h; yy += 13) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
        for (let i = 0; i < 2; i++) {
          const px = x + 10 + i * (w / 2);
          g.fillStyle = litGrad(g, METALS.copper, px, y - 50, 24, 50, 'h');
          g.fillRect(px, y - 46, 22, 46);
          g.fillRect(px - 4, y - 50, 30, 8);
          chimneys.push({ x: px + 11, y: y - 50, depth: 1.35, s: 1.6, seed: 50 + i + x });
        }
      };
      stack(160, 1430, 110, 180);
      stack(860, 1520, 120, 140);
      // railing
      g.strokeStyle = rgba(METALS.iron.base); g.lineWidth = 5;
      g.beginPath(); g.moveTo(560, 1640); g.lineTo(1100, 1560); g.stroke();
      for (let i = 0; i < 12; i++) { const xx = 580 + i * 45; g.lineWidth = 3; g.beginPath(); g.moveTo(xx, 1640 - (xx - 560) * 0.148); g.lineTo(xx, 1700 - (xx - 560) * 0.1); g.stroke(); }
      drawPipe(g, [[-MG, 1820], [300, 1820], [360, 1760], [700, 1760]], 18, dimMetal(METALS.brass, 0.7));
    });
  }

  // ---- dynamic pieces ------------------------------------------------------------------
  const coreAt = (t) => {
    const [f0, f1] = B.cityFlicker;
    if (t < f0) return 1;
    if (t >= f1) return 0;
    const u = inv(f0, f1, t);
    const n = noise1(t * 26, 7) * 0.5 + 0.5;
    const on = n > u * 0.9 ? 1 : 0.15;
    return on * (1 - u * 0.6);
  };
  const waveR = (t) => lerp(0, 2300, seg(t, B.cityWave[0], B.cityWave[1], 'power1.in'));

  function pendulum(t) {
    const T = B.cityTicks;
    const amp = (tt) => (tt < B.cityDark ? 0.24 : lerp(0.24, 0.05, inv(B.cityDark, T[T.length - 1], tt)));
    if (t <= T[0]) {
      const ph = (T[0] - t) / 0.5;
      return amp(t) * Math.cos(Math.PI * ph);
    }
    for (let i = 0; i < T.length - 1; i++) {
      if (t < T[i + 1]) {
        const u = (t - T[i]) / (T[i + 1] - T[i]);
        const s = i % 2 === 0 ? 1 : -1;
        return s * lerp(amp(T[i]), amp(T[i + 1]), u) * Math.cos(Math.PI * u) * (u < 0.5 ? 1 : 1);
      }
    }
    // after the last tick: one weak half swing back to rest, then still
    const u = inv(T[T.length - 1], T[T.length - 1] + 0.9, t);
    const s = (T.length - 1) % 2 === 0 ? 1 : -1;
    return s * 0.05 * Math.cos(Math.PI * 0.5 * EZ('sine.inOut')(u)) * (1 - u * 0.2);
  }

  function draw(ctx, t, shake) {
    const lt = t - 4;
    const zoom = lerp(1.0, 1.05, seg(t, 4, 10, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(10, -10, seg(t, 4, 10, 'sine.inOut')), lerp(0, -16, seg(t, 4, 10, 'sine.inOut')), shake);
    const core = coreAt(t);
    const R = waveR(t);
    const after = t >= B.cityWave[0];

    layer(ctx, cam, 0.12, () => {
      ctx.drawImage(sky, -MG, -MG);
      // dawn shafts fanning up from the sun behind the skyline
      godRays(ctx, 800, 1230, -1.95, 1500, 150, [255, 200, 130], 0.16 * (1 - 0.7 * seg(t, B.cityWave[0], B.cityWave[1])), 7, 3, t);
    });
    // far airship
    layer(ctx, cam, 0.3, () => {
      drawAirship(ctx, 900 - lt * 14, 330, 0.26, t, { flip: true, seed: 2, env: [150, 112, 88], lights: R > 900 ? 0 : 1 });
      ctx.drawImage(far, -MG, -MG);
    });
    layer(ctx, cam, 0.6, () => {
      ctx.drawImage(mid, -MG, -MG);
      for (const w of windows) {
        const d = Math.hypot(w.x - CORE.x, w.y - CORE.y);
        const on = d > R ? 1 : clamp((d - R + 120) / 120);
        const fl = 0.85 + 0.15 * noise1(t * 3 + w.seed * 50, 1);
        ctx.fillStyle = rgba(mixc([40, 44, 46], [255, 190, 100], on * w.warm * fl));
        ctx.fillRect(w.x, w.y, w.w, w.h);
        if (on > 0.05 && w.seed > 0.6) drawGlow(ctx, w.x + w.w / 2, w.y + w.h / 2, 26, [255, 170, 80], 0.25 * on);
      }
      for (const c of chimneys) if (c.depth === 0.6) {
        steam(ctx, t, { x: c.x, y: c.y, dir: -1.75, speed: 30, spread: 0.3, rate: 3, life: 6, r0: 8 * c.s, r1: 70 * c.s, seed: c.seed, alpha: 0.32, buoy: 4, wind: 14, turb: 0.7 });
      }
    });
    // big airship (mid distance)
    layer(ctx, cam, 0.75, () => {
      drawAirship(ctx, 170 + lt * 18, 470, 0.62, t, { seed: 0, env: [176, 126, 82], prop: propDrive(t), lights: R > 700 ? 0 : 1, rim: 1 });
    });
    // clock tower
    layer(ctx, cam, 0.85, () => {
      ctx.drawImage(tower, -MG, -MG);
      // pendulum in the porthole
      ctx.save();
      ctx.beginPath(); ctx.arc(CORE.x, 940, 80, 0, TAU); ctx.clip();
      const pg = ctx.createRadialGradient(CORE.x, 920, 10, CORE.x, 940, 90);
      pg.addColorStop(0, rgba(mixc([60, 64, 66], [120, 80, 40], core * 0.7 + 0.3 * (1 - inv(6.35, 8, t)))));
      pg.addColorStop(1, '#0a0705');
      ctx.fillStyle = pg; ctx.fillRect(CORE.x - 90, 850, 180, 180);
      const pa = pendulum(t);
      ctx.translate(CORE.x, 860);
      ctx.rotate(pa);
      ctx.fillStyle = cylGrad(ctx, METALS.brass, -4, 0, 4, 0);
      ctx.fillRect(-3, 0, 6, 110);
      const bob = ctx.createRadialGradient(-6, 104, 2, 0, 110, 26);
      bob.addColorStop(0, rgba(METALS.gold.hi)); bob.addColorStop(0.5, rgba(metal('gold', 'dull', 1 - core * 0.6 - (t < B.cityDark ? 0.4 : 0)).base)); bob.addColorStop(1, rgba(METALS.brass.edge));
      ctx.fillStyle = bob;
      ctx.beginPath(); ctx.arc(0, 112, 24, 0, TAU); ctx.fill();
      ctx.restore();
      // porthole rim
      ctx.strokeStyle = litGrad(ctx, METALS.brass, CORE.x - 86, 854, 172, 172);
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(CORE.x, 940, 84, 0, TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rivet(ctx, CORE.x + Math.cos(a) * 84, 940 + Math.sin(a) * 84, 3.2, METALS.brass); }
      // the clock face, its gear train and the golden core
      const ticks = B.cityTicks.filter((x) => x <= t).length;
      const minute = -Math.PI / 2 - 0.06 + ticks * 0.0065 + shudder(t, B.cityTicks[B.cityTicks.length - 1], 0.004, 9, 8);
      drawClockFace(ctx, CORE.x, CORE.y, FACE_R, {
        train: clockTrain, drive: drive(t) + shudder(t, B.cityDark + 0.1, 0.03, 10, 9), core, dull: 1 - core,
        hour: Math.PI / 2 - 0.02, minute, t,
      });
      // lamps on the tower base
      for (const sx of [-1, 1]) {
        const lx = CORE.x + sx * 150, ly = 1170;
        const on = R > Math.hypot(lx - CORE.x, ly - CORE.y) ? 0 : 1;
        ctx.fillStyle = rgba(mixc([50, 54, 56], [255, 210, 120], on));
        ctx.beginPath(); ctx.arc(lx, ly, 13, 0, TAU); ctx.fill();
        drawGlow(ctx, lx, ly, 90, [255, 170, 70], 0.5 * on);
      }
      // the core's light spilling over the tower and the dawn haze
      drawGlow(ctx, CORE.x, CORE.y, 420, [255, 180, 80], 0.35 * core);
    });
    // birds crossing
    layer(ctx, cam, 0.9, () => {
      for (let i = 0; i < 5; i++) {
        const bx = -60 + (lt * (70 + i * 9) + i * 140) % 1300, by = 760 + i * 34 + Math.sin(lt * 1.3 + i) * 10;
        drawBird(ctx, bx, by, 0.9 + (i % 2) * 0.3, lt * 11 + i * 2, 'rgba(30,20,14,0.85)');
      }
    });
    layer(ctx, cam, 1.35, () => {
      for (const c of chimneys) if (c.depth === 1.35) {
        steam(ctx, t, { x: c.x, y: c.y, dir: -1.65, speed: 50, spread: 0.3, rate: 4, life: 5, r0: 14, r1: 160, seed: c.seed, alpha: 0.4, buoy: 6, wind: 22 });
      }
      ctx.drawImage(fg, -MG, -MG);
      dust(ctx, t, { x: 0, y: 900, w: W, h: 1000 }, 40, 11, after ? [190, 205, 205] : [255, 210, 150], 2.0, 0.4);
    });

    // dawn warmth before; the cold wave rolls out from the core
    const coldAmt = 0.82;
    applyGrade(ctx, 0, 0.6 * (1 - 0.5 * seg(t, B.cityFlicker[0], B.cityDark)), null);
    if (R > 0) {
      const z = cam.zoom * 0.85 + 0.15; // approximate screen position of the core
      const sx = W / 2 + (CORE.x - W / 2 - cam.x * 0.85) * z, sy = H / 2 + (CORE.y - H / 2 - cam.y * 0.85) * z;
      applyGrade(ctx, coldAmt, 0, (g) => {
        const rg = g.createRadialGradient(sx, sy, Math.max(0, R - 360), sx, sy, R);
        rg.addColorStop(0, 'rgba(0,0,0,1)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, W, H);
      });
      // a faint bright rim on the wave front
      if (t < B.cityWave[1]) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const rg = ctx.createRadialGradient(sx, sy, Math.max(0, R - 120), sx, sy, R + 40);
        rg.addColorStop(0, 'rgba(150,210,210,0)');
        rg.addColorStop(0.7, 'rgba(150,210,210,0.5)');
        rg.addColorStop(1, 'rgba(150,210,210,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }
  }

  return { init, draw };
})();
