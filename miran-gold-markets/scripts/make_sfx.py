#!/usr/bin/env python3
"""Synthesises every sound effect and mixes them into public/audio/sfx.wav (48 kHz, 16-bit stereo).

No samples and no downloads: sines, filtered noise and simple physical-ish models built with
numpy + scipy. The cue sheet comes from src/timeline.json (the same file the video reads), so
retiming a scene moves its sounds too. Automatic cues:
  * a whoosh centred on every zoom-through / collapse cut,
  * a soft UI pop when each caption appears,
  * a riser that ends exactly on every cue marked "riser": true.
Deterministic (seeded noise): re-running produces an identical file.

Usage: python3 scripts/make_sfx.py            (needs numpy, scipy)
"""
import json
import os
import wave

import numpy as np
from scipy import signal

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TIMELINE = os.path.join(ROOT, 'src', 'timeline.json')
OUT = os.path.join(ROOT, 'public', 'audio', 'sfx.wav')
SR = 48000
rng = np.random.default_rng(20261212)


# ── building blocks ─────────────────────────────────────────────────────────────────────

def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def env(t, attack, decay):
    """Smooth sin² attack then exponential decay (no clicks)."""
    a = np.sin(np.clip(t / max(attack, 1e-4), 0, 1) * np.pi / 2) ** 2
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def fade_tail(x, ms=8):
    n = min(len(x), int(SR * ms / 1000))
    if n:
        x[-n:] *= np.linspace(1, 0, n)
    return x


def sos(kind, f, order=2):
    if kind == 'band':
        return signal.butter(order, [f[0] / (SR / 2), f[1] / (SR / 2)], 'bandpass', output='sos')
    return signal.butter(order, f / (SR / 2), kind, output='sos')


def filt(x, kind, f, order=2):
    return signal.sosfilt(sos(kind, f, order), x)


def sweep_filter(x, f_start, f_end, kind='lowpass', block=256, q_bw=0.9):
    """Time-varying filter (cutoff glides exponentially) processed block-wise with carried state."""
    out = np.zeros_like(x)
    n_blocks = int(np.ceil(len(x) / block))
    zi = None
    for b in range(n_blocks):
        frac = b / max(1, n_blocks - 1)
        fc = f_start * (f_end / f_start) ** frac
        if kind == 'band':
            lo, hi = fc / (1 + q_bw), min(fc * (1 + q_bw), SR / 2 - 100)
            s = sos('band', (lo, hi))
        else:
            s = sos(kind, min(fc, SR / 2 - 100))
        if zi is None:
            zi = np.zeros((s.shape[0], 2))
        seg = x[b * block:(b + 1) * block]
        y, zi = signal.sosfilt(s, seg, zi=zi)
        out[b * block:b * block + len(seg)] = y
    return out


def hump(n, peak=0.5, power=2.0):
    x = np.linspace(0, 1, n)
    w = np.where(x < peak, x / peak * 0.5, 0.5 + (x - peak) / (1 - peak) * 0.5)
    return np.sin(np.pi * w) ** power


def stereo(mono, pan=0.0, width=0.0):
    """Equal-power pan (-1 left … 1 right); optional decorrelated width."""
    l = mono * np.cos((pan + 1) * np.pi / 4)
    r = mono * np.sin((pan + 1) * np.pi / 4)
    if width:
        d = int(SR * 0.011)
        r = (1 - width) * r + width * np.concatenate([np.zeros(d), r[:-d]])
    return np.stack([l, r], 1)


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


# ── sounds ──────────────────────────────────────────────────────────────────────────────

def whoosh(dur=0.75, down=False, peak=0.55):
    n = int(SR * dur)
    noise = rng.standard_normal(n)
    a, b = (5200, 380) if down else (420, 6200)
    x = sweep_filter(noise, a, b, 'band', q_bw=1.2)
    x += 0.5 * sweep_filter(rng.standard_normal(n), a * 0.6, b * 0.6, 'lowpass')
    x *= hump(n, peak, 2.2)
    x = norm(x)
    # moving pan right → left (RTL)
    pan = np.linspace(0.55, -0.55, n)
    st = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)
    return st


def impact(dur=1.2, f0=58, f1=34):
    t = t_axis(dur)
    freq = f1 + (f0 - f1) * np.exp(-t / 0.09)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * env(t, 0.004, 0.32)
    thump = filt(rng.standard_normal(len(t)), 'lowpass', 180, 4) * env(t, 0.002, 0.045) * 2.2
    body = np.sin(2 * np.pi * 92 * t) * env(t, 0.003, 0.11) * 0.35
    x = norm(np.tanh(1.4 * (sub + thump + body)))
    return stereo(fade_tail(x), 0, 0.2)


