#!/usr/bin/env python3
"""Synthesise every sound effect locally (numpy + scipy, no samples, no downloads) and mix them into
one stereo track that follows src/timeline.json exactly.

Outputs
  public/sfx/<name>.wav      each effect on its own (for re-editing)
  public/audio/sfx-mix.wav   the full mix the composition plays (48 kHz, 16-bit, stereo)

Run:  python3 scripts/make_sfx.py
"""
import json
import os
import wave

import numpy as np
from scipy import signal

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIMELINE = os.path.join(ROOT, "src", "timeline.json")
SFX_DIR = os.path.join(ROOT, "public", "sfx")
MIX_PATH = os.path.join(ROOT, "public", "audio", "sfx-mix.wav")

rng = np.random.default_rng(20261212)


# ───────────────────────── helpers ─────────────────────────
def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="lowpass", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="highpass", fs=SR, output="sos"), x)


def sweep_lp(x, f0, f1):
    """Time-varying one-pole low-pass (smooth cutoff sweep) — the body of a whoosh."""
    n = len(x)
    fc = np.geomspace(f0, f1, n) if f0 > 0 and f1 > 0 else np.linspace(f0, f1, n)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty(n)
    s = 0.0
    for i in range(n):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def env_ad(n_or_dur, attack, decay_curve=4.0):
    n = n_or_dur if isinstance(n_or_dur, int) else int(n_or_dur * SR)
    a = max(1, int(attack * SR))
    e = np.ones(n)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    rest = n - a
    if rest > 0:
        e[a:] = np.exp(-np.linspace(0, decay_curve, rest))
    return e


def fade(x, fi=0.005, fo=0.02):
    x = x.copy()
    a, b = int(fi * SR), int(fo * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def norm(x, peak=0.9):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def stereo(x, pan=0.0, width=0.0):
    """pan -1..1 (constant power); width adds a tiny decorrelated delay on one side."""
    if np.ndim(pan) == 0:
        pan = np.full(len(x), pan)
    ang = (pan + 1) * np.pi / 4
    L = x * np.cos(ang)
    R = x * np.sin(ang)
    if width > 0:
        d = int(width * SR)
        R = np.concatenate([np.zeros(d), R[:-d]]) * 0.9 + R * 0.1
    return np.stack([L, R], axis=1)


def reverb(st, decay=1.2, mix=0.18, seed=1):
    """Small synthetic room: exponentially decaying filtered noise IR, decorrelated per channel."""
    r = np.random.default_rng(seed)
    n = int(decay * SR)
    out = st.copy()
    for ch in range(2):
        ir = r.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
        ir = lp(ir, 5000)
        ir[: int(0.012 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2))
        wet = signal.fftconvolve(st[:, ch], ir)[: len(st)]
        out[:, ch] = st[:, ch] * (1 - mix) + wet * mix
    return out


def pad_to(st, dur):
    n = int(dur * SR)
    if len(st) >= n:
        return st[:n]
    return np.concatenate([st, np.zeros((n - len(st), 2))])


# ───────────────────────── the sounds ─────────────────────────
# Each returns (stereo array, anchor_seconds): the anchor is the instant inside the sound that lines
# up with the event time (a whoosh's peak, a riser's end, an impact's attack).


def whoosh(dur=0.7, peak=0.32, f0=300, f1=3200, pan=(-0.6, 0.6), soft=1.0):
    t = tvec(dur)
    x = noise(dur)
    y = np.zeros(len(x))
    # piecewise cutoff sweep up to the peak and back down
    k = int(peak * SR)
    y[:k] = sweep_lp(x[:k], f0, f1)
    y[k:] = sweep_lp(x[k:], f1, f0 * 0.7)
    y = hp(y, 90)
    e = np.where(t < peak, (t / peak) ** 2.2, np.exp(-(t - peak) / (dur - peak) * 4.5))
    y = norm(y * e, 0.8 * soft)
    panv = np.interp(t, [0, dur], list(pan))
    return stereo(fade(y), panv, 0.004), peak


def impact(dur=1.6, f_hi=70, f_lo=38, click=0.35):
    t = tvec(dur)
    f = f_lo + (f_hi - f_lo) * np.exp(-t * 9)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env_ad(len(t), 0.004, 6.5)
    sub = np.sin(2 * np.pi * 32 * t) * env_ad(len(t), 0.01, 4.0) * 0.5
    cl = lp(noise(dur), 1800) * env_ad(len(t), 0.001, 60) * click
    y = norm(body + sub + cl, 0.95)
    return reverb(stereo(fade(y, 0.001, 0.1), 0.0, 0.003), 1.4, 0.15, 3), 0.0


def impact_soft():
    s, a = impact(1.1, 90, 48, 0.15)
    return s * 0.8, a


def gavel():
    dur = 0.6
    t = tvec(dur)
    knock = bp(noise(dur), 650, 1500, 3) * env_ad(len(t), 0.0008, 70)
    res = (np.sin(2 * np.pi * 820 * t) * 0.6 + np.sin(2 * np.pi * 1330 * t) * 0.35) * env_ad(len(t), 0.0008, 45)
    body = np.sin(2 * np.pi * 170 * t) * env_ad(len(t), 0.001, 22)
    y = norm(knock * 1.2 + res * 0.5 + body * 0.8, 0.95)
    return reverb(stereo(fade(y, 0.0005, 0.05), 0.08), 1.3, 0.24, 5), 0.0


def fire(dur=10.0):
    t = tvec(dur)
    rumble = lp(np.cumsum(noise(dur)) * 0.002, 400)
    rumble = hp(rumble, 40) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.37 * t))
    hiss = bp(noise(dur), 1500, 6000) * 0.08 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.9 * t + 1))
    crack = np.zeros(len(t))
    n_cr = int(dur * 16)
    for _ in range(n_cr):
        i = rng.integers(0, len(t) - 2000)
        ln = rng.integers(60, 700)
        g = rng.uniform(0.15, 1.0) ** 2
        c = bp(rng.standard_normal(ln + 200), 1800, 7500)[:ln] * np.exp(-np.linspace(0, 8, ln)) * g
        crack[i : i + ln] += c
    L = norm(rumble, 0.5) + hiss + norm(crack, 0.75)
    R = norm(np.roll(rumble, 900), 0.5) + np.roll(hiss, 300) + norm(np.roll(crack, 4100), 0.75)
    st = np.stack([L, R], axis=1)
    e = np.minimum(1, np.minimum(t / 0.6, (dur - t) / 0.8))[:, None]
    return norm(st * e, 0.85), 0.0


