#!/usr/bin/env python3
"""
Synthesises every sound effect locally (numpy + scipy, nothing downloaded) and
mixes them on the film's timeline into public/audio/sfx.wav.

Cues come from public/audio/cues.json, which `npm run sfx` exports from
src/timeline.ts (single source of truth). Run:  npm run sfx
"""
import json
import os
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUES = os.path.join(ROOT, 'public', 'audio', 'cues.json')
OUT = os.path.join(ROOT, 'public', 'audio', 'sfx.wav')

with open(CUES) as f:
    spec = json.load(f)

SR = int(spec['sampleRate'])
DUR = float(spec['duration'])
N = int(round(DUR * SR))
rng = np.random.default_rng(20261212)


# ----------------------------------------------------------------- helpers

def t_axis(d):
    return np.arange(int(d * SR)) / SR


def white(n):
    return rng.standard_normal(n)


def pink(n):
    """1/f noise via spectral shaping."""
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    X = X / np.sqrt(f)
    y = np.fft.irfft(X, n)
    return y / (np.max(np.abs(y)) + 1e-9)


def sos(kind, freq, order=2):
    return signal.butter(order, freq, btype=kind, fs=SR, output='sos')


def filt(x, kind, freq, order=2):
    return signal.sosfilt(sos(kind, freq, order), x)


def env_ad(n, attack, release_shape=2.0):
    """Attack fraction then a curved release to zero."""
    a = max(1, int(n * attack))
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a) ** 1.5
    r = n - a
    e[a:] = (1 - np.linspace(0, 1, r)) ** release_shape
    return e


def fade(x, fin=0.004, fout=0.01):
    n = len(x)
    i = min(n, int(fin * SR))
    o = min(n, int(fout * SR))
    if i > 0:
        x[:i] *= np.linspace(0, 1, i)
    if o > 0:
        x[-o:] *= np.linspace(1, 0, o)
    return x


def svf_bandpass(x, fc, q=1.0):
    """Time-varying state-variable band-pass (fc may be an array)."""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), x.shape)
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR)
    k = 1.0 / q
    ic1 = ic2 = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        gi = g[i]
        a1 = 1.0 / (1.0 + gi * (gi + k))
        v3 = x[i] - ic2
        v1 = a1 * ic1 + gi * a1 * v3
        v2 = ic2 + gi * v1
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        out[i] = v1
    return out


def stereo(x, pan=0.0, width=0.0):
    """Constant-power pan; optional decorrelated width."""
    p = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    l, r = np.cos(p) * x, np.sin(p) * x
    if width > 0:
        d = int(0.011 * SR)
        r = (1 - width) * r + width * np.concatenate([np.zeros(d), r[:-d]])
    return np.stack([l, r], axis=1)


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) + 1e-9
    return x * (peak / m)


# ------------------------------------------------------------------ sounds

def whoosh(dur=1.0, pitch=1.0, pan=0.0, sharp=False):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    peak_at = 0.7 if sharp else 0.55
    shape = np.where(t < peak_at, (t / peak_at) ** (2.4 if sharp else 1.6), (1 - (t - peak_at) / (1 - peak_at)) ** (3.0 if sharp else 1.8))
    fc = (260 + (3800 if sharp else 2200) * shape) * pitch
    x = svf_bandpass(pink(n) * 0.6 + white(n) * 0.4, fc, q=0.9 if sharp else 0.7)
    rumble = filt(pink(n), 'lowpass', 180) * 0.6
    y = (norm(x) + rumble * 0.5) * shape
    pans = np.linspace(pan - 0.45, pan + 0.45, n)
    L = y * np.cos((np.clip(pans, -1, 1) + 1) * np.pi / 4)
    R = y * np.sin((np.clip(pans, -1, 1) + 1) * np.pi / 4)
    return np.stack([fade(L), fade(R)], axis=1)


def sub(pitch=1.0):
    d = 1.8
    t = t_axis(d)
    f = (38 + 34 * np.exp(-t * 7)) * pitch
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 2.4) + 0.35 * np.sin(2 * ph) * np.exp(-t * 4) + 0.14 * np.sin(3 * ph) * np.exp(-t * 6)
    click = filt(white(len(t)), 'bandpass', [900, 4000]) * np.exp(-t * 300) * 0.25
    y = np.tanh((body + click) * 1.6) / np.tanh(1.6)
    return stereo(fade(y, 0.002, 0.05), 0, 0.0)


def flow(dur=2.0, pitch=1.0, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * (0.9 * pitch) * t + rng.uniform(0, 6)) * np.sin(2 * np.pi * 0.37 * t + 1.0)
    fc = (260 + 650 * lfo) * pitch
    base = svf_bandpass(pink(n), fc, q=1.6)
    base = norm(base) * (0.55 + 0.45 * lfo)
    # viscous blips (thick bubbles)
    blips = np.zeros(n)
    count = int(dur * 7)
    for _ in range(count):
        st = rng.integers(0, max(1, n - int(0.08 * SR)))
        ln = int(rng.uniform(0.03, 0.07) * SR)
        tt = np.arange(ln) / SR
        f0 = rng.uniform(170, 330) * pitch
        f = f0 * (1 + 1.6 * tt / tt[-1])
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 55) * rng.uniform(0.15, 0.4)
        blips[st:st + ln] += b
    y = base * 0.8 + filt(blips, 'lowpass', 1600)
    e = env_ad(n, 0.18, 1.4)
    return stereo(fade(y * e, 0.03, 0.08), pan, 0.5)


