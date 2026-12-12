"""Synthesise every sound effect for the video from the cue sheet.

usage: python3 tools/sfx.py cues.json out.wav [duration]
No samples, no music, no voice: everything is generated from noise and sines.
"""
import json
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
rng = np.random.default_rng(7)


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR / 2 - 100)], 'bandpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def sweep_bp(x, fc, bw=0.8, block=256):
    """band-pass whose centre follows fc (array, one value per sample)"""
    y = np.zeros_like(x)
    zi = None
    for i in range(0, len(x), block):
        f = float(np.clip(fc[min(i, len(fc) - 1)], 60, SR / 2 - 2000))
        sos = butter(2, [f / (1 + bw), f * (1 + bw)], 'bandpass', fs=SR, output='sos')
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        y[i:i + block], zi = sosfilt(sos, x[i:i + block], zi=zi)
    return y


def env_ar(n, a, r, shape=2.0):
    t = np.arange(n) / SR
    e = np.where(t < a, (t / max(a, 1e-4)), np.exp(-(t - a) / max(r, 1e-4) * shape))
    return e


def hump(n, peak=0.5, p=1.5):
    u = np.linspace(0, 1, n)
    return np.where(u < peak, (u / peak) ** p, ((1 - u) / (1 - peak)) ** p)


def norm(x):
    m = np.max(np.abs(x)) + 1e-9
    return x / m


def sine(f, d, ph=0):
    t = t_axis(d)
    if np.ndim(f):
        return np.sin(2 * np.pi * np.cumsum(f) / SR + ph)
    return np.sin(2 * np.pi * f * t + ph)


def partials(f0, ratios, d, decays, amps=None):
    t = t_axis(d)
    out = np.zeros_like(t)
    for i, r in enumerate(ratios):
        a = 1 if amps is None else amps[i]
        out += a * np.sin(2 * np.pi * f0 * r * t + rng.random() * 6) * np.exp(-t / decays[i % len(decays)])
    return out


# ------------------------------------------------------------------ effects
def fx_snap(p):
    d = 0.12
    n = int(d * SR)
    click = hp(noise(d), 2500) * env_ar(n, 0.0005, 0.006)
    thump = sine(np.linspace(180, 70, n), d) * env_ar(n, 0.001, 0.04)
    return norm(click * 0.8 + thump * 0.7) * 0.8


def fx_slide(p):
    d = p.get('dur', 0.6)
    n = int(d * SR)
    x = noise(d)
    fc = np.linspace(1800, 3600, n)
    y = sweep_bp(x, fc, 0.9)
    grain = 0.7 + 0.3 * lp(np.abs(noise(d)), 30)
    return norm(y * hump(n, 0.35, 1.3) * grain) * 0.55


def fx_flip(p):
    d = 0.55
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    fc = 500 + 2600 * np.sin(np.pi * u) ** 1.5
    y = sweep_bp(noise(d), fc, 0.7)
    flutter = 0.65 + 0.35 * np.sin(2 * np.pi * (18 + 14 * u) * t_axis(d))
    y = y * hump(n, 0.45, 1.6) * flutter
    tail = np.zeros(n)
    s = fx_snap({}) * 0.35
    k = int(0.43 * SR)
    tail[k:k + len(s)] = s[: n - k]
    return norm(y) * 0.6 + tail


def fx_whoosh(p):
    d = p.get('dur', 0.7)
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    fc = 300 + 2200 * np.sin(np.pi * u) ** 2
    y = sweep_bp(noise(d), fc, 1.0) * hump(n, 0.55 if not p.get('rev') else 0.8, 2)
    return norm(y) * 0.6


def fx_cloth(p):
    d = p.get('dur', 0.9)
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    fc = 220 + 1100 * np.sin(np.pi * u) ** 1.3
    y = sweep_bp(noise(d), fc, 1.2)
    flap = 0.6 + 0.4 * np.sin(2 * np.pi * 11 * t_axis(d) + 3 * u)
    return norm(y * hump(n, 0.5, 1.4) * flap) * 0.8


