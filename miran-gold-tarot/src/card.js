// ---------------------------------------------------------------------------
// Card stock, gold-foil frame, card back, 3D perspective flip, textures.
// Card units: 460 x 790. Offscreen render scale K.
// ---------------------------------------------------------------------------
const CW = 460, CH = 790, K = 1.45;
const AX = 36, AY = 86, AW = 388, AH = 566;
const GOLD = '#D4AF37', CREAM = '#F2E6C9';
const TEX = {};

function buildTextures() {
  const R = rng(7);
  // paper grain (overlay) with fibres
  const gr = mkCanvas(512, 512), gg = gr.getContext('2d');
  const id = gg.createImageData(512, 512);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (R() - 0.5) * 70 + (R() < 0.01 ? -60 : 0);
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  gg.putImageData(id, 0, 0);
  gg.strokeStyle = 'rgba(70,50,30,0.35)'; gg.lineWidth = 0.7;
  for (let i = 0; i < 260; i++) {
    const x = R() * 512, y = R() * 512, a = R() * TAU, l = 4 + R() * 14;
    gg.beginPath(); gg.moveTo(x, y); gg.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.3, x + Math.cos(a + 0.5) * l * 1.6, y + Math.sin(a + 0.5) * l * 1.6); gg.stroke();
  }
  TEX.grain = gr;

  // film grain
  const fg = mkCanvas(540, 960), fgg = fg.getContext('2d'), fid = fgg.createImageData(540, 960);
  for (let i = 0; i < fid.data.length; i += 4) { const v = 128 + (R() - 0.5) * 90; fid.data[i] = fid.data[i + 1] = fid.data[i + 2] = v; fid.data[i + 3] = 255; }
  fgg.putImageData(fid, 0, 0); TEX.film = fg;

  // velvet tablecloth
  const vw = 1700, vh = 2600, vc = mkCanvas(vw, vh), v = vc.getContext('2d');
  v.fillStyle = lin(v, 0, 0, vw, vh, [[0, '#0e1030'], [0.5, '#0a0b24'], [1, '#050512']]); v.fillRect(0, 0, vw, vh);
  for (let i = 0; i < 26; i++) { // soft folds of the velvet
    const x = R() * vw, w = 80 + R() * 260, a = -0.5 + R() * 0.3, light = R() < 0.5;
    v.save(); v.translate(x, vh / 2); v.rotate(a);
    v.fillStyle = lin(v, -w, 0, w, 0, [[0, 'rgba(0,0,0,0)'], [0.5, light ? 'rgba(90,80,170,0.10)' : 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]);
    v.fillRect(-w, -vh, w * 2, vh * 2); v.restore();
  }
  const vid = v.getImageData(0, 0, vw, vh);
  for (let i = 0; i < vid.data.length; i += 4) { const n = (R() - 0.5) * 16; vid.data[i] += n; vid.data[i + 1] += n; vid.data[i + 2] += n * 1.3; }
  v.putImageData(vid, 0, 0);
  // faint embroidered star lattice
  v.strokeStyle = 'rgba(212,175,55,0.07)'; v.lineWidth = 1.2;
  for (let y = 60; y < vh; y += 170) for (let x = (y / 170) % 2 ? 60 : 145; x < vw; x += 170) {
    const s = starPath(x, y, 9, 3, 4); v.stroke(s.p);
    v.beginPath(); v.arc(x, y, 20, 0, TAU); v.setLineDash([2, 5]); v.stroke(); v.setLineDash([]);
  }
  TEX.velvet = vc;

  // soft shadow sprite
  const sh = mkCanvas(760, 1090), s = sh.getContext('2d');
  s.shadowColor = 'rgba(0,0,0,1)'; s.shadowBlur = 60; s.fillStyle = '#000';
  s.beginPath(); s.roundRect(150, 150, 460, 790, 24); s.fill(); TEX.shadow = sh;
  // golden glow sprite
  const gl = mkCanvas(760, 1090), l = gl.getContext('2d');
  l.shadowColor = 'rgba(255,200,90,1)'; l.shadowBlur = 70; l.fillStyle = 'rgba(255,214,120,1)';
  l.beginPath(); l.roundRect(150, 150, 460, 790, 24); l.fill(); TEX.glow = gl;

  // foil speckle points (inside the border band)
  TEX.speckle = [];
  for (let i = 0; i < 260; i++) {
    let x, y; const side = R();
    if (side < 0.5) { x = 10 + R() * 440; y = R() < 0.5 ? 10 + R() * 12 : 768 + R() * 12; }
    else { y = 10 + R() * 770; x = R() < 0.5 ? 10 + R() * 12 : 438 + R() * 12; }
    TEX.speckle.push([x, y, R(), 0.4 + R() * 1.1]);
  }
  TEX.nicks = [];
  for (let i = 0; i < 40; i++) TEX.nicks.push([R(), R(), R()]);
  buildBackPattern();
}

