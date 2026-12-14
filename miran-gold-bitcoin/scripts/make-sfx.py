"""Synthesises every sound effect for the reel into public/sfx/ (48 kHz mono WAV).

All sounds are generated from noise, sines and envelopes: original, no samples, and NO music.
Needs: pip install numpy scipy
Run:   python3 scripts/make-sfx.py
"""
import os
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sfx')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(2026)


def t_(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def sweep_filter(x, f0, f1, kind='band', width=0.6, chunks=60):
    """Time-varying filter: process in overlapping chunks with a moving cutoff."""
    n = len(x)
    out = np.zeros(n)
    win = n // chunks
    for i in range(chunks):
        a, b = i * win, min(n, (i + 1) * win + win)
        k = i / max(1, chunks - 1)
        f = f0 * (f1 / f0) ** k
        if kind == 'band':
            seg = bp(x[a:b], max(30, f * (1 - width / 2)), min(SR / 2 - 100, f * (1 + width / 2)))
        else:
            seg = lp(x[a:b], min(SR / 2 - 100, f))
        w = np.hanning(len(seg)) if i not in (0, chunks - 1) else np.ones(len(seg))
        out[a:b] += seg * w
    return out


def env_ad(d, a, decay_tau):
    t = t_(d)
    e = np.where(t < a, t / max(a, 1e-4), np.exp(-(t - a) / decay_tau))
    return e


def sine_sweep(d, f0, f1, curve='exp'):
    t = t_(d)
    if curve == 'exp':
        f = f0 * (f1 / f0) ** (t / d)
    else:
        f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def fade(x, fin=0.003, fout=0.02):
    n_in, n_out = int(fin * SR), int(fout * SR)
    x = x.copy()
    if n_in:
        x[:n_in] *= np.linspace(0, 1, n_in)
    if n_out:
        x[-n_out:] *= np.linspace(1, 0, n_out)
    return x


def write(name, x, peak=0.9):
    x = fade(norm(x, peak))
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print(f'{name:16s} {len(x) / SR:5.2f}s')


def pad(x, d):
    out = np.zeros(int(d * SR))
    out[: len(x)] = x[: len(out)]
    return out


def metal(d, freqs, taus, amps=None):
    t = t_(d)
    amps = amps or [1] * len(freqs)
    return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / tau) for f, tau, a in zip(freqs, taus, amps))


# ---------------------------------------------------------------- impacts
def impact(d=1.6, sub0=90, sub1=32, punch=1.0):
    t = t_(d)
    sub = sine_sweep(d, sub0, sub1) * np.exp(-t / 0.45)
    thump = lp(noise(d), 180) * np.exp(-t / 0.12) * 3
    crack = hp(noise(d), 2500) * np.exp(-t / 0.018) * 0.6 * punch
    body = bp(noise(d), 200, 1200) * np.exp(-t / 0.08) * 0.8
    return np.tanh(1.6 * (sub * 1.2 + thump + crack + body))


write('impact-deep', impact())
write('final-hit', impact(2.2, 110, 28, 1.3) + 0.5 * lp(noise(2.2), 900) * np.exp(-t_(2.2) / 0.5))

# shockwave: low whoosh-boom
d = 1.2
x = sweep_filter(noise(d), 900, 90, 'low') * env_ad(d, 0.02, 0.35) * 2 + sine_sweep(d, 60, 30) * env_ad(d, 0.01, 0.4)
write('shockwave', x, 0.8)

# ---------------------------------------------------------------- electric
def zap(d=0.45, seed_f=900):
    t = t_(d)
    f = seed_f * (1 + 0.8 * np.sin(2 * np.pi * 37 * t)) * np.exp(-t * 1.5) + 140
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    crackle = hp(noise(d), 3000) * (rng.random(len(t)) > 0.985) * 6
    buzz = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.3
    return (saw * 0.6 + crackle + buzz) * env_ad(d, 0.004, 0.12)


write('zap', zap())
write('lightning', zap(0.6, 1600) + 0.8 * hp(noise(0.6), 1500) * env_ad(0.6, 0.002, 0.06) + 0.6 * lp(noise(0.6), 200) * env_ad(0.6, 0.005, 0.2))

# neon power-on buzz-clicks (stuttering like the flicker)
for i in range(3):
    d = 0.5
    t = t_(d)
    gate = np.zeros(len(t))
    pos = 0.0
    while pos < 0.42:
        on = rng.uniform(0.015, 0.05)
        a = int(pos * SR)
        gate[a : a + int(on * SR)] = rng.uniform(0.4, 1)
        pos += on + rng.uniform(0.01, 0.05)
    gate[int(0.36 * SR) :] = np.exp(-(t[int(0.36 * SR) :] - 0.36) / 0.05)
    hum = np.sign(np.sin(2 * np.pi * (118 + 4 * i) * t)) * 0.35 + np.sin(2 * np.pi * 236 * t) * 0.3
    hum = bp(hum, 100, 3500)
    clicks = hp(noise(d), 4000) * (np.abs(np.diff(np.concatenate([[0], gate]))) > 0.2) * 8
    write(f'neon-{i}', lp(clicks, 9000) + hum * gate + 0.15 * hp(noise(d), 6000) * gate, 0.7)

