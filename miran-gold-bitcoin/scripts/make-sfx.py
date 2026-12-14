#!/usr/bin/env python3
"""Synthesises every sound effect of the reel into public/sfx/ (48 kHz, 16-bit stereo WAV).

There is no music and no ambient pad: only effects, each tied to one motion on screen
(src/sound.tsx places them on the same frames as the animation). Everything is made
here from sine waves and filtered noise, so the sounds are original and license-free.
Seeded, so re-running gives identical files.

Usage: python3 scripts/make-sfx.py   (needs numpy)
"""
import math
import os
import wave

import numpy as np

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sfx')
rng = np.random.default_rng(20261214)



# ── building blocks ──────────────────────────────────────────────────────────

def t_axis(seconds):
    return np.arange(int(SR * seconds)) / SR


def env(t, attack, decay):
    """Smooth (sin²) attack, exponential decay: no clicks."""
    a = np.sin(np.clip(t / attack, 0, 1) * np.pi / 2) ** 2
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def hump(n, peak_at=0.5, power=2.0):
    """0 → 1 → 0 bell-shaped envelope peaking at `peak_at` (fraction of n)."""
    x = np.linspace(0, 1, n)
    warped = np.where(x < peak_at, x / peak_at * 0.5, 0.5 + (x - peak_at) / (1 - peak_at) * 0.5)
    return np.sin(np.pi * warped) ** power


def _spectral(sig, gain_of_f):
    n = len(sig)
    spec = np.fft.rfft(sig)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(spec * gain_of_f(f), n)


def lowpass(sig, fc, order=2):
    return _spectral(sig, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def lowpass_st(st, fc, order=2):
    return np.stack([lowpass(st[:, 0], fc, order), lowpass(st[:, 1], fc, order)], axis=1)


def highpass(sig, fc, order=1):
    return _spectral(sig, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order)))


def bandpass_sweep(noise, f_from, f_to, q=1.2, curve=1.0):
    """Time-varying state-variable band-pass over noise, cutoff gliding f_from → f_to."""
    n = len(noise)
    out = np.zeros(n)
    low = band = 0.0
    for i in range(n):
        p = (i / n) ** curve
        fc = f_from * (f_to / f_from) ** p
        f = 2 * math.sin(math.pi * min(fc, SR / 6) / SR)
        high = noise[i] - low - band / q
        band += f * high
        low += f * band
        out[i] = band
    return out


def norm(sig):
    return sig / (np.max(np.abs(sig)) + 1e-9)


def glide(t, f_of_t, harmonics=((1, 1.0),)):
    """Sine (plus harmonics) following an instantaneous-frequency curve."""
    ph = 2 * np.pi * np.cumsum(f_of_t) / SR
    return sum(a * np.sin(h * ph) for h, a in harmonics)


def bell(f0, t, decay, attack=0.003):
    """Soft bell: fundamental plus quieter, faster-decaying inharmonic partials."""
    return (
        np.sin(2 * np.pi * f0 * t) * env(t, attack, decay)
        + 0.28 * np.sin(2 * np.pi * f0 * 2.76 * t) * env(t, attack, decay * 0.45)
        + 0.08 * np.sin(2 * np.pi * f0 * 5.40 * t) * env(t, attack, decay * 0.2)
    )


def pad_voice(freq, t, detune_cents=5.0, voices=3):
    """Chorus of slightly detuned soft voices (fundamental + gentle 2nd/3rd harmonics)."""
    out = np.zeros(len(t))
    for v in range(voices):
        cents = (v - (voices - 1) / 2) * detune_cents + rng.uniform(-1.5, 1.5)
        f = freq * 2 ** (cents / 1200)
        ph = rng.uniform(0, 2 * np.pi)
        out += np.sin(2 * np.pi * f * t + ph) + 0.16 * np.sin(4 * np.pi * f * t + ph) + 0.04 * np.sin(6 * np.pi * f * t + ph)
    return out / voices