def fx_roll(p):
    d = 0.32
    n = int(d * SR)
    y = bp(noise(d), 900, 3200) * (0.55 + 0.45 * np.sin(2 * np.pi * 38 * t_axis(d))) * hump(n, 0.3)
    return norm(y) * 0.35


def fx_scratch(p):
    d = p.get('dur', 1.0)
    n = int(d * SR)
    x = bp(noise(d), 2200, 7500)
    # quill strokes: irregular bursts
    strokes = np.zeros(n)
    t = 0.0
    while t < d:
        L = 0.04 + rng.random() * 0.09
        a, b = int(t * SR), int(min(d, t + L) * SR)
        strokes[a:b] = hump(b - a, 0.3 + rng.random() * 0.4, 1.2) * (0.5 + rng.random() * 0.5)
        t += L + rng.random() * 0.05
    y = x * lp(strokes, 120) * hump(n, 0.15, 0.5)
    return norm(y) * 0.45


def fx_shimmer(p):
    d = p.get('dur', 0.8) + 1.2
    t = t_axis(d)
    out = np.zeros_like(t)
    f = p.get('f', 1200)
    for i in range(18):
        on = (i / 18 if p.get('sweep') else rng.random()) * p.get('dur', 0.8)
        ff = f * (1.5 + (i / 18 * 4 if p.get('sweep') else rng.random() * 4))
        e = np.where(t > on, np.exp(-(t - on) / 0.35), 0) * np.clip((t - on) / 0.01, 0, 1)
        out += np.sin(2 * np.pi * ff * t) * e * (0.6 + rng.random() * 0.4)
    air = hp(noise(d), 6000) * env_ar(len(t), 0.2, 0.6) * 0.15
    return norm(out + air) * 0.4


def fx_bloom(p):
    notes = [784, 880, 988, 1175]
    f = notes[p.get('note', 0) % len(notes)] if 'note' in p else 660
    d = 1.6
    t = t_axis(d)
    y = partials(f, [1, 2, 3.01, 4.2], d, [0.7, 0.4, 0.25, 0.15], [1, 0.4, 0.2, 0.1])
    y *= np.clip(t / 0.015, 0, 1)
    air = bp(noise(d), 3000, 9000) * env_ar(len(t), 0.05, 0.3) * 0.15
    return norm(y + air) * 0.45


def fx_ring(p):
    d = 1.8
    t = t_axis(d)
    f = p.get('f', 440)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5 * t)
    y = np.sin(2 * np.pi * np.cumsum(f * vib) / SR) * np.exp(-t / 0.6)
    y += 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.3)
    y += 0.2 * np.sin(2 * np.pi * f * (5.4 if p.get('cold') else 4.1) * t) * np.exp(-t / 0.2)
    y *= np.clip(t / 0.004, 0, 1)
    # pulse swell (ornamental ring expanding)
    y *= 0.7 + 0.3 * np.sin(2 * np.pi * 3 * t)
    return norm(y) * 0.5


def fx_clink(p):
    d = 0.7
    f0 = 2300 + rng.random() * 1100
    y = partials(f0, [1, 2.32, 4.25, 6.63], d, [0.22, 0.12, 0.07, 0.05], [1, 0.6, 0.4, 0.25])
    y += hp(noise(d), 4000) * env_ar(len(y), 0.0003, 0.004) * 0.6
    # bounce
    k = int((0.07 + rng.random() * 0.05) * SR)
    y2 = np.zeros_like(y)
    y2[k:] = y[: len(y) - k] * 0.4
    return norm(y + y2) * 0.5


def fx_rustle(p):
    d = p.get('dur', 0.8)
    n = int(d * SR)
    x = bp(noise(d), 1200, 6500)
    grains = np.zeros(n)
    for _ in range(int(d * 90)):
        L = int((0.005 + rng.random() * 0.02) * SR)
        a = int(rng.random() * (n - L - 1))
        grains[a:a + L] += hump(L, 0.2) * rng.random()
    return norm(x * grains * hump(n, 0.4, 0.8)) * 0.4


