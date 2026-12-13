"""Frame-accurate SFX track for the 2008 graffiti reel.

Reads build/cues.json (exported from the animation by scripts/cues.mjs, so every
sound is placed at the exact time of the motion that makes it), synthesizes
each effect procedurally (numpy/scipy, no samples, no music, no melodic pads),
adds mood-dependent ambience (city night, distant sirens, rain, wind) and
writes audio/sfx.wav (48 kHz stereo, peak -6 dBFS, no clipping).
"""
import json, os, sys
import numpy as np
from scipy import signal

FS = 48000
DUR = 38.0
rng = np.random.default_rng(2008)


# ------------------------------------------------------------------ helpers
def n_(sec): return max(1, int(round(sec * FS)))
def tt(n): return np.arange(n) / FS
def noise(n): return rng.standard_normal(n)
def brown(n):
    b = np.cumsum(rng.standard_normal(n)); b -= np.convolve(b, np.ones(4801) / 4801, 'same'); return b / (np.abs(b).max() + 1e-9)
def sos(kind, f, order=2):
    return signal.butter(order, f, btype=kind, fs=FS, output='sos')
def filt(x, kind, f, order=2): return signal.sosfilt(sos(kind, f, order), np.asarray(x).view(np.ndarray))
def bp(x, lo, hi, order=2): return filt(x, 'bandpass', [lo, hi], order)
def lp(x, f, order=2): return filt(x, 'lowpass', f, order)
def hp(x, f, order=2): return filt(x, 'highpass', f, order)
def env_exp(n, decay, attack=0.002):
    t = tt(n); a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / decay)
def fade(x, fi=0.005, fo=0.02):
    x = np.asarray(x).view(np.ndarray); n = len(x); i = min(n, n_(fi)); o = min(n, n_(fo))
    x = x.copy(); x[:i] *= np.linspace(0, 1, i); x[n - o:] *= np.linspace(1, 0, o); return x
def norm(x, peak=1.0):
    x = np.asarray(x).view(np.ndarray); m = np.abs(x).max(); return x * (peak / m) if m > 0 else x
def modal(freqs, decays, amps, dur, jitter=0.0):
    n = n_(dur); t = tt(n); y = np.zeros(n)
    for f, d, a in zip(freqs, decays, amps):
        f2 = f * (1 + jitter * (rng.random() - 0.5))
        y += a * np.sin(2 * np.pi * f2 * t + rng.random() * 6.28) * np.exp(-t / d)
    return y
def place(dst, src, at):
    d = np.asarray(dst).view(np.ndarray); src = np.asarray(src).view(np.ndarray)
    i = int(round(at * FS)); j = min(len(d), i + len(src))
    if j > i >= 0: d[i:j] += src[:j - i]
def thump(f0=90, f1=45, dur=0.25, decay=0.08):
    n = n_(dur); t = tt(n)
    f = f1 + (f0 - f1) * np.exp(-t / 0.05)
    ph = 2 * np.pi * np.cumsum(f) / FS
    return np.sin(ph) * env_exp(n, decay, 0.001)
def burst(dur, lo, hi, decay, attack=0.001):
    n = n_(dur); return bp(noise(n), lo, hi) * env_exp(n, decay, attack)
def glottal(f0, n, vib=0.0, vibf=5.5, jit=0.01):
    t = tt(n)
    f = f0 * (1 + vib * np.sin(2 * np.pi * vibf * t)) * (1 + jit * lp(noise(n), 30) * 3)
    ph = np.cumsum(f) / FS
    saw = 2 * (ph % 1) - 1
    return lp(saw, 3500)
def formant(x, vowel):
    F = {'a': [(750, 90), (1200, 110), (2600, 160)], 'e': [(450, 70), (1900, 110), (2600, 160)],
         'u': [(320, 60), (850, 90), (2400, 150)], 'i': [(300, 60), (2300, 120), (3000, 160)], 'o': [(500, 70), (900, 100), (2500, 160)]}[vowel]
    y = np.zeros_like(x)
    for i, (f, bw) in enumerate(F):
        y += bp(x, max(60, f - bw), f + bw) * (1.0, 0.6, 0.3)[i]
    return y