function cardShape(g) { g.beginPath(); g.roundRect(0, 0, CW, CH, 20); }

// aged card stock + worn edges
function cardStock(g, tint = null) {
  cardShape(g);
  g.fillStyle = rad(g, CW / 2, CH / 2, 60, 520, [[0, '#F6ECD3'], [0.6, CREAM], [1, '#D8C291']]);
  g.fill();
  if (tint) { g.fillStyle = tint; g.fill(); }
}
function grainPass(g, alpha = 0.32) {
  g.save(); cardShape(g); g.clip();
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = alpha;
  g.fillStyle = g.createPattern(TEX.grain, 'repeat'); g.fillRect(0, 0, CW, CH);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1;
  // worn darkened edges
  g.lineWidth = 7; g.strokeStyle = 'rgba(120,85,40,0.28)'; cardShape(g); g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(80,55,25,0.45)'; cardShape(g); g.stroke();
  g.globalCompositeOperation = 'source-over';
  // tiny nicks & scuffs along the edge
  for (const [a, b, c] of TEX.nicks) {
    const side = Math.floor(a * 4), u = b;
    const x = side === 0 ? u * CW : side === 1 ? CW - 1.5 : side === 2 ? u * CW : 1.5;
    const y = side === 0 ? 1.5 : side === 1 ? u * CH : side === 2 ? CH - 1.5 : u * CH;
    g.fillStyle = `rgba(250,240,215,${0.4 + c * 0.4})`;
    g.beginPath(); g.ellipse(x, y, 1 + c * 3, 0.8 + c, (side % 2) * Math.PI / 2, 0, TAU); g.fill();
  }
  g.restore();
}

function foilGradient(g, x0, y0, x1, y1, warm = 0) {
  return lin(g, x0, y0, x1, y1, [
    [0, '#6b4e14'], [0.18, '#b8892a'], [0.32, '#f3dd8e'], [0.45, '#c99a32'], [0.58, '#8c6a1c'],
    [0.72, '#e8c862'], [0.86, '#a77d22'], [1, '#5c4210']]);
}