def fx_whisper(p):
    """airy, wordless breathy whisper: formant-filtered noise in soft bursts"""
    d = p.get('dur', 1.0)
    n = int(d * SR)
    r = np.random.default_rng(100 + p.get('seed', 0))
    warm = p.get('warm', 1)
    base = noise(d)
    env = np.zeros(n)
    t = 0.05
    while t < d - 0.1:
        L = 0.12 + r.random() * 0.22
        a, b = int(t * SR), int(min(d, t + L) * SR)
        env[a:b] += hump(b - a, 0.35, 1.5) * (0.6 + r.random() * 0.4)
        t += L * 0.8 + r.random() * 0.06
    env = lp(env, 40)
    u = np.linspace(0, 1, n)
    f1 = (900 if warm else 1500) + 500 * np.sin(2 * np.pi * (1.7 + r.random()) * u * d)
    breath = sweep_bp(base, f1, 0.35) + 0.6 * sweep_bp(noise(d), f1 * 2.4, 0.3)
    hiss = hp(noise(d), 5500 if warm else 6500) * (0.35 if warm else 0.55)
    y = (breath + hiss) * env
    return norm(y) * 0.55


def fx_rise(p):
    d = p.get('dur', 3.0)
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    f = 180 * 2 ** (u * 2.2)
    tone = sine(f, d) * 0.5 + sine(f * 2, d) * 0.15
    steps = (np.floor(u * 12) % 2) * 0.1
    riser = bp(noise(d), 800, 5000) * u ** 2 * 0.25
    return norm((tone * (1 + steps) + riser) * hump(n, 0.85, 1.2)) * 0.35


def fx_fall(p):
    d = p.get('dur', 1.2)
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    f = 900 * 2 ** (-u * 2.8) * (1 + 0.03 * np.sin(2 * np.pi * 7 * u * d))
    return norm(sine(f, d) * hump(n, 0.1, 1.0) + bp(noise(d), 300, 1500) * hump(n, 0.2) * 0.3) * 0.4


def fx_heartbeat(p):
    d = p.get('dur', 7)
    out = np.zeros(int((d + 0.5) * SR))
    t = 0.0
    while t < d:
        bpm = p['bpm0'] + (p['bpm1'] - p['bpm0']) * t / d
        for off, amp in ((0, 1.0), (0.22, 0.6)):
            L = 0.22
            n = int(L * SR)
            f = np.linspace(68, 40, n)
            b = sine(f, L) * env_ar(n, 0.004, 0.09) + lp(noise(L), 120) * env_ar(n, 0.002, 0.04) * 0.4
            a = int((t + off) * SR)
            out[a:a + n] += b * amp * (0.6 + 0.4 * t / d)
        t += 60 / bpm
    return norm(lp(out, 300)) * 0.8


def fx_crack(p):
    d = 1.4
    t = t_axis(d)
    n = len(t)
    y = hp(noise(d), 3000) * env_ar(n, 0.0005, 0.01) * 1.2
    for _ in range(26):
        a = int((0.005 + rng.random() ** 1.8 * 0.4) * SR)
        L = int(0.003 * SR)
        y[a:a + L] += hp(noise(0.003), 2000)[:L] * (0.3 + rng.random() * 0.6)
    glass = partials(2900, [1, 1.47, 2.13, 2.9, 3.71], d, [0.5, 0.35, 0.25, 0.2, 0.15], [0.5, 0.4, 0.35, 0.25, 0.2])
    thump = sine(np.linspace(110, 40, n), d) * env_ar(n, 0.002, 0.12)
    return norm(y + glass * 0.35 + thump * 0.6) * 0.95


def fx_pop(p):
    d = 0.15
    n = int(d * SR)
    return norm(sine(np.linspace(500, 950, n), d) * env_ar(n, 0.002, 0.04)) * 0.35


