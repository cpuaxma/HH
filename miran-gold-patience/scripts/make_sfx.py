#!/usr/bin/env python3
"""Builds the film's whole sound track: layered foley and ambience, no music,
no melodic material. Writes public/audio/sfx_track.wav (48 kHz, 16-bit stereo,
exactly the film's length).

Every sound is synthesised here from filtered noise and inharmonic partials,
so it is original and licence-free. Deterministic: the noise is seeded.
Cue times come from src/timeline.json, so the sound follows any retime.

Mix intent: quiet and clean. Ambience beds sit around -40 dBFS, foley peaks
around -12 dBFS, sub-bass hits are short. The master is normalised to
-20 LUFS (approx, RMS-gated) with a -3 dBFS peak ceiling.

Usage: python3 scripts/make_sfx.py
"""
import json
import os
import wave

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TL = json.load(open(os.path.join(ROOT, 'src', 'timeline.json')))
SR = 48000
DUR = TL['duration']
N = int(round(DUR * SR))
rng = np.random.default_rng(1971)

mix = np.zeros((2, N))
verb_send = np.zeros((2, N))


# ── building blocks ──────────────────────────────────────────────────────────

def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def noise(sec):
    return rng.standard_normal(int(SR * sec))


def spectral(sig, gain_fn):
    n = len(sig)
    spec = np.fft.rfft(sig)
    fr = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(spec * gain_fn(fr), n)


def bandpass(sig, lo, hi, soft=1.5):
    def g(fr):
        a = 1 / (1 + (np.maximum(lo, 1) / np.maximum(fr, 1)) ** (2 * soft))
        b = 1 / (1 + (fr / hi) ** (2 * soft))
        return a * b
    return spectral(sig, g)


def lowpass(sig, fc, soft=1.5):
    return spectral(sig, lambda fr: 1 / (1 + (fr / fc) ** (2 * soft)))


def highpass(sig, fc, soft=1.5):
    return spectral(sig, lambda fr: 1 / (1 + (fc / np.maximum(fr, 1)) ** (2 * soft)))


def resonate(sig, freqs, q=30.0, gains=None):
    """Sum of resonant peaks: gives noise bursts a body (metal, wood, ceramic)."""
    gains = gains or [1.0] * len(freqs)
    def g(fr):
        out = np.zeros_like(fr)
        for f0, gg in zip(freqs, gains):
            bw = f0 / q
            out += gg / (1 + ((fr - f0) / bw) ** 2)
        return out
    return spectral(sig, g)


def env_ad(n, attack, decay):
    t = np.arange(n) / SR
    a = np.sin(np.clip(t / max(attack, 1e-4), 0, 1) * np.pi / 2) ** 2
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def hump(n, peak=0.5, power=2.0):
    x = np.linspace(0, 1, n)
    w = np.where(x < peak, x / peak * 0.5, 0.5 + (x - peak) / (1 - peak) * 0.5)
    return np.sin(np.pi * w) ** power


def fade(sig, fin=0.01, fout=0.05):
    n = len(sig)
    a, b = int(fin * SR), int(fout * SR)
    e = np.ones(n)
    if a:
        e[:a] = np.linspace(0, 1, a) ** 2
    if b:
        e[-b:] = np.linspace(1, 0, b) ** 2
    return sig * e


def norm(sig, peak=1.0):
    m = np.max(np.abs(sig)) or 1
    return sig / m * peak


def db(x):
    return 10 ** (x / 20)


def place(sig, at, gain_db=0.0, pan=0.0, verb=0.15, width=0.0):
    """Add a mono sound at time `at` (s). pan -1..1 (equal power). width adds a short
    decorrelating delay on one side for size."""
    i = int(round(at * SR))
    if i >= N:
        return
    s = sig[: max(0, N - i)] * db(gain_db)
    L = np.cos((pan + 1) * np.pi / 4)
    R = np.sin((pan + 1) * np.pi / 4)
    mix[0, i:i + len(s)] += s * L
    d = int(width * SR)
    j = min(N, i + d + len(s))
    mix[1, i + d:j] += (s * R)[: j - i - d]
    verb_send[0, i:i + len(s)] += s * L * verb
    verb_send[1, i:i + len(s)] += s * R * verb