# ------------------------------------------------------------------ effects
def sfx_rattle(dur=0.42):
    n = n_(dur + 0.1); y = np.zeros(n)
    k = 0; t = 0.0
    while t < dur:
        click = modal([3200, 4700, 6100, 8200], [0.02, 0.015, 0.012, 0.008], [1, 0.7, 0.5, 0.3], 0.06, 0.08)
        click += 0.6 * burst(0.03, 2000, 9000, 0.006)
        body = 0.7 * burst(0.05, 120, 400, 0.02)
        place(y, (click + body) * (0.8 + 0.4 * rng.random()), t)
        t += 1 / 18 + rng.normal(0, 0.003); k += 1
    return y
def sfx_spray(dur=1.0, soft=False, pulses=0):
    n = n_(dur + 0.08); t = tt(n)
    h = bp(noise(n), 2500, 11000, 2) + 0.35 * bp(noise(n), 700, 2500)
    a = np.clip(t / 0.03, 0, 1) * np.clip((dur + 0.06 - t) / 0.08, 0, 1)
    flutter = 1 + 0.12 * lp(noise(n), 18) * 4
    if pulses: a *= 0.55 + 0.45 * (np.sin(2 * np.pi * pulses * t) > -0.2)
    pssh = 1 + 0.6 * np.exp(-t / 0.05)
    y = h * a * flutter * pssh
    if soft: y = lp(y, 5000)
    return y
def sfx_lampBuzz(dur=0.3):
    n = n_(dur); t = tt(n)
    buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * 0.3 + 0.4 * bp(noise(n), 2000, 6000)
    gate = (np.sin(2 * np.pi * 23 * t) > 0).astype(float) * np.clip(1 - t / dur, 0, 1)
    return lp(buzz * gate, 5000) * 0.5 + 0.4 * burst(0.05, 1500, 8000, 0.01)
def sfx_pop():
    n = n_(0.12); t = tt(n)
    f = 900 * np.exp(-t / 0.03) + 250
    return np.sin(2 * np.pi * np.cumsum(f) / FS) * env_exp(n, 0.03) + 0.3 * burst(0.03, 800, 5000, 0.005)
def sfx_crack(big=True):
    dur = 0.35 if big else 0.18; n = n_(dur); y = np.zeros(n)
    for i in range(40 if big else 16):
        at = (rng.random() ** 2) * dur * 0.7
        place(y, burst(0.02, 1200, 12000, 0.003) * (0.4 + rng.random()), at)
    y += 0.8 * burst(dur, 600, 3000, 0.05)
    if big: y += 0.9 * thump(110, 50, 0.3, 0.08)
    return y
def sfx_rumble(dur=2.0):
    n = n_(dur); t = tt(n)
    r = lp(brown(n), 140, 4) * 3
    am = 0.7 + 0.3 * lp(noise(n), 4) * 8
    a = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / (dur * 0.6), 0, 1)
    return r * am * a
def sfx_impact():
    return thump(80, 32, 0.6, 0.18) * 1.2 + 0.6 * lp(burst(0.3, 40, 2500, 0.06), 1800)
def sfx_boom():
    return thump(60, 26, 1.6, 0.45) * 1.3 + 0.8 * lp(burst(1.5, 30, 1200, 0.35), 700) + 0.5 * burst(0.2, 300, 4000, 0.04)
def sfx_alarm():
    n = n_(0.22); t = tt(n)
    sq = np.sign(np.sin(2 * np.pi * 980 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 1310 * t)) * 0.3
    a = np.clip(t / 0.005, 0, 1) * np.clip((0.22 - t) / 0.04, 0, 1) * (t < 0.2)
    return lp(sq * a, 4000) * 0.6
def sfx_glass():
    dur = 0.8; n = n_(dur); y = np.zeros(n); place(y, 0.9 * hp(burst(0.25, 2000, 14000, 0.05), 1800), 0)
    for i in range(28):
        at = (rng.random() ** 1.5) * 0.6
        f = 2500 + rng.random() * 6500
        place(y, modal([f, f * 1.47, f * 2.13], [0.06 + rng.random() * 0.15, 0.05, 0.03], [1, 0.5, 0.3], 0.3) * (0.15 + rng.random() * 0.3), at)
    return y
