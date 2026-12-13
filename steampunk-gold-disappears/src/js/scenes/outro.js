// 0:34-0:38 OUTRO — gears assemble themselves into the Miran Gold logo. The supplied logo
// (src/assets/logo.png) is the base: its emblem keeps its exact shape and proportions, gets a
// warm brass/gold metal treatment, and its thin gold ring is rebuilt as a riveted brass gear
// bezel. An iris opens to reveal it, the MIRAN GOLD wordmark is engraved below, and a brass
// plate brings in the call to action. The last 1.5s hold with drifting steam and a glint.
'use strict';

const OutroScene = (() => {
  const B = TL.B;
  const MG = 140;
  const L = { x: 540, y: 740 };
  const S = 640; // logo image display size
  const RIM = 300; // bezel inner radius (sits where the original thin ring was)
  const m = (2 * 340) / 72; // bezel module: 72 teeth on a 340px pitch radius
  const train = makeTrain('outro.bezel', [
    { id: 'ring', N: 72, m, x: L.x, y: L.y, style: 'ring', rimIn: RIM, filigree: true },
    { id: 's0', N: 14, mesh: 'ring', dir: -Math.PI * 0.75, style: 'spokes', spokes: 5 },
    { id: 's1', N: 14, mesh: 'ring', dir: -Math.PI * 0.25, style: 'spokes', spokes: 5 },
    { id: 's2', N: 14, mesh: 'ring', dir: Math.PI * 0.75, style: 'holes', spokes: 5 },
    { id: 's3', N: 14, mesh: 'ring', dir: Math.PI * 0.25, style: 'holes', spokes: 5 },
  ]);
  const back = makeTrain('outro.back', [
    { id: 'g1', N: 40, m: 16, x: 120, y: 260, style: 'spokes', spokes: 6 },
    { id: 'g2', N: 24, mesh: 'g1', dir: 0.35, style: 'holes' },
    { id: 'g3', N: 36, m: 16, x: 980, y: 1620, style: 'spokes', spokes: 5 },
    { id: 'g4', N: 20, mesh: 'g3', dir: -2.6, style: 'holes' },
  ]);
  let bg, emblem, drive;

  // the bezel ring starts turning (slowly) once everything has locked
  const omega = (t) => 0.1 * seg(t, B.ouLock + 0.1, B.ouLock + 1.0, 'power2.inOut');

  async function init() {
    drive = integrator(omega, 34, 38.1);
    const img = new Image();
    img.src = 'assets/logo.png';
    await img.decode();
    // brass-treated emblem (static, rendered once)
    emblem = makeCanvas(S, S);
    const g = emblem.getContext('2d');
    const er = S * 0.466;
    g.save();
    g.beginPath(); g.arc(S / 2, S / 2, er, 0, TAU); g.clip();
    g.drawImage(img, 0, S * 0.0073, S, S); // the source ring is centred 7px above the image centre
    // warm brass toning: the brushed-steel brain becomes aged nickel-brass, the gold stays gold
    g.globalCompositeOperation = 'soft-light';
    const tg = g.createLinearGradient(0, 0, S, S);
    tg.addColorStop(0, 'rgba(255,214,140,0.75)');
    tg.addColorStop(1, 'rgba(150,96,36,0.75)');
    g.fillStyle = tg; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.14;
    g.drawImage(TEX.brushed, 0, 0, S, S);
    g.globalAlpha = 1;
    // engraved backplate texture in the dark field: fine concentric lines
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(181,137,59,0.07)';
    g.lineWidth = 1;
    for (let r = 20; r < er; r += 7) { g.beginPath(); g.arc(S / 2, S / 2, r, 0, TAU); g.stroke(); }
    // inner shadow under the bezel
    g.globalCompositeOperation = 'source-over';
    const sh = g.createRadialGradient(S / 2, S / 2, er * 0.82, S / 2, S / 2, er);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.7)');
    g.fillStyle = sh; g.fillRect(0, 0, S, S);
    g.restore();

    bg = makeCanvas(W + MG * 2, H + MG * 2);
    const b = bg.getContext('2d');
    b.translate(MG, MG);
    b.fillStyle = '#0d0906';
    b.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
    drawPlateWall(b, -MG, -MG, W + MG * 2, H + MG * 2, { M: dimMetal(METALS.bronze, 0.5), cols: 4, rows: 8, seed: 33, rivetGap: 50, drips: 12 });
    const wg = b.createRadialGradient(L.x, L.y, 60, L.x, L.y, 900);
    wg.addColorStop(0, 'rgba(255,180,90,0.3)'); wg.addColorStop(1, 'rgba(255,180,90,0)');
    b.globalCompositeOperation = 'lighter';
    b.fillStyle = wg; b.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
  }

  function wedge(ctx, a0, a1) {
    ctx.beginPath();
    ctx.moveTo(L.x, L.y);
    ctx.arc(L.x, L.y, 420, a0, a1);
    ctx.closePath();
  }

  function closedIris(ctx, open) {
    // brass diaphragm inside the bezel; open: 0 closed .. 1 fully open
    const R = RIM + 4;
    if (open >= 1) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(L.x, L.y, R, 0, TAU); ctx.clip();
    const n = 8, a = EZ('power2.inOut')(open) * R * 1.05, rot = open * 1.1;
    for (let i = 0; i < n; i++) {
      const th = rot + (i / n) * TAU;
      const u = [Math.cos(th), Math.sin(th)], tv = [-u[1], u[0]];
      const T = [L.x + u[0] * a, L.y + u[1] * a];
      const A = [T[0] - tv[0] * 60, T[1] - tv[1] * 60], Bp = [T[0] + tv[0] * 700, T[1] + tv[1] * 700];
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]); ctx.lineTo(Bp[0] + u[0] * 700, Bp[1] + u[1] * 700); ctx.lineTo(A[0] + u[0] * 700, A[1] + u[1] * 700); ctx.closePath();
      const M = dimMetal(METALS.brass, 0.75 + 0.25 * hash1(i * 5));
      const g = ctx.createLinearGradient(T[0], T[1], T[0] + u[0] * R, T[1] + u[1] * R);
      g.addColorStop(0, rgba(M.hi)); g.addColorStop(0.1, rgba(M.base)); g.addColorStop(1, rgba(M.edge));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = rgba(M.hi, 0.8); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]); ctx.stroke();
    }
    // every blade's edge reads as a seam (a closed diaphragm shows its spiral)
    for (let i = 0; i < n; i++) {
      const th = rot + (i / n) * TAU;
      const u = [Math.cos(th), Math.sin(th)], tv = [-u[1], u[0]];
      const T = [L.x + u[0] * a, L.y + u[1] * a];
      ctx.strokeStyle = 'rgba(30,18,6,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(T[0] + u[0] * 2, T[1] + u[1] * 2); ctx.lineTo(T[0] + tv[0] * 700 + u[0] * 2, T[1] + tv[1] * 700 + u[1] * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,180,0.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(T[0], T[1]); ctx.lineTo(T[0] + tv[0] * 700, T[1] + tv[1] * 700); ctx.stroke();
    }
    rivet(ctx, L.x, L.y, 10 * (1 - open), METALS.brass);
    ctx.restore();
  }

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.04, seg(t, 34, B.ouHold, 'power2.out'));
    const cam = makeCam(zoom, 0, lerp(8, 0, seg(t, 34, B.ouHold, 'power2.out')), shake);
    const ringA = drive(t);
    train.update(ringA);
    back.update(t * 0.12);
    const locked = t >= B.ouLock;

    layer(ctx, cam, 0.4, () => {
      ctx.drawImage(bg, -MG, -MG);
      for (const g of back.gears) drawGear(ctx, g, { M: dimMetal(METALS.brass, 0.32), detail: 0.4, shadow: 6 });
    });

    layer(ctx, cam, 1.0, () => {
      const G = train.byId;
      // glow behind the emblem
      const reveal = seg(t, B.ouIris[0], B.ouIris[1], 'power2.inOut');
      drawGlow(ctx, L.x, L.y, 620, [255, 176, 80], (0.2 + 0.25 * reveal) * (0.92 + 0.08 * Math.sin(t * 2.2)));
      // emblem + iris
      const irisIn = seg(t, 34.2, 34.55, 'power3.out');
      if (irisIn > 0) {
        ctx.save();
        ctx.globalAlpha = irisIn;
        if (reveal > 0) ctx.drawImage(emblem, L.x - S / 2, L.y - S / 2);
        ctx.translate(L.x, L.y); ctx.scale(0.6 + 0.4 * irisIn, 0.6 + 0.4 * irisIn); ctx.translate(-L.x, -L.y);
        closedIris(ctx, reveal);
        ctx.restore();
      }
      // small gears flying into mesh with the bezel
      ['s0', 's1', 's2', 's3'].forEach((id, j) => {
        const tb = B.ouGears[4 + (j >> 1)];
        const p = seg(t, tb - 0.4, tb, 'power3.out');
        if (p <= 0) return;
        const g = G[id];
        const dir = Math.atan2(g.y - L.y, g.x - L.x);
        const off = (1 - p) * 900;
        const settle = shudder(t, tb, 4, 9, 14);
        drawGear(ctx, g, { x: g.x + Math.cos(dir) * (off + settle), y: g.y + Math.sin(dir) * (off + settle), ang: g.angle + (1 - p) * 6 * (j % 2 ? 1 : -1), M: METALS.copper, detail: 1 });
      });
      // the bezel: four quarter segments that slide in and click together
      for (let k = 0; k < 4; k++) {
        const tb = B.ouGears[k];
        const p = seg(t, tb - 0.42, tb, 'power3.out');
        if (p <= 0) continue;
        const a0 = -Math.PI / 4 + k * Math.PI / 2, a1 = a0 + Math.PI / 2;
        const mid = (a0 + a1) / 2;
        const off = (1 - p) * 1000 + shudder(t, tb, 5, 9, 14);
        const rot = (1 - p) * -1.4;
        ctx.save();
        ctx.translate(Math.cos(mid) * off, Math.sin(mid) * off);
        ctx.translate(L.x, L.y); ctx.rotate(rot); ctx.translate(-L.x, -L.y);
        wedge(ctx, a0, a1);
        ctx.clip();
        drawGear(ctx, G.ring, { M: METALS.brass, detail: 1, shadow: 8 });
        ctx.restore();
        // seam line between segments until they lock
        if (!locked) {
          const sa = a0;
          ctx.save();
          ctx.translate(Math.cos(mid) * off, Math.sin(mid) * off);
          ctx.strokeStyle = 'rgba(20,12,4,0.8)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(L.x + Math.cos(sa) * RIM, L.y + Math.sin(sa) * RIM); ctx.lineTo(L.x + Math.cos(sa) * 352, L.y + Math.sin(sa) * 352); ctx.stroke();
          ctx.restore();
        }
      }
      // rivets on the bezel face + the lock flash
      if (locked) {
        for (let i = 0; i < 24; i++) {
          const a = ringA + i / 24 * TAU;
          rivet(ctx, L.x + Math.cos(a) * (RIM + 13), L.y + Math.sin(a) * (RIM + 13), 4.2, METALS.brass);
        }
        const fl = 1 - inv(B.ouLock, B.ouLock + 0.45, t);
        if (fl > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255,226,160,${0.8 * fl})`;
          ctx.lineWidth = 10 * fl + 2;
          ctx.beginPath(); ctx.arc(L.x, L.y, 326, 0, TAU); ctx.stroke();
          ctx.restore();
          drawGlow(ctx, L.x, L.y, 500, [255, 210, 130], 0.35 * fl);
        }
      }
      // glint sweeping across the logo
      const gp = inv(B.ouGlint[0], B.ouGlint[1], t);
      if (gp > 0 && gp < 1) {
        ctx.save();
        ctx.beginPath(); ctx.arc(L.x, L.y, 352, 0, TAU); ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        const gx = lerp(L.x - 520, L.x + 520, EZ('power2.inOut')(gp));
        ctx.translate(gx, L.y); ctx.rotate(0.45);
        const gg = ctx.createLinearGradient(-70, 0, 70, 0);
        gg.addColorStop(0, 'rgba(255,240,200,0)'); gg.addColorStop(0.5, 'rgba(255,246,220,0.55)'); gg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = gg; ctx.fillRect(-70, -500, 140, 1000);
        ctx.restore();
      }
      // star glint on the arrow tip when the sweep passes ("ting")
      const tg = B.ouGlint[0] + 0.25;
      const ga = Math.max(0, 1 - Math.abs(t - tg - 0.12) / 0.3);
      if (ga > 0) {
        const ax = L.x + (865 / 964 - 0.5) * S, ay = L.y + (470 / 964 - 0.5) * S;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [w2, rot] of [[90, 0], [60, Math.PI / 2], [34, Math.PI / 4], [34, -Math.PI / 4]]) {
          ctx.save(); ctx.translate(ax, ay); ctx.rotate(rot + (t - tg) * 0.8);
          const g2 = ctx.createLinearGradient(-w2, 0, w2, 0);
          g2.addColorStop(0, 'rgba(255,240,200,0)'); g2.addColorStop(0.5, `rgba(255,252,235,${ga})`); g2.addColorStop(1, 'rgba(255,240,200,0)');
          ctx.fillStyle = g2; ctx.fillRect(-w2, -2, w2 * 2, 4);
          ctx.restore();
        }
        ctx.restore();
        drawGlow(ctx, ax, ay, 70, [255, 230, 170], 0.7 * ga);
      }
      // wordmark: MIRAN GOLD, engraved brass (English letters, exact spelling)
      const wp = seg(t, B.ouWordmark, B.ouWordmark + 0.5, 'power3.out');
      if (wp > 0) {
        const wy = 1190 + (1 - wp) * 14;
        ctx.save();
        ctx.beginPath(); ctx.rect(L.x - 420 * wp, wy - 70, 840 * wp, 140); ctx.clip();
        ctx.font = '900 70px Cinzel';
        ctx.letterSpacing = '14px';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'ltr';
        const txt = 'MIRAN GOLD';
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(txt, L.x + 7 + 2, wy + 4);
        const fg = ctx.createLinearGradient(0, wy - 36, 0, wy + 36);
        fg.addColorStop(0, '#FFF3C4'); fg.addColorStop(0.42, '#E8B84A'); fg.addColorStop(0.52, '#9A6A1E'); fg.addColorStop(0.7, '#D9A23A'); fg.addColorStop(1, '#F6D27A');
        ctx.fillStyle = fg;
        ctx.fillText(txt, L.x + 7, wy);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,248,220,0.35)';
        ctx.strokeText(txt, L.x + 7, wy - 1);
        ctx.restore();
        // brass rules either side
        const rl = 230 * wp;
        for (const sgn of [-1, 1]) {
          const x0 = L.x + sgn * 300, x1 = x0 + sgn * rl * 0.4;
          ctx.strokeStyle = litGrad(ctx, METALS.brass, Math.min(x0, x1), wy + 54, Math.abs(x1 - x0) + 1, 4, 'h');
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(L.x - sgn * 0 + sgn * 120, wy + 56); ctx.lineTo(L.x + sgn * (120 + rl), wy + 56); ctx.stroke();
          rivet(ctx, L.x + sgn * (120 + rl), wy + 56, 5 * wp, METALS.brass);
        }
      }
    });

    layer(ctx, cam, 1.3, () => {
      // gentle steam drifting up from below for the whole outro (and through the hold)
      steam(ctx, t, { x: 120, y: 1950, dir: -1.45, speed: 80, spread: 0.5, rate: 3, life: 5, r0: 60, r1: 260, t0: 31, seed: 21, alpha: 0.22, buoy: 10, wind: 8 });
      steam(ctx, t, { x: 980, y: 1950, dir: -1.7, speed: 80, spread: 0.5, rate: 3, life: 5, r0: 60, r1: 260, t0: 31, seed: 29, alpha: 0.22, buoy: 10, wind: -8 });
      steam(ctx, t, { x: 1040, y: 1240, dir: -2.4, speed: 300, spread: 0.3, rate: 16, life: 2.2, r0: 16, r1: 200, t0: B.ouHold, t1: B.ouHold + 0.6, seed: 37, alpha: 0.28, buoy: 30 });
      dust(ctx, t, { x: 0, y: 0, w: W, h: H }, 50, 61, [255, 214, 150], 2.0, 0.45);
    });
    lightPool(ctx, L.x, L.y, 320, 1500, [60, 46, 36], 0.8);
    applyGrade(ctx, 0, 0.5, null);
  }

  return { init, draw, train };
})();