def place_stereo(L, R, at, gain_db=0.0, verb=0.1):
    i = int(round(at * SR))
    n = min(len(L), N - i)
    g = db(gain_db)
    mix[0, i:i + n] += L[:n] * g
    mix[1, i:i + n] += R[:n] * g
    verb_send[0, i:i + n] += L[:n] * g * verb
    verb_send[1, i:i + n] += R[:n] * g * verb


def stereo_bed(fn, sec):
    """Two decorrelated renders of a bed, for width."""
    return fn(sec), fn(sec)


# ── sounds ───────────────────────────────────────────────────────────────────

COIN_MODES = [3120, 5480, 7950, 10400]  # inharmonic disc modes of a heavy gold coin


def coin_ring(sec, decay=0.5, base=1.0):
    t = t_axis(sec)
    out = np.zeros_like(t)
    for k, f0 in enumerate(COIN_MODES):
        f = f0 * base * (1 + rng.uniform(-0.004, 0.004))
        out += np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / (decay / (1 + 0.6 * k))) / (1 + k)
    return out


def coin_spin(sec=2.6):
    """Euler's-disk spin: the rim rolls faster and faster as the coin settles, so the
    rattle rate climbs from ~7 Hz to ~70 Hz, then it chatters flat."""
    t = t_axis(sec)
    rate = 7 * (70 / 7) ** ((t / sec) ** 2.2)
    phase = 2 * np.cumsum(rate) / SR
    contact = (0.5 + 0.5 * np.cos(2 * np.pi * phase)) ** 6
    ring = coin_ring(sec, decay=sec * 2)
    rub = bandpass(noise(sec), 1500, 9000) * 0.25
    body = (ring * 0.6 + rub) * (0.25 + contact)
    swell = np.clip(t / 0.15, 0, 1) * (0.55 + 0.45 * (t / sec))
    return fade(body * swell, 0.02, 0.03)


def thud(sec=0.9, f0=78, f1=46, click=0.5, lp=1800):
    t = t_axis(sec)
    f = f1 + (f0 - f1) * np.exp(-t / 0.05)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)
    tr = lowpass(noise(sec), lp) * np.exp(-t / 0.012) * click
    return fade(body + tr, 0.001, 0.1)


def sub_impact(sec=1.8):
    t = t_axis(sec)
    f = 32 + 38 * np.exp(-t / 0.12)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55)
    air = lowpass(noise(sec), 220) * np.exp(-t / 0.25) * 0.5
    return fade(body + air, 0.004, 0.3)