def sfx_stepHeavy():
    return thump(95, 55, 0.18, 0.05) + 0.25 * burst(0.08, 300, 1800, 0.02)
def sfx_wallet():
    n = n_(0.22); t = tt(n)
    f = 1100 + 700 * np.sin(np.pi * t / 0.22)
    sq = np.sin(2 * np.pi * np.cumsum(f) / FS) * (1 + 0.5 * np.sin(2 * np.pi * 60 * t))
    return lp(sq, 4000) * env_exp(n, 0.1, 0.02) * 0.5 + 0.4 * burst(0.15, 300, 2500, 0.05)
def sfx_moth(dur=1.4):
    n = n_(dur); t = tt(n)
    flap = np.abs(np.sin(2 * np.pi * 6 * t)) ** 3
    return bp(noise(n), 200, 1600) * flap * np.clip(1 - t / dur, 0, 1) * 0.8
def sfx_whoosh(dur=0.35, down=False):
    n = n_(dur); t = tt(n); y = np.zeros(n); x = noise(n)
    seg = 32; L = n // seg + 1
    for k in range(seg):
        u = k / (seg - 1)
        fc = (2600 - 2000 * u) if down else (500 + 2200 * np.sin(np.pi * u))
        s, e = k * L, min(n, (k + 1) * L + 256)
        y[s:e] += bp(x[s:e], max(80, fc * 0.6), fc * 1.6) * np.hanning(e - s)
    return y * np.sin(np.pi * t / dur) ** 1.5
def sfx_paper(dur=0.3):
    n = n_(dur); t = tt(n)
    crk = (lp(noise(n), 60) * 6) ** 2
    return bp(noise(n), 1000, 7000) * np.clip(crk, 0, 2) * np.sin(np.pi * t / dur) * 0.8
def sfx_keys():
    y = np.zeros(n_(0.5))
    for i in range(7):
        f = 3000 + rng.random() * 5000
        place(y, modal([f, f * 1.6, f * 2.4], [0.08, 0.05, 0.03], [1, 0.5, 0.3], 0.25) * (0.3 + 0.4 * rng.random()), rng.random() * 0.3)
    return y
def sfx_pat():
    return 0.7 * lp(burst(0.08, 100, 2500, 0.02), 1800) + 0.5 * thump(160, 90, 0.1, 0.03)
def sfx_ting():
    return modal([3150, 4870, 7300, 9800], [0.5, 0.35, 0.2, 0.12], [1, 0.6, 0.35, 0.2], 0.9) * 0.6
def sfx_thump():
    return thump(120, 60, 0.25, 0.06) + 0.4 * burst(0.12, 200, 1500, 0.03)
def sfx_boing():
    n = n_(0.22); t = tt(n)
    f = 300 + 120 * np.sin(2 * np.pi * 14 * t) * np.exp(-t / 0.1)
    return np.sin(2 * np.pi * np.cumsum(f) / FS) * env_exp(n, 0.07) * 0.6
def sfx_stamp():
    return 1.2 * thump(110, 40, 0.4, 0.1) + 0.8 * burst(0.06, 400, 6000, 0.012) + 0.4 * lp(burst(0.25, 60, 900, 0.06), 600)
def sfx_squish():
    n = n_(0.25); t = tt(n)
    return lp(noise(n), 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)) * env_exp(n, 0.1, 0.01) * 0.8
def sfx_kick():
    return thump(100, 50, 0.25, 0.05) + 0.4 * burst(0.08, 500, 3000, 0.02) + 0.6 * sfx_whoosh(0.3)
def voice(vowel, f0, dur, vib=0.02, breath=0.3, pitch_fall=0.0):
    n = n_(dur); t = tt(n)
    g = glottal(f0 * (1 - pitch_fall * t / dur), n, vib)
    v = formant(g + breath * noise(n) * 0.5, vowel)
    return v