def shimmer(dur=1.6, base=2600):
    t = t_axis(dur)
    x = np.zeros_like(t)
    ratios = [1.0, 1.25, 1.5, 1.875, 2.25, 2.5, 3.0]
    for i, r in enumerate(ratios):
        f = base * r * (1 + rng.uniform(-0.004, 0.004))
        start = i * 0.035
        tt = np.maximum(t - start, 0)
        am = 0.75 + 0.25 * np.sin(2 * np.pi * (5 + i) * tt + i)
        x += np.sin(2 * np.pi * f * tt) * env(tt, 0.02, 0.35 + 0.08 * i) * am * (t >= start) / (1 + 0.3 * i)
    air = filt(rng.standard_normal(len(t)), 'highpass', 7000) * env(t, 0.03, 0.25) * 0.12
    x = norm(x + air)
    l = x
    r = np.concatenate([np.zeros(int(SR * 0.013)), x[:-int(SR * 0.013)]])
    return np.stack([l, r], 1) * 0.9


def gavel():
    t = t_axis(0.9)
    knock = filt(rng.standard_normal(len(t)), 'band', (700, 2600)) * env(t, 0.0008, 0.018) * 2.0
    modes = sum(np.sin(2 * np.pi * f * t) * env(t, 0.0008, d) * a for f, d, a in [(196, 0.14, 1.0), (412, 0.09, 0.6), (765, 0.05, 0.45), (1180, 0.03, 0.3)])
    thump = np.sin(2 * np.pi * 70 * t) * env(t, 0.002, 0.12) * 0.9
    x = norm(np.tanh(knock + modes + thump))
    # a quieter second rebound knock (the gavel bouncing)
    d = int(SR * 0.16)
    x2 = np.concatenate([np.zeros(d), x[:-d]]) * 0.28
    return stereo(fade_tail(x + x2), 0.15, 0.15)


def coin(pitch=1.0):
    t = t_axis(1.0)
    parts = [(2093, 0.55), (3320, 0.4), (4710, 0.3), (6240, 0.22), (8030, 0.14)]
    x = sum(np.sin(2 * np.pi * f * pitch * t + rng.uniform(0, 6)) * env(t, 0.0006, d) * (1 / (1 + i * 0.4)) for i, (f, d) in enumerate(parts))
    tick = filt(rng.standard_normal(len(t)), 'highpass', 4000) * env(t, 0.0004, 0.004)
    return stereo(fade_tail(norm(x + tick)), rng.uniform(-0.3, 0.3), 0.1)


def coins(n=6, spacing=0.11):
    out = np.zeros((int(SR * (n * spacing + 1.2)), 2))
    for i in range(n):
        c = coin(rng.uniform(0.85, 1.25)) * (0.9 - i * 0.08)
        s = int(SR * (i * spacing + rng.uniform(-0.02, 0.02) + 0.02))
        out[s:s + len(c)] += c[:len(out) - s]
    return out / np.max(np.abs(out))


def riser(dur=1.0):
    t = t_axis(dur)
    n = len(t)
    noise = sweep_filter(rng.standard_normal(n), 300, 5200, 'band', q_bw=0.8)
    freq = 180 * (4.2 ** (t / dur))
    tone = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.35 + np.sin(2 * np.pi * np.cumsum(freq * 1.5) / SR) * 0.18
    shape = (t / dur) ** 2.2
    x = (norm(noise) * 0.8 + tone) * shape
    x[-int(SR * 0.012):] *= np.linspace(1, 0, int(SR * 0.012))
    return stereo(norm(x), 0, 0.35)


def tick():
    t = t_axis(0.12)
    x = np.sin(2 * np.pi * 1850 * t) * env(t, 0.0008, 0.012) + 0.4 * np.sin(2 * np.pi * 3700 * t) * env(t, 0.0005, 0.006)
    return stereo(norm(x), 0.2)


def pop():
    """Soft UI pop for each caption: short rounded chirp with a felt-like body."""
    t = t_axis(0.18)
    f = 620 + 520 * (1 - np.exp(-t / 0.012))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.003, 0.03)
    x += 0.3 * np.sin(2 * np.pi * 240 * t) * env(t, 0.002, 0.025)
    return stereo(norm(fade_tail(x)), 0, 0.1)


def click():
    t = t_axis(0.35)
    one = filt(rng.standard_normal(len(t)), 'band', (1800, 5200)) * env(t, 0.0005, 0.006)
    one += np.sin(2 * np.pi * 950 * t) * env(t, 0.0005, 0.02) * 0.5
    d = int(SR * 0.07)
    x = one + np.concatenate([np.zeros(d), one[:-d]]) * 0.8
    return stereo(norm(x), -0.1)