def fx_parchment(p):
    d = p.get('dur', 0.8)
    n = int(d * SR)
    crinkle = np.zeros(n)
    for _ in range(int(d * 160)):
        a = int(rng.random() * (n - 400))
        L = int((0.001 + rng.random() * 0.006) * SR)
        crinkle[a:a + L] += hp(noise((L + 4) / SR), 1500)[:L] * rng.random()
    body = bp(noise(d), 400, 2200) * hump(n, 0.3) * 0.4
    return norm((crinkle + body) * hump(n, 0.2, 0.6)) * 0.55


def fx_stamp(p):
    d = 0.6
    n = int(d * SR)
    thud = sine(np.linspace(85, 42, n), d) * env_ar(n, 0.002, 0.14)
    knock = lp(noise(d), 500) * env_ar(n, 0.001, 0.03) * 0.8
    squish = bp(noise(d), 300, 1200) * env_ar(n, 0.02, 0.08) * 0.25
    return norm(thud + knock + squish)


def fx_ignite(p):
    d = 0.9
    n = int(d * SR)
    strike = bp(noise(d), 2000, 7000) * env_ar(n, 0.002, 0.05) * 0.8
    whoof = lp(noise(d), 700) * hump(n, 0.25, 1.4) * 0.9
    pops = np.zeros(n)
    for _ in range(6):
        a = int((0.05 + rng.random() * 0.6) * SR)
        L = int(0.002 * SR)
        pops[a:a + L] += hp(noise(0.002), 1500)[:L] * rng.random()
    return norm(strike + whoof + pops) * 0.6


def fx_crackleBed(p):
    d = p.get('dur', 35)
    n = int(d * SR)
    out = lp(noise(d), 400) * 0.02
    t = 0.0
    while t < d:
        t += rng.exponential(0.35)
        a = int(t * SR)
        L = int((0.0015 + rng.random() * 0.003) * SR)
        if a + L >= n:
            break
        out[a:a + L] += bp(noise(L / SR + 0.01), 1200, 6000)[:L] * (0.1 + rng.random() ** 3 * 0.9)
    return norm(out) * 0.18


def fx_chime(p):
    d = 3.2
    t = t_axis(d)
    out = np.zeros_like(t)
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0]):
        on = i * 0.06
        e = np.where(t > on, np.exp(-(t - on) / (1.4 - i * 0.12)), 0) * np.clip((t - on) / 0.004, 0, 1)
        out += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-(t - on) / 0.3)) * e * (1 - i * 0.08)
    sh = fx_shimmer({'dur': 1.0, 'f': 2000, 'sweep': 1})
    out[: len(sh)] += sh * 0.6
    return norm(out) * 0.8


FX = {k[3:]: v for k, v in globals().items() if k.startswith('fx_')}


def main():
    cues = json.load(open(sys.argv[1]))
    dur = float(sys.argv[3]) if len(sys.argv) > 3 else 36.0
    L = np.zeros(int((dur + 4) * SR))
    R = np.zeros_like(L)
    for t, typ, p in cues:
        y = FX[typ](p) * p.get('gain', 1)
        pan = p.get('pan', 0)
        gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        a = int(t * SR)
        b = min(len(L), a + len(y))
        L[a:b] += y[: b - a] * gl * 1.41
        R[a:b] += y[: b - a] * gr * 1.41
    # small room reverb so effects sit together
    ir_t = t_axis(1.3)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.32)
    ir = lp(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = 0.16
    L2 = L + wet * fftconvolve(L, ir)[: len(L)]
    R2 = R + wet * fftconvolve(R, np.roll(ir, 37))[: len(R)]
    st = np.stack([L2, R2], 1)[: int(dur * SR)]
    st = np.tanh(st * 1.1) / np.tanh(1.1)
    st *= 0.89 / (np.max(np.abs(st)) + 1e-9)
    fade = int(0.4 * SR)
    st[-fade:] *= np.linspace(1, 0, fade)[:, None]
    import wave
    with wave.open(sys.argv[2], 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())
    print('wrote', sys.argv[2], len(cues), 'cues')


if __name__ == '__main__':
    main()