def shimmer(dur=1.4, pitch=1.0, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        y = np.zeros(n)
        for _ in range(9):
            f = rng.uniform(2600, 8200) * pitch
            trem = 0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(4, 11) * t + rng.uniform(0, 6))
            dec = np.exp(-t * rng.uniform(1.6, 4.5) / max(dur, 0.3))
            on = np.clip((t - rng.uniform(0, 0.25 * dur)) * 30, 0, 1)
            y += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * trem * dec * on * rng.uniform(0.3, 1)
        air = filt(white(n), 'highpass', 6000) * 0.08 * np.exp(-t * 3 / dur)
        out[:, ch] = y / 9 + air
    out *= env_ad(n, 0.04, 1.2)[:, None]
    return out * np.array([1 - max(0, pan) * 0.5, 1 + min(0, pan) * 0.5])


def gavel(pitch=1.0):
    d = 0.7
    t = t_axis(d)
    modes = [(185, 0.16), (410, 0.09), (790, 0.05), (1330, 0.03), (2150, 0.015)]
    y = sum(np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / dc) * (1 / (i + 1)) for i, (f, dc) in enumerate(modes))
    knock = filt(white(len(t)), 'bandpass', [700, 3500]) * np.exp(-t * 160) * 0.9
    y = norm(y * 0.7 + knock)
    return stereo(fade(y, 0.0005, 0.05), -0.1, 0.2)


def clink(pitch=1.0, pan=0.0):
    d = 1.1
    t = t_axis(d)
    modes = [(2093, 0.42), (3340, 0.3), (5180, 0.2), (7920, 0.12), (10450, 0.07)]
    y = sum(np.sin(2 * np.pi * f * pitch * t + i) * np.exp(-t / dc) * (0.9 ** i) for i, (f, dc) in enumerate(modes))
    tick = filt(white(len(t)), 'highpass', 3000) * np.exp(-t * 400) * 0.5
    y = norm(y + tick)
    return stereo(fade(y, 0.0005, 0.05), pan, 0.3)


def riser(dur=1.2, pitch=1.0):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    fc = (220 * (24 ** t)) * pitch
    x = norm(svf_bandpass(white(n), fc, q=2.2))
    tone_f = (180 * (5 ** t)) * pitch
    tone = np.sin(2 * np.pi * np.cumsum(tone_f) / SR) * 0.25
    amp = t ** 2.2
    y = (x * 0.75 + tone) * amp
    y = fade(y, 0.05, 0.03)
    return stereo(y, 0, 0.6)


def pop(pitch=1.0):
    d = 0.12
    t = t_axis(d)
    f = (1150 - 480 * (1 - np.exp(-t * 40))) * pitch
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)
    y += filt(white(len(t)), 'bandpass', [2000, 6000]) * np.exp(-t * 500) * 0.12
    return stereo(fade(y, 0.0008, 0.02), 0, 0)


def splash(pitch=1.0):
    d = 1.3
    n = int(d * SR)
    t = np.arange(n) / SR
    burst = filt(white(n), 'highpass', 700) * (np.exp(-t * 6) * (1 - np.exp(-t * 300)))
    body = filt(pink(n), 'bandpass', [180, 1400]) * np.exp(-t * 4)
    drops = np.zeros(n)
    for _ in range(26):
        st = int(rng.uniform(0.05, 0.9) * SR)
        ln = int(0.04 * SR)
        tt = np.arange(ln) / SR
        f = rng.uniform(500, 1400) * pitch * (1 + 2.2 * tt / tt[-1])
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 70) * rng.uniform(0.1, 0.35)
        drops[st:st + ln] += b
    y = norm(burst) * 0.55 + norm(body) * 0.6 + drops
    return stereo(fade(y, 0.002, 0.1), 0, 0.7)


def tick(pitch=1.0):
    d = 0.06
    t = t_axis(d)
    y = np.sin(2 * np.pi * 1650 * pitch * t) * np.exp(-t * 120) + filt(white(len(t)), 'highpass', 2500) * np.exp(-t * 600) * 0.4
    return stereo(fade(y, 0.0005, 0.01), 0.15, 0)


def hum(dur=3.0, pitch=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 110 * pitch * t) + 0.5 * np.sin(2 * np.pi * 221.3 * pitch * t) + 0.25 * np.sin(2 * np.pi * 331 * pitch * t))
    y *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.8 * t)
    y += filt(pink(n), 'lowpass', 500) * 0.8
    y = filt(y, 'lowpass', 900)
    e = np.minimum(1, np.minimum(t / 0.8, (dur - t) / 0.9))
    return stereo(norm(y) * np.clip(e, 0, 1), 0, 0.6)


