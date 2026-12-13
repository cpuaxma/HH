#!/usr/bin/env python3
"""Synthesises the whole sound-effects track from audio/cues.json (written by tools/dump-cues.js
from the shared timeline), so every sound sits on the frame of the motion it belongs to.

No music, no melodic pads: everything here is mechanical, electrical, airy or impact sound.
Single struck/sustained tones (a chime strike, the glint "ting", the low brass groan) are one
pitch each, never a sequence of notes.

Output: audio/sfx.wav (48 kHz, 16-bit stereo), peak normalised to -6 dBFS.
Needs only numpy.
"""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(1234)


# ---------------------------------------------------------------------------------------
# building blocks
# ---------------------------------------------------------------------------------------
def tt(dur):
    return np.arange(int(dur * SR)) / SR


def noise(n, seed=None):
    r = np.random.default_rng(seed) if seed is not None else rng
    return r.standard_normal(n)


def fft_filter(x, lo=None, hi=None, order=4):
    """Butterworth-like magnitude band filter (zero phase) via FFT."""
    n = len(x)
    if n == 0:
        return x
    N = 1 << int(np.ceil(np.log2(n + 1)))
    X = np.fft.rfft(x, N)
    f = np.fft.rfftfreq(N, 1 / SR)
    g = np.ones_like(f)
    if lo:
        with np.errstate(divide='ignore'):
            g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    if hi:
        g *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(X * g, N)[:n]


def stft_filter(x, gain_fn, win=2048, hop=512):
    """Time-varying spectral filter: gain_fn(t_seconds, freqs) -> gains."""
    n = len(x)
    w = np.sqrt(np.hanning(win + 1)[:-1])
    pad = np.concatenate([np.zeros(win), x, np.zeros(win)])
    out = np.zeros_like(pad)
    norm = np.zeros_like(pad)
    f = np.fft.rfftfreq(win, 1 / SR)
    for start in range(0, len(pad) - win, hop):
        seg = pad[start:start + win] * w
        tc = max(0.0, (start + win / 2 - win) / SR)
        X = np.fft.rfft(seg) * gain_fn(tc, f)
        out[start:start + win] += np.fft.irfft(X, win) * w
        norm[start:start + win] += w * w
    out = out / np.maximum(norm, 1e-6)
    return out[win:win + n]


def band_gain(f, lo, hi, order=3):
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return g / np.sqrt(1 + (f / hi) ** (2 * order))