# ---------------------------------------------------------------- rain bed (whole reel, starts at the slam)
d = 34.6
r = bp(noise(d), 900, 7000) * 0.5 + lp(noise(d), 500) * 0.25
drops = np.zeros(int(d * SR))
for _ in range(int(d * 90)):
    p = rng.integers(0, len(drops) - 2000)
    n = rng.integers(200, 900)
    drops[p : p + n] += rng.uniform(0.2, 1) * np.exp(-np.arange(n) / rng.uniform(40, 160)) * np.sin(2 * np.pi * rng.uniform(1800, 5200) * np.arange(n) / SR)
r += hp(drops, 1200) * 0.6
r[: int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR)) ** 2
write('rain', r, 0.6)

# ---------------------------------------------------------------- whooshes
def whoosh(d, f0, f1, tau_in=0.6):
    t = t_(d)
    e = np.sin(np.pi * (t / d) ** tau_in) ** 2
    return sweep_filter(noise(d), f0, f1, 'band', 0.9) * e


write('whoosh', whoosh(0.45, 300, 4200, 0.8))
write('whip', whoosh(0.3, 500, 6000, 0.5) + 0.4 * whoosh(0.3, 200, 900, 0.5))
write('swoosh', whoosh(0.35, 6000, 700, 0.7))
write('streak', whoosh(0.55, 800, 9000, 0.6) + 0.35 * hp(noise(0.55), 7000) * np.sin(np.pi * t_(0.55) / 0.55) ** 3 * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t_(0.55))))
d = 1.8
tw = sweep_filter(noise(d), 120, 5000, 'band', 1.0) * np.sin(np.pi * (t_(d) / d) ** 0.7) ** 2
tw += 0.5 * sweep_filter(noise(d), 3000, 200, 'band', 0.5) * np.sin(np.pi * (t_(d) / d)) ** 2
flange = np.sin(2 * np.pi * (2 + 9 * t_(d) / d) * t_(d))
write('timewarp', tw * (0.75 + 0.25 * flange), 0.8)

# ---------------------------------------------------------------- glitches
def glitch(d=0.3):
    t = t_(d)
    x = noise(d)
    step = int(SR / rng.uniform(900, 2500))
    x = np.repeat(x[::step], step)[: len(t)]  # sample-and-hold "bitcrush"
    gate = (np.floor(t * 55) % 2 == 0) * 1.0
    blips = sum(np.sin(2 * np.pi * rng.uniform(300, 2400) * t) * ((t > a) & (t < a + 0.03)) for a in rng.uniform(0, d - 0.03, 5))
    return (x * 0.5 * gate + blips * 0.6) * env_ad(d, 0.002, d / 2.5)


for i in range(3):
    write(f'glitch-{i}', glitch(0.28 + 0.06 * i), 0.7)
write('micro-glitch', glitch(0.1), 0.5)

# pixel dissolve: descending granular crumble
d = 0.5
x = np.zeros(int(d * SR))
for k in range(70):
    p = int(rng.uniform(0, d * 0.85) * SR)
    f = 3500 * (1 - p / len(x)) + 600
    n = int(0.008 * SR)
    x[p : p + n] += np.sin(2 * np.pi * f * np.arange(n) / SR) * np.hanning(n) * rng.uniform(0.3, 1)
write('dissolve', x * env_ad(d, 0.01, 0.25), 0.5)

# hologram assemble: sparkle shimmer swelling in
d = 0.6
x = np.zeros(int(d * SR))
for k in range(120):
    p = int((rng.uniform(0, 1) ** 0.6) * d * 0.95 * SR)
    n = int(0.012 * SR)
    x[p : p + n] += np.sin(2 * np.pi * rng.uniform(3000, 9000) * np.arange(n) / SR) * np.hanning(n) * rng.uniform(0.2, 1)
x += 0.3 * hp(noise(d), 6000) * (t_(d) / d) ** 2
write('assemble', x, 0.5)

# ---------------------------------------------------------------- metal & vault
for i, base in enumerate([2100, 2600, 1800]):
    d = 0.7
    write(f'clink-{i}', metal(d, [base, base * 1.53, base * 2.41, base * 3.7], [0.18, 0.12, 0.08, 0.05], [1, 0.7, 0.5, 0.3]) + 0.4 * hp(noise(d), 4000) * np.exp(-t_(d) / 0.006), 0.6)

d = 0.9
clunk = lp(noise(d), 300) * np.exp(-t_(d) / 0.08) * 2 + metal(d, [180, 330, 610, 1270], [0.25, 0.18, 0.1, 0.06], [1, 0.6, 0.4, 0.2])
write('clunk', np.tanh(2 * clunk), 0.85)

