"""Synthesises every sound effect with numpy (no samples, no music, royalty-free) into public/sfx/*.wav.
python3 scripts/make_sfx.py
If ElevenLabs SFX are approved, scripts/make_sfx_elevenlabs.py writes files with the same names over these.
"""
import pathlib, wave
import numpy as np

SR = 48000
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/sfx'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1971)

def t(d): return np.arange(int(d * SR)) / SR
def env(d, a=0.002, decay=0.2):
    x = t(d); return np.minimum(x / a, 1) * np.exp(-x / decay)
def noise(d): return rng.standard_normal(int(d * SR))
def lp(x, c):   # one-pole low-pass, c in Hz
    a = np.exp(-2 * np.pi * c / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y
def lp_fast(x, c, n=2):
    for _ in range(n): x = lp(x, c)
    return x
def hp(x, c): return x - lp(x, c)
def bp(x, lo, hi): return hp(lp(x, hi), lo)
def mix(d, *parts):
    y = np.zeros(int(d * SR))
    for at, s in parts:
        i = int(at * SR); n = min(len(s), len(y) - i)
        if n > 0: y[i:i + n] += s[:n]
    return y
def metal(d, f0, ratios=(1, 2.76, 5.40, 8.93, 13.34), decay=0.35, bright=1.0):
    x = t(d); y = sum((bright ** k) * np.sin(2 * np.pi * f0 * r * x + rng.uniform(0, 6)) * np.exp(-x / (decay / (1 + 0.6 * k)))
                      for k, r in enumerate(ratios))
    return y * np.minimum(x / 0.0008, 1)
def reverb(x, room=0.25, wet=0.25):
    ir = noise(room * 2) * np.exp(-t(room * 2) / room * 3); ir = lp(ir, 5000); ir /= np.abs(ir).sum() ** 0.5 * 4
    y = np.convolve(x, ir)[:len(x) + int(room * SR)]
    return np.concatenate([x, np.zeros(len(y) - len(x))]) * (1 - wet) + y * wet
def save(name, y, peak=0.89):
    y = y / (np.abs(y).max() + 1e-9) * peak
    fade = min(len(y) // 4, int(0.01 * SR)); y[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
    print(f'{name:14s} {len(y) / SR:5.2f}s')

# heavy vault door: low thump + latch clank + bolt rattle + room
thump = lp_fast(noise(1.2), 140) * env(1.2, 0.004, 0.18) * 6 + np.sin(2 * np.pi * 52 * t(1.2)) * env(1.2, 0.003, 0.25)
clank = metal(0.8, 310, decay=0.18, bright=0.7) * 0.35 + bp(noise(0.8), 800, 3000) * env(0.8, 0.001, 0.03) * 0.6
save('vault-clunk', reverb(mix(1.6, (0, thump), (0.02, clank), (0.16, clank * 0.4)), 0.6, 0.35))

def clink(f, d=0.6, v=1.0): return metal(d, f, (1, 2.32, 4.25, 6.63), decay=0.22, bright=0.8) * v + hp(noise(d), 4000) * env(d, 0.0005, 0.006) * 0.4 * v
save('coin-clink', reverb(mix(0.9, (0, clink(2350)), (0.07, clink(2890, v=0.6)), (0.13, clink(2600, v=0.35))), 0.2, 0.2))
x = t(2.2); spin = np.sin(2 * np.pi * (2100 + 30 * np.sin(2 * np.pi * x * (3 + 9 * x))) * x) * np.exp(-x / 0.8)
save('coin-ring', reverb(spin * 0.6 + mix(2.2, (0, clink(3100, 2.2, 0.5))), 0.3, 0.25))

# cash register: key clacks, drawer slide/bump, bell ding, coins
keys = mix(0.4, *[(i * 0.06, bp(noise(0.05), 1500, 6000) * env(0.05, 0.0005, 0.008)) for i in range(3)])
drawer = bp(noise(0.35), 300, 2000) * np.linspace(0.2, 1, int(0.35 * SR)) * 0.4
bump = lp_fast(noise(0.3), 300) * env(0.3, 0.002, 0.05) * 3
bell = metal(1.5, 1760, (1, 2.0, 3.01, 4.17), decay=0.6, bright=0.5)
save('cha-ching', reverb(mix(1.8, (0, keys), (0.15, drawer), (0.48, bump), (0.47, bell), (0.55, clink(2600, v=0.5)), (0.62, clink(3000, v=0.4))), 0.3, 0.25))
save('coin-cascade', reverb(mix(1.8, *[(rng.uniform(0, 1.2), clink(rng.uniform(2000, 3600), 0.4, rng.uniform(0.2, 0.7))) for _ in range(40)]), 0.3, 0.3))

# paper rustle: crackly band-passed noise bursts
d = 0.9; base = bp(noise(d), 1200, 7000); g = np.zeros(int(d * SR))
for _ in range(22):
    i = int(rng.uniform(0, d - 0.08) * SR); n = int(rng.uniform(0.01, 0.07) * SR); g[i:i + n] += np.hanning(n) * rng.uniform(0.3, 1)
save('paper-rustle', base * lp(g, 60) * np.hanning(len(g)) ** 0.3, 0.7)

def whoosh(d, f0, f1, peak_at=0.6):
    x = t(d); y = noise(d); out = np.zeros_like(y); s = 0.0
    fc = f0 * (f1 / f0) ** (x / d)
    a = np.exp(-2 * np.pi * fc / SR)
    for i in range(len(y)): s = (1 - a[i]) * y[i] + a[i] * s; out[i] = s
    shape = np.where(x < peak_at * d, (x / (peak_at * d)) ** 2, np.exp(-(x - peak_at * d) / (0.12 * d)))
    return hp(out, 150) * shape
save('whoosh', whoosh(0.6, 400, 3500), 0.75)
save('whoosh-down', whoosh(0.7, 3000, 250), 0.75)

tick = lambda v=1: (bp(noise(0.06), 2500, 8000) * env(0.06, 0.0003, 0.006) + metal(0.06, 3200, (1, 1.8), 0.012) * 0.3) * v
save('scale-tick', reverb(mix(0.8, (0, tick()), (0.05, lp_fast(noise(0.3), 400) * env(0.3, 0.002, 0.04))), 0.2, 0.2), 0.7)
save('clock-tick', reverb(mix(6.0, *[(i * 0.5, tick(1 if i % 2 else 0.75)) for i in range(12)]), 0.35, 0.3), 0.6)
save('cup-clink', reverb(mix(0.8, (0, metal(0.6, 1850, (1, 2.53, 4.6), 0.12, 0.6) + bp(noise(0.6), 2000, 8000) * env(0.6, 0.0005, 0.004))), 0.2, 0.2), 0.6)

# rain on a window: dense droplets + soft wash; wind: slowly swept noise
d = 6.5; wash = lp_fast(hp(noise(d), 500), 6000) * 0.25; drops = np.zeros(int(d * SR))
for _ in range(1400):
    i = int(rng.uniform(0, d - 0.02) * SR); n = int(0.004 * SR); drops[i:i + n] += np.hanning(n) * rng.uniform(-1, 1)
r = wash + hp(drops, 1500) * 0.8; r *= np.minimum(t(d) / 0.8, 1) * np.minimum((d - t(d)) / 0.8, 1)
save('rain', r, 0.6)
d = 5.0; x = t(d); w = noise(d); fc = 500 + 350 * np.sin(2 * np.pi * x / 3.7) + 150 * np.sin(2 * np.pi * x / 1.3)
out = np.zeros_like(w); s = 0.0
for i in range(len(w)): a = np.exp(-2 * np.pi * fc[i] / SR); s = (1 - a) * w[i] + a * s; out[i] = s
save('wind', out * (0.6 + 0.4 * np.sin(2 * np.pi * x / 2.9)) * np.minimum(x / 1.0, 1) * np.minimum((d - x) / 1.0, 1), 0.5)

# gold bar thud on wood: deep body + woody knock + short metal tick
x = t(1.4)
body = np.sin(2 * np.pi * (70 + 40 * np.exp(-x / 0.03)) * x) * np.exp(-x / 0.22) * 1.2
knock = bp(noise(1.4), 150, 900) * env(1.4, 0.001, 0.05)
save('gold-thud', reverb(body + knock + metal(1.4, 1900, decay=0.25, bright=0.5) * 0.12, 0.5, 0.25))