def adsr(n, a=0.005, d=0.0, s=1.0, r=0.01, sustain_level=1.0):
    """Attack / hold / release envelope over n samples (always starts and ends at 0)."""
    e = np.ones(n) * sustain_level
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    na = min(na, n // 2)
    nr = min(nr, n - na)
    e[:na] = np.linspace(0, sustain_level, na) ** 1.5
    if nr > 0:
        e[n - nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e


def expdec(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def fades(x, a=0.003, r=0.006):
    n = len(x)
    na, nr = min(n // 2, int(a * SR)), min(n // 2, int(r * SR))
    if na:
        x[:na] *= np.linspace(0, 1, na)
    if nr:
        x[n - nr:] *= np.linspace(1, 0, nr)
    return x


def modal(dur, freqs, decays, amps, jitter=0.0, seed=None):
    """Struck-metal modal synthesis: decaying inharmonic partials."""
    t = tt(dur)
    r = np.random.default_rng(seed)
    y = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        f2 = f * (1 + jitter * (r.random() - 0.5))
        y += a * np.sin(2 * np.pi * f2 * t + r.random() * 6.28) * np.exp(-t / d)
    return y


def click(dur=0.012, lo=2000, hi=9000, seed=None):
    n = int(dur * SR)
    return fft_filter(noise(n, seed), lo, hi) * expdec(n, dur / 4)


def thump(dur=0.2, f0=70, f1=40, tau=0.07):
    t = tt(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.05)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / tau)


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) if len(x) else 0
    return x * (peak / m) if m > 0 else x


def mix(*xs):
    """Sum arrays of different lengths (zero-padded to the longest)."""
    n = max(len(x) for x in xs)
    out = np.zeros(n)
    for x in xs:
        out[:len(x)] += x
    return out


def place_clicks(times, fn, dur):
    out = np.zeros(int(dur * SR) + 1)
    for i, tm in enumerate(times):
        c = fn(i)
        s = int(tm * SR)
        if s >= len(out):
            continue
        e = min(len(out), s + len(c))
        out[s:e] += c[:e - s]
    return out


def ease_power(p, k, kind):
    """Polynomial ease with exponent k. NB: GSAP's powerN eases use exponent N + 1
    (power2 = cubic, power3 = quartic), so callers pass N + 1 to match the visuals."""
    p = np.clip(p, 0, 1)
    if kind == 'in':
        return p ** k
    if kind == 'out':
        return 1 - (1 - p) ** k
    return np.where(p < 0.5, 0.5 * (2 * p) ** k, 1 - 0.5 * (2 - 2 * p) ** k)


def crossings(pos_fn, dur, step):
    """Times at which a monotonic position crosses multiples of step."""
    t = np.linspace(0, dur, int(dur * 2000) + 1)
    p = pos_fn(t) / step
    k = np.floor(p)
    idx = np.nonzero(np.diff(k) > 0)[0]
    return t[idx + 1]


# ---------------------------------------------------------------------------------------
# sound designs (each returns mono or (L, R) arrays, unscaled; gain applied by the mixer)
# ---------------------------------------------------------------------------------------
def s_hum(c):
    d = c['dur']
    t = tt(d)
    wob = 1 + 0.04 * np.sin(2 * np.pi * 0.7 * t)
    y = sum(a * np.sin(2 * np.pi * 55 * h * t * wob) for h, a in [(1, 1), (2, 0.55), (3, 0.3), (4, 0.18), (6, 0.08)])
    y += 0.5 * fft_filter(noise(len(t), 3), 30, 180)
    y *= adsr(len(t), a=0.25, r=0.008)  # abrupt stop at the jam (8ms anti-click)
    return y


def s_gearwhir(c):
    d, rate = c['dur'], c.get('rate', 9)
    times = np.arange(0.02, d, 1 / rate)
    ticks = place_clicks(times, lambda i: mix(0.6 * click(0.01, 1500, 6000, seed=i), 0.4 * modal(0.05, [420, 1130], [0.015, 0.01], [1, 0.5], 0.1, seed=i)), d)
    t = tt(d)
    whir = fft_filter(noise(len(t), 5), 250, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * rate * t))
    y = ticks[:len(t)] + 0.35 * whir
    y *= adsr(len(t), a=0.2, r=0.008)
    return y


def s_hiss(c):
    d = c['dur']
    n = int(d * SR)
    l, r = noise(n, 11), noise(n, 12)
    lo = 1800 if c.get('big') else 2500
    l, r = fft_filter(l, lo, 11000), fft_filter(r, lo, 11000)
    turb = 0.75 + 0.25 * fft_filter(noise(n, 13), None, 18) * 6
    env = adsr(n, a=0.02, r=d * 0.6)
    if c.get('big'):
        body = fft_filter(noise(n, 14), 300, 1600) * 0.6
        l += body
        r += body
    return l * env * turb, r * env * turb


def s_clunk(c):
    sz = c.get('size', 1.0)
    d = 0.6
    base = np.array([140, 336, 611, 987, 1481, 2213]) / sz
    y = modal(d, base, [0.09, 0.07, 0.05, 0.04, 0.03, 0.02], [1, 0.8, 0.6, 0.45, 0.3, 0.2], 0.05, seed=int(sz * 10))
    tr = fft_filter(noise(int(0.03 * SR), 7), 100, 3500) * expdec(int(0.03 * SR), 0.006)
    y[:len(tr)] += 1.6 * tr
    th = thump(0.25, 90 / sz ** 0.5, 45, 0.06)
    y[:len(th)] += 1.4 * th
    return fades(y)


def s_impact(c):
    y = thump(0.35, 65, 32, 0.1)
    n = len(y)
    y += 0.6 * fft_filter(noise(n, 21), 20, 250) * expdec(n, 0.08)
    return fades(y)


def s_boom(c):
    d = c.get('dur', 2.2)
    t = tt(d)
    f = 26 + 50 * np.exp(-t / 0.35)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / 0.75)
    y += 0.5 * np.sin(ph * 2.01) * np.exp(-t / 0.3)
    rum = fft_filter(noise(len(t), 31), 18, 160) * np.exp(-t / 0.9)
    y += 0.9 * rum
    y = np.tanh(1.6 * y) / 1.6
    y *= adsr(len(t), a=0.006, r=0.4)
    return y