def whoosh(sec=0.9, lo=180, hi=2600, peak=0.6, rise=False):
    """Air past the lens: band-passed noise whose centre sweeps with the motion."""
    n = int(sec * SR)
    src = noise(sec)
    chunks = 24
    out = np.zeros(n)
    win = np.hanning(2 * (n // chunks))
    for c in range(chunks):
        x = c / (chunks - 1)
        cen = lo * (hi / lo) ** (x if rise else (1 - abs(x - peak) / max(peak, 1 - peak)))
        a, b = c * (n // chunks), min(n, c * (n // chunks) + len(win))
        seg = src[a:b] * win[: b - a]
        out[a:b] += bandpass(seg, cen * 0.6, cen * 1.6)
    return fade(out * hump(n, peak, 1.6), 0.01, 0.08)


def shutter(sec=0.16):
    """Mechanical camera shutter: two curtain clicks 45 ms apart, with body."""
    out = np.zeros(int(sec * SR))
    for k, at in enumerate([0.0, 0.045]):
        i = int(at * SR)
        n = int(0.03 * SR)
        c = highpass(noise(0.03), 1800) * env_ad(n, 0.0005, 0.004 + 0.003 * k)
        c = c + resonate(noise(0.03), [2300, 4100], q=18) * env_ad(n, 0.0005, 0.008) * 0.6
        out[i:i + n] += c * (1.0 if k == 0 else 0.8)
    return out


def paper_flick():
    n = int(0.06 * SR)
    s = highpass(noise(0.06), 1400) * env_ad(n, 0.002, 0.012)
    crackle = (rng.random(n) < 0.02) * rng.standard_normal(n) * env_ad(n, 0.001, 0.02)
    return s + highpass(crackle, 3000) * 2


def metal_slide(sec=0.8):
    """A small bar slid across a wooden desk: gritty friction with a metal edge."""
    t = t_axis(sec)
    grit = bandpass(noise(sec), 800, 6000) * (0.6 + 0.4 * np.abs(lowpass(noise(sec), 40)) * 3)
    edge = resonate(noise(sec), [2650, 4420, 6930], q=60) * 0.5
    wood = bandpass(noise(sec), 120, 500) * 0.6
    e = hump(len(t), 0.35, 1.2)
    return fade((grit + edge + wood) * e, 0.03, 0.06)


def crowd(sec, voices=40, excite=1.0):
    """A trading floor: many unintelligible voices (band-limited noise with syllabic
    amplitude movement and formant colour), plus scattered shouts. No speech."""
    n = int(sec * SR)
    out = np.zeros(n)
    t = np.arange(n) / SR
    for v in range(voices):
        rate = rng.uniform(3, 6)
        syl = (0.5 + 0.5 * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6.28)
                                  + 2 * np.sin(2 * np.pi * rate * 0.37 * t))) ** 2
        phr = np.clip(lowpass(rng.standard_normal(n), 0.6) * 40 + 0.4, 0, 1)
        f1 = rng.uniform(350, 800)
        src = resonate(rng.standard_normal(n), [f1, f1 * rng.uniform(2.2, 3.2), 2700], q=4, gains=[1, 0.6, 0.25])
        out += src * syl * phr * rng.uniform(0.4, 1.0)
    out = bandpass(out, 160, 4200)
    out = norm(out, 0.5)
    k = int(sec * 2.2 * excite)
    for _ in range(k):  # shouts
        at = rng.uniform(0, sec - 0.5)
        ln = rng.uniform(0.25, 0.5)
        m = int(ln * SR)
        f1 = rng.uniform(500, 900)
        s = resonate(rng.standard_normal(m), [f1, f1 * 2.4, 3000], q=6, gains=[1, 0.7, 0.4])
        s = norm(bandpass(s, 300, 4500), 0.35 * excite) * hump(m, 0.25, 1.5)
        i = int(at * SR)
        out[i:i + m] += s
    return fade(out, 0.3, 0.4)


def cash_register(bell=True):
    """Mechanical register: key clatter, drawer release, a struck (inharmonic) bell."""
    sec = 1.4
    n = int(sec * SR)
    out = np.zeros(n)
    for at in [0.0, 0.035, 0.07, 0.11]:  # key / lever clatter
        m = int(0.04 * SR)
        c = resonate(noise(0.04), [1200, 2900, 4700], q=14) * env_ad(m, 0.0005, 0.006)
        i = int(at * SR)
        out[i:i + m] += c * 0.8
    if bell:
        t = t_axis(sec - 0.15)
        b = np.zeros_like(t)
        for k, (r, g) in enumerate([(1.0, 1.0), (2.76, 0.5), (5.40, 0.3), (8.93, 0.15)]):
            b += np.sin(2 * np.pi * 2350 * r * t) * g * np.exp(-t / (0.55 / (1 + k)))
        i = int(0.15 * SR)
        out[i:i + len(b)] += b * 0.35
    m = int(0.5 * SR)  # drawer slide + stop
    d = bandpass(noise(0.5), 300, 2500) * hump(m, 0.6, 1.0) * 0.4
    d[-int(0.06 * SR):] += resonate(noise(0.06), [210, 640], q=10) * env_ad(int(0.06 * SR), 0.001, 0.02) * 2
    i = int(0.2 * SR)
    out[i:i + m] += d
    return fade(out, 0.001, 0.1)


def clock_tick(tock=False):
    m = int(0.09 * SR)
    f = [2100, 3900] if not tock else [1650, 3300]
    s = resonate(noise(0.09), f + [780], q=22, gains=[1, 0.5, 0.4]) * env_ad(m, 0.0004, 0.009)
    return s


def rain_on_glass(sec):
    """Drops on a window: dense tiny impacts with glassy colour, slow rivulets, a soft wash."""
    n = int(sec * SR)
    out = np.zeros(n)
    cnt = int(sec * 260)
    pos = rng.integers(0, n - 2000, cnt)
    amp = rng.pareto(2.5, cnt) * 0.08 + 0.02
    for p, a in zip(pos, amp):
        m = 600
        d = rng.standard_normal(m) * np.exp(-np.arange(m) / rng.uniform(40, 160))
        out[p:p + m] += d * a
    out = bandpass(out, 900, 9000)
    out = resonate(out, [3100, 5200, 7600], q=3, gains=[1, 0.8, 0.5]) * 0.6 + out * 0.6
    wash = lowpass(highpass(noise(sec), 300), 3500) * 0.12
    return fade(norm(out, 0.6) + wash, 0.6, 0.6)


def drone(sec):
    """A low, unpitched pressure: band-limited rumble breathing slowly."""
    t = t_axis(sec)
    r = bandpass(noise(sec), 35, 140, soft=2)
    breathe = 0.7 + 0.3 * np.sin(2 * np.pi * 0.15 * t)
    return fade(norm(r, 1.0) * breathe, 1.0, 1.2)


def crt_buzz(sec):
    """Electrical buzz of an old monitor, kept down in the mix: 50 Hz harmonics in noise."""
    t = t_axis(sec)
    h = sum(np.sin(2 * np.pi * 50 * k * t) / k for k in range(2, 9))
    h = bandpass(h, 90, 1200) * (0.8 + 0.2 * (rng.random(len(t)) < 0.002).cumsum() % 2)
    return fade(norm(h, 0.5) + bandpass(noise(sec), 2000, 8000) * 0.03, 0.2, 0.3)


def vault_door():
    """Bolts withdraw (three heavy clunks), the door swings on its hinge with a
    grinding rumble, then settles open."""
    sec = 3.2
    n = int(sec * SR)
    out = np.zeros(n)
    for k, at in enumerate([0.0, 0.32, 0.6]):
        m = int(0.6 * SR)
        c = resonate(noise(0.6), [180, 410, 770, 1330], q=25, gains=[1, 0.8, 0.5, 0.3])
        c = c * env_ad(m, 0.001, 0.09) + lowpass(noise(0.6), 900) * env_ad(m, 0.0005, 0.015) * 0.6
        i = int(at * SR)
        out[i:i + m] += norm(c, 1.0 - 0.1 * k)
    m = int(2.2 * SR)  # swing
    tt = np.arange(m) / SR
    grind_rate = 22 + 10 * np.sin(2 * np.pi * 0.6 * tt)
    pulses = (np.sin(2 * np.pi * np.cumsum(grind_rate) / SR) > 0.93).astype(float)
    grind = resonate(pulses * rng.standard_normal(m), [140, 330, 610], q=12) * 0.5
    rumble = bandpass(noise(2.2), 40, 260) * 0.9
    sw = (norm(grind, 0.5) + norm(rumble, 0.7)) * hump(m, 0.4, 1.2)
    i = int(0.85 * SR)
    out[i:i + m] += sw
    return fade(out, 0.001, 0.3)


def phone_buzz():
    """A phone vibrating on a desk: motor buzz plus the case rattling on wood."""
    sec = 0.95
    t = t_axis(sec)
    gate = ((t < 0.38) | ((t > 0.55) & (t < 0.93))).astype(float)
    gate = lowpass(gate, 60)
    motor = np.sign(np.sin(2 * np.pi * 168 * t)) * 0.3
    rattle = resonate(noise(sec), [420, 980, 2100], q=10) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 168 * t)))
    return fade(bandpass(motor + rattle * 0.4, 120, 4000) * gate, 0.005, 0.03)