def reverb_ir(sec=1.4):
    t = t_axis(sec)
    ir = rng.standard_normal((len(t), 2)) * np.exp(-t / 0.38)[:, None]
    ir = signal.sosfilt(sos('lowpass', 6500), ir, axis=0)
    ir[: int(SR * 0.012)] = 0
    return ir / np.sqrt(np.sum(ir ** 2, 0))


SOUNDS = {
    'whoosh': lambda: whoosh(0.75),
    'whooshDown': lambda: whoosh(0.8, down=True, peak=0.4),
    'impact': impact,
    'shimmer': shimmer,
    'gavel': gavel,
    'coin': lambda: coin(1.0),
    'coins': coins,
    'riser': lambda: riser(1.0),
    'riserShort': lambda: riser(0.6),
    'tick': tick,
    'pop': pop,
    'click': click,
}
# Per-type trim so the categories sit together (dB).
LEVEL = {'whoosh': -9, 'whooshDown': -10, 'impact': -5, 'shimmer': -13, 'gavel': -4, 'coin': -13, 'coins': -12,
         'riser': -15, 'riserShort': -16, 'tick': -20, 'pop': -19, 'click': -12}
# How far before the cue time the sound starts (so its peak lands on the cue).
LEAD = {'whoosh': 0.375, 'whooshDown': 0.32}


def main():
    tl = json.load(open(TIMELINE, encoding='utf-8'))
    fps = tl['fps']
    scenes = {s['id']: s for s in tl['scenes']}
    total = round(tl['scenes'][-1]['end'] * fps) / fps
    n = int(round(total * SR))
    dry = np.zeros((n, 2))
    send = np.zeros((n, 2))
    cues = []

    def at(scene_id, a):
        s = scenes[scene_id]
        local = s['beats'][a] if isinstance(a, str) else float(a)
        return s['start'] + local

    for c in tl['sfx']['cues']:
        t = at(c['scene'], c['at'])
        cues.append((t, c['type'], c.get('gain', 1.0)))
        if c.get('riser'):
            d = 0.6 if c['type'] in ('click',) else 1.0
            cues.append((t - d, 'riser' if d == 1.0 else 'riserShort', 0.8))
    for s in tl['scenes']:
        if s['transitionIn'] in ('zoom', 'collapse'):
            cues.append((s['start'], 'whoosh', 0.8 if s['transitionIn'] == 'zoom' else 0.6))
            if s['transitionIn'] == 'collapse':
                cues.append((s['start'] + 0.05, 'shimmer', 0.5))
        for cap in s['captions']:
            cues.append((s['start'] + cap['from'] + 0.03, 'pop', 1.0))

    cache = {}
    for t, kind, gain in sorted(cues):
        if kind not in cache or kind in ('coin', 'coins', 'whoosh', 'whooshDown'):
            cache[kind] = SOUNDS[kind]()  # fresh noise for the variable ones
        x = cache[kind] * gain * 10 ** (LEVEL[kind] / 20)
        start = int(round((t - LEAD.get(kind, 0.0)) * SR))
        if start < 0:
            x = x[-start:]
            start = 0
        end = min(n, start + len(x))
        dry[start:end] += x[: end - start]
        if kind in ('shimmer', 'coin', 'coins', 'gavel', 'pop', 'impact'):
            send[start:end] += x[: end - start] * (0.5 if kind != 'impact' else 0.15)

    ir = reverb_ir()
    wet = np.stack([signal.fftconvolve(send[:, ch], ir[:, ch])[:n] for ch in range(2)], 1)
    mix = dry + wet * 0.22
    mix = signal.sosfilt(sos('highpass', 24), mix, axis=0)  # remove DC / inaudible rumble

    peak = np.max(np.abs(mix))
    mix = mix / peak * 10 ** (-3 / 20)  # normalise to -3 dBFS peak
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)  # gentle soft-clip safety
    mix *= 10 ** (0.5 / 20)
    mix[: int(SR * 0.01)] *= np.linspace(0, 1, int(SR * 0.01))[:, None]
    mix[-int(SR * 0.3):] *= np.linspace(1, 0, int(SR * 0.3))[:, None]

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
    with wave.open(OUT, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9)
    print(f'wrote {os.path.relpath(OUT, ROOT)}: {n / SR:.3f}s, {len(cues)} cues, peak {20 * np.log10(np.max(np.abs(mix))):.1f} dBFS, rms {rms:.1f} dBFS')


if __name__ == '__main__':
    main()
