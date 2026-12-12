// Render a card face (stock, art window, foil frame, ornaments) into its offscreen canvas.
function makeCardCanvas() { const c = mkCanvas(Math.round(CW * K), Math.round(CH * K)); return { c, g: c.getContext('2d') }; }
function renderFace(cv, art, t, S) {
  const g = cv.g;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.c.width, cv.c.height);
  g.setTransform(K, 0, 0, K, 0, 0);
  cardStock(g, S.stockTint);
  g.save(); g.beginPath(); g.roundRect(AX, AY, AW, AH, 4); g.clip(); g.translate(AX, AY);
  const push = 1 + (S.push || 0);
  g.translate(AW / 2, AH / 2); g.scale(push, push); g.translate(-AW / 2, -AH / 2);
  INK.p = S.p ?? 1; INK.c = S.c ?? 1; INK.lw = 1;
  art(g, t, S);
  g.restore();
  if (S.post) S.post(g, t, S);
  grainPass(g, 0.3);
  INK.p = S.fp ?? 1; INK.c = S.fc ?? 1;
  foilFrame(g, t, S.glint ?? -1, S.boost || 0);
  frameOrnaments(g, t, S.num, S.title, S.titleU ?? 1, S.accent);
  if (S.over) S.over(g, t, S);
  INK.p = 1; INK.c = 1;
}