def cup_on_saucer():
    sec = 0.8
    t = t_axis(sec)
    ring = sum(np.sin(2 * np.pi * f * t) * g * np.exp(-t / d) for f, g, d in
               [(3240, 1, 0.14), (5710, 0.6, 0.09), (8120, 0.3, 0.06), (11200, 0.15, 0.04)])
    knock = resonate(noise(sec), [380, 900], q=8) * env_ad(len(t), 0.0005, 0.02)
    return fade(ring * 0.4 + knock * 0.8, 0.0005, 0.1)


def room_tone(sec, lp=900, hp=40):
    return lowpass(highpass(noise(sec), hp), lp)


def odometer(sec, rate):
    """Faint mechanical clicks while the counter rolls; rate follows its speed."""
    n = int(sec * SR)
    out = np.zeros(n)
    t = 0.0
    while t < sec - 0.02:
        x = t / sec
        r = rate * (0.3 + 0.7 * np.sin(np.pi * x))
        m = int(0.012 * SR)
        i = int(t * SR)
        out[i:i + m] += resonate(noise(0.012), [3600, 6200], q=12) * env_ad(m, 0.0003, 0.002)
        t += 1 / max(r, 4)
    return out


# ── cue sheet ────────────────────────────────────────────────────────────────

shots = {s['id']: s for s in TL['shots']}