def sfx_cheer(dur=0.9, n_voices=12):
    y = np.zeros(n_(dur + 0.3))
    for i in range(n_voices):
        st = rng.random() * 0.15; d = dur * (0.6 + 0.4 * rng.random())
        v = voice('ae'[i % 2], 200 + rng.random() * 160, d, 0.04, 0.6, -0.15)
        v *= np.sin(np.pi * tt(len(v)) / d) ** 0.7
        place(y, v * (0.5 + 0.5 * rng.random()), st)
    y += 0.25 * bp(noise(len(y)), 800, 4000) * np.exp(-tt(len(y)) / 0.4)
    return y
def sfx_laugh(echo=False):
    y = np.zeros(n_(1.6))
    for vi in range(6):
        f0 = 140 + rng.random() * 180; rate = 4.5 + rng.random() * 1.8; st = rng.random() * 0.12
        nsyl = 3 + int(rng.random() * 3)
        for k in range(nsyl):
            at = st + k / rate
            h = 0.5 * burst(0.05, 900, 3500, 0.02, 0.005)
            a = voice('a', f0 * (1 - 0.06 * k), 0.11, 0.02, 0.25)
            a *= np.sin(np.pi * tt(len(a)) / 0.11) ** 0.8
            place(y, h * (0.6 + 0.4 * rng.random()), at)
            place(y, a * (1 - 0.12 * k), at + 0.035)
    if echo:
        d = n_(0.21); e = np.zeros(len(y) + d * 4); e[:len(y)] = y
        for k in range(1, 4): e[d * k:d * k + len(y)] += y * (0.45 ** k)
        y = lp(e, 2500) * 0.8
    return y
def sfx_squeak():
    n = n_(0.14); t = tt(n)
    f = 2300 + 500 * t / 0.14 + 80 * noise(n)
    return np.sin(2 * np.pi * np.cumsum(f) / FS) * np.sin(np.pi * t / 0.14) ** 2 * 0.35 * (1 + 0.5 * np.sin(2 * np.pi * 90 * t))
def sfx_cloth():
    n = n_(0.5); t = tt(n); return lp(bp(noise(n), 300, 3000), 2500) * np.sin(np.pi * t / 0.5) * 0.4
def sfx_drone(dur=3.3):
    n = n_(dur); t = tt(n)
    low = lp(brown(n), 90, 4) * 3
    air = bp(noise(n), 150, 600) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t + 1)) * 0.25
    a = np.clip(t / 0.8, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
    return (low + air) * a
def sfx_spotlight():
    return 0.7 * burst(0.05, 800, 6000, 0.01) + 0.6 * thump(140, 90, 0.12, 0.03) + 0.2 * sfx_spray(0.6, soft=True)
def sfx_paste():
    return 0.9 * burst(0.12, 150, 3000, 0.03) + 0.5 * thump(180, 100, 0.12, 0.03)
def sfx_slap():
    return 0.9 * burst(0.08, 300, 8000, 0.015) + 0.5 * thump(200, 110, 0.12, 0.03)
def sfx_ooh(dur=1.2):
    y = np.zeros(n_(dur + 0.2))
    for i in range(10):
        st = rng.random() * 0.1; d = dur * (0.7 + 0.3 * rng.random())
        v = voice('u', 160 + rng.random() * 140, d, 0.03, 0.3, 0.1)
        v *= np.sin(np.pi * tt(len(v)) / d)
        place(y, v * (0.5 + 0.5 * rng.random()), st)
    return y
def sfx_kaching():
    bell = modal([2640, 3960, 5280, 6900], [0.5, 0.35, 0.25, 0.15], [1, 0.5, 0.35, 0.2], 1.0)
    y = np.zeros(n_(1.0)); place(y, 0.8 * thump(160, 90, 0.12, 0.03) + 0.5 * burst(0.05, 1000, 6000, 0.01), 0)
    place(y, bell * 0.7, 0.07); place(y, sfx_coins() * 0.4, 0.1)
    return y
def sfx_coins():
    y = np.zeros(n_(0.7))
    for i in range(16):
        f = 3200 + rng.random() * 4500
        place(y, modal([f, f * 1.38, f * 2.05], [0.06, 0.04, 0.03], [1, 0.6, 0.3], 0.2) * (0.25 + 0.4 * rng.random()), (rng.random() ** 1.4) * 0.5)
    return y
def sfx_crumble(dur=1.0):
    y = np.zeros(n_(dur + 0.2))
    for i in range(30):
        place(y, lp(burst(0.12, 80, 3000, 0.03), 2500) * (0.2 + 0.6 * rng.random()), rng.random() * dur)
    return y + 0.5 * sfx_rumble(dur + 0.2)[:len(y)]
def sfx_thud(): return thump(90, 45, 0.3, 0.07) + 0.3 * burst(0.1, 100, 1500, 0.03)
def sfx_marker(dur=0.3):
    n = n_(dur); t = tt(n)
    return bp(noise(n), 1800, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * t)) * np.sin(np.pi * t / dur) * 0.6