// gold foil border with emboss, engraved pattern, glint sweep and speckle
function foilFrame(g, t, glint, boost = 0, crackCol = null) {
  const band = new Path2D(); band.roundRect(9, 9, CW - 18, CH - 18, 15); band.roundRect(23, 23, CW - 46, CH - 46, 8);
  g.save();
  g.fillStyle = foilGradient(g, 0, 0, CW, CH); g.fill(band, 'evenodd');
  g.clip(band, 'evenodd');
  // engraved chevrons in the foil
  g.strokeStyle = 'rgba(90,60,15,0.55)'; g.lineWidth = 0.9; g.beginPath();
  for (let x = 30; x < CW - 20; x += 11) { g.moveTo(x - 4, 12.5); g.lineTo(x, 16); g.lineTo(x + 4, 12.5); g.moveTo(x - 4, CH - 12.5); g.lineTo(x, CH - 16); g.lineTo(x + 4, CH - 12.5); }
  for (let y = 30; y < CH - 20; y += 11) { g.moveTo(12.5, y - 4); g.lineTo(16, y); g.lineTo(12.5, y + 4); g.moveTo(CW - 12.5, y - 4); g.lineTo(CW - 16, y); g.lineTo(CW - 12.5, y + 4); }
  g.stroke();
  g.fillStyle = 'rgba(70,45,10,0.6)';
  for (let x = 30; x < CW - 20; x += 11) { g.fillRect(x - 0.8, 19, 1.6, 1.6); g.fillRect(x - 0.8, CH - 20.6, 1.6, 1.6); }
  for (let y = 30; y < CH - 20; y += 11) { g.fillRect(19, y - 0.8, 1.6, 1.6); g.fillRect(CW - 20.6, y - 0.8, 1.6, 1.6); }
  // moving glint band (diagonal)
  const gu = glint;
  if (gu > -0.4 && gu < 1.4) {
    g.globalCompositeOperation = 'lighter';
    const cx = lerp(-200, CW + 200, gu), cy = lerp(-200, CH + 200, gu);
    const gr = g.createLinearGradient(cx - 140, cy - 60, cx + 140, cy + 60);
    gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(0.45, 'rgba(255,240,190,0.25)');
    gr.addColorStop(0.5, 'rgba(255,255,235,0.85)'); gr.addColorStop(0.55, 'rgba(255,240,190,0.25)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
  }
  if (boost > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,130,${boost * 0.55})`; g.fillRect(0, 0, CW, CH); }
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, ph, r] of TEX.speckle) {
    const d = Math.abs((x / CW + y / CH) / 2 - gu);
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.2 + ph * 40)) ** 6 + Math.max(0, 1 - d * 8) * 0.8;
    g.fillStyle = `rgba(255,248,215,${Math.min(1, a) * 0.8})`;
    g.fillRect(x - r / 2, y - r / 2, r, r);
  }
  g.restore();
  // emboss edges
  g.lineWidth = 1.2;
  g.strokeStyle = 'rgba(255,245,200,0.7)'; g.beginPath(); g.roundRect(9.6, 9.6, CW - 19.2, CH - 19.2, 15); g.stroke();
  g.strokeStyle = 'rgba(60,38,8,0.8)'; g.beginPath(); g.roundRect(23, 23, CW - 46, CH - 46, 8); g.stroke();
  g.strokeStyle = 'rgba(60,38,8,0.6)'; g.beginPath(); g.roundRect(8.5, 8.5, CW - 17, CH - 17, 15.5); g.stroke();
}

// ornaments around art window (draw on with INK)
function frameOrnaments(g, t, num, title, titleU, accent) {
  INK.g = g;
  // art window frame
  const win = pb(); win.p.roundRect(AX - 4, AY - 4, AW + 8, AH + 8, 6); win.len = 2 * (AW + AH) + 16;
  line(win, 0, 2.2, OUT);
  const win2 = pb(); win2.p.roundRect(AX - 8, AY - 8, AW + 16, AH + 16, 9); win2.len = 2 * (AW + AH) + 32;
  line(win2, 0.05, 0.9, '#8a6a22');
  // top medallion
  const mx = CW / 2, my = 54;
  const med = pb().ellipse(mx, my, 27, 23);
  ink(med, 0.05, foilGradient(g, mx - 27, my - 23, mx + 27, my + 23), 1.6);
  const medIn = pb().ellipse(mx, my, 21, 17.5);
  ink(medIn, 0.1, '#F7EED8', 1.1);
  if (fillU(0.1) > 0) {
    g.globalAlpha = fillU(0.1); g.fillStyle = OUT; g.font = '700 27px Cinzel'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(num, mx, my + 1.5); g.globalAlpha = 1;
  }
  // flanking celestial flourishes: crescent, star, scroll
  for (const sgn of [-1, 1]) {
    const x0 = mx + sgn * 40;
    const sc = pb().M(x0, my).C(x0 + sgn * 30, my - 18, x0 + sgn * 70, my + 14, x0 + sgn * 120, my - 2).C(x0 + sgn * 140, my - 8, x0 + sgn * 150, my + 6, x0 + sgn * 140, my + 10);
    line(sc, 0.12, 1.3, '#7a5a1a');
    const cx = mx + sgn * 92, cy = my - 8;
    const cr = pb(); cr.p.arc(cx, cy, 9, 0, TAU); cr.len = 56;
    const crIn = new Path2D(); crIn.arc(cx + sgn * 4, cy - 2, 7.5, 0, TAU);
    if (fillU(0.2) > 0) { g.save(); g.globalAlpha = fillU(0.2); g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.arc(cx + sgn * 4, cy - 2, 7.5, 0, TAU, true); g.fillStyle = foilGradient(g, cx - 9, cy - 9, cx + 9, cy + 9); g.fill(); g.restore(); }
    const st = starPath(mx + sgn * 160, my + 2, 7, 2.6, 4);
    ink(st, 0.25, GOLD, 0.9);
    const tw2 = 0.5 + 0.5 * Math.sin(t * 3 + sgn * 2);
    sparkle(g, mx + sgn * 160, my + 2, 9 * tw2 * fillU(0.3), 'rgba(255,250,220,0.9)', 0.8);
    const dot = pb().circle(mx + sgn * 62, my + 12, 2.2); ink(dot, 0.2, GOLD, 0.8);
  }
  // corner fans
  for (const [cx, cy, a] of [[AX - 4, AY - 4, 0], [AX + AW + 4, AY - 4, Math.PI / 2], [AX + AW + 4, AY + AH + 4, Math.PI], [AX - 4, AY + AH + 4, -Math.PI / 2]]) {
    const f = pb(); f.p.moveTo(cx, cy); f.p.arc(cx, cy, 15, a, a + Math.PI / 2); f.p.closePath(); f.len = 54;
    ink(f, 0.15, foilGradient(g, cx - 15, cy - 15, cx + 15, cy + 15), 1);
    const f2 = pb().arc(cx, cy, 9, a, a + Math.PI / 2); line(f2, 0.2, 0.8, OUT);
  }
  // title banner (ribbon with swallow tails)
  const by = 706;
  const rib = pb().M(76, by - 24).Q(CW / 2, by - 33, CW - 76, by - 24).L(CW - 76, by + 22).Q(CW / 2, by + 13, 76, by + 22).Z();
  const tailL = pb().M(80, by - 12).L(34, by - 12).L(50, by + 3).L(34, by + 22).L(80, by + 22).Z();
  const tailR = pb().M(CW - 80, by - 12).L(CW - 34, by - 12).L(CW - 50, by + 3).L(CW - 34, by + 22).L(CW - 80, by + 22).Z();
  ink(tailL, 0.3, '#B88B2C', 1.4); ink(tailR, 0.3, '#B88B2C', 1.4);
  hatch(tailL, 0.35, 0.9, 3.2, 0.6, OUT, 0.4); hatch(tailR, 0.35, -0.9, 3.2, 0.6, OUT, 0.4);
  ink(rib, 0.32, lin(g, 0, by - 30, 0, by + 22, [[0, '#FBF3DC'], [0.5, '#EFDDB0'], [1, '#D8BE84']]), 1.7);
  const ribIn = pb().M(84, by - 18).Q(CW / 2, by - 27, CW - 84, by - 18); line(ribIn, 0.36, 0.8, accent || '#8a6a22');
  const ribIn2 = pb().M(84, by + 16).Q(CW / 2, by + 7, CW - 84, by + 16); line(ribIn2, 0.36, 0.8, accent || '#8a6a22');
  if (titleU > 0) {
    g.save();
    g.beginPath(); g.rect(CW / 2 - 170 * titleU, by - 30, 340 * titleU, 60); g.clip();
    g.font = '700 23px Cinzel'; g.letterSpacing = '3px'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = OUT; g.fillText(title, CW / 2 + 1.5, by - 3);
    g.letterSpacing = '0px'; g.restore();
  }
  // bottom coins / sun dots
  for (const sgn of [-1, 1]) {
    const c = pb().circle(CW / 2 + sgn * 170, 754, 5); ink(c, 0.4, GOLD, 0.9);
  }
}

// ------------------------------------------------------------- card back
function buildBackPattern() {
  const c = mkCanvas(Math.round(CW * K), Math.round(CH * K)), g = c.getContext('2d');
  g.scale(K, K);
  cardShape(g); g.fillStyle = lin(g, 0, 0, CW, CH, [[0, '#18225a'], [0.5, '#0f1640'], [1, '#090d28']]); g.fill();
  g.save(); cardShape(g); g.clip();
  // diamond lattice
  g.strokeStyle = 'rgba(212,175,55,0.22)'; g.lineWidth = 0.8; g.beginPath();
  for (let d = -CH; d < CW + CH; d += 26) { g.moveTo(d, 0); g.lineTo(d + CH, CH); g.moveTo(d, CH); g.lineTo(d + CH, 0); }
  g.stroke();
  g.fillStyle = 'rgba(212,175,55,0.35)';
  for (let y = 13; y < CH; y += 26) for (let x = (Math.round(y / 13) % 2) ? 0 : 13; x < CW; x += 26) { g.beginPath(); g.arc(x, y, 1.1, 0, TAU); g.fill(); }
  g.restore();
  // inner frames
  g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.roundRect(34, 34, CW - 68, CH - 68, 10); g.stroke();
  g.lineWidth = 0.8; g.beginPath(); g.roundRect(42, 42, CW - 84, CH - 84, 7); g.stroke();
  // corner quarter suns
  for (const [cx, cy, a] of [[42, 42, 0], [CW - 42, 42, Math.PI / 2], [CW - 42, CH - 42, Math.PI], [42, CH - 42, -Math.PI / 2]]) {
    g.beginPath(); g.arc(cx, cy, 40, a, a + Math.PI / 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 30, a, a + Math.PI / 2); g.stroke();
    for (let i = 0; i <= 8; i++) { const an = a + (i / 8) * Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(an) * 30, cy + Math.sin(an) * 30); g.lineTo(cx + Math.cos(an) * 40, cy + Math.sin(an) * 40); g.stroke(); }
  }
  // top & bottom moons + stars
  for (const [y, s] of [[110, 1], [CH - 110, -1]]) {
    g.fillStyle = GOLD; g.beginPath(); g.arc(CW / 2, y, 18, 0, TAU); g.arc(CW / 2 + 7 * s, y - 4 * s, 15, 0, TAU, true); g.fill();
    for (const dx of [-60, 60]) { g.fill(starPath(CW / 2 + dx, y, 7, 2.5, 4).p); }
    for (const dx of [-110, 110]) { g.beginPath(); g.arc(CW / 2 + dx, y, 2.5, 0, TAU); g.fill(); }
  }
  TEX.backBase = c;
}

function drawBack(g, t, glow = 0, glint = -1, plain = false) {
  g.save(); g.setTransform(K, 0, 0, K, 0, 0);
  g.drawImage(TEX.backBase, 0, 0, CW, CH);
  const cx = CW / 2, cy = CH / 2;
  g.save(); g.translate(cx, cy);
  // rotating rosette: concentric rings + interlaced stars
  g.strokeStyle = GOLD; g.lineWidth = 1.4;
  g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.stroke();
  g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, 141, 0, TAU); g.stroke();
  g.save(); g.rotate(t * 0.12);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 141, Math.sin(a) * 141); g.lineTo(Math.cos(a) * (i % 2 ? 128 : 120), Math.sin(a) * (i % 2 ? 128 : 120)); g.stroke(); }
  g.lineWidth = 1.2;
  g.stroke(starPath(0, 0, 118, 48, 8, 0).p);
  g.stroke(starPath(0, 0, 118, 48, 8, Math.PI / 8).p);
  g.restore();
  g.save(); g.rotate(-t * 0.2);
  g.lineWidth = 1; g.stroke(starPath(0, 0, 70, 30, 12).p);
  g.restore();
  if (!plain) {
    g.fillStyle = '#0c1236'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 1.6; g.stroke();
    // little sun face
    g.fillStyle = foilGradient(g, -22, -22, 22, 22); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill();
    g.fillStyle = 'rgba(80,50,10,0.8)'; g.beginPath(); g.arc(-7, -3, 2, 0, TAU); g.arc(7, -3, 2, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(80,50,10,0.8)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 4, 7, 0.3, Math.PI - 0.3); g.stroke();
  } else {
    g.fillStyle = 'rgba(8,10,30,0.94)'; g.beginPath(); g.ellipse(0, 0, 182, 104, 0, 0, TAU); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke();
    g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, 0, 174, 96, 0, 0, TAU); g.stroke();
  }
  g.restore();
  foilFrame(g, t, glint, 0);
  if (glow > 0) {
    g.save(); cardShape(g); g.clip(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = rad(g, cx, cy, 10, 360, [[0, `rgba(255,210,120,${0.55 * glow})`], [0.5, `rgba(255,190,90,${0.2 * glow})`], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(0, 0, CW, CH); g.restore();
  }
  grainPass(g, 0.18);
  g.restore();
}

// ------------------------------------------------------------- 3D card draw
// o: {x,y,s,rz,ry,lift,sweep,glow,alpha}
function drawCard3D(ctx, face, back, o) {
  const ry = o.ry || 0, c = Math.cos(ry), sn = Math.sin(ry);
  const showBack = c < 0, src = showBack ? back : face;
  const w = CW * o.s, h = CH * o.s, f = 2400;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rz || 0);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const lift = o.lift || 0;
  // shadow
  const sw = Math.max(0.06, Math.abs(c)) * w;
  ctx.globalAlpha = (o.alpha ?? 1) * (0.75 - lift * 0.25);
  const kx = sw / CW, ky = h / CH;
  ctx.drawImage(TEX.shadow, -sw / 2 - 150 * kx + (6 + lift * 30) * o.s, -h / 2 - 150 * ky + (14 + lift * 55) * o.s, 760 * kx, 1090 * ky);
  ctx.globalAlpha = o.alpha ?? 1;
  if (o.glow > 0) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, o.glow) * (o.alpha ?? 1);
    ctx.drawImage(TEX.glow, -sw / 2 - 150 * kx, -h / 2 - 150 * ky, 760 * kx, 1090 * ky);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = o.alpha ?? 1;
  }
  const N = 72, SW = src.width, SH = src.height;
  const proj = (u) => { const lx = (u - 0.5) * w, Z = lx * sn, sc = f / (f + Z); return [lx * c * sc, sc]; };
  // paper thickness
  const q0 = proj(0), q1 = proj(1);
  ctx.fillStyle = '#7d6a45';
  ctx.beginPath();
  ctx.moveTo(q0[0] + 1.5, -h / 2 * q0[1] + 3); ctx.lineTo(q1[0] + 1.5, -h / 2 * q1[1] + 3);
  ctx.lineTo(q1[0] + 1.5, h / 2 * q1[1] + 3.5); ctx.lineTo(q0[0] + 1.5, h / 2 * q0[1] + 3.5); ctx.fill();
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N;
    const [x0, s0] = proj(u0), [x1, s1] = proj(u1);
    const hh = h * (s0 + s1) / 2, su = showBack ? 1 - u1 : u0;
    const dx = Math.min(x0, x1), dw = Math.abs(x1 - x0) + 0.7;
    ctx.drawImage(src, su * SW, 0, SW / N + 0.5, SH, dx, -hh / 2, dw, hh);
  }
  // shading as the card turns + light sweep across the foil
  const turn = 1 - Math.abs(c);
  if (turn > 0.01 || o.sweep !== undefined) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(q0[0], -h / 2 * q0[1]); ctx.lineTo(q1[0], -h / 2 * q1[1]); ctx.lineTo(q1[0], h / 2 * q1[1]); ctx.lineTo(q0[0], h / 2 * q0[1]); ctx.closePath(); ctx.clip();
    if (turn > 0.01) { ctx.fillStyle = `rgba(10,6,20,${turn * 0.45})`; ctx.fillRect(-w, -h, w * 2, h * 2); }
    if (o.sweep !== undefined && o.sweep > 0 && o.sweep < 1) {
      const sx = lerp(-w * 0.9, w * 0.9, o.sweep), a = Math.sin(o.sweep * Math.PI);
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(sx - w * 0.35, -h * 0.2, sx + w * 0.35, h * 0.2);
      gr.addColorStop(0, 'rgba(255,230,170,0)'); gr.addColorStop(0.5, `rgba(255,226,160,${0.42 * a})`); gr.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = gr; ctx.fillRect(-w, -h, w * 2, h * 2);
    }
    ctx.restore();
  }
  ctx.restore();
}