# Continuous room tone under everything, very low.
L, R = stereo_bed(lambda s: room_tone(s), DUR)
place_stereo(norm(L, 1), norm(R, 1), 0, gain_db=-50, verb=0)

# 1. Hook: coin spins, falls flat, rack focus.
place(coin_spin(2.6), 0.05, gain_db=-14, pan=0.05, verb=0.2)
place(thud(0.7, f0=95, f1=58, click=0.8, lp=3000), 2.62, gain_db=-12, verb=0.2)
place(coin_ring(0.6, decay=0.12) * 0.5, 2.62, gain_db=-24, verb=0.25)
place(whoosh(0.9, 200, 1400, 0.5) * 0.6, 2.85, gain_db=-30, pan=-0.2)

# Transitions: low whoosh into each cut, sub impact on the big ones.
for s in TL['shots'][1:]:
    place(whoosh(0.7, 140, 1800, 0.75), s['start'] - 0.55, gain_db=-24, pan=rng.uniform(-0.3, 0.3), verb=0.25)
for at in [4.0, 12.0, 24.0]:
    place(sub_impact(), at, gain_db=-17, verb=0)

# Slate: a camera shutter on each era change.
for k in TL['slate']['keys']:
    place(shutter(), k['at'] - 0.02, gain_db=-24, pan=0.55, verb=0.08)

# Counter: faint odometer clicks while it rolls.
for k in TL['counter']['keys']:
    if k['dur'] > 0:
        place(odometer(k['dur'], 28), k['at'], gain_db=-36, pan=0.0, verb=0.05)

# 2. 1971: bills counted onto the desk, a small bar slides in.
for i, at in enumerate(np.arange(4.35, 6.4, 0.22) + rng.uniform(-0.03, 0.03, 10)):
    place(paper_flick(), at, gain_db=-22 - (i % 3), pan=-0.15 + 0.05 * (i % 2), verb=0.12)
place(metal_slide(0.8), 6.55, gain_db=-20, pan=0.25, verb=0.15)
place(thud(0.35, f0=150, f1=90, click=0.7, lp=4000), 7.33, gain_db=-22, pan=0.2, verb=0.15)
place(resonate(noise(0.3), [2650, 4420], q=80) * env_ad(int(0.3 * SR), 0.001, 0.08), 7.33, gain_db=-30, pan=0.2)

# 3. 1980: floor roar, the Trader cashes out.
L, R = crowd(4.3, 40, 1.2), crowd(4.3, 40, 1.2)
place_stereo(L, R, 7.85, gain_db=-19, verb=0.2)
place(cash_register(), 9.05, gain_db=-17, pan=-0.3, verb=0.18)

# 4. 2000: rain on the glass, the clock, a low drone, the CRT.
L, R = rain_on_glass(6.2), rain_on_glass(6.2)
place_stereo(L, R, 11.9, gain_db=-24, verb=0.1)
place(drone(6.2), 11.9, gain_db=-24, verb=0)
place(crt_buzz(5.6), 12.3, gain_db=-40, pan=0.4, verb=0.05)
for i, at in enumerate(np.arange(12.3, 17.9, 0.5)):
    place(clock_tick(tock=bool(i % 2)), at, gain_db=-26, pan=-0.35, verb=0.25)

# 5. 2010-2020: light returns, the vault opens, screens flip green.
place(whoosh(1.3, 120, 3200, rise=True), 16.75, gain_db=-20, verb=0.3)
place(sub_impact(2.2), 18.0, gain_db=-18, verb=0)
L, R = crowd(6.0, 30, 0.6), crowd(6.0, 30, 0.6)
place_stereo(L, R, 18.0, gain_db=-30, verb=0.2)
place(vault_door(), 18.55, gain_db=-14, pan=0.1, verb=0.3)
place(cash_register(), 21.25, gain_db=-19, pan=0.3, verb=0.18)

