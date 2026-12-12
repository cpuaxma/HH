#!/usr/bin/env python3
"""
Synthesizes every sound effect locally (numpy + scipy, no downloads) and mixes them
onto the timeline cues exported from src/timeline.ts (public/audio/cues.json).

Output: public/audio/sfx.wav (48 kHz, 16-bit stereo, exactly the video duration).

Run:  npm run sfx   (exports the cues, then runs this script)
"""
import json
import os
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUES = os.path.join(ROOT, "public", "audio", "cues.json")
OUT = os.path.join(ROOT, "public", "audio", "sfx.wav")

rng_master = np.random.default_rng(20261212)


def rng(seed):
    return np.random.default_rng(seed)


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def env_adsr(n, a=0.005, r=0.05, curve=1.0):
    e = np.ones(n)
    na = max(1, int(a * SR))
    nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na) ** curve
    if nr < n:
        e[-nr:] *= np.linspace(1, 0, nr) ** curve
    return e


def bandpass(x, lo, hi, order=2):
    hi = min(hi, SR / 2 - 100)
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x, f, order=2):
    sos = signal.butter(order, min(f, SR / 2 - 100), btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def highpass(x, f, order=2):
    sos = signal.butter(order, f, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def sweep_filter(x, f0, f1, q=2.0, blocks=64):
    """Band-pass with a centre frequency that glides from f0 to f1 (block-wise)."""
    out = np.zeros_like(x)
    n = len(x)
    edges = np.linspace(0, n, blocks + 1).astype(int)
    zi = None
    for b in range(blocks):
        k = b / max(1, blocks - 1)
        fc = f0 * (f1 / f0) ** k
        bw = fc / q
        lo, hi = max(30, fc - bw / 2), min(SR / 2 - 200, fc + bw / 2)
        sos = signal.butter(2, [lo, hi], btype="band", fs=SR, output="sos")
        if zi is None:
            zi = signal.sosfilt_zi(sos) * 0
        seg, zi = signal.sosfilt(sos, x[edges[b]:edges[b + 1]], zi=zi)
        out[edges[b]:edges[b + 1]] = seg
    return out


def partials(dur, freqs, decays, amps, seed=0, detune=0.0):
    t = tvec(dur)
    r = rng(seed)
    y = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        ph = r.uniform(0, 2 * np.pi)
        ff = f * (1 + detune * r.uniform(-1, 1))
        y += a * np.sin(2 * np.pi * ff * t + ph) * np.exp(-t / d)
    return y


def stereo(y, pan=0.0):
    """Equal-power pan, -1 left .. 1 right."""
    a = (pan + 1) * np.pi / 4
    return np.stack([y * np.cos(a), y * np.sin(a)], axis=1)


def norm(y, peak=1.0):
    m = np.max(np.abs(y)) + 1e-9
    return y * (peak / m)


# ---------------------------------------------------------------- sounds


def s_whoosh(dur=0.8, seed=1, **_):
    dur = max(0.35, dur)
    n = int(dur * SR)
    x = rng(seed).standard_normal(n)
    y = sweep_filter(x, 260, 2600, q=1.6) * 0.6 + sweep_filter(x, 120, 700, q=1.2) * 0.5
    k = np.linspace(0, 1, n)
    peak = 0.58
    e = np.where(k < peak, (k / peak) ** 2.2, ((1 - k) / (1 - peak)) ** 1.6)
    y = norm(y * e) * 0.9
    pan = np.linspace(-0.6, 0.6, n)
    a = (pan + 1) * np.pi / 4
    return np.stack([y * np.cos(a), y * np.sin(a)], axis=1)


def s_subhit(pitch=1.0, seed=2, **_):
    t = tvec(1.6)
    f = (52 * pitch) * np.exp(-t * 2.2) + 30 * pitch
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 2.4)
    click = highpass(rng(seed).standard_normal(len(t)), 1500) * np.exp(-t * 140) * 0.25
    thump = lowpass(rng(seed + 1).standard_normal(len(t)), 180) * np.exp(-t * 18) * 0.6
    y = np.tanh(1.6 * (body + thump)) + click
    return stereo(norm(y) * 0.95)


def s_riser(dur=0.6, seed=3, **_):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    x = rng(seed).standard_normal(n)
    noise = sweep_filter(x, 400, 6000, q=2.2) * k ** 2.2
    f = 180 + 900 * k ** 2
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * k ** 2
    tone2 = np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.12 * k ** 3
    y = norm(noise) * 0.7 + tone + tone2
    y *= env_adsr(n, 0.02, 0.01)
    return stereo(norm(y) * 0.8)


def s_click(seed=4, pitch=1.0, **_):
    t = tvec(0.07)
    x = highpass(rng(seed).standard_normal(len(t)), 2500) * np.exp(-t * 400)
    ping = np.sin(2 * np.pi * 3200 * pitch * t) * np.exp(-t * 90) * 0.4
    return stereo(norm(x + ping) * 0.8, 0.1)


def s_ratchet(dur=1.0, n=6, seed=5, **_):
    out = np.zeros((int((dur + 0.15) * SR), 2))
    for i in range(int(n)):
        c = s_click(seed=seed + i, pitch=0.9 + 0.05 * (i % 3))
        mech = stereo(partials(0.09, [900, 1700, 2600], [0.02, 0.012, 0.008], [0.5, 0.3, 0.2], seed + i), 0.1)
        start = int((i * dur / max(1, n - 1)) * SR) if n > 1 else 0
        L = max(len(c), len(mech))
        seg = np.zeros((L, 2))
        seg[: len(c)] += c * 0.7
        seg[: len(mech)] += mech * 0.6
        out[start:start + len(seg)] += seg[: max(0, len(out) - start)]
    return out


def s_servo(dur=1.0, pitch=1.0, seed=6, **_):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    f = 150 * pitch * (1 + 0.35 * np.sin(np.pi * k)) * (1 + 0.15 * k)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = signal.sawtooth(ph) * 0.5 + np.sin(2 * ph) * 0.3 + np.sin(3.01 * ph) * 0.15
    y = lowpass(saw, 1400 * pitch) + 0.08 * bandpass(rng(seed).standard_normal(n), 800, 3000)
    e = np.sin(np.pi * np.clip(k, 0, 1)) ** 0.8
    return stereo(norm(y * e) * 0.7, -0.15)


def s_slide(dur=0.8, seed=7, **_):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng(seed).standard_normal(n)
    scrape = sweep_filter(x, 1800, 4200, q=5) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    ring = partials(dur, [620, 1310, 2470], [0.4, 0.25, 0.15], [0.4, 0.3, 0.2], seed)
    e = env_adsr(n, 0.04, dur * 0.4)
    y = norm(scrape) * 0.6 + norm(ring) * 0.35
    return stereo(norm(y * e) * 0.7, 0.2)


def s_snap(seed=8, **_):
    t = tvec(1.2)
    metal = partials(1.2, [180, 433, 911, 1720, 2890], [0.35, 0.22, 0.14, 0.08, 0.05], [0.7, 0.5, 0.35, 0.25, 0.15], seed, 0.01)
    thump = lowpass(rng(seed).standard_normal(len(t)), 220) * np.exp(-t * 20) * 1.2
    trans = highpass(rng(seed + 1).standard_normal(len(t)), 3000) * np.exp(-t * 200) * 0.4
    return stereo(norm(np.tanh(metal + thump) + trans) * 0.95)


def s_clunk(seed=9, **_):
    t = tvec(0.7)
    metal = partials(0.7, [140, 350, 760, 1300], [0.18, 0.12, 0.07, 0.05], [0.8, 0.5, 0.3, 0.2], seed, 0.02)
    thump = lowpass(rng(seed).standard_normal(len(t)), 160) * np.exp(-t * 25)
    return stereo(norm(metal + thump) * 0.85, -0.1)


def s_gavel(seed=10, **_):
    t = tvec(0.9)
    wood = partials(0.9, [210, 520, 980, 1650], [0.09, 0.05, 0.03, 0.02], [1.0, 0.6, 0.35, 0.2], seed, 0.01)
    knock = bandpass(rng(seed).standard_normal(len(t)), 300, 2500) * np.exp(-t * 90) * 1.2
    body = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 14) * 0.8
    y = np.tanh(2.0 * (wood + knock + body))
    tail = lowpass(rng(seed + 3).standard_normal(len(t)), 2000) * np.exp(-t * 6) * 0.05
    return stereo(norm(y + tail) * 0.95, 0.15)