def s_drainwhoosh(c):
    d = c['dur']
    x = noise(int(d * SR), 41)
    y = stft_filter(x, lambda tc, f: band_gain(f, 2600 * (1 - tc / d) + 250, 4200 * (1 - tc / d) + 600))
    return y * adsr(len(y), a=0.1, r=0.3)


def s_wind(c):
    d = c['dur']
    n = int(d * SR)
    out = []
    for s in (51, 52):
        x = fft_filter(noise(n, s), 60, 900)
        gust = 0.6 + 0.4 * fft_filter(noise(n, s + 10), None, 0.6) * 25
        whistle = stft_filter(noise(n, s + 20), lambda tc, f: band_gain(f, 520 + 120 * np.sin(tc * 0.9), 760 + 140 * np.sin(tc * 0.9), 4)) * 0.35
        out.append((x + whistle) * np.clip(gust, 0.1, 1.6) * adsr(n, a=0.4, r=0.6))
    return out[0], out[1]


def s_distantgears(c):
    d = c['dur']
    times = np.arange(0.05, d, 1 / 6.0)
    y = place_clicks(times, lambda i: modal(0.12, [310, 720, 1180], [0.04, 0.03, 0.02], [1, 0.5, 0.3], 0.15, seed=i + 90), d)
    t = tt(d)
    y = y[:len(t)] + 0.25 * fft_filter(noise(len(t), 61), 80, 400)
    y = fft_filter(y, None, 1600)
    return y * adsr(len(t), a=0.3, r=0.35)


def s_tick(c):
    p = c.get('pitch', 1.0)
    y = modal(0.12, [2800 * p, 4100 * p, 920 * p], [0.02, 0.012, 0.03], [0.7, 0.4, 0.6], 0.02, seed=7)
    cl = click(0.006, 3000, 12000, seed=8)
    y[:len(cl)] += 0.8 * cl
    return fades(y)


def s_flicker(c):
    d = c['dur']
    n = int(d * SR)
    y = np.zeros(n)
    r = np.random.default_rng(71)
    for tm in np.sort(r.random(40) * d):
        s = int(tm * SR)
        b = fft_filter(noise(int(0.008 * SR), int(tm * 1000)), 1200, 6000) * expdec(int(0.008 * SR), 0.002)
        e = min(n, s + len(b))
        y[s:e] += b[:e - s] * (0.4 + r.random())
    t = tt(d)
    y += 0.25 * np.sign(np.sin(2 * np.pi * 100 * t)) * (np.sin(2 * np.pi * 7 * t) > 0.3) * 0.3
    y = fft_filter(y, 90, 7000)
    return y * adsr(n, a=0.01, r=0.1)


def s_chime(c):
    d = c.get('dur', 3.0)
    f0 = 523.0
    ratios = [0.5, 1, 1.183, 1.506, 2.0, 2.514, 2.662, 3.011]
    dec = [2.2, 1.8, 1.4, 1.0, 0.8, 0.5, 0.45, 0.35]
    amp = [0.5, 1, 0.6, 0.5, 0.35, 0.25, 0.2, 0.15]
    y = modal(d, [f0 * r for r in ratios], dec, amp, 0.003, seed=81)
    # the chime itself "fades": a slow lowpass close
    y = stft_filter(y, lambda tc, f: 1 / np.sqrt(1 + (f / (4000 * np.exp(-tc / 0.9) + 300)) ** 4))
    return fades(y, 0.002, 0.4)


def s_coldwave(c):
    d = c['dur']
    x = noise(int(d * SR), 91)
    y = stft_filter(x, lambda tc, f: band_gain(f, 700, 3800) * (0.5 + 0.5 * np.sin(np.pi * tc / d)))
    t = tt(d)
    y += 0.4 * np.sin(2 * np.pi * 70 * t) * np.sin(np.pi * t / d) ** 2
    return y * adsr(len(y), a=0.3, r=0.6)


def s_roomtone(c):
    d = c['dur']
    n = int(d * SR)
    return fft_filter(noise(n, 101), 40, 500) * adsr(n, a=0.3, r=0.5), fft_filter(noise(n, 102), 40, 500) * adsr(n, a=0.3, r=0.5)