def swell(dur=1.8, pitch=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f in [196, 246.9, 293.7, 392]:
        for det in (-0.6, 0.6):
            y += np.sin(2 * np.pi * (f + det) * pitch * t + rng.uniform(0, 6))
    y = filt(y, 'lowpass', 1800)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return stereo(norm(y) * e, 0, 0.7)


def room_tone(n):
    x = filt(pink(n), 'lowpass', 380, 2) + filt(white(n), 'bandpass', [2000, 7000]) * 0.012
    slow = 0.85 + 0.15 * np.sin(2 * np.pi * np.arange(n) / SR / DUR * 3)
    return stereo(norm(x) * slow, 0, 0.8)


def reverb_ir(seconds=1.4):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = np.stack([white(n), white(n)], axis=1) * np.exp(-t * 4.2)[:, None]
    ir[:, 0] = filt(ir[:, 0], 'lowpass', 5000)
    ir[:, 1] = filt(ir[:, 1], 'lowpass', 5000)
    ir[: int(0.012 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2, axis=0))


# ---------------------------------------------------------------- mix bus

# per-type trim so the whole palette sits together (subtle, balanced)
TRIM = {
    'whoosh': 0.5, 'whip': 0.62, 'sub': 0.3, 'flow': 0.42, 'shimmer': 0.3, 'gavel': 0.6,
    'clink': 0.3, 'riser': 0.3, 'pop': 0.22, 'splash': 0.5, 'tick': 0.25, 'hum': 0.14, 'swell': 0.2,
}


def render(c):
    typ = c['type']
    p = float(c.get('pitch', 1.0))
    d = float(c.get('dur', 1.0))
    pan = float(c.get('pan', 0.0))
    if typ == 'whoosh':
        return whoosh(d, p, pan)
    if typ == 'whip':
        return whoosh(d, p * 1.15, pan, sharp=True)
    if typ == 'sub':
        return sub(p)
    if typ == 'flow':
        return flow(d, p, pan)
    if typ == 'shimmer':
        return shimmer(d, p, pan)
    if typ == 'gavel':
        return gavel(p)
    if typ == 'clink':
        return clink(p, pan)
    if typ == 'riser':
        return riser(d, p)
    if typ == 'pop':
        return pop(p)
    if typ == 'splash':
        return splash(p)
    if typ == 'tick':
        return tick(p)
    if typ == 'hum':
        return hum(d, p)
    if typ == 'swell':
        return swell(d, p)
    raise ValueError(f'unknown sfx type {typ}')


def main():
    dry = np.zeros((N, 2))
    send = np.zeros((N, 2))
    for c in spec['cues']:
        snd = render(c) * TRIM[c['type']] * float(c.get('gain', 1.0))
        st = int(round(float(c['t']) * SR))
        if st >= N:
            continue
        ln = min(len(snd), N - st)
        dry[st:st + ln] += snd[:ln]
        wet_amt = {'sub': 0.05, 'pop': 0.08, 'tick': 0.1}.get(c['type'], 0.22)
        send[st:st + ln] += snd[:ln] * wet_amt

    ir = reverb_ir()
    wet = np.stack([signal.fftconvolve(send[:, ch], ir[:, ch])[:N] for ch in range(2)], axis=1)
    mix = dry + wet * 0.9 + room_tone(N) * float(spec['roomTone']) * 0.12

    # master: rumble filter, gentle glue, soft limiter, -1 dBFS peak
    mix = np.stack([filt(mix[:, ch], 'highpass', 24) for ch in range(2)], axis=1)
    # level the bed, then a look-ahead peak limiter (no harsh clipping) at -1 dBFS
    active = np.abs(mix).max(axis=1) > 1e-3
    rms = np.sqrt(np.mean(mix[active] ** 2)) + 1e-9
    mix = mix * (10 ** (-19 / 20) / rms)
    ceiling = 10 ** (-1 / 20)
    look = int(0.004 * SR)
    peak = maximum_filter1d(np.abs(mix).max(axis=1), size=2 * look + 1)
    gain = np.minimum(1.0, ceiling / (peak + 1e-9))
    rel = np.exp(-1 / (0.09 * SR))
    smooth = np.empty_like(gain)
    g = 1.0
    for i in range(len(gain)):
        g = gain[i] if gain[i] < g else gain[i] + (g - gain[i]) * rel
        smooth[i] = g
    mix = mix * smooth[:, None]
    mix = np.clip(mix, -ceiling, ceiling)
    # tiny fades so a looped replay never clicks
    mix[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))[:, None]
    mix[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))[:, None]

    pcm = np.clip(mix * 32767, -32768, 32767).astype(np.int16)
    wavfile.write(OUT, SR, pcm)
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9)
    print(f'Wrote {OUT}: {len(pcm) / SR:.3f}s, {SR} Hz stereo, {len(spec["cues"])} cues, RMS {rms:.1f} dBFS')


if __name__ == '__main__':
    sys.exit(main())