def sfx_floorCrash():
    return 0.8 * lp(burst(0.4, 60, 3000, 0.09), 2200) + 0.8 * thump(85, 40, 0.35, 0.09)
def sfx_collapse(dur=2.2):
    y = sfx_rumble(dur + 0.5) * 1.4
    for i in range(14): place(y, sfx_floorCrash() * (0.3 + 0.4 * rng.random()), rng.random() * dur)
    return y
def sfx_siren(dur=1.9):
    n = n_(dur); t = tt(n)
    f = 950 + 350 * np.sin(2 * np.pi * 1.2 * t)
    s = np.sin(2 * np.pi * np.cumsum(f) / FS) + 0.3 * np.sin(2 * 2 * np.pi * np.cumsum(f) / FS)
    a = np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.5, 0, 1)
    return lp(s * a, 2500) * 0.35
def sfx_paperRain(dur=1.4):
    y = np.zeros(n_(dur + 0.3))
    for i in range(20): place(y, sfx_paper(0.2 + 0.2 * rng.random()) * (0.3 + 0.4 * rng.random()), rng.random() * dur)
    return y
def sfx_screams(dur=1.4):
    y = np.zeros(n_(dur + 0.5))
    for i in range(6):
        d = 0.4 + rng.random() * 0.5
        v = voice('ai'[i % 2], 380 + rng.random() * 250, d, 0.06, 0.5, 0.25) * np.sin(np.pi * tt(n_(d)) / d)
        place(y, v * 0.6, rng.random() * (dur - 0.3))
    return y
def sfx_groundCrack(): return sfx_crack(True) + sfx_rumble(0.9) * 0.8
def sfx_bagThud():
    return 1.1 * thump(75, 38, 0.4, 0.1) + 0.5 * lp(burst(0.2, 100, 2000, 0.05), 1500) + 0.25 * sfx_coins()
def sfx_ticks(dur=1.6, t0=28.62):
    y = np.zeros(n_(dur + 0.1))
    def e(u): return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2
    last = 0
    for k in range(1, 4000):
        tt_ = k / 1000 * dur / 4
        if tt_ > dur: break
        v = 700 * e(tt_ / dur)
        if int(v // 10) > last:
            last = int(v // 10)
            place(y, (modal([4200, 6100], [0.006, 0.004], [1, 0.5], 0.02) + 0.5 * burst(0.01, 2000, 8000, 0.002)) * 0.6, tt_)
    return y
def sfx_wind(dur=3.0):
    n = n_(dur); t = tt(n); x = noise(n); y = np.zeros(n)
    seg = 24; L = n // seg + 1
    for k in range(seg):
        fc = 400 + 300 * np.sin(k * 0.7) + 200 * rng.random()
        s, e = k * L, min(n, (k + 1) * L + 512)
        y[s:e] += bp(x[s:e], fc * 0.7, fc * 1.5) * np.hanning(e - s)
    a = np.clip(t / 0.5, 0, 1) * np.clip((dur - t) / 0.6, 0, 1) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))
    return y * a
