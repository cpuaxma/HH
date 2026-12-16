// Synthesized sound design (Web Audio API). No music, no voices.
// The same event list drives realtime preview (AudioContext) and offline WAV render (OfflineAudioContext).
import { CONFIG } from './config.js';
import { rng } from './lib/anim.js';

const B = CONFIG.beats;

// ---------------------------------------------------------------- EVENT LIST
export function buildEvents() {
  const E = [];
  const add = (t, type, p = {}) => E.push({ t, type, ...p });
  // ambience beds (not music): cold city air, then lively warm street
  add(0.4, 'ambience', { dur: B.flip - 0.4, warm: false });
  add(B.flip, 'ambience', { dur: B.endCard - B.flip, warm: true });
  // HOOK
  add(B.scratch, 'scratch');
  add(B.slam, 'impact', { size: 1.0 });
  add(B.slam - 0.06, 'whoosh', { dur: 0.12, from: 2500, to: 400, gain: 0.5 });
  add(1.35, 'ghostWhisper');
  add(1.78, 'glitch', { gain: 0.35, seed: 11 });
  add(2.46, 'glitch', { gain: 0.3, seed: 12 });
  add(B.whip1 - 0.08, 'whoosh', { dur: 0.25, from: 600, to: 3500, gain: 0.8, pan: 1 });
  add(3.0, 'footsteps', { dur: 2.2, rate: 3.2 });
  // ghost pass-through
  add(B.passThrough - 0.02, 'ghostWail', { dur: 1.35 });
  add(5.15, 'whoosh', { dur: 0.2, from: 3000, to: 900, gain: 0.35 });
  // tumbleweed / cricket / pigeon
  add(B.whip2 - 0.08, 'whoosh', { dur: 0.24, from: 500, to: 3000, gain: 0.7, pan: -1 });
  add(B.tumbleweed, 'tumbleweed', { dur: 1.7 });
  add(B.tumbleweed + 0.05, 'cricket', { dur: 1.9 });
  add(7.25, 'flaps', { n: 7 });
  add(B.pigeonLand, 'pop', { f: 500, gain: 0.25 });
  add(B.pigeonLand + 0.12, 'coo');
  add(B.pigeonPfft, 'pfft');
  add(B.pigeonFly - 0.02, 'flaps', { n: 6 });
  // counter
  add(B.counterCut, 'impact', { size: 0.45 });
  add(B.counterGlitch, 'glitch');
  add(B.counterGlitch + 0.08, 'sadSlide');
  // HELP
  add(B.helpCut, 'whoosh', { dur: 0.12, from: 3000, to: 600, gain: 0.4 });
  add(B.helpCut + 0.05, 'panicTremble', { dur: 0.7 });
  // WALL BURST + PEPPER
  add(B.wallBurst - 0.02, 'impact', { size: 1.4 });
  add(B.wallBurst, 'debris', { dur: 1.4 });
  add(B.wallBurst + 0.15, 'roll', { dur: 0.5 });
  add(B.wallBurst + 0.4, 'screech', { dur: 0.45 });
  add(B.skidStop, 'thud', { gain: 0.5 });
  add(B.glint, 'ting', { f: 3200 });
  // SNAP / SPOTLIGHT / FLIP
  add(B.snap, 'snap');
  add(B.sweepStart - 0.05, 'clunk');
  add(B.sweepStart, 'risingWhoosh', { dur: B.flip - B.sweepStart + 0.05 });
  add(B.sweepStart, 'spotHum', { dur: 8 });
  add(B.flip - 0.02, 'flashHit');
  add(B.neonOn, 'neonBuzz', { dur: 12.2 });
  // CROWD
  add(B.headSnap, 'boing');
  for (let i = 0; i < 7; i++) add(B.headSnap + 0.08 + i * 0.022, 'pop', { f: 700 + i * 60, gain: 0.18 });
  add(B.stampede - 0.05, 'rumble', { dur: 1.75 });
  add(B.squish, 'squish');
  // MONEY
  add(B.counterSpin, 'ticking', { dur: B.kaching - B.counterSpin - 0.06 });
  add(B.counterSpin + 0.2, 'coins', { dur: 1.9 });
  add(B.kaching - 0.1, 'register');
  // BADGES
  for (const bt of [B.badge1, B.badge2, B.badge3]) { add(bt - 0.14, 'whoosh', { dur: 0.16, from: 800, to: 4000, gain: 0.45 }); add(bt, 'badgeSlam'); }
  add(22.62, 'ting', { f: 3600, gain: 0.35 });
  // FINALE
  add(B.salPop, 'pop', { f: 420, gain: 0.6, big: true });
  add(B.salPop + 0.05, 'boing', { small: true });
  add(23.9, 'cashFlutter', { dur: 2.4 });
  add(B.wink, 'ting', { f: 2700 });
  add(B.pigeonReturn, 'flaps', { n: 9 });
  add(B.bell, 'shopBell');
  add(24.7, 'roll', { dur: 2.0, gain: 0.25 });
  // END CARD
  add(B.toEndCard, 'whoosh', { dur: 0.3, from: 400, to: 3000, gain: 0.8, pan: 1 });
  add(B.toEndCard + 0.05, 'fireWhoosh', { dur: 1.3 });
  add(B.endCard + 0.05, 'sizzle', { dur: 1.35 });
  add(B.logoForm, 'impact', { size: 0.8 });
  add(B.ding, 'finalDing');
  add(28.6, 'sizzle', { dur: 1.3, gain: 0.12 });
  // mumble blips for speaking characters
  for (const c of CONFIG.subtitles) if (['sal', 'pepper', 'crowd'].includes(c.speaker)) add(c.start + 0.03, 'mumble', { speaker: c.speaker, text: c.text, dur: c.end - c.start - 0.18 });
  E.sort((a, b) => a.t - b.t);
  return E;
}

