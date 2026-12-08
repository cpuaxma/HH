"""Builds public/ from the brand files in ../assets and synthesises the SFX.

- public/logo-reversed.png: ../assets/logo-reversed.png recoloured from pure
  white to Cream (#FEF9EF) and cropped to its visible pixels plus a margin.
- public/music.mp3: copied from ../assets/music.mp3 when that file exists.
- public/sfx/{whoosh,thud,pop}.wav: short synthesised effects (no samples).

Usage: python3 scripts/prepare-assets.py
"""
import shutil
import wave
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT.parent / 'assets'
PUBLIC = ROOT / 'public'
CREAM = (0xFE, 0xF9, 0xEF)
SR = 44100

(PUBLIC / 'sfx').mkdir(parents=True, exist_ok=True)

# --- Logo ---------------------------------------------------------------
src = Image.open(ASSETS / 'logo-reversed.png').convert('RGBA')
alpha = src.getchannel('A')
x0, y0, x1, y1 = alpha.getbbox()
pad = 12
box = (max(0, x0 - pad), max(0, y0 - pad), min(src.width, x1 + pad), min(src.height, y1 + pad))
alpha = alpha.crop(box)
logo = Image.new('RGBA', alpha.size, CREAM + (0,))
logo.putalpha(alpha)
logo.save(PUBLIC / 'logo-reversed.png', optimize=True)
print('logo-reversed.png', logo.size)

# --- Music (optional) ---------------------------------------------------
music = ASSETS / 'music.mp3'
if music.exists():
    shutil.copy(music, PUBLIC / 'music.mp3')
    print('music.mp3 copied')
else:
    (PUBLIC / 'music.mp3').unlink(missing_ok=True)
    print('no ../assets/music.mp3: music slot stays silent')


# --- SFX ----------------------------------------------------------------
def write_wav(name, left, right=None):
    right = left if right is None else right
    data = np.stack([left, right], axis=1)
    peak = np.max(np.abs(data)) or 1.0
    data = (data / peak * 0.89 * 32767).astype(np.int16)
    with wave.open(str(PUBLIC / 'sfx' / name), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    print('sfx/' + name, f'{len(left) / SR:.2f}s')


def bandpass_sweep(x, f0, f1, q):
    """Time-varying biquad band-pass (RBJ), centre frequency glides f0 -> f1."""
    n = len(x)
    freqs = np.geomspace(f0, f1, n)
    y = np.zeros(n)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        w0 = 2 * np.pi * freqs[i] / SR
        alpha = np.sin(w0) / (2 * q)
        a0 = 1 + alpha
        b0, b2 = alpha / a0, -alpha / a0
        a1, a2 = -2 * np.cos(w0) / a0, (1 - alpha) / a0
        yi = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, x[i], y1, yi
        y[i] = yi
    return y


rng = np.random.default_rng(3)

# Whoosh: band-passed noise gliding upward, soft swell then quick release.
dur = 0.55
n = int(SR * dur)
t = np.arange(n) / SR
noise = rng.standard_normal(n)
body = bandpass_sweep(noise, 380, 2600, 1.4)
env = np.where(t < 0.28, (t / 0.28) ** 2, np.exp(-(t - 0.28) * 14))
sig = body * env
pan = np.linspace(0.25, 0.75, n)
write_wav('whoosh.wav', sig * np.cos(pan * np.pi / 2) * 1.4, sig * np.sin(pan * np.pi / 2) * 1.4)

# Thud: pitch-dropping sine + short low-passed click.
dur = 0.5
n = int(SR * dur)
t = np.arange(n) / SR
freq = 42 + 48 * np.exp(-t * 18)
phase = 2 * np.pi * np.cumsum(freq) / SR
tone = np.sin(phase) * np.exp(-t * 7.5)
click = np.convolve(rng.standard_normal(n) * np.exp(-t * 90), np.ones(24) / 24, mode='same')
write_wav('thud.wav', tone + 0.35 * click)

# Pop: tiny bright blip for check ticks.
dur = 0.12
n = int(SR * dur)
t = np.arange(n) / SR
freq = 1250 - 500 * (t / dur)
phase = 2 * np.pi * np.cumsum(freq) / SR
write_wav('pop.wav', np.sin(phase) * np.exp(-t * 45) * np.minimum(1, t * 2000))