def sfx_clank(): return modal([780, 1290, 2140, 3300], [0.25, 0.18, 0.12, 0.08], [1, 0.7, 0.4, 0.2], 0.6) * 0.8 + 0.4 * burst(0.05, 800, 6000, 0.01)
def sfx_lockSnap(): return 0.9 * burst(0.03, 1500, 10000, 0.006) + modal([2300, 3700, 5200], [0.12, 0.08, 0.05], [1, 0.5, 0.3], 0.3) * 0.7 + 0.4 * thump(200, 120, 0.08, 0.02)
def sfx_gasp():
    n = n_(0.35); t = tt(n)
    return formant(noise(n), 'a') * np.sin(np.pi * t / 0.35) ** 0.5 * 0.7
def sfx_cardWobble():
    y = np.zeros(n_(0.4))
    for i in range(6): place(y, burst(0.02, 1500, 7000, 0.004) * 0.3, rng.random() * 0.3)
    return y
def sfx_cardSlip(): return sfx_whoosh(0.16) * 0.6 + 0.5 * burst(0.12, 2000, 8000, 0.04)
def sfx_cardShuffle(dur=0.9):
    y = np.zeros(n_(dur + 0.1)); t = 0.0
    while t < dur:
        place(y, burst(0.025, 1500, 8000, 0.006) * (0.4 + 0.4 * rng.random()), t)
        t += 1 / 38 + rng.normal(0, 0.004)
    return y
def sfx_stencil(): return 1.1 * thump(130, 55, 0.3, 0.07) + 0.9 * burst(0.07, 300, 9000, 0.014) + 0.35 * sfx_spray(0.12)
def sfx_tr_splash(dur=0.5): return 0.9 * lp(burst(0.35, 100, 4000, 0.08), 3000) + 0.5 * sfx_spray(0.3) + 0.4 * thump(150, 70, 0.2, 0.05)
def sfx_tr_roller(dur=0.5):
    n = n_(dur); t = tt(n)
    return lp(noise(n), 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * t)) * np.sin(np.pi * t / dur) * 0.7
def sfx_tr_flip(dur=0.5):
    y = sfx_whoosh(dur) * 0.8; place(y, 0.7 * thump(140, 80, 0.12, 0.03) + 0.4 * burst(0.04, 600, 5000, 0.01), dur * 0.5); return y

# Sounds are layered by plain "+" even when their lengths differ: generator
# outputs are Sig arrays whose arithmetic zero-pads the shorter operand.
class Sig(np.ndarray):
    def __array_ufunc__(self, uf, method, *ins, **kw):
        ins = [np.asarray(x).view(np.ndarray) if isinstance(x, np.ndarray) else x for x in ins]
        if 'out' in kw: kw['out'] = tuple(np.asarray(o).view(np.ndarray) for o in kw['out'])
        if method == '__call__' and uf.nin == 2:
            arr = [x for x in ins if isinstance(x, np.ndarray) and x.ndim == 1]
            if len(arr) == 2 and len(arr[0]) != len(arr[1]):
                n = max(len(x) for x in arr)
                ins = [np.pad(x, (0, n - len(x))) if isinstance(x, np.ndarray) and x.ndim == 1 else x for x in ins]
                kw.pop('out', None)  # in-place op would change the length: return a new array
        r = getattr(uf, method)(*ins, **kw)
        return r.view(Sig) if isinstance(r, np.ndarray) and r.ndim == 1 else r
def A(x): return np.asarray(x).view(np.ndarray)
def _sig(fn):
    def w(*a, **k): return A(fn(*a, **k)).view(Sig)
    return w
for _name in [k for k in list(globals()) if k.startswith('sfx_') or k in ('burst', 'thump', 'modal', 'voice', 'filt', 'formant', 'glottal', 'noise', 'tt')]:
    globals()[_name] = _sig(globals()[_name])