def s_coin(pitch=1.0, seed=11, **_):
    t = tvec(0.9)
    base = 2100 * pitch
    ring = partials(0.9, [base, base * 1.62, base * 2.47, base * 3.3], [0.35, 0.22, 0.14, 0.09], [0.6, 0.45, 0.3, 0.2], seed, 0.004)
    tick = highpass(rng(seed).standard_normal(len(t)), 5000) * np.exp(-t * 300) * 0.4
    return stereo(norm(ring + tick) * 0.6, rng(seed).uniform(-0.5, 0.5))


def s_blip(pitch=1.0, seed=12, **_):
    d = 0.11
    t = tvec(d)
    f = np.where(t < d / 2, 660 * pitch, 990 * pitch)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sq = signal.square(ph) * 0.5
    y = lowpass(sq, 5000) * env_adsr(len(t), 0.002, 0.03)
    return stereo(y * 0.55, 0.0)


def s_pop(seed=13, **_):
    t = tvec(0.12)
    f = 300 + 700 * np.exp(-t * 60)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35)
    return stereo(norm(y) * 0.6)


def s_spark(seed=14, **_):
    d = 0.8
    n = int(d * SR)
    t = np.arange(n) / SR
    r = rng(seed)
    y = np.zeros(n)
    count = 90
    times = np.sort(r.exponential(0.18, count))
    for tt in times:
        i = int(tt * SR)
        if i >= n - 200:
            continue
        L = r.integers(30, 160)
        y[i:i + L] += r.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * r.uniform(0.3, 1.0)
    y = highpass(y, 2500) * np.exp(-t * 3)
    fizz = highpass(r.standard_normal(n), 6000) * np.exp(-t * 8) * 0.2
    return np.stack([norm(y + fizz) * 0.55, norm(np.roll(y, 120) + fizz) * 0.55], axis=1)