// ---------------------------------------------------------------- ENGINE
export class SFX {
  constructor(ctx, dest) {
    this.ctx = ctx;
    this.out = ctx.createGain(); this.out.gain.value = CONFIG.audio.masterGain;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15;
    this.bus = ctx.createGain();
    this.bus.connect(comp); comp.connect(this.out); this.out.connect(dest);
    // reverb send
    this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(2.4, 3.2, 11);
    this.verbIn = ctx.createGain(); this.verbIn.gain.value = 0.5; this.verbIn.connect(this.verb); this.verb.connect(this.bus);
    this.noiseCache = {};
  }
  impulse(dur, decay, seed) {
    const sr = this.ctx.sampleRate, n = Math.floor(dur * sr), b = this.ctx.createBuffer(2, n, sr);
    const r = rng(seed);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  noise(kind = 'white', dur = 2, seed = 1) {
    const key = kind + dur + seed;
    if (this.noiseCache[key]) return this.noiseCache[key];
    const sr = this.ctx.sampleRate, n = Math.floor(dur * sr), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const r = rng(seed * 31 + 7);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
    this.noiseCache[key] = b; return b;
  }
  // helpers
  g(v = 1, dest = this.bus) { const n = this.ctx.createGain(); n.gain.value = v; n.connect(dest); return n; }
  pan(p, dest) { const n = this.ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; }
  filt(type, f, q = 1, dest) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(dest); return n; }
  src(buf, when, dur, dest, rate = 1, offset = 0) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.loop = true; s.connect(dest); s.start(when, offset % buf.duration); s.stop(when + dur + 0.05); return s; }
  osc(type, f, when, dur, dest) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, when); if (dest) o.connect(dest); o.start(when); o.stop(when + dur + 0.05); return o; }
  env(param, when, a, peak, d, sustainEnd = null) {
    param.setValueAtTime(0.0001, when);
    param.linearRampToValueAtTime(peak, when + a);
    if (sustainEnd) { param.setValueAtTime(peak, sustainEnd); param.setTargetAtTime(0.0001, sustainEnd, d / 4); }
    else param.setTargetAtTime(0.0001, when + a, d / 4);
  }

  // ---------------------------------------------------------------- SFX
  scratch(w) {
    const out = this.g(0.9);
    const bp = this.filt('bandpass', 800, 3, out);
    const n = this.src(this.noise('white', 1, 2), w, 0.5, bp);
    const f = bp.frequency;
    f.setValueAtTime(300, w); f.exponentialRampToValueAtTime(3200, w + 0.12); f.exponentialRampToValueAtTime(500, w + 0.22); f.exponentialRampToValueAtTime(2600, w + 0.3); f.exponentialRampToValueAtTime(250, w + 0.42);
    const lp = this.filt('lowpass', 1800, 2, out);
    const o = this.osc('sawtooth', 200, w, 0.45, lp);
    o.frequency.setValueAtTime(140, w); o.frequency.exponentialRampToValueAtTime(900, w + 0.12); o.frequency.exponentialRampToValueAtTime(180, w + 0.22); o.frequency.exponentialRampToValueAtTime(700, w + 0.3); o.frequency.exponentialRampToValueAtTime(90, w + 0.43);
    const ga = out.gain; ga.setValueAtTime(0, w); ga.linearRampToValueAtTime(0.9, w + 0.02); ga.setValueAtTime(0.9, w + 0.38); ga.linearRampToValueAtTime(0, w + 0.46);
  }
  impact(w, { size = 1 }) {
    const out = this.g(0.95 * Math.min(1.2, size));
    const o = this.osc('sine', 120, w, 1.2, this.g(1, out));
    o.frequency.setValueAtTime(130 * (1.1 - size * 0.1), w); o.frequency.exponentialRampToValueAtTime(34, w + 0.6);
    this.env(out.gain, w, 0.004, 0.95 * Math.min(1.2, size), 0.9 * size);
    const lp = this.filt('lowpass', 1400, 0.7, this.g(0.8 * size, this.bus));
    const ng = this.ctx.createGain(); ng.connect(lp); this.env(ng.gain, w, 0.002, 1, 0.35 * size);
    this.src(this.noise('pink', 2, 3), w, 0.8, ng);
    const hp = this.filt('highpass', 2500, 0.7, this.g(0.35));
    const cg = this.ctx.createGain(); cg.connect(hp); this.env(cg.gain, w, 0.001, 1, 0.03);
    this.src(this.noise('white', 1, 4), w, 0.08, cg);
    const vs = this.g(0.25 * size, this.verbIn); lp.connect(vs);
  }
  whoosh(w, { dur = 0.25, from = 500, to = 3000, gain = 0.6, pan = 0 }) {
    const p = this.pan(-pan, this.bus);
    const og = this.ctx.createGain(); og.connect(p);
    const bp = this.filt('bandpass', from, 1.4, og);
    this.src(this.noise('pink', 2, 5), w, dur + 0.1, bp);
    bp.frequency.setValueAtTime(from, w); bp.frequency.exponentialRampToValueAtTime(to, w + dur);
    og.gain.setValueAtTime(0.0001, w); og.gain.exponentialRampToValueAtTime(gain * 2.2, w + dur * 0.65); og.gain.exponentialRampToValueAtTime(0.0001, w + dur + 0.08);
    if (pan) { p.pan.setValueAtTime(-pan, w); p.pan.linearRampToValueAtTime(pan, w + dur); }
  }
  risingWhoosh(w, { dur }) {
    const og = this.g(0.0001);
    const bp = this.filt('bandpass', 300, 1.2, og);
    this.src(this.noise('pink', 2, 6), w, dur + 0.1, bp);
    bp.frequency.setValueAtTime(250, w); bp.frequency.exponentialRampToValueAtTime(5000, w + dur);
    og.gain.setValueAtTime(0.0001, w); og.gain.exponentialRampToValueAtTime(1.2, w + dur); og.gain.linearRampToValueAtTime(0.0001, w + dur + 0.05);
    const tg = this.g(0.0001); const o = this.osc('sawtooth', 110, w, dur, this.filt('lowpass', 1500, 1, tg));
    o.frequency.setValueAtTime(110, w); o.frequency.exponentialRampToValueAtTime(880, w + dur);
    tg.gain.setValueAtTime(0.0001, w); tg.gain.exponentialRampToValueAtTime(0.18, w + dur); tg.gain.linearRampToValueAtTime(0.0001, w + dur + 0.03);
  }
  flashHit(w) {
    this.impact(w, { size: 1.3 });
    // bright shimmer "shing"
    const og = this.g(0.0001, this.bus); const vs = this.g(0.6, this.verbIn);
    const hp = this.filt('highpass', 4000, 0.7, og); hp.connect(vs);
    this.src(this.noise('white', 2, 8), w, 1.4, hp);
    og.gain.setValueAtTime(0.0001, w); og.gain.exponentialRampToValueAtTime(0.5, w + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, w + 1.2);
    for (const f of [1318, 1976, 2637, 3951]) { const gg = this.g(0.0001, og); this.osc('sine', f, w, 1.4, gg); gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.25, w + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, w + 1.3); }
  }
  pop(w, { f = 600, gain = 0.4, big = false }) {
    const gg = this.g(0.0001);
    const o = this.osc('sine', f, w, 0.15, gg);
    o.frequency.setValueAtTime(f * 0.6, w); o.frequency.exponentialRampToValueAtTime(f * 2.2, w + 0.05);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(gain, w + 0.006); gg.gain.exponentialRampToValueAtTime(0.0001, w + (big ? 0.2 : 0.09));
    if (big) { const n = this.g(0.0001); this.src(this.noise('white', 1, 9), w, 0.1, this.filt('bandpass', 1500, 1, n)); n.gain.setValueAtTime(0.4, w); n.gain.exponentialRampToValueAtTime(0.0001, w + 0.06); }
  }
  boing(w, { small = false } = {}) {
    const dur = small ? 0.4 : 0.75;
    const gg = this.g(0.0001);
    const o = this.osc('triangle', 160, w, dur, gg); const o2 = this.osc('sine', 320, w, dur, this.g(0.4, gg));
    const lfo = this.osc('sine', 16, w, dur, null); const lg = this.ctx.createGain(); lfo.connect(lg);
    lg.gain.setValueAtTime(60, w); lg.gain.exponentialRampToValueAtTime(3, w + dur); lg.connect(o.frequency); const lg2 = this.ctx.createGain(); lg2.gain.value = 2; lg.connect(lg2); lg2.connect(o2.frequency);
    o.frequency.setValueAtTime(small ? 260 : 150, w); o.frequency.exponentialRampToValueAtTime(small ? 420 : 330, w + dur * 0.5);
    o2.frequency.setValueAtTime(small ? 520 : 300, w); o2.frequency.exponentialRampToValueAtTime(small ? 840 : 660, w + dur * 0.5);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(small ? 0.35 : 0.6, w + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  squish(w) {
    const gg = this.g(0.0001);
    const lp = this.filt('lowpass', 900, 6, gg);
    this.src(this.noise('brown', 2, 10), w, 0.5, lp);
    lp.frequency.setValueAtTime(1600, w); lp.frequency.exponentialRampToValueAtTime(180, w + 0.35);
    const lfo = this.osc('sine', 28, w, 0.45, null); const lg = this.ctx.createGain(); lg.gain.value = 500; lfo.connect(lg); lg.connect(lp.frequency);
    const o = this.osc('sine', 420, w, 0.45, this.g(0.5, gg)); o.frequency.setValueAtTime(420, w); o.frequency.exponentialRampToValueAtTime(70, w + 0.38);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(1.3, w + 0.015); gg.gain.exponentialRampToValueAtTime(0.0001, w + 0.45);
    this.impact(w, { size: 0.5 });
  }
  bell(w, f0, ratios, decay, gain, dest = this.bus, verb = 0.4) {
    const gg = this.g(1, dest); const vs = this.g(verb, this.verbIn); gg.connect(vs);
    ratios.forEach((r, i) => {
      const og = this.g(0.0001, gg);
      this.osc('sine', f0 * r, w, decay * 1.2, og);
      const a = gain / (1 + i * 0.6);
      og.gain.setValueAtTime(0.0001, w); og.gain.exponentialRampToValueAtTime(a, w + 0.003); og.gain.exponentialRampToValueAtTime(0.0001, w + decay / (1 + i * 0.35));
    });
  }
  register(w) {
    // mechanical clacks + drawer
    for (const [dt, f] of [[0, 1800], [0.05, 2400], [0.11, 1500]]) { const n = this.g(0.0001); this.src(this.noise('white', 1, 11), w + dt, 0.05, this.filt('bandpass', f, 4, n)); n.gain.setValueAtTime(0.9, w + dt); n.gain.exponentialRampToValueAtTime(0.0001, w + dt + 0.04); }
    const dr = this.g(0.0001); this.src(this.noise('pink', 1, 12), w + 0.1, 0.3, this.filt('bandpass', 700, 1.5, dr)); dr.gain.setValueAtTime(0.0001, w + 0.1); dr.gain.exponentialRampToValueAtTime(0.4, w + 0.18); dr.gain.exponentialRampToValueAtTime(0.0001, w + 0.36);
    // ka-ching
    this.bell(w + 0.12, 2093, [1, 1.26, 1.5, 2.0, 2.52], 1.3, 0.5);
    this.bell(w + 0.2, 2637, [1, 1.5, 2.0], 1.0, 0.35);
  }
  coins(w, { dur }) {
    const r = rng(77);
    for (let i = 0; i < 46; i++) {
      const t = w + Math.pow(r(), 0.8) * dur;
      const p = this.pan(r() * 1.6 - 0.8, this.bus);
      const f = 3000 + r() * 4500;
      this.bell(t, f, [1, 1.53, 2.37], 0.12 + r() * 0.3, 0.08 + r() * 0.08, p, 0.1);
    }
  }
  snap(w) {
    const n = this.g(0.0001); this.src(this.noise('white', 1, 13), w, 0.05, this.filt('bandpass', 2800, 1.6, n));
    n.gain.setValueAtTime(0.0001, w); n.gain.exponentialRampToValueAtTime(1.6, w + 0.002); n.gain.exponentialRampToValueAtTime(0.0001, w + 0.04);
    const b = this.g(0.0001); this.osc('sine', 1100, w, 0.04, b); b.gain.setValueAtTime(0.5, w); b.gain.exponentialRampToValueAtTime(0.0001, w + 0.025);
    const v = this.g(0.5, this.verbIn); n.connect(v);
  }
  ghostWail(w, { dur }) {
    const out = this.g(0.0001); const vs = this.g(1.0, this.verbIn); out.connect(vs);
    for (const [det, type, gain] of [[1, 'sine', 0.35], [1.007, 'triangle', 0.15]]) {
      const og = this.g(gain, out);
      const o = this.osc(type, 500 * det, w, dur, og);
      o.frequency.setValueAtTime(380 * det, w); o.frequency.exponentialRampToValueAtTime(820 * det, w + dur * 0.35); o.frequency.exponentialRampToValueAtTime(300 * det, w + dur);
      const lfo = this.osc('sine', 6, w, dur, null); const lg = this.ctx.createGain(); lg.gain.value = 22; lfo.connect(lg); lg.connect(o.frequency);
    }
    const breath = this.g(0.12, out); this.src(this.noise('pink', 2, 14), w, dur, this.filt('bandpass', 900, 2, breath));
    out.gain.setValueAtTime(0.0001, w); out.gain.exponentialRampToValueAtTime(0.75, w + 0.15); out.gain.setValueAtTime(0.75, w + dur * 0.6); out.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  ghostWhisper(w) {
    const og = this.g(0.0001); const v = this.g(0.8, this.verbIn); og.connect(v);
    const bp = this.filt('bandpass', 1200, 3, og); this.src(this.noise('pink', 2, 15), w, 0.9, bp);
    bp.frequency.setValueAtTime(700, w); bp.frequency.exponentialRampToValueAtTime(2200, w + 0.8);
    og.gain.setValueAtTime(0.0001, w); og.gain.exponentialRampToValueAtTime(0.35, w + 0.3); og.gain.exponentialRampToValueAtTime(0.0001, w + 0.9);
  }
  cricket(w, { dur }) {
    const out = this.g(0.0001); const p = this.pan(0.4, this.bus); out.disconnect(); out.connect(p);
    const o = this.osc('sine', 4600, w, dur, out);
    const o2 = this.osc('sine', 9200, w, dur, this.g(0.15, out));
    out.gain.setValueAtTime(0, w);
    for (let c = 0; c * 0.42 < dur - 0.2; c++) {
      const tc = w + 0.05 + c * 0.42;
      for (let k = 0; k < 3; k++) { const tp = tc + k * 0.035; out.gain.setValueAtTime(0, tp); out.gain.linearRampToValueAtTime(0.16, tp + 0.006); out.gain.linearRampToValueAtTime(0, tp + 0.026); }
    }
  }
  tumbleweed(w, { dur }) {
    const out = this.g(0.0001); const p = this.pan(0.6, this.bus); out.disconnect(); out.connect(p);
    this.src(this.noise('white', 2, 16), w, dur, this.filt('bandpass', 3000, 0.8, out));
    out.gain.setValueAtTime(0.0001, w); out.gain.exponentialRampToValueAtTime(0.18, w + 0.2); out.gain.setValueAtTime(0.18, w + dur - 0.3); out.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    p.pan.setValueAtTime(0.7, w); p.pan.linearRampToValueAtTime(-0.7, w + dur);
    for (let i = 0; i < 5; i++) { const tb = w + i * (dur / 5.2) + 0.1; const n = this.g(0.0001, p); this.src(this.noise('pink', 1, 17), tb, 0.1, this.filt('bandpass', 1800, 1, n)); n.gain.setValueAtTime(0.35, tb); n.gain.exponentialRampToValueAtTime(0.0001, tb + 0.08); }
  }
  flaps(w, { n = 6 }) {
    for (let i = 0; i < n; i++) {
      const tf = w + i * 0.075; const gg = this.g(0.0001);
      this.src(this.noise('pink', 1, 18 + i), tf, 0.08, this.filt('bandpass', 700 + (i % 2) * 250, 0.9, gg));
      gg.gain.setValueAtTime(0.0001, tf); gg.gain.exponentialRampToValueAtTime(0.5, tf + 0.012); gg.gain.exponentialRampToValueAtTime(0.0001, tf + 0.065);
    }
  }
  coo(w) {
    const gg = this.g(0.0001); const o = this.osc('sine', 330, w, 0.5, this.filt('lowpass', 900, 1, gg));
    o.frequency.setValueAtTime(300, w); o.frequency.linearRampToValueAtTime(380, w + 0.15); o.frequency.linearRampToValueAtTime(290, w + 0.4);
    const lfo = this.osc('sine', 25, w, 0.45, null); const lg = this.ctx.createGain(); lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.25, w + 0.05); gg.gain.exponentialRampToValueAtTime(0.0001, w + 0.45);
  }
  pfft(w) {
    const gg = this.g(0.0001);
    this.src(this.noise('white', 1, 20), w, 0.35, this.filt('bandpass', 1300, 1.2, gg));
    const o = this.osc('sawtooth', 70, w, 0.3, this.filt('lowpass', 600, 1, this.g(0.5, gg)));
    const lfo = this.osc('square', 35, w, 0.3, null); const lg = this.ctx.createGain(); lg.gain.value = 0.35; lfo.connect(lg); lg.connect(gg.gain);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.55, w + 0.015); gg.gain.setValueAtTime(0.5, w + 0.18); gg.gain.exponentialRampToValueAtTime(0.0001, w + 0.3);
  }
  glitch(w, { gain = 1, seed = 5 } = {}) {
    const gg = this.g(0.0001); const r = rng(seed);
    this.osc('square', 110, w, 0.3, this.filt('lowpass', 2500, 1, gg));
    this.src(this.noise('white', 1, 21), w, 0.3, this.filt('bandpass', 3000, 0.5, this.g(0.5, gg)));
    gg.gain.setValueAtTime(0, w);
    for (let i = 0; i < 14; i++) { const ts = w + i * 0.02; gg.gain.setValueAtTime(r() < 0.6 ? 0.35 * gain : 0, ts); }
    gg.gain.setValueAtTime(0, w + 0.3);
  }
  sadSlide(w) {
    const dur = 0.75;
    const gg = this.g(0.0001);
    const o = this.osc('sine', 1300, w, dur, gg);
    o.frequency.setValueAtTime(1350, w); o.frequency.exponentialRampToValueAtTime(240, w + dur);
    const lfo = this.osc('sine', 7, w, dur, null); const lg = this.ctx.createGain(); lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    const br = this.g(0.06, gg); this.src(this.noise('pink', 1, 22), w, dur, this.filt('bandpass', 1500, 2, br));
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.4, w + 0.04); gg.gain.setValueAtTime(0.38, w + dur - 0.15); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  panicTremble(w, { dur }) {
    const gg = this.g(0.0001);
    const o = this.osc('triangle', 220, w, dur, this.filt('lowpass', 1200, 1, gg));
    const lfo = this.osc('sine', 14, w, dur, null); const lg = this.ctx.createGain(); lg.gain.value = 25; lfo.connect(lg); lg.connect(o.frequency);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.08, w + 0.05); gg.gain.setValueAtTime(0.08, w + dur - 0.1); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  debris(w, { dur }) {
    const r = rng(23);
    for (let i = 0; i < 34; i++) {
      const t = w + 0.15 + Math.pow(r(), 1.6) * dur;
      const p = this.pan(r() * 1.4 - 0.7, this.bus);
      const gg = this.g(0.0001, p);
      this.src(this.noise('pink', 1, 24 + (i % 5)), t, 0.08, this.filt('bandpass', 400 + r() * 1800, 2, gg));
      const a = 0.25 + r() * 0.35; gg.gain.setValueAtTime(a, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + r() * 0.06);
    }
    // rubble rumble
    const rg = this.g(0.0001); this.src(this.noise('brown', 2, 29), w, dur, this.filt('lowpass', 500, 1, rg));
    rg.gain.setValueAtTime(0.0001, w); rg.gain.exponentialRampToValueAtTime(0.7, w + 0.05); rg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  roll(w, { dur, gain = 0.4 }) {
    const gg = this.g(0.0001);
    this.src(this.noise('brown', 2, 30), w, dur, this.filt('bandpass', 260, 1, gg));
    const lfo = this.osc('square', 18, w, dur, null); const lg = this.ctx.createGain(); lg.gain.value = gain * 0.25; lfo.connect(lg); lg.connect(gg.gain);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(gain, w + 0.05); gg.gain.setValueAtTime(gain, w + dur - 0.1); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  screech(w, { dur }) {
    const gg = this.g(0.0001);
    const bp = this.filt('bandpass', 3200, 9, gg);
    this.src(this.noise('white', 2, 31), w, dur, bp);
    const lfo = this.osc('sine', 37, w, dur, null); const lg = this.ctx.createGain(); lg.gain.value = 500; lfo.connect(lg); lg.connect(bp.frequency);
    const sq = this.osc('sawtooth', 2700, w, dur, this.filt('bandpass', 2800, 5, this.g(0.25, gg)));
    sq.frequency.setValueAtTime(2900, w); sq.frequency.linearRampToValueAtTime(2300, w + dur);
    const rumble = this.g(0.5, gg); this.src(this.noise('brown', 2, 32), w, dur, this.filt('lowpass', 300, 1, rumble));
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(1.0, w + 0.03); gg.gain.setValueAtTime(0.9, w + dur - 0.12); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  thud(w, { gain = 0.5 }) { const gg = this.g(0.0001); const o = this.osc('sine', 90, w, 0.25, gg); o.frequency.exponentialRampToValueAtTime(45, w + 0.2); gg.gain.setValueAtTime(gain, w); gg.gain.exponentialRampToValueAtTime(0.0001, w + 0.22); }
  ting(w, { f = 3000, gain = 0.4 }) { this.bell(w, f, [1, 2.0, 2.76], 0.7, gain, this.bus, 0.6); }
  clunk(w) {
    const gg = this.g(0.0001); this.src(this.noise('pink', 1, 33), w, 0.1, this.filt('bandpass', 500, 2, gg)); gg.gain.setValueAtTime(0.8, w); gg.gain.exponentialRampToValueAtTime(0.0001, w + 0.09);
    const o = this.g(0.0001); this.osc('square', 60, w, 0.15, this.filt('lowpass', 300, 1, o)); o.gain.setValueAtTime(0.4, w); o.gain.exponentialRampToValueAtTime(0.0001, w + 0.12);
  }
  spotHum(w, { dur }) {
    const gg = this.g(0.0001); this.osc('sawtooth', 60, w, dur, this.filt('lowpass', 220, 1, gg)); this.osc('sine', 120, w, dur, this.g(0.5, gg));
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.05, w + 0.2); gg.gain.setValueAtTime(0.05, w + dur - 0.3); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  neonBuzz(w, { dur }) {
    const gg = this.g(0.0001);
    this.osc('square', 120, w, dur, this.filt('bandpass', 240, 2, gg)); this.osc('sawtooth', 240, w, dur, this.filt('bandpass', 1200, 3, this.g(0.2, gg)));
    const pattern = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1];
    gg.gain.setValueAtTime(0, w);
    pattern.forEach((v, i) => gg.gain.setValueAtTime(v ? 0.16 : 0, w + i * (0.5 / 16)));
    gg.gain.setValueAtTime(0.16, w + 0.5); gg.gain.linearRampToValueAtTime(0.035, w + 1.2);
    gg.gain.setValueAtTime(0.035, w + dur - 0.3); gg.gain.linearRampToValueAtTime(0, w + dur);
    for (let i = 0; i < 6; i++) { const tz = w + 0.03 + i * 0.07; const z = this.g(0.0001); this.src(this.noise('white', 1, 34), tz, 0.03, this.filt('highpass', 3000, 1, z)); z.gain.setValueAtTime(0.3, tz); z.gain.exponentialRampToValueAtTime(0.0001, tz + 0.02); }
  }
  rumble(w, { dur }) {
    const gg = this.g(0.0001);
    this.src(this.noise('brown', 3, 35), w, dur, this.filt('lowpass', 260, 0.8, gg));
    this.src(this.noise('pink', 3, 36), w, dur, this.filt('bandpass', 900, 0.8, this.g(0.25, gg)));
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(1.1, w + 0.3); gg.gain.setValueAtTime(1.1, w + dur - 0.5); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    const r = rng(37);
    for (let i = 0; i < 40; i++) { const tf = w + 0.1 + r() * (dur - 0.3); const s = this.g(0.0001); const o = this.osc('sine', 80 + r() * 50, tf, 0.1, s); o.frequency.exponentialRampToValueAtTime(40, tf + 0.08); s.gain.setValueAtTime(0.25 + r() * 0.2, tf); s.gain.exponentialRampToValueAtTime(0.0001, tf + 0.09); }
    // excited crowd "whoo" (wordless vocalized noise, formant-shaped)
    const cg = this.g(0.0001); this.src(this.noise('pink', 3, 38), w, dur, this.filt('bandpass', 1100, 3, cg));
    cg.gain.setValueAtTime(0.0001, w); cg.gain.exponentialRampToValueAtTime(0.25, w + 0.4); cg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  }
  ticking(w, { dur }) {
    let t = w, i = 0;
    while (t < w + dur) {
      const k = (t - w) / dur; const rate = 10 + 26 * Math.sin(k * Math.PI);
      const gg = this.g(0.0001); this.src(this.noise('white', 1, 39), t, 0.02, this.filt('bandpass', 4000 + (i % 2) * 900, 3, gg));
      gg.gain.setValueAtTime(0.4, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
      t += 1 / rate; i++;
    }
  }
  badgeSlam(w) {
    this.impact(w, { size: 0.9 });
    this.bell(w, 520, [1, 2.4, 3.9, 5.6], 0.9, 0.22, this.bus, 0.3); // metallic clang
  }
  cashFlutter(w, { dur }) {
    for (let i = 0; i * 0.083 < dur; i++) { const tf = w + i * 0.083; const gg = this.g(0.0001); this.src(this.noise('pink', 1, 40), tf, 0.06, this.filt('bandpass', 2200, 1.2, gg)); gg.gain.setValueAtTime(0.12, tf); gg.gain.exponentialRampToValueAtTime(0.0001, tf + 0.05); }
  }
  shopBell(w) { for (const [dt, a] of [[0, 0.45], [0.09, 0.32], [0.2, 0.22]]) this.bell(w + dt, 1250, [1, 2.76, 5.4, 8.93], 1.4, a, this.bus, 0.5); }
  finalDing(w) { this.bell(w, 1568, [1, 2.0, 3.0, 4.2, 5.4], 2.4, 0.55, this.bus, 0.8); this.bell(w + 0.004, 3136, [1, 1.5], 1.6, 0.18, this.bus, 0.8); }
  sizzle(w, { dur, gain = 0.4 }) {
    const gg = this.g(0.0001);
    this.src(this.noise('white', 2, 41), w, dur, this.filt('highpass', 3500, 0.7, gg));
    const r = rng(42);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(gain, w + 0.15);
    for (let i = 0; i < 40; i++) { const tc = w + 0.1 + r() * (dur - 0.2); gg.gain.setValueAtTime(gain * (0.4 + r() * 1.2), tc); }
    gg.gain.setValueAtTime(gain * 0.6, w + dur - 0.2); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    for (let i = 0; i < 24; i++) { const tc = w + r() * dur; const c = this.g(0.0001); this.src(this.noise('white', 1, 43), tc, 0.01, this.filt('bandpass', 2500 + r() * 4000, 2, c)); c.gain.setValueAtTime(0.25 + r() * 0.3 * gain * 2, tc); c.gain.exponentialRampToValueAtTime(0.0001, tc + 0.008); }
  }
  fireWhoosh(w, { dur }) {
    const gg = this.g(0.0001); const bp = this.filt('bandpass', 400, 0.7, gg);
    this.src(this.noise('brown', 2, 44), w, dur, bp); this.src(this.noise('pink', 2, 45), w, dur, this.filt('bandpass', 1500, 1, this.g(0.4, gg)));
    bp.frequency.setValueAtTime(200, w); bp.frequency.exponentialRampToValueAtTime(900, w + dur);
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(0.9, w + dur * 0.8); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur + 0.1);
  }
  footsteps(w, { dur, rate }) {
    const r = rng(46);
    for (let t = w; t < w + dur; t += 1 / rate + r() * 0.05) { const gg = this.g(0.0001); this.src(this.noise('pink', 1, 47), t, 0.05, this.filt('bandpass', 600 + r() * 400, 1.5, gg)); gg.gain.setValueAtTime(0.1 + r() * 0.06, t); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); }
  }
  ambience(w, { dur, warm }) {
    const gg = this.g(0.0001);
    this.src(this.noise('brown', 4, warm ? 48 : 49), w, dur, this.filt('lowpass', warm ? 700 : 400, 0.5, gg));
    this.src(this.noise('pink', 4, 50), w, dur, this.filt('bandpass', warm ? 2000 : 800, 0.5, this.g(warm ? 0.12 : 0.06, gg)));
    const lvl = warm ? 0.12 : 0.07;
    gg.gain.setValueAtTime(0.0001, w); gg.gain.exponentialRampToValueAtTime(lvl, w + 0.3); gg.gain.setValueAtTime(lvl, w + dur - 0.2); gg.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    if (warm) { const r = rng(51); for (let i = 0; i < 6; i++) { const tc = w + 1 + r() * (dur - 2); const p = this.pan(r() * 1.6 - 0.8, this.bus); const hg = this.g(0.0001, p); this.osc('square', 420 + r() * 120, tc, 0.18, this.filt('lowpass', 1200, 1, hg)); hg.gain.setValueAtTime(0.025, tc); hg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.16); } }
  }
  mumble(w, { speaker, text, dur }) {
    const syl = Math.max(2, (text.toLowerCase().match(/[aeiouy]+/g) || []).length);
    const voices = speaker === 'crowd' ? [[205, -0.4], [250, 0.3], [170, 0.0], [290, 0.5], [230, -0.6]] : speaker === 'pepper' ? [[118, 0.0]] : [[168, 0.0]];
    const formants = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [440, 1020], [660, 1700]];
    const r = rng(text.length * 7 + speaker.length);
    const level = CONFIG.audio.mumbleGain * (speaker === 'crowd' ? 0.55 : 1);
    voices.forEach(([f0, pan], vi) => {
      const p = this.pan(pan, this.bus);
      const step = dur / syl;
      for (let i = 0; i < syl; i++) {
        const ts = w + i * step + (r() - 0.5) * step * 0.25 + vi * 0.03;
        const sd = step * (0.55 + r() * 0.3);
        const [F1, F2] = formants[Math.floor(r() * formants.length)];
        const gg = this.g(0.0001, p);
        const o = this.osc('sawtooth', f0, ts, sd, null);
        const f1 = this.filt('bandpass', F1, 6, gg), f2 = this.filt('bandpass', F2, 8, this.g(0.6, gg));
        o.connect(f1); o.connect(f2);
        const end = i === syl - 1 ? (text.includes('?') ? 1.25 : 0.85) : 1 + (r() - 0.5) * 0.12;
        o.frequency.setValueAtTime(f0 * (1 + (r() - 0.5) * 0.1), ts); o.frequency.linearRampToValueAtTime(f0 * end, ts + sd);
        const shout = /!{2,}|[A-Z]{3,}/.test(text) ? 1.6 : 1;
        gg.gain.setValueAtTime(0.0001, ts); gg.gain.exponentialRampToValueAtTime(level * shout, ts + 0.012); gg.gain.setValueAtTime(level * shout * 0.8, ts + sd * 0.7); gg.gain.exponentialRampToValueAtTime(0.0001, ts + sd);
      }
    });
  }

  play(e, when) {
    const fn = this[e.type];
    if (!fn) { console.warn('missing sfx', e.type); return; }
    fn.call(this, when, e);
  }
}

// Schedule all events at/after fromT. ctxT0 = context time corresponding to fromT.
export function scheduleAll(ctx, dest, fromT, ctxT0, events = buildEvents()) {
  const sfx = new SFX(ctx, dest);
  for (const e of events) {
    if (e.t < fromT - 0.01) {
      if (e.type === 'ambience' && e.t + e.dur > fromT) sfx.play({ ...e, dur: e.t + e.dur - fromT }, ctxT0);
      continue;
    }
    sfx.play(e, ctxT0 + (e.t - fromT));
  }
  return sfx;
}

// Offline render of the full soundtrack -> interleaved stereo Float32
export async function renderOffline(duration = CONFIG.video.duration, sampleRate = CONFIG.audio.sampleRate) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  scheduleAll(ctx, ctx.destination, 0, 0);
  const buf = await ctx.startRendering();
  return buf;
}

export function encodeWAV(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length;
  const bytes = 44 + n * ch * 2;
  const ab = new ArrayBuffer(bytes), v = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, bytes - 8, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, data[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return ab;
}