FX = {
    'rattle': lambda c: sfx_rattle(c.get('dur', 0.42)), 'spray': lambda c: sfx_spray(c.get('dur', 1.0)),
    'sprayShort': lambda c: sfx_spray(c.get('dur', 0.4)) * 0.8, 'sprayFast': lambda c: sfx_spray(c.get('dur', 0.9), pulses=7),
    'sprayGentle': lambda c: sfx_spray(c.get('dur', 1.0), soft=True), 'lampBuzz': lambda c: sfx_lampBuzz(), 'pop': lambda c: sfx_pop(),
    'crack': lambda c: sfx_crack(True), 'crackSmall': lambda c: sfx_crack(False), 'rumble': lambda c: sfx_rumble(c.get('dur', 2)),
    'impact': lambda c: sfx_impact(), 'boom': lambda c: sfx_boom(), 'alarm': lambda c: sfx_alarm(), 'glass': lambda c: sfx_glass(),
    'stepHeavy': lambda c: sfx_stepHeavy(), 'wallet': lambda c: sfx_wallet(), 'moth': lambda c: sfx_moth(c.get('dur', 1.4)),
    'whoosh': lambda c: sfx_whoosh(), 'fallWhoosh': lambda c: sfx_whoosh(0.4, down=True), 'paper': lambda c: sfx_paper(),
    'paperLand': lambda c: sfx_paper(0.12), 'keys': lambda c: sfx_keys(), 'pat': lambda c: sfx_pat(), 'ting': lambda c: sfx_ting(),
    'thump': lambda c: sfx_thump(), 'boing': lambda c: sfx_boing(), 'stamp': lambda c: sfx_stamp(), 'squish': lambda c: sfx_squish(),
    'kick': lambda c: sfx_kick(), 'cheer': lambda c: sfx_cheer(c.get('dur', 0.9)), 'laugh': lambda c: sfx_laugh(c.get('echo', False)),
    'squeak': lambda c: sfx_squeak(), 'cloth': lambda c: sfx_cloth(), 'drone': lambda c: sfx_drone(c.get('dur', 3.3)),
    'spotlight': lambda c: sfx_spotlight(), 'paste': lambda c: sfx_paste(), 'slap': lambda c: sfx_slap(), 'ooh': lambda c: sfx_ooh(c.get('dur', 1.2)),
    'kaching': lambda c: sfx_kaching(), 'coins': lambda c: sfx_coins(), 'crumble': lambda c: sfx_crumble(c.get('dur', 1)), 'thud': lambda c: sfx_thud(),
    'marker': lambda c: sfx_marker(c.get('dur', 0.3)), 'floorCrash': lambda c: sfx_floorCrash(), 'collapse': lambda c: sfx_collapse(c.get('dur', 2.2)),
    'siren': lambda c: sfx_siren(c.get('dur', 1.9)), 'paperRain': lambda c: sfx_paperRain(c.get('dur', 1.4)), 'screams': lambda c: sfx_screams(c.get('dur', 1.4)),
    'groundCrack': lambda c: sfx_groundCrack(), 'bagThud': lambda c: sfx_bagThud(), 'ticks': lambda c: sfx_ticks(c.get('dur', 1.6)),
    'wind': lambda c: sfx_wind(c.get('dur', 3)), 'clank': lambda c: sfx_clank(), 'lockSnap': lambda c: sfx_lockSnap(), 'gasp': lambda c: sfx_gasp(),
    'cardWobble': lambda c: sfx_cardWobble(), 'cardSlip': lambda c: sfx_cardSlip(), 'cardShuffle': lambda c: sfx_cardShuffle(c.get('dur', 0.9)),
    'stencil': lambda c: sfx_stencil(), 'tr_splash': lambda c: sfx_tr_splash(), 'tr_roller': lambda c: sfx_tr_roller(), 'tr_flip': lambda c: sfx_tr_flip(),
}
# per-effect loudness trims (relative), then the cue's own gain
TRIM = {'spray': 0.5, 'sprayShort': 0.35, 'sprayFast': 0.5, 'sprayGentle': 0.35, 'rumble': 1.4, 'drone': 1.2, 'collapse': 1.0, 'cheer': 0.5,
        'laugh': 0.65, 'ooh': 0.5, 'screams': 0.35, 'siren': 0.6, 'alarm': 0.45, 'ticks': 0.6, 'moth': 0.5, 'wind': 0.7, 'glass': 0.6,
        'tr_splash': 0.5, 'tr_roller': 0.45, 'tr_flip': 0.45, 'slap': 0.55, 'paper': 0.5, 'paperLand': 0.4, 'stepHeavy': 0.7, 'ting': 0.6}