d = 1.3
t = t_(d)
hiss = hp(noise(d), 2500) * np.where(t < 0.08, t / 0.08, np.exp(-(t - 0.08) / 0.45))
hiss += 0.5 * bp(noise(d), 400, 1800) * np.exp(-t / 0.3)
write('vault-hiss', hiss, 0.7)

# heavy lock clank: slam + ring + rattle
d = 1.4
t = t_(d)
slam = np.tanh(3 * (lp(noise(d), 250) * np.exp(-t / 0.07) * 2.5))
ring = metal(d, [420, 690, 1130, 1870, 2650], [0.5, 0.35, 0.25, 0.15, 0.1], [1, 0.8, 0.6, 0.4, 0.3])
rattle = hp(noise(d), 2000) * ((t > 0.09) & (t < 0.25)) * (np.sin(2 * np.pi * 34 * t) > 0.3) * np.exp(-(t - 0.09) / 0.08)
write('lock', slam + 0.7 * ring + 0.5 * rattle + 0.6 * impact(d, 80, 35, 0.5), 0.9)

# ---------------------------------------------------------------- printer & error
d = 1.0
t = t_(d)
motor = np.sign(np.sin(2 * np.pi * (55 + 25 * t) * t)) * 0.3 + bp(noise(d), 300, 1400) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t))
write('printer', motor * np.minimum(1, t / 0.1), 0.6)

d = 0.8
t = t_(d)
buzz = np.sign(np.sin(2 * np.pi * 98 * t)) + 0.6 * np.sign(np.sin(2 * np.pi * 147 * t))
buzz = np.tanh(2.5 * lp(buzz, 2500)) * ((np.floor(t * 16) % 2 == 0) * 1.0 if False else 1) * ((t < 0.32) | ((t > 0.38) & (t < 0.7)))
write('error', buzz * np.exp(-np.maximum(0, t - 0.6) / 0.05), 0.75)

d = 0.6
x = np.zeros(int(d * SR))
for k in range(60):
    p = int(rng.uniform(0, 0.45) * SR)
    n = rng.integers(40, 300)
    x[p : p + n] += rng.standard_normal(n) * np.exp(-np.arange(n) / 40) * rng.uniform(0.3, 1)
write('sparks', hp(x, 2500) * env_ad(d, 0.002, 0.2), 0.6)

# ---------------------------------------------------------------- counter ticks (one file, same curve as the counter)
COUNT_START = 13.45
COUNT_END = 13.25 + 5.4 - 0.05
N = 64
times = [COUNT_START + (1 - (1 - i / N) ** (1 / 3)) * (COUNT_END - COUNT_START) for i in range(1, N + 1)]
d = COUNT_END - COUNT_START + 0.3
x = np.zeros(int(d * SR))
for i, tt in enumerate(times):
    p = int((tt - COUNT_START) * SR)
    n = int(0.018 * SR)
    f = 2600 if i % 2 else 2100
    x[p : p + n] += np.sin(2 * np.pi * f * np.arange(n) / SR) * np.exp(-np.arange(n) / (0.004 * SR)) + 0.3 * rng.standard_normal(n) * np.exp(-np.arange(n) / 60)
write('ticks', x, 0.55)

# coin whoosh-ins (soft data swishes)
write('data-swish', whoosh(0.25, 2000, 8000, 0.4) * 0.6, 0.4)

# ---------------------------------------------------------------- split-screen voices
d = 1.6
write('metal-ring', metal(d, [880, 1393, 2210, 3170], [0.9, 0.6, 0.4, 0.25], [1, 0.5, 0.35, 0.2]) * np.minimum(1, t_(d) / 0.004), 0.5)
d = 0.45
t = t_(d)
ch = np.zeros(len(t))
for k, a in enumerate([0.0, 0.09, 0.18]):
    m = (t >= a) & (t < a + 0.07)
    tt = t[m] - a
    ch[m] += np.sin(2 * np.pi * (1200 + 2600 * tt / 0.07 + k * 400) * tt) * np.hanning(m.sum())
write('chirp', ch, 0.5)

# soft chime (check mark)
d = 1.5
write('chime', metal(d, [1568, 2349, 3136, 4699], [0.6, 0.45, 0.35, 0.2], [1, 0.5, 0.35, 0.2]) * np.minimum(1, t_(d) / 0.01), 0.45)

# question-mark blips
for i in range(3):
    d = 0.12
    write(f'blip-{i}', np.sin(2 * np.pi * (700 + 300 * i) * t_(d)) * np.exp(-t_(d) / 0.03) + 0.3 * glitch(d), 0.35)

# ---------------------------------------------------------------- riser (pure noise, no synth tones)
d = 2.0
t = t_(d)
riser = sweep_filter(noise(d), 200, 9000, 'band', 0.8, 80) * (t / d) ** 2.2
riser += 0.4 * hp(noise(d), 5000) * (t / d) ** 4 * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (4 + 30 * (t / d) ** 2) * t)))
write('riser', riser, 0.75)

# orbit swishes (passes by)
write('orbit-pass', whoosh(0.3, 600, 2500, 1.0), 0.4)
print('done ->', os.path.abspath(OUT))