# 6. 2025: night office, phones buzzing, stacked registers.
L, R = stereo_bed(lambda s: room_tone(s, lp=500), 5.0)
place_stereo(norm(L, 1), norm(R, 1), 24.0, gain_db=-42, verb=0)
for at, pan in [(24.55, -0.4), (25.25, 0.45), (25.85, -0.1), (26.7, 0.3), (27.4, -0.5)]:
    place(phone_buzz(), at, gain_db=-24, pan=pan, verb=0.1)
for i, (at, pan) in enumerate([(24.95, -0.2), (25.45, 0.35), (26.05, -0.45), (26.55, 0.15), (27.0, 0.5)]):
    place(cash_register(bell=True), at, gain_db=-22 - i * 0.8, pan=pan, verb=0.2)

# 7. Today: calm morning, the cup.
L, R = stereo_bed(lambda s: room_tone(s, lp=1400, hp=80), 6.0)
place_stereo(norm(L, 1), norm(R, 1), 29.0, gain_db=-40, verb=0)
place(cup_on_saucer(), 31.7, gain_db=-20, pan=0.15, verb=0.2)
place(cup_on_saucer() * 0.4, 33.9, gain_db=-28, pan=0.15, verb=0.2)

# 8. The gold bar in darkness: rising pressure, the final thud, a last coin ring.
place(drone(2.3) * np.linspace(0.2, 1, int(2.3 * SR)), 34.7, gain_db=-24, verb=0)
place(thud(1.4, f0=70, f1=38, click=0.9, lp=1200), 36.9, gain_db=-9, verb=0.25)
place(sub_impact(2.4), 36.9, gain_db=-14, verb=0)
place(coin_ring(1.6, decay=0.9) * 0.5, 37.15, gain_db=-30, pan=0.0, verb=0.45)


# ── space, master, write ─────────────────────────────────────────────────────

def reverb_ir(sec=1.6, seed=0):
    r = np.random.default_rng(seed)
    t = np.arange(int(sec * SR)) / SR
    ir = r.standard_normal(len(t)) * np.exp(-t / 0.38)
    ir = lowpass(ir, 5000)
    ir[: int(0.012 * SR)] = 0  # pre-delay
    return ir / np.sqrt(np.sum(ir ** 2))


def fftconv(x, h):
    n = len(x) + len(h)
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[: len(x)]


wet = np.stack([fftconv(verb_send[0], reverb_ir(seed=1)), fftconv(verb_send[1], reverb_ir(seed=2))])
out = mix + wet * 0.6
out = highpass(out[0], 25), highpass(out[1], 25)
out = np.stack(out)

# Loudness: gated RMS (blocks above -50 dB) to about -20 LUFS, peaks kept under -3 dBFS.
blk = int(0.4 * SR)
mono = out.mean(0)
rms = np.array([np.sqrt(np.mean(mono[i:i + blk] ** 2)) for i in range(0, N - blk, blk // 2)])
gate = rms[rms > np.max(rms) * db(-50)]
cur = 20 * np.log10(np.sqrt(np.mean(gate ** 2)))
out *= db(-22.6 - cur)  # gated RMS -22.6 dBFS measures about -20 LUFS on this material
peak = np.max(np.abs(out))
if peak > db(-3):
    # soft-knee limit only the rare peaks above -3 dBFS
    thr = db(-6)
    a = np.abs(out)
    over = a > thr
    out[over] = np.sign(out[over]) * (thr + (db(-3) - thr) * np.tanh((a[over] - thr) / (db(-3) - thr)))
out[:, :int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
out[:, -int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)) ** 2

path = os.path.join(ROOT, 'public', 'audio', 'sfx_track.wav')
os.makedirs(os.path.dirname(path), exist_ok=True)
pcm = (np.clip(out.T, -1, 1) * 32767).astype('<i2')
with wave.open(path, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f'Wrote {path}: {N / SR:.3f} s, peak {20 * np.log10(np.max(np.abs(out))):.1f} dBFS')