def s_steam(dur=2.0, seed=15, **_):
    n = int(dur * SR)
    x = rng(seed).standard_normal(n)
    y = highpass(x, 3000) * 0.6 + bandpass(x, 900, 2400) * 0.3
    k = np.linspace(0, 1, n)
    e = k ** 1.5 * (1 - np.clip((k - 0.9) / 0.1, 0, 1))
    return stereo(norm(y * e) * 0.5, -0.2)


def s_slowdown(dur=0.8, seed=16, **_):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    f = 520 * (1 - 0.85 * k ** 0.7) + 40
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5
    x = rng(seed).standard_normal(n)
    noise = sweep_filter(x, 3000, 200, q=1.5)
    y = norm(tone) * 0.5 + norm(noise) * 0.6
    e = np.sin(np.pi * np.clip(k, 0, 1)) ** 0.6
    return stereo(norm(y * e) * 0.75)


def s_speedup(dur=0.5, seed=17, **_):
    y = s_slowdown(dur, seed)
    return y[::-1].copy()


def s_tick(pitch=1.0, seed=18, **_):
    t = tvec(0.05)
    y = np.sin(2 * np.pi * 4200 * pitch * t) * np.exp(-t * 160) + highpass(rng(seed).standard_normal(len(t)), 4000) * np.exp(-t * 500) * 0.4
    return stereo(norm(y) * 0.5, 0.25)


def s_shimmer(dur=1.2, seed=19, **_):
    n = int((dur + 0.8) * SR)
    out = np.zeros((n, 2))
    r = rng(seed)
    for i in range(26):
        start = int(r.uniform(0, dur) * SR)
        f = r.choice([1760, 2093, 2349, 2637, 3136, 3520, 4186]) * r.uniform(0.995, 1.005)
        d = r.uniform(0.25, 0.6)
        t = tvec(d)
        y = np.sin(2 * np.pi * f * t) * np.exp(-t * 6) * env_adsr(len(t), 0.004, 0.05) * r.uniform(0.3, 1.0)
        seg = stereo(y, r.uniform(-0.8, 0.8))
        end = min(n, start + len(seg))
        out[start:end] += seg[: end - start]
    return out / (np.max(np.abs(out)) + 1e-9) * 0.5


def s_chime(pitch=1.0, seed=20, **_):
    base = 880 * pitch
    y = partials(2.2, [base, base * 2.76, base * 5.4, base * 8.93], [0.9, 0.5, 0.25, 0.12], [0.6, 0.3, 0.15, 0.08], seed, 0.002)
    y *= env_adsr(len(y), 0.004, 0.3)
    return stereo(norm(y) * 0.6, 0.0)


def s_hum(dur=0.8, seed=21, **_):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    y = np.sin(2 * np.pi * 60 * t) * 0.6 + np.sin(2 * np.pi * 120 * t) * 0.3 + signal.square(2 * np.pi * 180 * t) * 0.05
    y += bandpass(rng(seed).standard_normal(n), 2000, 6000) * 0.05 * (rng(seed + 1).random(n) > 0.97)
    e = np.clip(k * 3, 0, 1) * (1 - np.clip((k - 0.6) / 0.4, 0, 1))
    return stereo(lowpass(y, 1500) * e * 0.6)


