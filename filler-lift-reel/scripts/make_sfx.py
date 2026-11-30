"""Synthesise the reel's subtle sound effects (no third-party samples, so no licensing questions).

    python3 scripts/make_sfx.py public/sfx
"""
import sys, os
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
rng = np.random.default_rng(7)
out = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
os.makedirs(out, exist_ok=True)

def t(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)
def norm(x, peak_db): return x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
def verb(x, decay=0.35, mix=0.18):
    ir_t = t(decay); ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / (decay / 5)); ir = lp(ir, 6000)
    dry = np.pad(x, (0, len(ir_t))); wet = np.convolve(x, ir)[: len(dry)]; wet = np.pad(wet, (0, len(dry) - len(wet)))
    return dry + mix * wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max()
def stereo(x, width=0.0):
    d = int(SR * 0.0007 * width)
    return np.stack([x, np.pad(x, (d, 0))[: len(x)]], 1)
def save(name, x, peak_db):
    if x.ndim == 1: x = stereo(x)
    x = norm(x, peak_db)
    fade = int(SR * 0.004); x[:fade] *= np.linspace(0, 1, fade)[:, None]; x[-fade * 4:] *= np.linspace(1, 0, fade * 4)[:, None]
    wavfile.write(f"{out}/{name}.wav", SR, (x * 32767).astype(np.int16))

# hit: deep, soft cinematic impact for the hook
tt = t(1.1); f = 62 * np.exp(-tt * 2.2) + 38
sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
click = hp(rng.standard_normal(len(tt)), 2500) * np.exp(-tt * 90) * 0.35
body = lp(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 9) * 0.5
save("hit", verb(sub + click + body, 0.9, 0.22), -3)

# whoosh: band-passed noise sweeping upward, bell envelope (photo reveals)
def whoosh(d, lo, hi, seed):
    r = np.random.default_rng(seed); tt = t(d); n = r.standard_normal(len(tt)); y = np.zeros_like(n)
    blocks = 24; L = len(n) // blocks
    for k in range(blocks):
        c = lo * (hi / lo) ** (k / blocks); seg = bp(n[max(0, k * L - 2000):(k + 1) * L], c * 0.6, min(c * 1.6, 20000))
        y[k * L:(k + 1) * L] = seg[-L:]
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2.2
    return lp(y * env, 9000)
save("whoosh", verb(whoosh(0.42, 350, 4200, 1), 0.4, 0.12), -9)
save("whoosh_soft", verb(whoosh(0.32, 500, 3000, 2), 0.3, 0.1), -12)

# swoosh_big: longer airy pass for the full-screen B-roll in/out
w = whoosh(0.7, 200, 6000, 3) + 0.5 * whoosh(0.7, 300, 2500, 4)
save("swoosh_big", verb(w, 0.6, 0.18), -7)

# paper: short dry rustle for cut-out photos settling
tt = t(0.22); n = rng.standard_normal(len(tt)); crackle = (rng.random(len(tt)) > 0.985) * rng.standard_normal(len(tt)) * 3
p = bp(n * (0.4 + 0.6 * np.abs(np.sin(tt * 90))) + crackle, 1800, 9000) * np.exp(-tt * 14)
save("paper", p, -14)

# pop: soft rounded pop for text slams / dots
tt = t(0.12); f = 520 * np.exp(-tt * 18) + 300
pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 38) + hp(rng.standard_normal(len(tt)), 3000) * np.exp(-tt * 400) * 0.25
save("pop", verb(pop, 0.2, 0.08), -12)

# tick: tiny UI tick for the face-thirds ruler and label lines
tt = t(0.05); tick = np.sin(2 * np.pi * 2600 * tt) * np.exp(-tt * 140) + np.sin(2 * np.pi * 4100 * tt) * np.exp(-tt * 220) * 0.4
save("tick", tick, -17)

# draw: soft rising pen-line for arrows and leader lines
tt = t(0.35); f = 900 + 1200 * tt / 0.35
dr = bp(rng.standard_normal(len(tt)), 2500, 7000) * (np.sin(np.pi * tt / 0.35) ** 1.5) * 0.6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.05 * np.sin(np.pi * tt / 0.35)
save("draw", dr, -18)

# chime: gentle bell for the recap card
tt = t(1.6); ch = sum(a * np.sin(2 * np.pi * fr * tt) * np.exp(-tt * d) for fr, a, d in [(1046.5, 1, 2.6), (1568, 0.55, 3.2), (2093, 0.3, 4.5), (2637, 0.15, 6)])
save("chime", verb(ch * (1 - np.exp(-tt * 400)), 1.2, 0.25), -11)
print("ok", sorted(os.listdir(out)))
