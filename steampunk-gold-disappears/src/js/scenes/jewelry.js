// 0:24-0:30 SCENE 4 — a jeweller's window. Crown, necklaces and rings lose their shine, turn
// to grey dust and collapse softly onto the velvet; the shopkeeper automaton's eye-lens dims.
'use strict';

const JewelryScene = (() => {
  const B = TL.B;
  const MG = 140;
  let bg, velvet, frame;
  const items = [];
  const DS = 1.3; // display scale

  function bake(w, h, fn) {
    const c = makeCanvas(w, h);
    fn(c.getContext('2d'));
    return c;
  }

  // ---- jewellery drawings (into sprites) --------------------------------------------
  function gem(g, x, y, r, col, M, grey) {
    const c = grey ? [120, 124, 124] : col;
    g.fillStyle = rgba(M.dk);
    g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.fill();
    const gg = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    gg.addColorStop(0, rgba(mixc(c, [255, 255, 255], 0.7)));
    gg.addColorStop(0.5, rgba(c));
    gg.addColorStop(1, rgba(shade(c, 0.35)));
    g.fillStyle = gg;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  }
  function drawCrown(g, M, grey) {
    const cx = 160, by = 200;
    // points
    g.beginPath();
    g.moveTo(30, by);
    const pts = [[30, 70], [80, 120], [160, 30], [240, 120], [290, 70]];
    g.lineTo(30, 110);
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      g.lineTo(px, py);
      if (i < pts.length - 1) { const [nx, ny] = pts[i + 1]; g.quadraticCurveTo((px + nx) / 2, Math.max(py, ny) + 40, nx, ny); }
    }
    g.lineTo(290, by);
    g.closePath();
    g.fillStyle = litGrad(g, M, 30, 30, 260, 180);
    g.fill();
    g.strokeStyle = rgba(M.edge, 0.8); g.lineWidth = 2; g.stroke();
    // band
    g.fillStyle = litGrad(g, M, 24, 150, 272, 56, 'v');
    g.beginPath(); roundRect(g, 24, 150, 272, 56, 10); g.fill();
    g.strokeStyle = rgba(M.edge); g.stroke();
    // engraved scroll on the band
    g.strokeStyle = rgba(M.dk, 0.8); g.lineWidth = 1.5;
    for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(44 + k * 33, 178, 10, Math.PI * 0.2, Math.PI * 1.6); g.stroke(); }
    for (const [px, py] of pts) {
      const og = g.createRadialGradient(px - 4, py - 16, 2, px, py - 12, 13);
      og.addColorStop(0, grey ? '#d8d8d4' : '#fffaf0'); og.addColorStop(1, grey ? '#7c7f80' : '#c8b898');
      g.fillStyle = og;
      g.beginPath(); g.arc(px, py - 12, 12, 0, TAU); g.fill();
    }
    gem(g, cx, 178, 16, [200, 40, 50], M, grey);
    gem(g, 80, 178, 10, [40, 140, 140], M, grey);
    gem(g, 240, 178, 10, [40, 140, 140], M, grey);
    gem(g, 160, 92, 12, [200, 40, 50], M, grey);
  }
  function drawNecklace(g, M, grey) {
    // a chain hanging in a catenary-like curve with a pendant
    const n = 34;
    for (let i = 0; i <= n; i++) {
      const v = (i / n - 0.5) * Math.PI;
      const x = 130 + Math.sin(v) * (44 + 40 * Math.cos(v));
      const yy = 26 + 164 * Math.cos(v);
      const lg = g.createRadialGradient(x - 2, yy - 2, 1, x, yy, 7);
      lg.addColorStop(0, rgba(M.hi)); lg.addColorStop(0.6, rgba(M.base)); lg.addColorStop(1, rgba(M.dk));
      g.fillStyle = lg;
      g.beginPath(); g.ellipse(x, yy, 7, 5, v + (i % 2) * 0.9, 0, TAU); g.fill();
      g.strokeStyle = rgba(M.edge, 0.7); g.lineWidth = 1; g.stroke();
    }
    // pendant
    const px = 130, py = 188;
    g.fillStyle = litGrad(g, M, px - 30, py, 60, 80);
    g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + 40, py + 30, px + 26, py + 70, px, py + 82); g.bezierCurveTo(px - 26, py + 70, px - 40, py + 30, px, py); g.fill();
    g.strokeStyle = rgba(M.edge); g.lineWidth = 2; g.stroke();
    gem(g, px, py + 44, 15, [40, 150, 140], M, grey);
  }
  function drawRing(g, M, grey) {
    g.lineWidth = 16;
    const rg = g.createLinearGradient(10, 30, 110, 110);
    rg.addColorStop(0, rgba(M.hi)); rg.addColorStop(0.3, rgba(M.base)); rg.addColorStop(0.7, rgba(M.dk)); rg.addColorStop(1, rgba(M.lt));
    g.strokeStyle = rgba(M.edge);
    g.beginPath(); g.ellipse(60, 70, 42, 30, 0, 0, TAU); g.stroke();
    g.lineWidth = 12;
    g.strokeStyle = rg;
    g.beginPath(); g.ellipse(60, 70, 42, 30, 0, 0, TAU); g.stroke();
    // setting + stone
    g.fillStyle = litGrad(g, M, 44, 20, 32, 26);
    g.fillRect(48, 30, 24, 16);
    const c = grey ? [190, 194, 194] : [245, 250, 255];
    g.fillStyle = rgba(c);
    g.beginPath(); g.moveTo(42, 30); g.lineTo(78, 30); g.lineTo(70, 14); g.lineTo(50, 14); g.closePath(); g.fill();
    g.fillStyle = rgba(shade(c, 0.7));
    g.beginPath(); g.moveTo(50, 14); g.lineTo(60, 30); g.lineTo(70, 14); g.closePath(); g.fill();
  }

  function makeItem(kind, x, y, w, h, floorY, tc, glints) {
    const drawFn = { crown: drawCrown, necklace: drawNecklace, ring: drawRing }[kind];
    // sprites are baked at 2x: the display is shown enlarged
    const gold = bake(w * 2, h * 2, (g) => { g.scale(2, 2); drawFn(g, METALS.gold, false); });
    const dull = bake(w * 2, h * 2, (g) => { g.scale(2, 2); drawFn(g, METALS.dull, true); });
    // particle grid from the grey sprite
    const d = dull.getContext('2d').getImageData(0, 0, w * 2, h * 2).data;
    const parts = [];
    const step = kind === 'ring' ? 2.5 : 3;
    for (let py = 0; py < h; py += step) for (let px = 0; px < w; px += step) {
      const i = (Math.round(py * 2) * w * 2 + Math.round(px * 2)) * 4;
      if (d[i + 3] < 120) continue;
      const hsh = hash2(px * 0.37 + x, py * 0.91 + y);
      parts.push({ x: px, y: py, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, h: hsh, h2: hash2(py * 1.3, px * 0.7 + x) });
    }
    items.push({ kind, x, y, w, h, floorY, tc, gold, dull, parts, glints, step });
  }

  function init() {
    bg = bake(W + MG * 2, H + MG * 2, (g) => {
      g.translate(MG, MG);
      // wood panelling
      const wg = g.createLinearGradient(0, -MG, 0, H + MG);
      wg.addColorStop(0, '#2a180e'); wg.addColorStop(1, '#140a05');
      g.fillStyle = wg; g.fillRect(-MG, -MG, W + MG * 2, H + MG * 2);
      for (let i = -2; i < 9; i++) {
        const px = i * 150;
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; g.strokeRect(px + 14, 120, 122, 380);
        g.strokeStyle = 'rgba(255,190,120,0.1)'; g.lineWidth = 2; g.strokeRect(px + 18, 124, 114, 372);
      }
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.drawImage(TEX.grime, -MG, -MG, W + MG * 2, H + MG * 2); g.restore();
      // back shelves with little boxes
      for (const sy of [560, 760]) {
        g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.6), -MG, sy, W + MG * 2, 14, 'v');
        g.fillRect(-MG, sy, W + MG * 2, 14);
        for (let k = 0; k < 9; k++) {
          const bx = 20 + k * 120 + hash1(k + sy) * 30;
          g.fillStyle = ['#3a1418', '#1e2e2c', '#2a1c10'][k % 3];
          g.fillRect(bx, sy - 44, 70, 44);
          g.fillStyle = rgba(METALS.brass.dk); g.fillRect(bx + 30, sy - 26, 10, 6);
        }
      }
      // counter (where the shopkeeper stands)
      g.fillStyle = litGrad(g, dimMetal(METALS.brass, 0.55), -MG, 1080, W + MG * 2, 30, 'v');
      g.fillRect(-MG, 1080, W + MG * 2, 26);
    });
    velvet = bake(W + MG * 2, H + MG * 2, (g) => {
      g.translate(MG, MG);
      // tiered velvet display (deep wine velvet with soft sheen)
      const tier = (y, w, h) => {
        const x = W / 2 - w / 2;
        const vg = g.createLinearGradient(0, y, 0, y + h);
        vg.addColorStop(0, '#6a2a2c'); vg.addColorStop(0.08, '#4a1a1c'); vg.addColorStop(1, '#1c0808');
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 10, y + 14, w, h);
        g.fillStyle = vg; g.fillRect(x, y, w, h);
        // top face
        const tg = g.createLinearGradient(0, y - 40, 0, y);
        tg.addColorStop(0, '#3a1214'); tg.addColorStop(1, '#7a3436');
        g.fillStyle = tg;
        g.beginPath(); g.moveTo(x + 30, y - 40); g.lineTo(x + w - 30, y - 40); g.lineTo(x + w, y); g.lineTo(x, y); g.closePath(); g.fill();
        g.fillStyle = litGrad(g, METALS.brass, x, y - 4, w, 10, 'v');
        g.fillRect(x, y - 3, w, 8);
      };
      tier(1240, 1000, 700);
      tier(1000, 760, 260);
      tier(760, 420, 260);
      // velvet busts for the necklaces
      for (const bx of [255, 825]) {
        const bg2 = g.createRadialGradient(bx - 30, 800, 10, bx, 860, 170);
        bg2.addColorStop(0, '#7a3436'); bg2.addColorStop(1, '#240a0a');
        g.fillStyle = bg2;
        g.beginPath();
        g.moveTo(bx - 120, 960); g.bezierCurveTo(bx - 130, 860, bx - 60, 830, bx - 40, 760); g.lineTo(bx - 36, 700);
        g.bezierCurveTo(bx - 36, 680, bx + 36, 680, bx + 36, 700); g.lineTo(bx + 40, 760);
        g.bezierCurveTo(bx + 60, 830, bx + 130, 860, bx + 120, 960); g.closePath(); g.fill();
        g.fillStyle = litGrad(g, METALS.brass, bx - 70, 960, 140, 40, 'v');
        g.fillRect(bx - 70, 958, 140, 40);
      }
      // ring cushion
      const rc = g.createRadialGradient(540, 1150, 10, 540, 1170, 220);
      rc.addColorStop(0, '#8a3a3c'); rc.addColorStop(1, '#2a0c0c');
      g.fillStyle = rc;
      g.beginPath(); g.ellipse(540, 1175, 230, 60, 0, 0, TAU); g.fill();
      // crown stand
      g.fillStyle = litGrad(g, METALS.brass, 470, 700, 140, 30, 'v');
      g.beginPath(); g.moveTo(480, 720); g.lineTo(600, 720); g.lineTo(580, 700); g.lineTo(500, 700); g.closePath(); g.fill();
    });
    frame = bake(W + MG * 2, H + MG * 2, (g) => {
      g.translate(MG, MG);
      // shop window frame: brass arch and mullions
      const M = METALS.brass;
      // top: dark wood above an arched brass molding
      g.save();
      g.beginPath(); g.rect(-MG, -MG, W + MG * 2, 360 + MG); g.moveTo(W / 2 + 480, 360); g.ellipse(W / 2, 360, 480, 250, 0, 0, Math.PI, true); g.closePath();
      g.clip('evenodd');
      const wd = g.createLinearGradient(0, -MG, 0, 360);
      wd.addColorStop(0, '#1a0e07'); wd.addColorStop(1, '#2e1a0e');
      g.fillStyle = wd; g.fillRect(-MG, -MG, W + MG * 2, 360 + MG);
      g.restore();
      g.lineWidth = 26;
      g.strokeStyle = litGrad(g, M, 60, 110, 960, 260, 'v');
      g.beginPath(); g.ellipse(W / 2, 360, 480, 250, 0, Math.PI, TAU); g.stroke();
      g.lineWidth = 3; g.strokeStyle = rgba(M.edge);
      g.beginPath(); g.ellipse(W / 2, 360, 494, 264, 0, Math.PI, TAU); g.stroke();
      for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; rivet(g, W / 2 + Math.cos(a) * 480, 360 + Math.sin(a) * 250, 5, M); }
      // keystone gear medallion
      drawGear(g, { N: 16, m: 7, r: 56, style: 'holes', spokes: 5 }, { x: W / 2, y: 112, ang: 0.2, M });
      g.fillStyle = 'rgba(0,0,0,0.5)';
      for (const fx of [-MG, W - 50]) { g.fillStyle = litGrad(g, M, fx, 0, 50 + MG, H, 'h'); g.fillRect(fx, -MG, 50 + MG, H + MG * 2); }
      for (let i = 0; i < 16; i++) { rivet(g, 30, 180 + i * 100, 5, M); rivet(g, W - 30, 180 + i * 100, 5, M); }
      // gold-leaf filigree painted on the glass corners
      g.strokeStyle = 'rgba(232,184,74,0.75)'; g.lineWidth = 3;
      for (const [sx, sy, fl] of [[90, 330, 1], [W - 90, 330, -1]]) {
        for (let k = 0; k < 4; k++) {
          g.beginPath(); g.arc(sx + fl * (20 + k * 34), sy + 40 + k * 18, 22 - k * 3, fl > 0 ? Math.PI * 0.9 : Math.PI * 0.1, fl > 0 ? Math.PI * 2.4 : Math.PI * -1.4, fl < 0); g.stroke();
        }
        g.beginPath(); g.moveTo(sx, sy); g.bezierCurveTo(sx + fl * 80, sy + 10, sx + fl * 120, sy + 90, sx + fl * 180, sy + 110); g.stroke();
      }
      // sill
      g.fillStyle = litGrad(g, M, -MG, 1560, W + MG * 2, 50, 'v');
      g.fillRect(-MG, 1560, W + MG * 2, 50);
      const sg = g.createLinearGradient(0, 1610, 0, H + MG);
      sg.addColorStop(0, '#1e120a'); sg.addColorStop(1, '#080402');
      g.fillStyle = sg; g.fillRect(-MG, 1610, W + MG * 2, H);
    });

    const [tr, tn, tcw] = B.jwCrumble;
    makeItem('crown', 380, 520, 320, 220, 712, tcw, [[160, 92], [160, 178], [290, 60], [30, 60]]);
    makeItem('necklace', 125, 700, 260, 290, 958, tn, [[130, 234], [60, 90]]);
    makeItem('necklace', 695, 700, 260, 290, 958, tn + 0.12, [[130, 234], [200, 90]]);
    makeItem('ring', 380, 1100, 120, 110, 1185, tr, [[60, 22]]);
    makeItem('ring', 480, 1110, 120, 110, 1195, tr + 0.1, [[60, 22]]);
    makeItem('ring', 580, 1100, 120, 110, 1185, tr + 0.05, [[60, 22]]);
  }

  function drawItem(ctx, it, t) {
    const dullK = seg(t, B.jwShineFade[0], B.jwShineFade[1], 'power2.inOut');
    const dur = B.jwCrumbleDur;
    const u = inv(it.tc, it.tc + dur, t);
    const front = it.y + EZ('power1.in')(u) * (it.h + 10); // collapse front: top -> bottom
    // intact part
    ctx.save();
    if (u > 0) { ctx.beginPath(); ctx.rect(it.x - 10, front, it.w + 20, it.h + 20); ctx.clip(); }
    ctx.drawImage(it.dull, it.x, it.y, it.w, it.h);
    if (dullK < 1) { ctx.globalAlpha = 1 - dullK; ctx.drawImage(it.gold, it.x, it.y, it.w, it.h); ctx.globalAlpha = 1; }
    ctx.restore();
    // particles falling softly and settling on the velvet
    if (u > 0) {
      const g = 760;
      for (const p of it.parts) {
        const rel = it.tc + ((p.y) / it.h) * dur * 0.8 + p.h * 0.18;
        const a = t - rel;
        if (a <= 0) continue;
        const x0 = it.x + p.x, y0 = it.y + p.y;
        const vx = (p.h2 - 0.5) * 70, vy = -20 * p.h;
        let y = y0 + vy * a + 0.5 * g * a * a;
        let x = x0 + vx * a + noise1(a * 2 + p.h * 10, 4) * 6;
        const floor = it.floorY - p.h2 * 10 - p.h * 6;
        if (y > floor) {
          // landed: time of impact, then a tiny slide to rest
          const ti = (-vy + Math.sqrt(vy * vy + 2 * g * (floor - y0))) / g;
          y = floor;
          x = x0 + vx * ti + vx * 0.08 * (1 - Math.exp(-(a - ti) * 8));
        }
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.95;
        ctx.fillRect(x, y, it.step * 0.85, it.step * 0.85);
      }
      ctx.globalAlpha = 1;
      // fine grey dust lifting from the landing
      steam(ctx, t, { x: it.x + it.w / 2, y: it.floorY - 10, dir: -Math.PI / 2, speed: 30, spread: 2.6, rate: 14, life: 1.6, r0: it.w * 0.12, r1: it.w * 0.55, t0: it.tc + 0.3, t1: it.tc + dur, seed: it.x, alpha: 0.18, buoy: 6, turb: 0.6 });
    }
    // twinkling glints while gold
    const shine = 1 - seg(t, B.jwShineFade[0], B.jwShineFade[0] + 0.7, 'power2.in');
    if (shine > 0) {
      it.glints.forEach(([gx, gy], k) => {
        const tw = Math.pow(Math.max(0, Math.sin(t * (2.2 + k * 0.7) + it.x * 0.01 + k * 2)), 3);
        if (tw < 0.02) return;
        star(ctx, it.x + gx, it.y + gy, 34 + k * 6, tw * shine);
      });
    }
  }
  function star(ctx, x, y, r, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    for (const [w2, h2, rot] of [[r, 2.2, 0], [r * 0.7, 1.6, Math.PI / 2], [r * 0.45, 1.2, Math.PI / 4], [r * 0.45, 1.2, -Math.PI / 4]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const g = ctx.createLinearGradient(-w2, 0, w2, 0);
      g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, 'rgba(255,250,230,1)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = g; ctx.fillRect(-w2, -h2, w2 * 2, h2 * 2);
      ctx.restore();
    }
    ctx.restore();
    drawGlow(ctx, x, y, r * 0.6, [255, 230, 170], a * 0.6);
  }

  function draw(ctx, t, shake) {
    const zoom = lerp(1.0, 1.055, seg(t, 24, 30, 'power1.inOut'));
    const cam = makeCam(zoom, lerp(8, -8, seg(t, 24, 30, 'sine.inOut')), lerp(-6, 8, seg(t, 24, 30, 'sine.inOut')), shake);
    const cold = seg(t, B.jwShineFade[0] + 0.2, B.jwCrumble[2] + 0.6, 'power2.inOut');
    const eye = 1 - seg(t, B.jwEyeDim[0], B.jwEyeDim[1], 'power2.in') * (1 - 0.0) + (t > B.jwEyeDim[0] && t < B.jwEyeDim[0] + 0.35 ? (noise1(t * 40, 5) > 0.2 ? -0.4 : 0) : 0);

    layer(ctx, cam, 0.4, () => {
      ctx.drawImage(bg, -MG, -MG);
      // pendant lamps
      for (const lx of [240, 840]) {
        ctx.strokeStyle = '#120a05'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, -MG); ctx.lineTo(lx, 380); ctx.stroke();
        ctx.fillStyle = litGrad(ctx, METALS.brass, lx - 50, 380, 100, 50);
        ctx.beginPath(); ctx.moveTo(lx - 16, 380); ctx.lineTo(lx + 16, 380); ctx.lineTo(lx + 52, 428); ctx.lineTo(lx - 52, 428); ctx.closePath(); ctx.fill();
        drawGlow(ctx, lx, 440, 380, [255, 170, 70], 0.45 * (1 - cold * 0.4));
        drawGlow(ctx, lx, 432, 40, [255, 236, 190], 0.9);
      }
      // the shopkeeper automaton behind the counter
      drawAutomaton(ctx, 250, 880, {
        s: 0.72, M: dimMetal(metal('brass', 'dull', cold * 0.6), 0.8), eye: clamp(eye), eyeCol: [255, 190, 90], flip: false, hat: 'top', eyeX: 20,
        armL: [-0.4, -0.9], armR: [0.3, 0.5], head: -0.05 + 0.18 * seg(t, B.jwEyeDim[0], B.jwEyeDim[1] + 0.5, 'power2.inOut'), gauge: 0.55 - cold * 0.4,
      });
    });
    layer(ctx, cam, 1.0, () => {
      // the display is framed close: scale the set around its centre
      ctx.translate(540, 950); ctx.scale(DS, DS); ctx.translate(-540, -950);
      ctx.drawImage(velvet, -MG, -MG);
      // warm spotlights on the display
      drawGlow(ctx, 540, 640, 300, [255, 190, 100], 0.32 * (1 - cold * 0.6));
      for (const it of items) drawItem(ctx, it, t);
    });
    layer(ctx, cam, 1.3, () => {
      ctx.drawImage(frame, -MG, -MG);
      // glass reflections sliding slowly
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const rx = -300 + k * 420 + (t - 24) * 14;
        const g = ctx.createLinearGradient(rx, 0, rx + 160, 0);
        g.addColorStop(0, 'rgba(255,240,220,0)'); g.addColorStop(0.5, `rgba(255,240,220,${0.06 + k * 0.015})`); g.addColorStop(1, 'rgba(255,240,220,0)');
        ctx.fillStyle = g;
        ctx.save(); ctx.translate(rx, 0); ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.fillRect(0, 300, 160, 1300); ctx.restore();
      }
      ctx.restore();
      dust(ctx, t, { x: 60, y: 350, w: 960, h: 1200 }, 45, 41, mixc([255, 210, 150], [185, 200, 200], cold), 1.8, 0.45);
    });
    lightPool(ctx, 540, 820, 280, 1450, [60, 40, 36], 0.85);
    applyGrade(ctx, cold * 0.8, (1 - cold) * 0.5, null);
  }

  return { init, draw };
})();