SOUNDS = {
    "whoosh": s_whoosh, "subhit": s_subhit, "riser": s_riser, "click": s_click, "ratchet": s_ratchet,
    "servo": s_servo, "slide": s_slide, "snap": s_snap, "clunk": s_clunk, "gavel": s_gavel, "coin": s_coin,
    "blip": s_blip, "pop": s_pop, "spark": s_spark, "steam": s_steam, "slowdown": s_slowdown,
    "speedup": s_speedup, "tick": s_tick, "shimmer": s_shimmer, "chime": s_chime, "hum": s_hum,
}

# Per-type mix levels (before the cue's own gain): keeps the mix balanced and subtle.
LEVEL = {
    "whoosh": 0.42, "subhit": 0.75, "riser": 0.32, "click": 0.3, "ratchet": 0.45, "servo": 0.22,
    "slide": 0.45, "snap": 0.7, "clunk": 0.55, "gavel": 0.8, "coin": 0.35, "blip": 0.22, "pop": 0.3,
    "spark": 0.35, "steam": 0.3, "slowdown": 0.4, "speedup": 0.4, "tick": 0.18, "shimmer": 0.35,
    "chime": 0.35, "hum": 0.25,
}


def room_tone(n):
    """Subtle machine-room bed: low rumble, faint mains hum and a slow mechanical pulse."""
    t = np.arange(n) / SR
    r = rng(99)
    brown = np.cumsum(r.standard_normal(n))
    brown = highpass(brown, 25)
    rumble = lowpass(brown, 140)
    rumble = rumble / (np.max(np.abs(rumble)) + 1e-9)
    hum = np.sin(2 * np.pi * 50 * t) * 0.18 + np.sin(2 * np.pi * 100 * t) * 0.06
    pulse = (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t)) ** 6
    mech = bandpass(r.standard_normal(n), 300, 1200) * pulse * 0.08
    air = highpass(r.standard_normal(n), 4000) * 0.012
    bed = rumble * 0.6 + hum + mech + air
    left = bed
    right = np.roll(bed, 480)
    return np.stack([left, right], axis=1) * 0.035


def reverb_ir(seconds=0.9, seed=7):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    r = rng(seed)
    ir = np.stack([r.standard_normal(n), r.standard_normal(n)], axis=1) * np.exp(-t * 6.5)[:, None]
    ir[:, 0] = lowpass(ir[:, 0], 5000)
    ir[:, 1] = lowpass(ir[:, 1], 5000)
    ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2, axis=0))


def main():
    with open(CUES) as f:
        data = json.load(f)
    duration = float(data["duration"])
    n = int(round(duration * SR))
    mix = np.zeros((n + SR * 3, 2))
    for idx, cue in enumerate(data["cues"]):
        kind = cue["type"]
        fn = SOUNDS.get(kind)
        if fn is None:
            print(f"unknown cue type {kind}", file=sys.stderr)
            continue
        kw = {"seed": 1000 + idx}
        if "dur" in cue:
            kw["dur"] = float(cue["dur"])
        if "pitch" in cue:
            kw["pitch"] = float(cue["pitch"])
        if "n" in cue:
            kw["n"] = int(cue["n"])
        y = fn(**kw)
        g = LEVEL[kind] * float(cue.get("gain", 1.0))
        start = int(round(float(cue["t"]) * SR))
        if start < 0:
            y = y[-start:]
            start = 0
        end = min(len(mix), start + len(y))
        mix[start:end] += y[: end - start] * g

    # small room reverb for cohesion
    ir = reverb_ir()
    wet = np.stack([signal.fftconvolve(mix[:, c], ir[:, c])[: len(mix)] for c in range(2)], axis=1)
    mix = mix * 0.88 + wet * 0.16
    mix = mix[:n]
    mix += room_tone(n)
    # gentle fade at the very ends so the loop point never clicks
    fade = int(0.02 * SR)
    mix[:fade] *= np.linspace(0.3, 1, fade)[:, None]
    mix[-fade:] *= np.linspace(1, 0.3, fade)[:, None]
    # loudness: aim the active RMS around -20 dBFS, then soft-limit peaks under -1 dBFS
    rms = np.sqrt(np.mean(mix ** 2) + 1e-12)
    mix *= (10 ** (-21 / 20)) / rms
    ceiling = 10 ** (-1 / 20)
    mix = np.tanh(mix / ceiling) * ceiling
    pcm = np.clip(mix * 32767, -32768, 32767).astype(np.int16)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    wavfile.write(OUT, SR, pcm)
    peak = 20 * np.log10(np.max(np.abs(mix)) + 1e-12)
    print(f"{len(data['cues'])} cues mixed -> {OUT} ({n / SR:.3f}s, peak {peak:.1f} dBFS)")


if __name__ == "__main__":
    main()
