/* engine.js — sheets (notebook pages), cameras, captions, shake, line boil, seek() */

const FPS = 30;
const DURATION = 39.9;           // seconds (1197 frames) — never above 40
const FREEZE_AT = 38.4;          // everything is settled: hold the final frame from here
const TL = gsap.timeline({ paused: true });
gsap.defaults({ ease: 'power3.out', duration: 0.5 });

const SFX = [];
/* register a sound cue; the audio mixer places the synthesized sample exactly here */
function sfx(name, t, o = {}) { SFX.push(Object.assign({ name, t: Math.round(t * 1000) / 1000 }, o)); }

const UPDATERS = [];
const onFrame = fn => UPDATERS.push(fn);

/* ---------- paper ---------- */
function makePaperURL(lines) {
  const W = 1080, Hh = 1920, c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const x = c.getContext('2d');
  x.fillStyle = '#FFF6E5'; x.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 46; i++) {            // soft mottling
    const cx = rr(0, W), cy = rr(0, Hh), r = rr(80, 360);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    const warm = rnd() < 0.5;
    g.addColorStop(0, warm ? 'rgba(214,170,110,0.06)' : 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  if (lines) {
    x.lineWidth = 2.2;
    for (let y = 236; y < Hh - 20; y += 78) {
      x.strokeStyle = 'rgba(59,167,255,0.20)';
      x.beginPath(); x.moveTo(0, y);
      for (let xx = 0; xx <= W; xx += 60) x.lineTo(xx, y + Math.sin(xx * 0.004 + y) * 0.8);
      x.stroke();
    }
    x.strokeStyle = 'rgba(255,90,77,0.26)'; x.lineWidth = 2.6;   // RTL notebook: margin on the right
    x.beginPath(); x.moveTo(984, 0); x.lineTo(986, Hh); x.stroke();
  }
  const id = x.getImageData(0, 0, W, Hh), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 16 + (rnd() < 0.004 ? -26 : 0);
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  x.putImageData(id, 0, 0);
  // vignette toward the edges
  const v = x.createRadialGradient(W / 2, Hh / 2, Hh * 0.35, W / 2, Hh / 2, Hh * 0.75);
  v.addColorStop(0, 'rgba(120,80,30,0)'); v.addColorStop(1, 'rgba(120,80,30,0.10)');
  x.fillStyle = v; x.fillRect(0, 0, W, Hh);
  return c.toDataURL('image/png');
}
function makeGrainURL() {
  const W = 540, Hh = 960, c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const x = c.getContext('2d'), id = x.createImageData(W, Hh), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 255 - Math.floor(rnd() * rnd() * 70);
    d[i] = v; d[i + 1] = v; d[i + 2] = v - 4; d[i + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  return c.toDataURL('image/png');
}

/* ---------- sheets ---------- */
const SHEETS = [];
let PAPER_URL, PAPER_BACK_URL;
function makeSheet(id, z) {
  const book = document.getElementById('book');
  const el = H('div', 'sheet', book);
  el.id = id; el.style.zIndex = z;
  const front = H('div', 'front', el);
  front.style.backgroundImage = `url(${PAPER_URL})`;
  const back = H('div', 'back', el);
  back.style.backgroundImage = `url(${PAPER_BACK_URL})`;
  const svg = E('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920', class: 'art' }, front);
  const decor = E('g', {}, svg);
  const boil = E('g', { filter: 'url(#boil)' }, svg);
  const zoom = G(boil);
  const camN = G(zoom.el);
  const fgN = G(zoom.el);
  const S = { id, el, front, back, svg, decor, boil, zoom, camN, world: camN.el, fgN, fg: fgN.el,
    cam: { fx: 540, fy: 960, X: 540, Y: 960, s: 1, r: 0 },
    zc: { fx: 540, fy: 960, X: 540, Y: 960, s: 1 } };
  SHEETS.push(S);
  el.style.visibility = 'hidden';
  return S;
}
function applyCam(node, c) {
  node.px = c.fx; node.py = c.fy; node.x = c.X - c.fx; node.y = c.Y - c.fy; node.s = c.s; node.r = c.r || 0;
}
onFrame(() => SHEETS.forEach(S => { applyCam(S.camN, S.cam); applyCam(S.zoom, S.zc); }));
function showSheet(tl, S, t) { tl.set(S.el, { visibility: 'visible' }, t); }
function hideSheet(tl, S, t) { tl.set(S.el, { visibility: 'hidden' }, t); }

/* ---------- paper shake: smooth idle drift + decaying impulses ---------- */
const IMPULSES = [];
function shakeAt(t, amp, o = {}) { IMPULSES.push({ t, amp, f: o.f || 13, k: o.k || 7 }); }
onFrame(t => {
  const tt = Math.min(t, FREEZE_AT);
  let dx = Math.sin(tt * 1.3) * 1.2 + Math.sin(tt * 2.9 + 1) * 0.6;
  let dy = Math.sin(tt * 1.1 + 2) * 1.0 + Math.sin(tt * 3.3) * 0.5;
  let rot = Math.sin(tt * 0.9) * 0.08;
  for (const im of IMPULSES) {
    const u = t - im.t;
    if (u < 0 || u > 1.2) continue;
    const e = Math.exp(-u * im.k) * im.amp;
    dx += Math.sin(u * im.f * 6.283) * e * 0.6;
    dy += Math.sin(u * im.f * 6.283 + 1.3) * e;
    rot += Math.sin(u * im.f * 4.1) * e * 0.03;
  }
  document.getElementById('shake').style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;
});

/* ---------- line boil: displacement seed steps at 12 fps (motion stays 30 fps) ---------- */
onFrame(t => {
  const tt = Math.min(t, FREEZE_AT);
  const step = Math.floor(tt * 12) % 6;
  const seed = [3, 11, 23, 37, 51, 67][step];
  document.querySelectorAll('.boilTurb').forEach(f => f.setAttribute('seed', seed));
});

/* ---------- characters idle: breathing, head sway, hair sway, blinks ---------- */
onFrame(t => {
  const tt = Math.min(t, FREEZE_AT);
  for (const R of RIGS) {
    const ph = R.phase;
    R.sq.bsy = 1 + Math.sin(tt * 3.1 + ph) * 0.012;
    R.head.br = Math.sin(tt * 1.7 + ph) * 2.2;
    R.flops.forEach((f, i) => { f.br = Math.sin(tt * 2.4 + ph + i) * 3; });
    const bt = (tt + ph * 0.7) % 3.4;                       // periodic blink
    const b = bt < 0.09 ? 1 - bt / 0.09 * 0.92 : bt < 0.2 ? 0.08 + (bt - 0.09) / 0.11 * 0.92 : 1;
    R.eyes.forEach(e => { e.bsy = b; });
  }
});

/* ---------- captions: word by word with a marker highlight ---------- */
const CAPS = [];
function makeCaption(text, o = {}) {
  const box = document.getElementById('capText');
  const set = H('div', 'capset', box);
  const words = [];
  let key = false;
  for (let raw of text.split(' ')) {
    let k = key;
    if (raw.startsWith('*')) { raw = raw.slice(1); k = true; key = true; }
    if (raw.endsWith('*')) { raw = raw.slice(0, -1); key = false; }
    const w = H('span', 'w', set);
    const hl = H('span', 'hl', w);
    hl.style.background = o.color || C.yellow;
    const tx = H('span', 't', w);
    tx.textContent = raw;
    words.push({ w, hl, key: k });
  }
  if (o.size) set.style.fontSize = o.size + 'px';
  const cap = { set, words };
  CAPS.push(cap);
  return cap;
}
function captionIn(tl, cap, t, o = {}) {
  const step = o.step || 0.16;
  tl.set(cap.set, { autoAlpha: 1 }, t - 0.01);
  cap.words.forEach((wd, i) => {
    const ti = t + i * step;
    const rot = rr(-2.5, 2.5);
    tl.fromTo(wd.w, { autoAlpha: 0, y: 34, scale: 0.55, rotation: rot * 3 },
      { autoAlpha: 1, y: rr(-3, 3), scale: 1, rotation: rot, duration: 0.42, ease: 'back.out(1.7)' }, ti);
    tl.fromTo(wd.hl, { scaleX: 0, skewX: -8 }, { scaleX: 1, duration: 0.24, ease: 'power3.out' }, ti + 0.06);
    if (!wd.key) tl.to(wd.hl, { opacity: 0, duration: 0.35, ease: 'power2.out' }, ti + step * 2 + 0.25);
  });
  return t + (cap.words.length - 1) * step + 0.42;
}
function captionOut(tl, cap, t) {
  tl.to(cap.words.map(w => w.w), { autoAlpha: 0, y: -18, duration: 0.22, stagger: 0.012, ease: 'power2.in' }, t);
  tl.set(cap.set, { autoAlpha: 0 }, t + 0.5);
}

/* ---------- seek: the only way frames are produced ---------- */
function seek(t) {
  TL.seek(t, false);
  for (const f of UPDATERS) f(t);
  for (const n of NODES) n.apply();
}