def s_ratchet(c):
    d = c['dur']
    turns = 1.25
    pos = lambda t: ease_power(t / d, 3, 'inout') * turns  # GSAP power2.inOut
    times = crossings(pos, d, 1 / 30)
    y = place_clicks(times, lambda i: mix(modal(0.05, [1900, 3100], [0.012, 0.008], [1, 0.5], 0.1, seed=i), click(0.006, 2500, 9000, seed=i)), d + 0.1)
    y += 0.3 * fft_filter(noise(len(y), 111), 300, 1400) * np.interp(np.arange(len(y)) / SR, [0, d / 2, d, d + 0.1], [0, 1, 0, 0])
    return fades(y)


def s_bolt(c):
    p = c.get('pitch', 1.0)
    d = 0.5
    y = modal(d, np.array([92, 214, 471, 803, 1290]) * p, [0.1, 0.08, 0.05, 0.035, 0.02], [1, 0.8, 0.55, 0.35, 0.2], 0.05, seed=int(p * 100))
    slide = fft_filter(noise(int(0.12 * SR), 121), 500, 3000) * np.linspace(0, 1, int(0.12 * SR)) ** 2 * 0.4
    out = np.zeros(int((d + 0.12) * SR))
    out[:len(slide)] += slide
    s = len(slide)
    out[s:s + len(y)] += y
    th = thump(0.2, 80, 40, 0.05)
    out[s:s + len(th)] += 1.2 * th
    return fades(out), 0.12  # (signal, pre-roll: impact lands on the cue time)


def s_groan(c):
    d = c['dur']
    t = tt(d)
    r = np.random.default_rng(131)
    f0 = 42 + 18 * np.sin(np.pi * t / d) + 6 * fft_filter(r.standard_normal(len(t)), None, 3) * 30
    ph = np.cumsum(f0) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
    exc = pulses + 0.05 * r.standard_normal(len(t))
    y = np.zeros_like(t)
    for fc, bw, a in [(180, 60, 1.0), (420, 90, 0.8), (760, 140, 0.6), (1250, 200, 0.35)]:
        y += a * fft_filter(exc, fc - bw, fc + bw, 2)
    y += 0.5 * fft_filter(r.standard_normal(len(t)), 30, 140)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
    return y * env * adsr(len(t), a=0.05, r=0.15)


def s_odometer(c):
    d = c['dur']
    pos = lambda t: ease_power(t / d, 4, 'out') * 30  # GSAP power3.out, one click per 1,000
    times = crossings(pos, d, 1)
    return fades(place_clicks(times, lambda i: mix(0.8 * modal(0.04, [3200, 5200], [0.008, 0.005], [1, 0.4], 0.1, seed=i), click(0.004, 4000, 12000, seed=i)), d + 0.05))


def s_glitter(c):
    d = c['dur']
    n = int(d * SR)
    r = np.random.default_rng(141 + int(d * 10))
    count = int(d * (18 if c.get('sparse') else 55))
    yL, yR = np.zeros(n + SR), np.zeros(n + SR)
    for i in range(count):
        tm = d * r.random() ** 0.8
        f = 2800 + r.random() * 6000
        dd = 0.04 + r.random() * 0.12
        tt_ = tt(dd)
        p = np.sin(2 * np.pi * f * tt_) * np.exp(-tt_ / (dd / 4)) * (0.3 + r.random() * 0.7)
        pan = r.random()
        s = int(tm * SR)
        yL[s:s + len(p)] += p * (1 - pan)
        yR[s:s + len(p)] += p * pan
    air = fft_filter(noise(n, 142), 5000, 14000) * 0.25 * np.sin(np.pi * np.arange(n) / n)
    yL[:n] += air
    yR[:n] += air
    return fades(yL[:n]), fades(yR[:n])


def s_spark(c):
    d = 0.4
    n = int(d * SR)
    r = np.random.default_rng(151)
    y = np.zeros(n)
    for tm in np.sort(r.random(60) ** 2 * d * 0.7):
        s = int(tm * SR)
        b = click(0.003, 2000, 14000, seed=int(tm * 1e5)) * (0.3 + r.random())
        y[s:s + len(b)] += b[:max(0, min(len(b), n - s))]
    y += 0.4 * fft_filter(noise(n, 152), 4000, 14000) * expdec(n, 0.08)
    cr = click(0.01, 800, 9000, seed=153)
    y[:len(cr)] += 1.2 * cr
    return fades(y)