def paper(dur=0.75):
    t = tvec(dur)
    x = hp(noise(dur), 1800)
    x = bp(x, 2000, 9000)
    grains = np.zeros(len(t))
    for _ in range(26):
        c = rng.uniform(0.02, dur - 0.08)
        w = rng.uniform(0.008, 0.04)
        grains += rng.uniform(0.3, 1.0) * np.exp(-((t - c) / w) ** 2)
    e = grains * np.minimum(1, np.minimum(t / 0.03, (dur - t) / 0.12))
    y = norm(x * e, 0.85)
    pan = np.interp(t, [0, dur], [-0.35, 0.45])
    return stereo(fade(y), pan, 0.002), 0.05


def clink():
    dur = 1.4
    t = tvec(dur)
    y = np.zeros(len(t))
    for hit, g in ((0.0, 1.0), (0.085, 0.55)):
        tt = np.clip(t - hit, 0, None)
        on = (t >= hit).astype(float)
        for f, a, d in ((2380, 1.0, 9), (3890, 0.7, 12), (5620, 0.45, 16), (7150, 0.3, 22), (1210, 0.25, 7)):
            y += on * g * a * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) * np.exp(-tt * d)
        y += on * g * bp(noise(dur), 4000, 12000) * np.exp(-tt * 120) * 0.6
    y = norm(y, 0.8)
    return reverb(stereo(fade(y, 0.0005, 0.1), 0.15, 0.002), 1.6, 0.25, 9), 0.0


def riser(dur=1.6):
    t = tvec(dur)
    f = 180 * (7.0 ** (t / dur))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.18
    nz = sweep_lp(noise(dur), 400, 7000) * 0.9
    e = (t / dur) ** 2.4
    y = norm((tone + nz) * e, 0.85)
    tail = int(0.03 * SR)
    y[-tail:] *= np.linspace(1, 0, tail)
    return stereo(y, 0.0, 0.006), dur


def riser_short():
    return riser(0.8)


def ui_pop():
    dur = 0.16
    t = tvec(dur)
    f = 760 + 520 * (1 - np.exp(-t * 40))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 34)
    y += 0.25 * np.sin(2 * np.pi * 2 * np.cumsum(f) / SR) * np.exp(-t * 60)
    y = norm(fade(y, 0.002, 0.02), 0.7)
    return reverb(stereo(y, 0.0), 0.6, 0.15, 13), 0.0


def ticks():
    dur = 1.2
    t = tvec(dur)
    y = np.zeros(len(t))
    for k in range(7):
        st = 0.05 + k * 0.13 + rng.uniform(-0.02, 0.02)
        tt = np.clip(t - st, 0, None)
        on = (t >= st).astype(float)
        f = rng.choice([1800, 2200, 2600, 3100])
        y += on * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 70) * rng.uniform(0.5, 1)
    y = norm(y, 0.6)
    pan = np.sin(np.linspace(0, 6, len(t))) * 0.5
    return stereo(fade(y), pan), 0.0