PAN = {'laugh': None, 'cheer': None, 'screams': None, 'paperRain': None}


def main():
    cues = json.load(open('build/cues.json'))
    N = n_(DUR)
    L = np.zeros(N); R = np.zeros(N)
    for c in cues:
        name = c['name']
        if name not in FX: print('missing fx', name); continue
        y = A(FX[name](c))
        nz = np.nonzero(np.abs(y) > 1e-5)[0]
        y = y[:nz[-1] + 1] if len(nz) else y[:1]
        y = fade(y, 0.002, 0.012)
        y = norm(y, 1.0) * TRIM.get(name, 1.0) * c.get('gain', 1.0) if np.abs(y).max() > 0 else y
        pan = (rng.random() - 0.5) * 0.5 if name in PAN else (rng.random() - 0.5) * 0.25
        place(L, y * np.sqrt(0.5 - pan / 2) * 1.41, c['t'])
        place(R, y * np.sqrt(0.5 + pan / 2) * 1.41, c['t'])
    # ---------------- ambience (shifts with mood)
    t = tt(N)
    city = lp(brown(N), 260, 2) * 0.09 + hp(lp(noise(N), 3000), 700) * 0.006
    for at in [2.5, 8.2, 16.5, 23.8, 34.6]:  # distant cars passing
        d = 3.0; place(city, bp(noise(n_(d)), 200, 1200) * np.sin(np.pi * tt(n_(d)) / d) ** 2 * 0.05, at)
    def curve(points):
        xs, ys = zip(*points); return np.interp(t, xs, ys)
    rain_amt = curve([(0, 0), (12.4, 0), (13.4, 0.6), (14, 0.45), (22, 0.45), (22.3, 0.3), (25.6, 0.5), (28, 0.35), (31.1, 0.3), (32.4, 0), (38, 0)])
    rainL = hp(noise(N), 1500) * 0.05 + lp(bp(noise(N), 300, 1200), 1500) * 0.03
    rainR = hp(noise(N), 1500) * 0.05 + lp(bp(noise(N), 300, 1200), 1500) * 0.03
    drops = np.zeros(N)
    for k in range(int(30 * 22)):
        at = 12.4 + rng.random() * 20
        place(drops, burst(0.015, 1500, 8000, 0.003) * rng.random() * 0.12, at)
    siren_far = np.zeros(N)
    for at in [9.0, 15.2, 19.5, 29.5]:
        s = sfx_siren(3.0); place(siren_far, lp(s, 1200) * 0.18, at)
    amb_level = curve([(0, 0.6), (0.3, 1), (12, 1), (13, 0.8), (33.8, 0.8), (36, 0.5), (38, 0.4)])
    L += (city + rainL * rain_amt + drops * rain_amt + siren_far * 0.9) * amb_level
    R += (city * 0.95 + rainR * rain_amt + np.roll(drops, 377) * rain_amt + siren_far * 0.7) * amb_level
    mix = np.stack([L, R], 1)
    # ---------------- master: gentle soft-knee limiter, then -6 dBFS peak
    pk = np.abs(mix).max()
    mix = mix / pk * 1.6
    thr = 0.7
    a = np.abs(mix)
    over = a > thr
    mix[over] = np.sign(mix[over]) * (thr + (1 - thr) * np.tanh((a[over] - thr) / (1 - thr)))
    mix = mix / np.abs(mix).max() * 10 ** (-6.4 / 20)  # AAC adds ~0.3 dB of overshoot; keeps the encoded peak under -6 dBFS
    mix[:n_(0.004)] *= np.linspace(0, 1, n_(0.004))[:, None]
    mix[-n_(0.05):] *= np.linspace(1, 0, n_(0.05))[:, None]
    os.makedirs('audio', exist_ok=True)
    from scipy.io import wavfile
    wavfile.write('audio/sfx.wav', FS, (mix * 32767).astype(np.int16))
    print('wrote audio/sfx.wav', mix.shape, 'peak dBFS', 20 * np.log10(np.abs(mix).max()))


if __name__ == '__main__':
    main()
