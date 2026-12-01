#!/usr/bin/env python3
"""Synthesizes every sound in the reel (no samples, so no licensing).

Usage: python3 scripts/make_sfx.py public/sfx
Needs numpy and scipy. Writes 48 kHz 16-bit WAVs:

  bass.wav      low sub hit for title slams
  keys.wav      ~5s of frantic keyboard clicking
  tick.wav      short UI "trade executed" blip
  whoosh.wav    filtered-noise transition sweep (stereo pan L->R)
  riser.wav     2s noise + tone riser before the payoff
  ding.wav      cash-register style bell
  beat.wav      25s dark minimal beat, arranged to the reel's scene timing
"""
import sys
import os
import wave
import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi

SR = 48000
rng = np.random.default_rng(7)


def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def norm(x, peak_db=-1.0):
    p = np.max(np.abs(x)) or 1.0
    return x / p * (10 ** (peak_db / 20))


def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    ch = x.shape[1]
    data = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    print('wrote', path, f'{len(x) / SR:.2f}s')


def filt(x, kind, freq, order=2):
    sos = butter(order, freq, btype=kind, fs=SR, output='sos')
    return sosfilt(sos, x)


def sweep_bandpass(x, centers, q=1.2, block=256):
    """Band-pass with a time-varying centre (blockwise, state carried over)."""
    out = np.zeros_like(x)
    zi = None
    for i in range(0, len(x), block):
        c = float(np.clip(centers[min(i, len(centers) - 1)], 40, SR / 2 - 2000))
        lo, hi = c / (1 + 1 / q), c * (1 + 1 / q)
        sos = butter(2, [lo, min(hi, SR / 2 - 100)], btype='band', fs=SR, output='sos')
        if zi is None or zi.shape != sosfilt_zi(sos).shape:
            zi = sosfilt_zi(sos) * 0
        out[i:i + block], zi = sosfilt(sos, x[i:i + block], zi=zi)
    return out


def sweep_lowpass(x, cutoffs, block=256):
    out = np.zeros_like(x)
    zi = None
    for i in range(0, len(x), block):
        c = float(np.clip(cutoffs[min(i, len(cutoffs) - 1)], 60, SR / 2 - 1000))
        sos = butter(2, c, btype='low', fs=SR, output='sos')
        if zi is None:
            zi = sosfilt_zi(sos) * 0
        out[i:i + block], zi = sosfilt(sos, x[i:i + block], zi=zi)
    return out


# ---------------------------------------------------------------- one-shots

def bass_hit():
    t = t_axis(1.6)
    f = 42 + 110 * np.exp(-t * 22)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 2.6)
    body += 0.35 * np.sin(2 * ph) * np.exp(-t * 6)
    body = np.tanh(body * 2.2)
    click = filt(rng.standard_normal(len(t)), 'low', 2500) * np.exp(-t * 180) * 0.6
    tail = filt(rng.standard_normal(len(t)), 'low', 180) * np.exp(-t * 3.5) * 0.5
    x = body + click + tail
    x *= np.minimum(1, t / 0.002)
    return norm(x)


def key_click(gain=1.0):
    t = t_axis(0.06)
    hi = filt(rng.standard_normal(len(t)), 'high', rng.uniform(2200, 3800)) * np.exp(-t * rng.uniform(450, 700))
    f = rng.uniform(170, 260)
    thock = np.sin(2 * np.pi * f * t) * np.exp(-t * 110) * 0.6
    return (hi * 0.8 + thock) * gain


def keys(sec=5.0):
    out = np.zeros(int(SR * sec))
    pos = int(0.01 * SR)
    while pos < len(out) - SR * 0.07:
        c = key_click(rng.uniform(0.45, 1.0))
        out[pos:pos + len(c)] += c
        # bursts of fast typing with the odd longer gap
        gap = rng.uniform(0.045, 0.11) if rng.random() > 0.12 else rng.uniform(0.16, 0.26)
        pos += int(gap * SR)
    return norm(filt(out, 'high', 120))


def tick():
    t = t_axis(0.28)
    x = np.sin(2 * np.pi * 1760 * t) * np.exp(-t * 38)
    x += 0.55 * np.sin(2 * np.pi * 2637 * t) * np.exp(-t * 55)
    x += 0.25 * np.sin(2 * np.pi * 3520 * t) * np.exp(-t * 80)
    x += filt(rng.standard_normal(len(t)), 'high', 4000) * np.exp(-t * 900) * 0.5
    x *= np.minimum(1, t / 0.0015)
    return norm(x, -2)


