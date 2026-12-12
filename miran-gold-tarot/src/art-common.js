// ---------------------------------------------------------------------------
// Shared illustration helpers (tarot engraving style)
// ---------------------------------------------------------------------------
function crSample(pts, n = 8) {
  const out = [], N = pts.length;
  const get = (i) => pts[clamp(i, 0, N - 1)];
  for (let i = 0; i < N - 1; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[N - 1].slice());
  return out;
}
// tapered limb / drapery tube along a centre line
function limb(pts, w0, w1, n = 6, wf = null) {
  const s = crSample(pts, n), L = [], R = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    const u = i / (s.length - 1), w = (wf ? wf(u) : lerp(w0, w1, u)) / 2;
    L.push([s[i][0] + nx * w, s[i][1] + ny * w]); R.push([s[i][0] - nx * w, s[i][1] - ny * w]);
  }
  const p = pb(); p.M(L[0][0], L[0][1]);
  for (let i = 1; i < L.length; i++) p.L(L[i][0], L[i][1]);
  for (let i = R.length - 1; i >= 0; i--) p.L(R[i][0], R[i][1]);
  return p.Z();
}
function polyPath(pts, closed = true) { const p = pb(); pts.forEach((q, i) => (i ? p.L(q[0], q[1]) : p.M(q[0], q[1]))); if (closed) p.Z(); return p; }
function blinkAmt(t, seed = 0, period = 3.4) {
  const ph = (t + seed) % period; return ph < 0.16 ? Math.sin((ph / 0.16) * Math.PI) : 0;
}
// almond eye: lid 0 open .. 1 closed
function eye(g, x, y, w, h, o, opt = {}) {
  const lid = clamp(opt.lid || 0), look = opt.look || 0, lookY = opt.lookY || 0;
  const iris = opt.iris || '#5b4a2a', rx = w / 2;
  const top = y - h * (1 - lid) * 0.95, bot = y + h * 0.55;
  const shape = pb().M(x - rx, y).Q(x, top - h * 0.35 * (1 - lid), x + rx, y).Q(x, bot, x - rx, y).Z();
  ink(shape, o, opt.white || '#FBF6EA', 0.01);
  if (lid < 0.92) {
    g.save(); g.clip(shape.p);
    const ir = h * (opt.irisScale || 0.62), ix = x + look * rx * 0.45, iy = y + lookY * h * 0.25;
    const ic = pb().circle(ix, iy, ir); ink(ic, o, iris, 0.6);
    const pu = pb().circle(ix, iy, ir * (opt.pupil || 0.48)); ink(pu, o, '#120a05', 0);
    sparkle(g, ix + ir * 0.35, iy - ir * 0.35, ir * 0.45 * fillU(o), 'rgba(255,255,255,0.95)');
    g.restore();
  }
  const upper = pb().M(x - rx - 1, y + 0.5).Q(x, top - h * 0.35 * (1 - lid) - 0.5, x + rx + 1, y);
  line(upper, o, opt.lidW || 2.2, OUT);
  const lower = pb().M(x - rx * 0.7, y + h * 0.3).Q(x, bot + 0.6, x + rx * 0.8, y + h * 0.15);
  line(lower, o + 0.02, 0.7, OUT, 0.7);
}
function cloud(cx, cy, w, h, seed = 0, t = 0) {
  const p = pb(), n = 5, R = rng(seed);
  p.M(cx - w / 2, cy + h * 0.25);
  for (let i = 0; i < n; i++) {
    const x0 = cx - w / 2 + (w * i) / n, x1 = cx - w / 2 + (w * (i + 1)) / n;
    const lift = h * (0.55 + 0.45 * Math.sin((i / (n - 1)) * Math.PI)) * (0.85 + R() * 0.3) + Math.sin(t * 0.8 + i) * 1.5;
    p.C(x0, cy - lift, x1, cy - lift, x1, cy + h * 0.1 * (i === n - 1 ? 2.5 : 0.3));
  }
  p.Q(cx, cy + h * 0.55, cx - w / 2, cy + h * 0.25).Z();
  return p;
}
// sun with alternating straight & wavy rays
function sunRays(g, x, y, r, t, o, opt = {}) {
  const n = opt.n || 16, spin = (opt.spin ?? 0.08) * t, len = opt.len || r * 0.8;
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const L = len * (i % 2 ? 0.75 : 1) * (1 + 0.06 * Math.sin(t * 2 + i));
    const r0 = r * 1.08;
    if (i % 2 === 0) {
      const w = r * 0.16, nx = -sa, ny = ca;
      const tri = polyPath([[x + ca * r0 + nx * w, y + sa * r0 + ny * w], [x + ca * (r0 + L), y + sa * (r0 + L)], [x + ca * r0 - nx * w, y + sa * r0 - ny * w]]);
      ink(tri, o + i * 0.005, opt.ray || '#F2B53A', 1.1);
    } else {
      const p = pb(); p.M(x + ca * r0, y + sa * r0);
      for (let k = 1; k <= 6; k++) {
        const d = r0 + (L * k) / 6, wv = Math.sin(k * 1.9 + t * 3) * r * 0.07;
        p.L(x + ca * d - sa * wv, y + sa * d + ca * wv);
      }
      line(p, o + i * 0.005, 1.6, opt.wavy || '#B5651D');
    }
  }
}
function coin(g, x, y, r, spin, o, a = 1) {
  const sx = Math.max(0.12, Math.abs(Math.cos(spin)));
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const c = pb().circle(0, 0, r);
  ink(c, o, foilGradient(g, -r, -r, r, r), 1.1, '#5a3d0c', a);
  const c2 = pb().circle(0, 0, r * 0.72); line(c2, o, 0.7, '#7a5512', a);
  if (fillU(o) > 0) { g.globalAlpha = a * fillU(o); g.fillStyle = 'rgba(110,75,15,0.8)'; g.fill(starPath(0, 0, r * 0.45, r * 0.18, 4).p); g.globalAlpha = 1; }
  g.restore();
  sparkle(g, x + r * 0.4 * sx, y - r * 0.4, r * 0.7 * Math.max(0, Math.sin(spin * 2 + 1)) ** 4 * fillU(o), 'rgba(255,252,230,0.95)', a);
}
function poppy(g, x, y, s, t, o, seed) {
  const sway = Math.sin(t * 1.3 + seed * 2.1) * 0.12 + Math.sin(t * 2.7 + seed) * 0.04;
  const stemTop = [x + Math.sin(sway) * 60 * s, y - Math.cos(sway) * 60 * s];
  const stem = pb().M(x, y + 40 * s).Q(x + sway * 30 * s, y + 10 * s, stemTop[0], stemTop[1]);
  line(stem, o, 2 * s + 0.6, '#3d5a22');
  const leaf = pb().M(x, y + 20 * s).Q(x - 18 * s, y + 5 * s, x - 22 * s + sway * 10, y - 6 * s).Q(x - 8 * s, y + 4 * s, x, y + 20 * s);
  ink(leaf, o, '#5f7f2e', 0.8);
  g.save(); g.translate(stemTop[0], stemTop[1]); g.rotate(sway * 1.4);
  const bloom = clamp(fillU(o) * 1.4);
  const pr = 16 * s * (0.4 + 0.6 * bloom);
  const petals = [[-1, 0.2], [1, 0.2], [0, -0.6], [-0.6, -0.4], [0.6, -0.4]];
  petals.forEach(([dx, dy], i) => {
    const p = pb().ellipse(dx * pr * 0.55, dy * pr * 0.6 - pr * 0.2, pr * 0.78, pr * 0.62, dx * 0.5);
    ink(p, o, i < 2 ? '#A50D27' : '#C8102E', 0.9, '#4a0812');
    hatch(p, o + 0.05, 1.2 + dx, 2.4 * s + 0.6, 0.5, '#5a0612', 0.35, [-30, -30, 30, 30]);
  });
  const hi = pb().ellipse(0, -pr * 0.55, pr * 0.45, pr * 0.22); wash(hi, o, 'rgba(255,150,140,0.55)');
  const ctr = pb().circle(0, -pr * 0.1, pr * 0.24); ink(ctr, o, '#1c1410', 0.7);
  g.restore();
}
// small engraved leaf
function leafShape(x, y, len, ang, wid = 0.42) {
  const ca = Math.cos(ang), sa = Math.sin(ang), w = len * wid;
  const tip = [x + ca * len, y + sa * len], m = [x + ca * len * 0.5, y + sa * len * 0.5];
  return pb().M(x, y).Q(m[0] - sa * w, m[1] + ca * w, tip[0], tip[1]).Q(m[0] + sa * w, m[1] - ca * w, x, y).Z();
}
function twinkleStars(g, list, t, o, col = 'rgba(255,250,225,0.95)') {
  for (const [x, y, r, ph] of list) {
    const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.5 + ph) + ph * 9)) ** 2;
    sparkle(g, x, y, r * (0.7 + 0.5 * a) * fillU(o), col, a);
  }
}
function genStars(seed, n, w, h, r0 = 2, r1 = 5) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) out.push([R() * w, R() * h, r0 + R() * (r1 - r0), R() * 3]);
  return out;
}