def s_powerdown(c):
    d, f0 = c['dur'], c.get('f0', 1500)
    t = tt(d)
    f = f0 * np.exp(-t / (d / 2.6))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    y *= np.exp(-t / (d / 2.2)) * adsr(len(t), a=0.01, r=0.1)
    return y


def s_gaugetick(c):
    y = modal(0.08, [1800, 2900, 640], [0.015, 0.01, 0.02], [1, 0.5, 0.5], 0.05, seed=161)
    cl = click(0.004, 2500, 10000, seed=162)
    y[:len(cl)] += cl
    return fades(y)


def s_alarm(c):
    d = c['dur']
    t = tt(d)
    f = 880 * (0.5 ** (t / d))  # one continuous descending glide 880 -> 440 Hz
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.33 * np.sin(3 * ph) + 0.2 * np.sin(5 * ph)
    y *= 0.75 + 0.25 * np.sin(2 * np.pi * 7 * t)
    y = fft_filter(y, 200, 3500)
    return y * adsr(len(t), a=0.05, r=0.5)


def s_tickclock(c):
    d = c['dur']
    times = np.arange(0.1, d, 0.5)
    return fades(place_clicks(times, lambda i: modal(0.06, [2400, 3800], [0.01, 0.007], [1, 0.4], 0.05, seed=170 + i % 2), d))


def s_buzz(c):
    d = c['dur']
    t = tt(d)
    y = sum(np.sin(2 * np.pi * 120 * h * t) / h for h in range(1, 24))
    flut = 0.6 + 0.4 * (fft_filter(noise(len(t), 181), None, 12) * 20 > 0)
    y *= flut
    y = fft_filter(y, 100, 3500)
    cr = np.zeros(len(t))
    r = np.random.default_rng(182)
    for tm in r.random(int(d * 25)) * d:
        b = click(0.004, 2000, 10000, seed=int(tm * 1e4))
        s = int(tm * SR)
        cr[s:s + len(b)] += b[:max(0, min(len(b), len(t) - s))] * r.random()
    y = y * 0.5 + cr * 0.7
    return y * adsr(len(t), a=0.15, r=0.03)


def s_relay(c):
    y = np.zeros(int(0.12 * SR))
    for k, off in enumerate([0, 0.009]):
        cl = click(0.006, 1500, 9000, seed=190 + k) + 0.6 * modal(0.04, [1200, 2600], [0.008, 0.005], [1, 0.5], 0.05, seed=191)[:int(0.006 * SR)]
        s = int(off * SR)
        y[s:s + len(cl)] += cl
    return fades(y)


def s_static(c):
    d = c['dur']
    n = int(d * SR)
    r = np.random.default_rng(201)
    gate = (fft_filter(r.standard_normal(n), None, 60) * 30 > 0.2).astype(float)
    y = fft_filter(noise(n, 202), 900, 9000) * (0.4 + 0.6 * gate)
    return y * expdec(n, d / 2.5) * adsr(n, a=0.003, r=0.05)


def s_spindown(c):
    d = c['dur']
    t = tt(d)
    w = 1 - ease_power(t / d, 3, 'out')  # GSAP power2.out
    f = 40 + 480 * w
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(4 * ph)) * (0.25 + 0.75 * w)
    y += 0.3 * fft_filter(noise(len(t), 211), 200, 1200) * w
    y *= adsr(len(t), a=0.05, r=0.2)
    return y


def s_twinkle(c):
    c2 = dict(c, sparse=True)
    return s_glitter(c2)


def s_shimmerfade(c):
    d = c['dur']
    t = tt(d)
    r = np.random.default_rng(221)
    y = np.zeros_like(t)
    for i in range(9):
        f = 3000 + r.random() * 4200
        y += np.sin(2 * np.pi * f * t + r.random() * 6) * (0.6 + 0.4 * np.sin(2 * np.pi * (3 + r.random() * 5) * t))
    y /= 9
    y += 0.4 * fft_filter(noise(len(t), 222), 6000, 15000)
    env = np.exp(-t / (d / 3)) * adsr(len(t), a=0.08, r=0.3)
    return y * env