def whoosh(sec=0.75):
    t = t_axis(sec)
    n = rng.standard_normal(len(t))
    u = t / sec
    centers = 250 * (14 ** np.sin(np.pi * np.clip(u * 1.1, 0, 1)) )
    x = sweep_bandpass(n, centers, q=1.4)
    env = np.sin(np.pi * np.clip(u, 0, 1)) ** 2.2
    x *= env
    x += 0.4 * np.sin(2 * np.pi * (60 + 40 * u) * t) * env  # low body
    pan = np.clip(u * 1.2 - 0.1, 0, 1)
    st = np.stack([x * np.cos(pan * np.pi / 2), x * np.sin(pan * np.pi / 2)], axis=1) * 1.4
    return norm(st)


def riser(sec=2.0):
    t = t_axis(sec)
    u = t / sec
    n = rng.standard_normal(len(t))
    noise = sweep_bandpass(n, 300 * (25 ** u), q=0.9)
    f = 90 * (8 ** (u ** 1.4))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.4 * np.sin(2 * ph + 0.3) + 0.2 * np.sin(3 * ph)) * 0.5
    tone = filt(tone, 'low', 3000)
    env = u ** 2.4
    x = (noise * 0.9 + tone * 0.6) * env
    x[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    st = np.stack([x, np.roll(x, 240)], axis=1)
    return norm(st, -1.5)


def bell(f0, t, decay=3.0):
    partials = [(1.0, 1.0, 1.0), (2.0, 0.55, 1.6), (2.76, 0.4, 2.2), (5.4, 0.22, 3.5), (8.93, 0.12, 5.0)]
    x = np.zeros_like(t)
    for ratio, amp, dk in partials:
        x += amp * np.sin(2 * np.pi * f0 * ratio * t) * np.exp(-t * decay * dk)
    return x * np.minimum(1, t / 0.001)


def ding(sec=2.2):
    t = t_axis(sec)
    x = np.zeros_like(t)
    # "ka": short metallic burst
    ka = filt(rng.standard_normal(len(t)), 'band', [2500, 7000]) * np.exp(-t * 60) * 0.35
    x += ka
    x += 0.7 * bell(1318.5, t, decay=4.0)
    d = int(0.085 * SR)
    x[d:] += bell(1975.5, t[:len(t) - d], decay=1.6)
    # coin shimmer
    for _ in range(9):
        s = int(rng.uniform(0.02, 0.35) * SR)
        tt = t[:len(t) - s]
        x[s:] += 0.08 * np.sin(2 * np.pi * rng.uniform(4200, 7200) * tt) * np.exp(-tt * 45)
    st = np.stack([x, np.roll(x, 300) * 0.9], axis=1)
    return norm(st, -1.5)


# ---------------------------------------------------------------- beat
# Section map in seconds, matched to the reel's scenes (see src/timeline.ts).
#   0.0 - 2.5   hook: pad + sub only (the title bass hits carry it)
#   2.5 - 11.0  full beat
#  11.0 - 13.6  kick + pad, hats filtered (the patient setup)
#  13.6 - 15.0  drop out under the riser
#  15.0 - 22.0  full beat back for payoff + scoreboard
#  22.0 - 25.0  pad only, fading out

def beat(sec=25.0, bpm=100):
    n = int(SR * sec)
    t = np.arange(n) / SR
    beat_s = 60 / bpm
    step = beat_s / 4  # 16th

    def section(time):
        if time < 2.5:
            return 'intro'
        if time < 11.0:
            return 'full'
        if time < 13.6:
            return 'thin'
        if time < 15.0:
            return 'drop'
        if time < 22.0:
            return 'full'
        return 'outro'

    drums = np.zeros(n)
    kt = t_axis(0.5)
    kick = np.sin(2 * np.pi * np.cumsum(48 + 120 * np.exp(-kt * 35)) / SR) * np.exp(-kt * 7)
    kick = np.tanh(kick * 1.6)
    ht = t_axis(0.08)
    hat = filt(rng.standard_normal(len(ht)), 'high', 7000) * np.exp(-ht * 90)
    rt = t_axis(0.25)
    rim = filt(rng.standard_normal(len(rt)), 'band', [900, 2600]) * np.exp(-rt * 30) * 0.8
    rim += np.sin(2 * np.pi * 330 * rt) * np.exp(-rt * 40) * 0.3

    kick_steps = {0, 6, 10}  # per bar of 16
    i = 0
    while True:
        st = i * step
        if st >= sec:
            break
        sec_name = section(st)
        pos = int(st * SR)
        s16 = i % 16

        def add(sample, g):
            e = min(n, pos + len(sample))
            drums[pos:e] += sample[:e - pos] * g

        if sec_name in ('full', 'thin') and s16 in kick_steps:
            add(kick, 1.0)
        if sec_name == 'full':
            if s16 % 2 == 0:
                add(hat, 0.22 if s16 % 4 else 0.12)
            if s16 in (4, 12):
                add(rim, 0.35)
        if sec_name == 'thin' and s16 % 4 == 2:
            add(filt(hat, 'low', 5000), 0.1)
        i += 1

    # sub bass following the kick, A minor: A A F E
    roots = [55.0, 55.0, 43.65, 41.2]
    bar = beat_s * 4
    f_sub = np.array([roots[int(x // bar) % 4] for x in t])
    sub = np.sin(2 * np.pi * np.cumsum(f_sub) / SR)
    sub = np.tanh(sub * 1.3) * 0.35

    # dark pad: detuned saws, low-passed
    chords = [[110, 130.8, 164.8], [110, 130.8, 164.8], [87.3, 130.8, 174.6], [82.4, 123.5, 164.8]]
    pad = np.zeros(n)
    bar_idx = (t // bar).astype(int) % 4
    for v in range(3):
        f = np.array([chords[b][v] for b in range(4)])[bar_idx]
        for det in (-0.12, 0.1):
            ph = np.cumsum(f * (1 + det / 100 * 6)) / SR
            pad += 2 * (ph % 1) - 1
    pad = filt(pad, 'low', 520, order=4) * 0.08

    # section gains (smoothed)
    def gain_curve(fn):
        g = np.array([fn(section(x)) for x in t[::480]])
        g = np.repeat(g, 480)[:n]
        k = np.ones(2400) / 2400
        return np.convolve(g, k, mode='same')

    g_drums = gain_curve(lambda s: {'intro': 0, 'full': 1, 'thin': 0.8, 'drop': 0, 'outro': 0}[s])
    g_sub = gain_curve(lambda s: {'intro': 0.6, 'full': 1, 'thin': 0.7, 'drop': 0.2, 'outro': 0.5}[s])
    g_pad = gain_curve(lambda s: {'intro': 1, 'full': 0.7, 'thin': 1, 'drop': 0.6, 'outro': 1}[s])

    # simple sidechain pump off the kick grid when drums play
    pump = np.ones(n)
    for k in range(int(sec / step)):
        if (k % 16) in kick_steps:
            p = int(k * step * SR)
            L = int(0.25 * SR)
            e = min(n, p + L)
            pump[p:e] = np.minimum(pump[p:e], 1 - 0.55 * np.exp(-np.arange(e - p) / SR * 14) )
    pump = 1 - (1 - pump) * g_drums

    mix = drums * g_drums + sub * g_sub * pump + pad * g_pad * pump
    fade = np.clip((sec - t) / 2.5, 0, 1)
    fade_in = np.clip(t / 0.3, 0, 1)
    mix *= fade * fade_in
    # slight stereo width on the pad
    left = mix + 0.15 * np.roll(pad * g_pad, 600)
    right = mix - 0.15 * np.roll(pad * g_pad, 600)
    return norm(np.stack([left, right], axis=1), -1.0)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'public/sfx'
    os.makedirs(out, exist_ok=True)
    write(os.path.join(out, 'bass.wav'), bass_hit())
    write(os.path.join(out, 'keys.wav'), keys())
    write(os.path.join(out, 'tick.wav'), tick())
    write(os.path.join(out, 'whoosh.wav'), whoosh())
    write(os.path.join(out, 'riser.wav'), riser())
    write(os.path.join(out, 'ding.wav'), ding())
    write(os.path.join(out, 'beat.wav'), beat())
    # Miran Gold version: same arrangement, the pad carries on under the 4.5s outro
    write(os.path.join(out, 'beat-miran.wav'), beat(29.5))
