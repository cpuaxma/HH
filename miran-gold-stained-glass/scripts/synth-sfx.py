"""Synthesizes every sound effect (royalty-free by construction, no samples, no musical notes).
Inharmonic partials for glass/metal, filtered noise for wind/fire/whoosh/rumble. Writes public/sfx/*.wav (48 kHz mono)."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
from pathlib import Path

SR = 48000
OUT = Path(__file__).resolve().parent.parent / 'public' / 'sfx'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1971)

def t_(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))
def bp(x, lo, hi, o=4): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=4): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=4): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(n, a, d):
    """attack a seconds, exponential decay constant d seconds"""
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def place(buf, x, at):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n]
def norm(x, peak=0.9): return x / (np.abs(x).max() + 1e-9) * peak
def save(name, x): wavfile.write(OUT / f'{name}.wav', SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))

def partials(f0, ratios, decays, d, amps=None):
    t = t_(d); y = np.zeros_like(t)
    for i, (r, dc) in enumerate(zip(ratios, decays)):
        a = 1 if amps is None else amps[i]
        y += a * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6.28)) * np.exp(-t / dc)
    return y

def glass_strike(f0, scale=1.0):
    y = partials(f0, [1, 2.32, 4.25, 6.63], [0.22 * scale, 0.12 * scale, 0.07 * scale, 0.04 * scale], 0.7, [1, 0.6, 0.35, 0.2])
    click = hp(noise(0.004), 4000) * 0.3
    y[:len(click)] += click
    return y

def tinkle(n=7, spread=0.38, lo=2300, hi=4600):
    out = np.zeros(int(SR * (spread + 0.8)))
    for i in range(n):
        place(out, glass_strike(rng.uniform(lo, hi), rng.uniform(0.6, 1.2)) * rng.uniform(0.4, 1.0), rng.uniform(0, spread))
    return norm(out)

def coin_hit(scale=1.0):
    f0 = rng.uniform(3400, 5200)
    y = partials(f0, [1, 1.47, 2.09, 2.56, 3.13], [0.30, 0.18, 0.12, 0.08, 0.05], 0.6, [1, 0.8, 0.5, 0.4, 0.3]) * scale
    y[:240] += hp(noise(0.005), 2500) * 0.6 * scale
    return y

def coin():
    out = np.zeros(int(SR * 0.9))
    place(out, coin_hit(), 0)
    place(out, coin_hit(0.45), 0.075)
    place(out, coin_hit(0.2), 0.13)
    return norm(out)

def coins_pour():
    out = np.zeros(int(SR * 1.6))
    for i in range(30):
        at = (i / 30) ** 1.2 * 0.95 + rng.uniform(0, 0.03)
        place(out, coin_hit(rng.uniform(0.3, 1.0) * (1 - i / 45)), at)
    return norm(out)

def chaching():
    out = np.zeros(int(SR * 1.4))
    thunk = np.sin(2 * np.pi * 110 * t_(0.12)) * np.exp(-t_(0.12) / 0.03)
    thunk[:int(SR * 0.05)] += lp(noise(0.05), 400) * env(int(SR * 0.05), 0.001, 0.015) * 2
    clack = bp(noise(0.02), 1800, 4200) * env(int(SR * 0.02), 0.0005, 0.005)
    place(out, thunk, 0); place(out, clack, 0.004)
    drawer = bp(noise(0.26), 900, 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 32 * t_(0.26))) * env(int(SR * 0.26), 0.02, 0.1) * 0.5
    place(out, drawer, 0.07)
    bell = partials(2150, [1, 1.59, 2.14, 2.83, 3.5], [0.55, 0.35, 0.25, 0.15, 0.1], 1.1, [1, 0.6, 0.5, 0.3, 0.2])
    place(out, bell * 0.9, 0.12)
    for k in range(6): place(out, coin_hit(0.35), 0.16 + k * 0.045 + rng.uniform(0, 0.02))
    return norm(out)

def crack():
    out = np.zeros(int(SR * 0.6))
    gaps = np.cumsum(rng.uniform(0.004, 0.03, 14))
    for i, g in enumerate(gaps):
        c = hp(noise(0.004), 1500) * env(int(SR * 0.004), 0.0002, 0.0015) * (1.2 - i / 16)
        place(out, c, g * 0.9)
    snap = hp(noise(0.12), 2500) * env(int(SR * 0.12), 0.0005, 0.03)
    place(out, snap * 1.4, 0)
    thump = lp(noise(0.15), 180) * env(int(SR * 0.15), 0.001, 0.04) * 3
    place(out, thump, 0)
    return norm(out)

def shatter():
    out = np.zeros(int(SR * 1.8))
    burst = hp(noise(0.6), 1800) * env(int(SR * 0.6), 0.002, 0.12)
    place(out, burst * 0.9, 0)
    for i in range(46):
        at = rng.exponential(0.25)
        if at < 1.3: place(out, glass_strike(rng.uniform(2000, 6000), rng.uniform(0.3, 0.8)) * rng.uniform(0.15, 0.6) * (1 - at / 1.6), at)
    return norm(out)

def wind(d=5.0):
    n = int(SR * d); t = t_(d)
    y = np.zeros(n)
    for lo, hi, rate, ph in [(180, 500, 0.23, 0), (400, 1100, 0.31, 1.7), (900, 2200, 0.17, 3.1)]:
        band = bp(noise(d), lo, hi, 2)
        y += band * (0.55 + 0.45 * np.sin(2 * np.pi * rate * t + ph)) ** 2
    y += lp(noise(d), 120) * 0.8
    fade = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return norm(y * fade, 0.8)

def tick(f=3000, res=1900):
    c = bp(noise(0.005), f * 0.7, f * 1.3) * env(int(SR * 0.005), 0.0002, 0.0015)
    r = np.sin(2 * np.pi * res * t_(0.03)) * np.exp(-t_(0.03) / 0.006) * 0.5
    y = np.zeros(int(SR * 0.05)); y[:len(c)] += c; y[:len(r)] += r
    return norm(y)

def rumble(d=2.2):
    t = t_(d)
    brown = np.cumsum(noise(d)); brown = hp(brown, 15, 2); brown = lp(brown, 95)
    am = 0.6 + 0.4 * np.sin(2 * np.pi * (7 + 2 * np.sin(2 * np.pi * 0.5 * t)) * t)
    sub = np.sin(2 * np.pi * (36 + 4 * np.sin(2 * np.pi * 0.9 * t)) * t) * 0.35
    e = np.minimum(1, t / 0.9) * np.minimum(1, (d - t) / 0.7)
    return norm((norm(brown) * am + sub) * e)

def breath(d=1.4):
    t = t_(d)
    y = bp(noise(d), 250, 1600, 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 26 * t))
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return norm(y * e)

def roar(d=1.7):
    t = t_(d)
    f0 = 85 + 25 * np.sin(2 * np.pi * 0.7 * t) + rng.normal(0, 4, len(t)).cumsum() * 0.002
    saw = 2 * ((np.cumsum(f0) / SR) % 1) - 1
    src = saw * 0.5 + noise(d) * 0.8
    y = bp(src, 250, 420, 2) + bp(src, 650, 1000, 2) * 0.8 + bp(src, 1300, 2000, 2) * 0.4
    y *= 0.6 + 0.4 * np.sin(2 * np.pi * 38 * t)
    e = np.minimum(1, t / 0.12) * np.exp(-np.maximum(0, t - 0.6) / 0.5)
    return norm(y * e)

def fire(d=3.1):
    t = t_(d)
    y = bp(noise(d), 300, 2600, 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.3 * t))
    y += lp(noise(d), 200) * 0.6
    for _ in range(int(d * 22)):
        c = hp(noise(0.003), 2500) * env(int(SR * 0.003), 0.0001, 0.001) * rng.uniform(0.5, 2)
        place(y, c, rng.uniform(0, d - 0.01))
    e = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.5)
    return norm(y * e)

def whoosh(d=0.5):
    t = t_(d); x = noise(d)
    lo, mid, hi = bp(x, 300, 800, 2), bp(x, 800, 2000, 2), bp(x, 2000, 5000, 2)
    k = t / d
    sweep = np.sin(np.pi * k)
    y = lo * (1 - k) + mid * sweep + hi * np.maximum(0, 1 - abs(k - 0.55) * 3)
    e = np.sin(np.pi * k) ** 2
    return norm(y * e)

def thud():
    d = 0.9; t = t_(d)
    f = 72 * np.exp(-t / 0.4) + 46
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22)
    hit = lp(noise(d), 600) * env(len(t), 0.0005, 0.02) * 1.5
    ring = partials(820, [1, 2.76, 5.4], [0.35, 0.2, 0.1], d, [0.25, 0.15, 0.08])
    return norm(body + hit + ring)

def body_thud():
    d = 0.3; t = t_(d)
    return norm(lp(noise(d), 160) * env(len(t), 0.001, 0.05) + np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.06) * 0.5)

def scroll():
    d = 0.8; t = t_(d)
    grains = np.zeros(len(t))
    for _ in range(90):
        g = bp(noise(0.012), 2000, 6500, 2) * np.hanning(int(SR * 0.012))
        place(grains, g * rng.uniform(0.2, 1), rng.uniform(0, d - 0.02))
    e = np.sin(np.pi * np.clip(t / d, 0, 1))
    return norm(grains * e)

def cup():
    y = partials(2850, [1, 2.31, 3.93], [0.12, 0.07, 0.04], 0.4, [1, 0.5, 0.3])
    y[:192] += hp(noise(0.004), 3000)[:192] * 0.4
    return norm(y)

SOUNDS = {
    'tinkle': lambda: tinkle(), 'tinkle_small': lambda: tinkle(3, 0.2, 3200, 5200), 'coin': coin, 'coins_pour': coins_pour,
    'chaching': chaching, 'crack': crack, 'shatter': shatter, 'wind': wind, 'tick': lambda: tick(3000, 1900), 'tock': lambda: tick(2200, 1250),
    'rumble': rumble, 'breath': breath, 'roar': roar, 'fire': fire, 'whoosh': whoosh, 'thud': thud, 'body_thud': body_thud,
    'scroll': scroll, 'cup': cup,
}
if __name__ == '__main__':
    for name, fn in SOUNDS.items():
        save(name, fn())
    print(f'{len(SOUNDS)} sounds -> {OUT}')