def pan(mono, p):
    """Equal-power pan, p in [-1 (left), 1 (right)]; p may be an array (moving pan)."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([mono * np.cos(a), mono * np.sin(a)], axis=1)


def sweep_pan(mono, p_from, p_to):
    x = np.linspace(0, 1, len(mono))
    s = x * x * (3 - 2 * x)
    return pan(mono, p_from + (p_to - p_from) * s)


def _fftconvolve(a, b):
    n = len(a) + len(b) - 1
    size = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, size) * np.fft.rfft(b, size), size)[:n]


def _make_ir(seconds=2.6, decay=0.48, predelay=0.018):
    """Stereo, decorrelated, darkening noise tail: a soft hall."""
    t = t_axis(seconds)
    irs = []
    for _ in range(2):
        tail = rng.standard_normal(len(t)) * np.exp(-t / decay)
        # Later reflections get darker: blend a heavily low-passed copy in over time.
        dark = lowpass(tail, 1800)
        mix = np.clip(t / seconds * 1.6, 0, 1)
        tail = lowpass(tail * (1 - mix) + dark * mix, 7000)
        tail = np.concatenate([np.zeros(int(SR * predelay)), tail])
        irs.append(tail / np.sqrt(np.sum(tail ** 2)))
    return irs


IR = _make_ir()


def reverb(st, wet, tail=1.6):
    """Add the shared hall to a stereo signal; output is extended by `tail` seconds."""
    pad = np.zeros((int(SR * tail), 2))
    dry = np.concatenate([st, pad])
    out = dry.copy()
    for ch in range(2):
        w = _fftconvolve(st[:, ch], IR[ch])[: len(dry)]
        out[:, ch] = dry[:, ch] * (1 - wet * 0.5) + w * wet * 6.0
    return out


def fade(st, ms_in=3, ms_out=60):
    st = st.copy()
    a = int(SR * ms_in / 1000)
    b = int(SR * ms_out / 1000)
    if a:
        st[:a] *= np.linspace(0, 1, a)[:, None]
    if b:
        st[-b:] *= (np.linspace(1, 0, b) ** 2)[:, None]
    return st


def trim_tail(st, floor_db=-66):
    level = np.max(np.abs(st), axis=1)
    thresh = np.max(level) * 10 ** (floor_db / 20)
    idx = np.nonzero(level > thresh)[0]
    return st[: idx[-1] + int(SR * 0.05)] if len(idx) else st


def write(name, st, peak=0.7, ms_in=3, trim=True):
    if st.ndim == 1:
        st = pan(st, 0)
    st = st / (np.max(np.abs(st)) + 1e-9) * peak
    if trim:
        st = trim_tail(st)
    st = fade(st, ms_in=ms_in)
    data = (np.clip(st, -1, 1) * 32767).astype('<i2').tobytes()
    with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data)
    print(f'{name}.wav  {len(st) / SR:.2f}s')


def whoosh(seconds, f_from, f_to, q=1.4, peak_at=0.5, power=2.0, curve=1.0, lp=6000):
    """Airy, rounded whoosh: swept band-passed noise under a smooth hump."""
    n = int(SR * seconds)
    sig = bandpass_sweep(rng.standard_normal(n), f_from, f_to, q=q, curve=curve)
    sig = lowpass(sig, lp)
    return norm(sig * hump(n, peak_at, power))




def thump(seconds, f_from, f_to, decay, click=0.0):
    """Low body hit: a sine falling in pitch, with an optional short noise click on top."""
    t = t_axis(seconds)
    f = f_to + (f_from - f_to) * np.exp(-t / (decay * 0.35))
    body = glide(t, f, ((1, 1.0), (2, 0.25))) * env(t, 0.002, decay)
    if click:
        n = rng.standard_normal(len(t)) * env(t, 0.0005, 0.012)
        body = body + highpass(n, 1500) * click
    return body


def metal(partials, seconds, decay, attack=0.001, spread=0.0):
    """Inharmonic metallic ring (coins, locks): each partial with its own decay."""
    t = t_axis(seconds)
    out = np.zeros(len(t))
    for i, (f, a) in enumerate(partials):
        f = f * (1 + rng.uniform(-spread, spread))
        out += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * env(t, attack, decay / (1 + i * 0.35))
    return out


def clink(scale=1.0, seconds=0.5):
    base = rng.uniform(2300, 2700) * scale
    parts = [(base, 1.0), (base * 1.47, 0.7), (base * 2.09, 0.5), (base * 2.76, 0.32), (base * 3.53, 0.2)]
    hit = highpass(rng.standard_normal(int(SR * seconds)), 3000) * env(t_axis(seconds), 0.0003, 0.004) * 0.6
    return metal(parts, seconds, 0.16, spread=0.01) + hit


def paper(seconds, f_lo=900, f_hi=4200, flutter=0.0):
    """Paper rustle: band-passed noise with crinkle grains."""
    n = int(SR * seconds)
    noise = rng.standard_normal(n)
    grains = np.zeros(n)
    for _ in range(int(seconds * 90)):
        i = rng.integers(0, n - 400)
        grains[i:i + 400] += rng.standard_normal(400) * np.exp(-np.arange(400) / 60) * rng.uniform(0.5, 1.5)
    sig = highpass(lowpass(noise * 0.6 + grains * 1.4, f_hi), f_lo)
    if flutter:
        t = t_axis(seconds)
        sig *= 0.6 + 0.4 * np.sin(2 * np.pi * flutter * t) ** 2
    return sig


def sparkle(seconds, count, f_lo=2200, f_hi=7000, decay=0.18, shape=None):
    """Scattered tiny bells across the stereo field (fairy dust)."""
    n = int(SR * seconds)
    st = np.zeros((n, 2))
    for k in range(count):
        u = rng.uniform(0, 1) if shape is None else shape(rng.uniform(0, 1))
        i = int(u * (n - SR * 0.4))
        f = math.exp(rng.uniform(math.log(f_lo), math.log(f_hi)))
        t = t_axis(min(0.6, (n - i) / SR))
        b = bell(f, t, decay * rng.uniform(0.6, 1.3)) * rng.uniform(0.4, 1.0)
        st[i:i + len(b)] += pan(b, rng.uniform(-0.8, 0.8))
    return st


def ticks(count, first_gap, last_gap, f=3200):
    """A counter rolling: `count` dry clicks, the spacing easing from first_gap to last_gap."""
    gaps = np.linspace(first_gap, last_gap, count) ** 1.0
    total = gaps.sum() + 0.08
    n = int(SR * total)
    out = np.zeros(n)
    pos = 0.0
    for k, g in enumerate(gaps):
        i = int(pos * SR)
        t = t_axis(0.03)
        c = np.sin(2 * np.pi * f * (1 + 0.04 * (k % 3)) * t) * env(t, 0.0003, 0.004)
        c += highpass(rng.standard_normal(len(t)), 2500) * env(t, 0.0002, 0.002) * 0.5
        out[i:i + len(t)] += c[: n - i]
        pos += g
    return out


def main():
    os.makedirs(OUT, exist_ok=True)

    # ── book & pages ──
    # Book slams open: an air push, then a deep wooden thud with a paper slap.
    air = whoosh(0.32, 250, 1400, q=1.0, peak_at=0.8)
    hit = thump(1.2, 140, 46, 0.32, click=0.5) + paper(1.2, 600, 3000) * env(t_axis(1.2), 0.001, 0.05) * 0.5
    write('book-slam', reverb(pan(np.concatenate([air * 0.35, hit]), 0), 0.22), peak=0.95)

    # Book closes slowly: softer, rounder thud.
    air = whoosh(0.6, 200, 900, q=0.9, peak_at=0.85) * 0.4
    hit = thump(1.4, 110, 42, 0.38, click=0.15)
    write('book-close', reverb(pan(np.concatenate([air, hit]), 0), 0.28), peak=0.85, ms_in=30)

    # Page turn: a paper swoosh travelling left → right (an Arabic book turns that way), a soft settle.
    for i in range(2):
        d = 0.62
        sw = bandpass_sweep(rng.standard_normal(int(SR * d)), 700, 3200, q=0.9) * hump(int(SR * d), 0.45, 1.6)
        rustle = paper(d, 1200, 5000) * hump(int(SR * d), 0.3, 2.5) * 0.25
        settle = np.zeros(int(SR * d))
        tt = t_axis(0.12)
        s = lowpass(rng.standard_normal(len(tt)), 900) * env(tt, 0.004, 0.03)
        settle[-len(tt):] += s * 0.6
        write(f'page-turn-{i}', reverb(sweep_pan(norm(sw) + rustle + settle, -0.6, 0.6), 0.18), peak=0.6, ms_in=10)

    # Pop-up paper folding up off the page.
    for i in range(3):
        d = 0.22
        sig = paper(d, 1000 + 300 * i, 5200, flutter=26 + 6 * i) * hump(int(SR * d), 0.35, 1.5)
        write(f'paper-pop-{i}', reverb(pan(sig, rng.uniform(-0.3, 0.3)), 0.12), peak=0.45)

    # Text pop: a soft rounded "bloop" (pitch flick up) with a tiny paper tick.
    for i, f0 in enumerate([360, 420, 480]):
        t = t_axis(0.22)
        f = f0 * (1 + 0.9 * (1 - np.exp(-t / 0.025)))
        sig = glide(t, f, ((1, 1.0), (2, 0.2))) * env(t, 0.004, 0.06)
        sig += paper(0.22, 2000, 6000) * env(t, 0.001, 0.01) * 0.25
        write(f'pop-{i}', reverb(pan(sig, 0), 0.15), peak=0.5)

    # ── characters ──
    # Bitcoin bounce: rubbery boing, a little lower and softer each time.
    for i, f0 in enumerate([300, 260, 230]):
        t = t_axis(0.35)
        f = f0 * (1 + 1.2 * np.exp(-t / 0.05)) * (1 + 0.06 * np.sin(2 * np.pi * 18 * t) * np.exp(-t / 0.15))
        sig = glide(t, f, ((1, 1.0), (2, 0.3), (3, 0.08))) * env(t, 0.002, 0.09)
        sig += thump(0.35, 160, 70, 0.06) * 0.6
        write(f'bounce-{i}', reverb(pan(sig, 0.4 - 0.2 * i), 0.15), peak=0.6 - 0.08 * i)

    # Little spark (Bitcoin's trail, small zaps).
    for i in range(3):
        d = 0.18
        n = int(SR * d)
        cr = np.zeros(n)
        for _ in range(14):
            j = rng.integers(0, n - 300)
            cr[j:j + 300] += rng.standard_normal(300) * np.exp(-np.arange(300) / 40)
        sig = highpass(cr, 2500) * hump(n, 0.2, 1)
        write(f'spark-{i}', reverb(pan(sig, rng.uniform(-0.5, 0.5)), 0.2), peak=0.35)

    # Gold steps / lands: warm metallic tock.
    sig = thump(0.5, 180, 90, 0.08) + metal([(620, 0.4), (1460, 0.2), (2210, 0.12)], 0.5, 0.12)
    write('gold-land', reverb(pan(sig, -0.3), 0.18), peak=0.6)

    # Sparkle burst (book opens) and soft sparkle (question mark, small reveals).
    write('sparkle-burst', reverb(sparkle(1.4, 70, 2000, 8000, 0.22, shape=lambda u: u ** 2.2), 0.4), peak=0.55)
    write('sparkle-soft', reverb(sparkle(1.2, 18, 2600, 7000, 0.25), 0.45), peak=0.4)

    # Golden flash swell under the book opening.
    t = t_axis(0.9)
    sw = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(587.3, 1), (880, 0.7), (1174.7, 0.5), (1760, 0.3)])
    sw *= hump(len(t), 0.25, 1.4)
    write('flash', reverb(pan(sw, 0), 0.5), peak=0.35, ms_in=10)

    # Counter rolling: fast, and the long 21,000,000 roll that slows down near the end.
    write('ticks-fast', reverb(pan(ticks(14, 0.034, 0.045), 0), 0.08), peak=0.4)
    write('ticks-long', reverb(pan(ticks(42, 0.035, 0.11, f=2800), 0), 0.08), peak=0.4)

    # ── scene 2: wind, coins, label chimes ──
    for name, d in [('wind-long', 8.0), ('wind-short', 4.5)]:
        n = int(SR * d)
        t = t_axis(d)
        chans = []
        for c in range(2):
            gust = 0.55 + 0.45 * np.sin(2 * np.pi * t / (3.1 + c * 0.4) + c) ** 2
            sig = bandpass_sweep(rng.standard_normal(n), 300, 900, q=0.7, curve=1.0)
            sig = lowpass(sig, 1600) * gust
            chans.append(sig)
        st = np.stack(chans, axis=1)
        st *= np.minimum(1, t / 0.8)[:, None] * np.minimum(1, (d - t) / 1.2)[:, None]
        write(name, st, peak=0.35, ms_in=40, trim=False)

    for i, sc in enumerate([1.0, 1.12, 0.9]):
        write(f'clink-{i}', reverb(pan(clink(sc), rng.uniform(-0.4, 0.4)), 0.2), peak=0.45)

    for i, f0 in enumerate([1174.66, 1318.51, 1479.98]):  # D6, E6, F#6 rising per label
        t = t_axis(1.4)
        sig = bell(f0, t, 0.5) + 0.35 * bell(f0 * 1.5, t, 0.35)
        write(f'chime-{i}', reverb(pan(sig, 0), 0.35), peak=0.42)

    # ── scene 3: crackle, egg crack, digital whoosh, banner ──
    d = 1.1
    n = int(SR * d)
    cr = np.zeros(n)
    for _ in range(160):
        j = rng.integers(0, n - 500)
        L = rng.integers(60, 500)
        cr[j:j + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.2, 1)
    buzz = np.sign(np.sin(2 * np.pi * 120 * t_axis(d))) * 0.05 * hump(n, 0.4, 1)
    sig = (highpass(cr, 1800) + lowpass(buzz, 2000)) * hump(n, 0.35, 0.8)
    write('crackle', reverb(pan(sig, 0.1), 0.2), peak=0.45)

    for i in range(3):
        n = int(SR * 0.3)
        sig = np.zeros(n)
        for k in range(3 + i):
            j = int(rng.uniform(0, 0.06) * SR)
            L = 900
            sig[j:j + L] += highpass(rng.standard_normal(L), 1800) * np.exp(-np.arange(L) / 90)
        sig += metal([(3100, 0.3), (4700, 0.2)], 0.3, 0.03)
        write(f'crack-{i}', reverb(pan(sig, 0), 0.15), peak=0.5 + 0.1 * i)

    # Hatch: a bigger crack that blooms into a bright little "ta-da" sparkle.
    crack = np.zeros(int(SR * 1.2))
    L = 2400
    crack[:L] += highpass(rng.standard_normal(L), 1500) * np.exp(-np.arange(L) / 300)
    t = t_axis(1.2)
    tada = (bell(1318.5, t, 0.4) + 0.7 * bell(1975.5, np.maximum(t - 0.07, 0), 0.45)) * 0.5
    st = pan(crack + tada, 0) + sparkle(1.2, 16, 3000, 8000, 0.15) * 0.5
    write('hatch', reverb(st, 0.3), peak=0.6)

    # Digital whoosh: airy sweep with a sine glide and a few bit blips riding it.
    d = 0.8
    t = t_axis(d)
    w = whoosh(d, 400, 4000, q=1.5, peak_at=0.55)
    tone = glide(t, 300 * 2 ** (3 * t / d), ((1, 1.0), (3, 0.2))) * hump(len(t), 0.6, 2) * 0.25
    q = np.round(np.sin(2 * np.pi * 900 * t) * 3) / 3 * hump(len(t), 0.7, 6) * 0.15
    write('digital-whoosh', reverb(sweep_pan(w + tone + q, 0.7, -0.5), 0.3), peak=0.55, ms_in=15)

    # Hologram powering on: rising blips.
    st = np.zeros(int(SR * 0.7))
    for k, f in enumerate([880, 1318, 1760, 2637]):
        tt = t_axis(0.12)
        b = np.sin(2 * np.pi * f * tt) * env(tt, 0.002, 0.03)
        i = int(k * 0.07 * SR)
        st[i:i + len(tt)] += b
    write('holo-on', reverb(pan(st, -0.2), 0.3), peak=0.35)

    # Banner unrolling: a paper flutter slowing down, a soft flap at the end.
    d = 0.7
    t = t_axis(d)
    sig = paper(d, 800, 4500) * (0.5 + 0.5 * np.sin(2 * np.pi * (30 * t - 14 * t * t)) ** 2) * hump(len(t), 0.3, 1)
    sig[-int(SR * 0.1):] += lowpass(rng.standard_normal(int(SR * 0.1)), 1200) * env(t_axis(0.1), 0.003, 0.025) * 2
    write('banner', reverb(pan(sig, 0), 0.15), peak=0.5)

    # ── scene 4: vault, coin cascade, lock, stamp ──
    st = np.zeros((int(SR * 2.6), 2))
    for k in range(70):
        u = rng.uniform(0, 1) ** 0.8
        i = int(u * SR * 2.1)
        c = clink(rng.uniform(0.8, 1.3), 0.35) * rng.uniform(0.25, 0.8)
        st[i:i + len(c)] += pan(c[: len(st) - i], rng.uniform(-0.7, 0.7))
    write('coin-cascade', reverb(st, 0.25), peak=0.55)

    sig = thump(1.2, 120, 45, 0.25, click=0.6) + metal([(410, 0.7), (1130, 0.5), (1870, 0.35), (2950, 0.2)], 1.2, 0.35)
    pre = np.zeros(int(SR * 0.04))
    write('lock-clank', reverb(pan(np.concatenate([pre, sig]), 0), 0.3), peak=0.9)

    sig = thump(0.8, 130, 60, 0.12, click=0.3) + paper(0.8, 400, 2500) * env(t_axis(0.8), 0.001, 0.03) * 0.6
    write('stamp', reverb(pan(sig, 0.1), 0.15), peak=0.85)

    # Light vault: circuit lines drawing on (a soft rising electric shimmer).
    d = 1.4
    t = t_axis(d)
    sig = sum(a * np.sin(2 * np.pi * f * (1 + 0.5 * t / d) * t) for f, a in [(440, 1), (660, 0.6), (1320, 0.25)])
    sig = sig * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * hump(len(t), 0.6, 1.5)
    write('circuit-grow', reverb(pan(sig, 0), 0.4), peak=0.3, ms_in=40)

    # ── scene 5: heavy gold, creak of effort, beam, arrival ──
    sig = thump(1.2, 90, 38, 0.3, click=0.4) + metal([(240, 0.6), (610, 0.4), (1290, 0.2)], 1.2, 0.3)
    write('heavy-thud', reverb(pan(sig, -0.4), 0.25), peak=0.95)

    d = 0.9
    t = t_axis(d)
    f = 70 + 25 * np.sin(2 * np.pi * 1.3 * t) + rng.standard_normal(len(t)).cumsum() * 0.02
    saw = np.mod(np.cumsum(f) / SR, 1) * 2 - 1
    sig = lowpass(saw * (0.5 + 0.5 * (rng.uniform(0, 1, len(t)) > 0.7)), 1200) * hump(len(t), 0.5, 1)
    write('strain', reverb(pan(sig, -0.4), 0.2), peak=0.3)

    d = 0.55
    t = t_axis(d)
    f = 2600 * np.exp(-t / 0.12) + 380
    sig = glide(t, f * (1 + 0.15 * np.sin(2 * np.pi * 60 * t)), ((1, 1.0), (2, 0.3))) * env(t, 0.002, 0.18)
    sig += whoosh(d, 3000, 800, q=1.6, peak_at=0.15) * 0.4
    write('zap', reverb(sweep_pan(sig, -0.1, 0.8), 0.25), peak=0.55)

    d = 1.6
    t = t_axis(d)
    sig = bell(1318.51, t, 0.6) + 0.6 * bell(1975.53, np.maximum(t - 0.09, 0), 0.6)
    write('ding', reverb(pan(sig, 0.5), 0.35), peak=0.45)

    write('phone-on', reverb(pan(norm(glide(t_axis(0.3), 600 + 900 * t_axis(0.3) / 0.3) * env(t_axis(0.3), 0.01, 0.08)), 0.4), 0.3), peak=0.3)

    # ── scene 6: rollercoaster ──
    st = np.zeros(int(SR * 2.0))
    gap = 0.11
    pos = 0.0
    while pos < 1.85:
        tt = t_axis(0.05)
        c = metal([(1800, 0.6), (3100, 0.4)], 0.05, 0.01) + thump(0.05, 400, 200, 0.01) * 0.5
        i = int(pos * SR)
        st[i:i + len(tt)] += c
        pos += gap
    write('coaster-clicks', reverb(pan(st, 0.3), 0.12), peak=0.4)
    for i, (a, b) in enumerate([(1800, 350), (2200, 300)]):
        w = whoosh(0.8, a, b, q=1.2, peak_at=0.35, lp=5000)
        write(f'drop-whoosh-{i}', reverb(sweep_pan(w, 0.6, -0.4), 0.2), peak=0.6, ms_in=10)
    for i, (a, b) in enumerate([(400, 1800)]):
        w = whoosh(0.6, a, b, q=1.2, peak_at=0.6)
        write(f'up-whoosh-{i}', reverb(sweep_pan(w, -0.3, 0.5), 0.2), peak=0.45, ms_in=10)

    d = 1.1
    t = t_axis(d)
    f = 520 * (1 - 0.35 * t / d) * (1 + 0.08 * np.sin(2 * np.pi * 7 * t))
    sig = glide(t, f, ((1, 1.0), (2, 0.25))) * env(t, 0.01, 0.5)
    write('dizzy', reverb(pan(sig, 0.3), 0.3), peak=0.35)

    t = t_axis(0.5)
    sig = glide(t, 260 * (1 + 0.5 * t), ((1, 1.0), (2, 0.4))) * env(t, 0.01, 0.12)
    write('hill-draw', reverb(pan(sig, -0.2), 0.4), peak=0.25)

    # ── scene 7: lantern & question ──
    t = t_axis(2.4)
    chord = sum(a * bell(f, np.maximum(t - k * 0.06, 0), 0.9) for k, (f, a) in enumerate([(587.33, 1), (739.99, 0.8), (880, 0.7), (1174.66, 0.4)]))
    write('warm-chime', reverb(pan(chord, 0), 0.45), peak=0.45)
    t = t_axis(1.2)
    glow = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(293.66, 1), (440, 0.6)]) * hump(len(t), 0.35, 1.2)
    write('lantern', reverb(pan(lowpass(glow, 1200), 0), 0.4), peak=0.28, ms_in=30)

    # ── scene 8: logo shimmer, paper plane, final chime ──
    d = 1.8
    t = t_axis(d)
    sh = np.zeros(len(t))
    for k, f in enumerate([1760, 2217.5, 2637, 3520, 4434]):
        sh += np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * (5 + k) * t)) * hump(len(t), 0.3 + 0.08 * k, 1.5) / (1 + k * 0.3)
    st = pan(sh, 0) + sparkle(d, 26, 3000, 8000, 0.2) * 0.6
    write('shimmer', reverb(st, 0.45), peak=0.45, ms_in=30)

    d = 1.3
    w = whoosh(d, 500, 2400, q=1.1, peak_at=0.55, power=1.5)
    flap = paper(d, 1500, 5000, flutter=14) * hump(int(SR * d), 0.5, 2) * 0.3
    write('plane-whoosh', reverb(sweep_pan(w + flap, 0.9, -0.3), 0.25), peak=0.5, ms_in=20)

    t = t_axis(3.2)
    chord = sum(a * bell(f, np.maximum(t - k * 0.09, 0), 1.3) for k, (f, a) in enumerate([(587.33, 1), (880, 0.8), (1174.66, 0.6), (1479.98, 0.45), (1760, 0.3)]))
    write('final-chime', reverb(pan(chord, 0), 0.5), peak=0.5)


if __name__ == '__main__':
    main()