def s_crumble(c):
    d = c['dur']
    n = int(d * SR)
    r = np.random.default_rng(int(c['t'] * 100))
    y = np.zeros(n + SR // 10)
    count = int(d * 260)
    for i in range(count):
        tm = d * (r.random() ** 1.6)
        gl = int((0.002 + r.random() * 0.018) * SR)
        g = fft_filter(r.standard_normal(gl), 200 + r.random() * 600, 1500 + r.random() * 2500) * np.hanning(gl)
        s = int(tm * SR)
        y[s:s + gl] += g * (0.2 + r.random()) * (1 - tm / d) ** 0.7
    y = y[:n]
    y += 0.3 * fft_filter(noise(n, 231), 100, 900) * np.exp(-np.arange(n) / (0.5 * SR))
    return fades(y, 0.01, 0.2)


def s_brasstone(c):
    d = c['dur']
    t = tt(d)
    f = 98.0 * 2 ** ((-30 / 1200) * np.clip((t - d * 0.5) / (d * 0.5), 0, 1))  # one note, drooping slightly
    vib = 1 + 0.004 * np.sin(2 * np.pi * 4.5 * t) * np.clip(t / 0.8, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = sum(np.sin(h * ph) / h ** 1.1 for h in range(1, 16))
    cutoff = lambda tc, fr: 1 / np.sqrt(1 + (fr / (300 + 1100 * max(0.0, np.sin(np.pi * min(1, tc / d))) ** 0.7)) ** 4)
    y = stft_filter(y, cutoff)
    y *= adsr(len(t), a=0.45, r=0.9)
    return y


def s_beam(c):
    d = c['dur']
    x = noise(int(d * SR), 241)
    y = stft_filter(x, lambda tc, f: band_gain(f, 900 + 4000 * tc / d, 2000 + 7000 * tc / d))
    t = tt(len(y) / SR)
    y += 0.25 * np.sin(2 * np.pi * (1800 + 1400 * t / d) * t) * (t / d)
    return y * adsr(len(y), a=0.1, r=0.05)


def s_gearscatch(c):
    d = c['dur']
    sp = 1.65  # matches the closing drive: omega = 0.08 + 1.5 * power2.in (cubic) over 1.65s
    pos = lambda t: np.where(t < sp, 0.08 * t + 1.5 * t ** 4 / (4 * sp ** 3), 0.08 * t + 1.5 * sp / 4 + 1.5 * (t - sp))
    times = crossings(pos, d, 2 * np.pi / 60)
    y = place_clicks(times, lambda i: mix(0.7 * modal(0.06, [1300, 2200, 520], [0.012, 0.008, 0.02], [1, 0.5, 0.5], 0.1, seed=250 + i % 7), click(0.005, 2000, 9000, seed=i)), d + 0.1)
    t = np.arange(len(y)) / SR
    whir = fft_filter(noise(len(y), 251), 150, 900) * np.clip(t / sp, 0, 1) ** 2
    y += 0.4 * whir
    return y * adsr(len(y), a=0.002, r=0.4)


def s_risewhoosh(c):
    d = c['dur']
    x = noise(int(d * SR), 261)
    y = stft_filter(x, lambda tc, f: band_gain(f, 200 + 2200 * (tc / d) ** 1.5, 700 + 5000 * (tc / d) ** 1.5) * (0.2 + 0.8 * (tc / d) ** 1.4))
    t = tt(len(y) / SR)
    fr = 55 + 70 * (t / d) ** 1.5
    y += 0.5 * np.sin(2 * np.pi * np.cumsum(fr) / SR) * (t / d) ** 2
    return y * adsr(len(y), a=0.05, r=0.12)


def s_gearclick(c):
    p = c.get('pitch', 1.0)
    y = modal(0.25, np.array([1150, 1890, 2740, 610]) * p, [0.05, 0.035, 0.02, 0.06], [1, 0.6, 0.4, 0.5], 0.05, seed=int(p * 1000))
    cl = click(0.006, 1500, 10000, seed=int(p * 999))
    y[:len(cl)] += 1.2 * cl
    th = thump(0.1, 120, 70, 0.03)
    y[:len(th)] += 0.5 * th
    return fades(y)


def s_lock(c):
    y = s_clunk({'size': 1.3}) * 0.9
    ring = modal(0.9, [2630, 3870, 5210], [0.25, 0.15, 0.08], [0.5, 0.3, 0.2], 0.01, seed=271)
    out = np.zeros(max(len(y), len(ring)) + int(0.03 * SR))
    out[:len(y)] += y
    s = int(0.02 * SR)
    out[s:s + len(ring)] += ring
    return fades(out)


def s_iris(c):
    d = c['dur']
    times = np.linspace(0.02, d - 0.02, int(d * 34))
    y = place_clicks(times, lambda i: mix(0.6 * modal(0.03, [2300, 3500], [0.007, 0.005], [1, 0.5], 0.1, seed=i), click(0.004, 3000, 10000, seed=i)), d + 0.05)
    slide = stft_filter(noise(len(y), 281), lambda tc, f: band_gain(f, 600 + 900 * tc / d, 3000 + 2000 * tc / d))
    y += 0.5 * slide * np.sin(np.pi * np.clip(np.arange(len(y)) / SR / d, 0, 1))
    return fades(y)


def s_plate(c, dur=0.42, out=False):
    d = dur
    n = int(d * SR)
    t = np.arange(n) / SR
    vel = (1 - t / d) ** 2 if not out else (t / d) ** 2  # power3.out slide -> speed falls off
    fr = noise(n, 291 + int(out))
    y = stft_filter(fr, lambda tc, f: band_gain(f, 700, 3500) * (0.3 + 0.7 * (1 - tc / d if not out else tc / d)))
    y *= vel * adsr(n, a=0.01, r=0.04)
    rollers = place_clicks(np.cumsum(0.02 + 0.05 * np.linspace(0, 1, 7) ** 2) if not out else np.cumsum(0.05 - 0.04 * np.linspace(0, 1, 6) ** 0.5), lambda i: 0.3 * modal(0.03, [1700 + 80 * i, 2600], [0.008, 0.005], [1, 0.4], 0.05, seed=i), d)
    return fades(y + rollers[:n])


def s_plateout(c):
    return s_plate(c, 0.3, True)


def s_clank(c):
    if c.get('small'):
        y = modal(0.18, [1450, 2380, 3600], [0.04, 0.025, 0.015], [1, 0.6, 0.3], 0.05, seed=301)
        cl = click(0.004, 2000, 9000, seed=302)
        y[:len(cl)] += cl
        return fades(y)
    y = modal(0.4, [260, 640, 1180, 1960], [0.08, 0.05, 0.035, 0.02], [1, 0.7, 0.5, 0.3], 0.05, seed=303)
    th = thump(0.2, 90, 50, 0.05)
    y[:len(th)] += th
    return fades(y)


def s_stamp(c):
    y = thump(0.2, 140, 70, 0.04)
    cl = click(0.01, 800, 5000, seed=311)
    y[:len(cl)] += 0.6 * cl
    return fades(y)


def s_shutter(c):
    d = c['dur']
    n = int((d + 0.1) * SR)
    y = np.zeros(n)
    for k in range(8):
        tm = k * 0.022
        sl = stft_filter(noise(int(0.2 * SR), 320 + k), lambda tc, f: band_gain(f, 500, 2800)) * np.linspace(1, 0, int(0.2 * SR)) ** 2
        s = int(tm * SR)
        y[s:s + len(sl)] += sl * 0.5
    for k in range(8):
        tm = d / 2 - 0.02 + k * 0.012
        cl = modal(0.1, [900 + 60 * k, 1700], [0.03, 0.02], [1, 0.4], 0.05, seed=330 + k)
        s = int(tm * SR)
        y[s:s + len(cl)] += cl[:max(0, min(len(cl), n - s))] * 0.5
    return fades(y)


def s_gearwipe(c):
    d = c['dur']
    n = int((d + 0.2) * SR)
    t = np.arange(n) / SR
    x = noise(n, 341)
    y = stft_filter(x, lambda tc, f: band_gain(f, 150, 1800) * np.exp(-((tc - d / 2) / (d / 3.2)) ** 2))
    rat = place_clicks(np.linspace(0.05, d, 26), lambda i: 0.4 * modal(0.04, [700, 1500], [0.01, 0.006], [1, 0.5], 0.1, seed=350 + i), d + 0.2)
    y = y + rat[:n] * np.exp(-((t - d / 2) / (d / 2.5)) ** 2)
    y += 0.6 * np.sin(2 * np.pi * 50 * t) * np.exp(-((t - d / 2) / (d / 3)) ** 2)
    return fades(y)


def s_ting(c):
    d = 1.0
    y = modal(d, [4186, 6280, 8370], [0.35, 0.18, 0.1], [1, 0.35, 0.15], 0.0, seed=361)
    a = int(0.003 * SR)
    y[:a] *= np.linspace(0, 1, a)
    return fades(y, 0.003, 0.2)


DESIGNS = {k[2:]: v for k, v in globals().items() if k.startswith('s_')}

# default stereo position per sound type (-1 left .. 1 right)
PAN = {'hiss': 0.45, 'tick': 0.0, 'bolt': 0.0, 'glitter': 0.0, 'spark': -0.2, 'gaugetick': 0.5,
       'relay': 0.25, 'spindown': 0.45, 'brasstone': 0.0, 'plate': 0.25, 'plateout': -0.25, 'ting': 0.3}


def reverb(x, seconds=0.9, seed=7):
    n = int(seconds * SR)
    ir = noise(n, seed) * np.exp(-np.arange(n) / (seconds / 5 * SR))
    ir = fft_filter(ir, 200, 6000)
    ir /= np.sqrt(np.sum(ir ** 2))
    N = 1 << int(np.ceil(np.log2(len(x) + n)))
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]


def main():
    data = json.load(open(os.path.join(HERE, 'cues.json')))
    dur = data['duration']
    total = int(dur * SR)
    L = np.zeros(total + SR * 3)
    R = np.zeros(total + SR * 3)
    used = {}
    silences = [c for c in data['cues'] if c['type'] == 'silence']
    for c in data['cues']:
        if c['type'] == 'silence':
            continue
        fn = DESIGNS.get(c['type'])
        if fn is None:
            raise SystemExit('no design for ' + c['type'])
        res = fn(c)
        pre = 0.0
        if isinstance(res, tuple) and len(res) == 2 and np.isscalar(res[1]):
            res, pre = res
        if isinstance(res, tuple):
            l, r = res
        else:
            p = PAN.get(c['type'], 0.0)
            l, r = res * np.sqrt((1 - p) / 2) * 1.414, res * np.sqrt((1 + p) / 2) * 1.414
        l, r = norm(np.asarray(l, float)), norm(np.asarray(r, float))
        m = max(np.max(np.abs(l)), np.max(np.abs(r)))
        g = c.get('gain', 0.5)
        s = int(round((c['t'] - pre) * SR))
        if s < 0:
            l, r, s = l[-s:], r[-s:], 0
        e = min(len(L), s + len(l))
        L[s:e] += l[:e - s] * g
        R[s:e] += r[:e - s] * g
        used[c['type']] = used.get(c['type'], 0) + 1
    L, R = L[:total], R[:total]
    # a little space: short metallic room reverb on a send
    L = L + 0.16 * reverb(L, 0.9, 7)
    R = R + 0.16 * reverb(R, 0.9, 8)
    # dramatic silences: duck the whole mix (tails and room included) to -36 dB,
    # with a 70ms fade down and a 4ms fade back up that lands exactly on the next hit
    env = np.ones(total)
    for c in silences:
        a, b = int(c['t'] * SR), int((c['t'] + c['dur']) * SR)
        dn, up = int(0.07 * SR), int(0.004 * SR)
        floor = 10 ** (-36 / 20)
        env[a:a + dn] = np.minimum(env[a:a + dn], 1 - (1 - floor) * (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, dn))))
        env[a + dn:b - up] = floor
        env[b - up:b] = np.linspace(floor, 1, up)
    L, R = L * env, R * env
    # gentle soft-knee limiter on the sum, then peak-normalise to -6 dBFS
    st = np.stack([L, R])
    k = np.max(np.abs(st))
    st = st / k
    st = np.where(np.abs(st) > 0.7, np.sign(st) * (0.7 + 0.3 * np.tanh((np.abs(st) - 0.7) / 0.3)), st)
    st = st / np.max(np.abs(st)) * 10 ** (-6 / 20)
    # anti-pop fades at the very start/end
    f = int(0.01 * SR)
    st[:, :f] *= np.linspace(0, 1, f)
    st[:, -f:] *= np.linspace(1, 0, f)
    pcm = np.clip(np.round(st.T * 32767), -32768, 32767).astype('<i2')
    out = os.path.join(HERE, 'sfx.wav')
    with wave.open(out, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    peak = 20 * np.log10(np.max(np.abs(pcm)) / 32767)
    print(f'wrote {out}: {total / SR:.2f}s, peak {peak:.2f} dBFS, {sum(used.values())} sounds')
    print(' '.join(f'{k}:{v}' for k, v in sorted(used.items())))


if __name__ == '__main__':
    main()