def swell():
    dur = 1.1
    t = tvec(dur)
    f = 210 + 140 * (t / dur)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    air = sweep_lp(noise(dur), 300, 2600) * 0.6
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    y = norm((tone * 0.6 + air) * e, 0.8)
    return reverb(stereo(fade(y), 0.0, 0.004), 1.2, 0.2, 17), 0.25


def deflate():
    dur = 0.9
    t = tvec(dur)
    f = 330 * np.exp(-t * 1.6)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)
    air = sweep_lp(noise(dur), 2400, 300) * 0.4
    e = env_ad(len(t), 0.03, 3.5)
    y = norm((tone * 0.7 + air) * e, 0.8)
    return reverb(stereo(fade(y), 0.0), 1.0, 0.2, 19), 0.0


def shimmer():
    dur = 2.4
    t = tvec(dur)
    y = np.zeros(len(t))
    notes = [1568, 1976, 2349, 2637, 3136, 3951]
    for k, f in enumerate(notes):
        st = k * 0.07
        tt = np.clip(t - st, 0, None)
        on = (t >= st).astype(float)
        y += on * (np.sin(2 * np.pi * f * tt) + 0.2 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt * 2.6) * (0.9 - k * 0.08)
    y = norm(y, 0.7)
    return reverb(stereo(fade(y, 0.002, 0.3), np.interp(t, [0, dur], [-0.4, 0.4]), 0.003), 2.2, 0.35, 23), 0.0


SOUNDS = {
    "whoosh": lambda: whoosh(0.7, 0.32, 280, 3400),
    "whoosh-soft": lambda: whoosh(0.6, 0.18, 400, 2600, (0.3, -0.3), 0.8),
    "whoosh-long": lambda: whoosh(1.4, 0.55, 200, 2200, (0.5, -0.5)),
    "whoosh-down": lambda: whoosh(1.0, 0.3, 160, 1400, (-0.2, 0.2)),
    "impact": impact,
    "impact-soft": impact_soft,
    "gavel": gavel,
    "fire-10s": fire,
    "paper": paper,
    "clink": clink,
    "riser": riser,
    "riser-short": riser_short,
    "ui-pop": ui_pop,
    "ticks": ticks,
    "swell": swell,
    "deflate": deflate,
    "shimmer": shimmer,
}


def write_wav(path, st):
    st = np.clip(st, -1, 1)
    pcm = (st * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def db(g):
    return 10 ** (g / 20)


def main():
    with open(TIMELINE, encoding="utf-8") as f:
        tl = json.load(f)
    os.makedirs(SFX_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(MIX_PATH), exist_ok=True)

    bank = {}
    for name, fn in SOUNDS.items():
        st, anchor = fn()
        bank[name] = (st, anchor)
        write_wav(os.path.join(SFX_DIR, f"{name}.wav"), st)

    dur = tl["duration"]
    mix = np.zeros((int(dur * SR) + SR, 2))

    def place(name, at, gain_db):
        st, anchor = bank[name]
        start = int(round((at - anchor) * SR))
        s0 = max(0, -start)
        start = max(0, start)
        seg = st[s0:]
        end = min(len(mix), start + len(seg))
        mix[start:end] += seg[: end - start] * db(gain_db)

    cues = []
    # transition whooshes, peaking on each scene boundary (the middle of the 0.5 s transition)
    for i, sc in enumerate(tl["scenes"]):
        if sc["enter"] == "none":
            continue
        cues.append(("whoosh" if sc["enter"] == "whip" else "whoosh-soft", sc["start"], -13 if sc["enter"] == "whip" else -17))
    # a soft UI pop each time a subtitle chunk appears
    for c in tl["subtitles"]:
        cues.append(("ui-pop", c["from"] + 0.02, -25))
    # named events (shared with the visuals)
    for e in tl["events"]:
        cues.append((e["sfx"], e["t"], e["gain"]))

    for name, at, g in cues:
        place(name, at, g)

    mix = mix[: int(dur * SR)]
    # gentle master bus: soft-knee saturation then normalise to -3 dBFS peak
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix = norm(mix, db(-3))
    # barely-there room tone so quiet stretches never drop to digital silence (about -52 dBFS RMS)
    n = len(mix)
    room = np.stack([lp(hp(noise(n / SR), 60), 500), lp(hp(noise(n / SR), 60), 500)], axis=1)
    room *= db(-52) / np.sqrt(np.mean(room ** 2))
    mix = mix + room
    # 15 ms fade in / 300 ms fade out matching the picture
    mix[: int(0.015 * SR)] *= np.linspace(0, 1, int(0.015 * SR))[:, None]
    mix[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]
    write_wav(MIX_PATH, mix)
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)
    print(f"{len(cues)} cues -> {MIX_PATH} ({dur:.2f}s, RMS {rms:.1f} dBFS)")


if __name__ == "__main__":
    main()
