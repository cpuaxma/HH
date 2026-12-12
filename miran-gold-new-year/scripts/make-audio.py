#!/usr/bin/env python3
"""Synthesises every sound effect and mixes them with the voice-over into public/audio/mix.wav.

No music, no samples: each effect is built here from sine waves and filtered noise
(original, licence-free, deterministic). Cue times come from src/timeline.json and the
word timings in src/vo.json, the same data the visuals use, so sound and picture stay in sync.

Mix: "voiceOver" in src/timeline.json switches the VO on or off (currently off: SFX only).
With VO on, it sits on top and the SFX are ducked under it. Light shared room reverb on SFX;
final loudness normalised with ffmpeg loudnorm (-14 LUFS integrated target, -2.5 dBTP ceiling).

Usage: python3 scripts/make-audio.py      (needs numpy, scipy, ffmpeg)
"""
import json
import os
import subprocess
import wave

import numpy as np
from scipy import signal

SR = 48000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TL = json.load(open(os.path.join(ROOT, 'src', 'timeline.json'), encoding='utf-8'))
VO = json.load(open(os.path.join(ROOT, 'src', 'vo.json'), encoding='utf-8'))
CUE = TL['cues']
DUR = TL['duration']
N = int(SR * DUR)
rng = np.random.default_rng(2027)


# ── building blocks ──────────────────────────────────────────────────────────

def T(sec):
    return np.arange(int(SR * sec)) / SR


def env(t, attack, decay):
    a = np.sin(np.clip(t / max(attack, 1e-4), 0, 1) * np.pi / 2) ** 2
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def noise(sec):
    return rng.standard_normal(int(SR * sec))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype='band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, btype='low', fs=SR, output='sos'), x)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, btype='high', fs=SR, output='sos'), x)


def sweep_sine(f0, f1, sec, curve='exp'):
    t = T(sec)
    if curve == 'exp':
        f = f0 * (f1 / f0) ** (t / sec)
    else:
        f = f0 + (f1 - f0) * (t / sec)
    return np.sin(2 * np.pi * np.cumsum(f) / SR), f


def svf_bp(x, fc, q=4.0):
    """Time-varying state-variable band-pass (fc can be an array)."""
    fc = np.broadcast_to(fc, x.shape)
    low = band = 0.0
    out = np.empty_like(x)
    damp = 1.0 / q
    for i in range(len(x)):
        f = 2 * np.sin(np.pi * min(fc[i], SR / 6) / SR)
        high = x[i] - low - damp * band
        band += f * high
        low += f * band
        out[i] = band
    return out


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def bell(f, sec, ratios=(1, 2.0, 3.0, 4.16, 5.43), decays=(1, 0.6, 0.4, 0.25, 0.15), amps=(1, 0.5, 0.3, 0.2, 0.12)):
    t = T(sec)
    y = sum(a * np.sin(2 * np.pi * f * r * t) * env(t, 0.002, sec * d * 0.4) for r, d, a in zip(ratios, decays, amps))
    return norm(y)


# ── effects ─────────────────────────────────────────────────────────────────

def tick(tock=False):
    t = T(0.14)
    k = 0.82 if tock else 1.0
    click = hp(noise(0.14), 2500) * np.exp(-t / 0.0025)
    ping = np.sin(2 * np.pi * 3400 * k * t) * np.exp(-t / 0.014) * 0.55 + np.sin(2 * np.pi * 5600 * k * t) * np.exp(-t / 0.008) * 0.3
    body = np.sin(2 * np.pi * 820 * k * t) * np.exp(-t / 0.025) * 0.45
    return norm(click * 0.6 + ping + body)


def heartbeat():
    def thump(f0, f1, sec, amp):
        s, _ = sweep_sine(f0, f1, sec)
        t = T(sec)
        return s * env(t, 0.006, 0.07) * amp + lp(noise(sec), 120) * env(t, 0.003, 0.03) * amp * 0.3
    y = np.zeros(int(SR * 0.55))
    a = thump(78, 42, 0.3, 1.0)
    b = thump(70, 40, 0.3, 0.7)
    y[:len(a)] += a
    o = int(0.2 * SR)
    y[o:o + len(b)] += b
    return norm(lp(y, 180))


def waiting():
    """Comic 'wah-waah' of impatience: muted sawtooth with a wah filter."""
    notes = [(233.1, 0.0, 0.28), (220.0, 0.32, 0.6)]
    y = np.zeros(int(SR * 1.0))
    for f, start, sec in notes:
        t = T(sec)
        vib = 1 + 0.012 * np.sin(2 * np.pi * 6 * t) * np.clip(t / 0.2, 0, 1)
        bend = 1 - 0.06 * (t / sec) ** 2 if sec > 0.4 else 1
        ph = np.cumsum(f * vib * bend) / SR
        saw = 2 * (ph % 1) - 1
        wah = 450 + 1100 * np.sin(np.pi * np.clip(t / (sec * 0.7), 0, 1)) ** 2
        s = svf_bp(saw, wah, q=3.0) * env(t, 0.03, sec * 0.9) * (1 - np.clip((t - sec + 0.08) / 0.08, 0, 1))
        o = int(start * SR)
        y[o:o + len(s)] += s
    return norm(y)


def riser(sec):
    t = T(sec)
    n = svf_bp(noise(sec), 250 * (5000 / 250) ** (t / sec), q=2.5)
    s, _ = sweep_sine(90, 700, sec)
    s2, _ = sweep_sine(180, 1400, sec)
    g = (np.exp(3.2 * t / sec) - 1) / (np.exp(3.2) - 1)
    y = norm(n) * 0.7 + s * 0.35 + s2 * 0.15
    # pulse that speeds up with the tension
    rate = 2 + 10 * (t / sec) ** 2
    pulse = 0.75 + 0.25 * np.sin(2 * np.pi * np.cumsum(rate) / SR)
    return norm(y * g * pulse)


def count_hit():
    t = T(0.9)
    s, _ = sweep_sine(110, 38, 0.9)
    sub = s * env(t, 0.004, 0.22)
    trans = lp(noise(0.9), 3000) * env(t, 0.001, 0.02)
    shing = sum(np.sin(2 * np.pi * f * t) * env(t, 0.002, 0.18) for f in (2637, 3520, 4186)) * 0.12
    return norm(sub + trans * 0.5 + shing)


def boom():
    t = T(3.0)
    s, _ = sweep_sine(70, 24, 3.0)
    sub = s * env(t, 0.005, 0.7)
    rumble = lp(noise(3.0), 300, 4) * env(t, 0.005, 0.55)
    crack = hp(noise(3.0), 1500) * env(t, 0.001, 0.05)
    crackle = np.zeros_like(t)
    for _ in range(140):
        p = int(rng.uniform(0.05, 2.2) * SR)
        amp = np.exp(-p / SR / 0.8) * rng.uniform(0.2, 1)
        L = int(0.004 * SR)
        crackle[p:p + L] += hp(rng.standard_normal(L), 2000) * amp
    return norm(sub * 1.0 + norm(rumble) * 0.6 + crack * 0.4 + crackle * 0.25)


def firework_pop(big=False):
    sec = 1.6
    t = T(sec)
    s, _ = sweep_sine(140 if big else 180, 50, sec)
    thump = s * env(t, 0.002, 0.08 if big else 0.05)
    blast = bp(noise(sec), 300, 5000) * env(t, 0.001, 0.035)
    crackle = np.zeros_like(t)
    for _ in range(90 if big else 55):
        p = int(rng.uniform(0.08, 1.3) * SR)
        amp = np.exp(-(p / SR) / 0.5) * rng.uniform(0.15, 1)
        L = int(0.003 * SR)
        crackle[p:p + L] += hp(rng.standard_normal(L), 3000) * amp
    return norm(thump + blast * 0.7 + crackle * 0.35)


def rocket_whistle():
    s, f = sweep_sine(900, 2600, 0.5)
    t = T(0.5)
    hiss = hp(noise(0.5), 4000) * 0.25
    return norm((s * 0.5 + hiss) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 1.5)


def clap():
    t = T(0.12)
    x = bp(noise(0.12), 900, 3200) * env(t, 0.0015, 0.018)
    # three micro-hits make a hand clap
    y = np.zeros_like(x)
    for o in (0, 0.006, 0.013):
        k = int(o * SR)
        y[k:] += x[:len(x) - k] * (1 - o * 40)
    return y


def cheer(sec=2.0, people=26):
    t = T(sec)
    y = np.zeros_like(t)
    for _ in range(people):
        f0 = rng.uniform(170, 380)
        start = rng.uniform(0, 0.35)
        L = rng.uniform(0.7, sec - start)
        tt = np.clip(t - start, 0, None)
        on = (t >= start) & (t < start + L)
        glide = f0 * (1 + 0.25 * np.sin(np.pi * np.clip(tt / L, 0, 1)))
        vib = 1 + 0.02 * np.sin(2 * np.pi * rng.uniform(4, 7) * tt)
        ph = np.cumsum(glide * vib) / SR
        voice = 2 * (ph % 1) - 1
        a = np.sin(np.pi * np.clip(tt / L, 0, 1)) ** 0.6 * on
        y += voice * a * rng.uniform(0.5, 1)
    # vowel formants ("ay" / "ah")
    vox = bp(y, 600, 1100) * 1.0 + bp(y, 1500, 2600) * 0.5 + bp(y, 250, 500) * 0.3
    wash = bp(noise(sec), 400, 3500) * np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 0.8 * 0.4
    claps = np.zeros_like(t)
    c = clap()
    for _ in range(int(sec * 30)):
        p = int(rng.uniform(0.1, sec - 0.15) * SR)
        claps[p:p + len(c)] += c[:len(claps) - p] * rng.uniform(0.3, 1)
    out = norm(vox) * 0.55 + norm(wash) * 0.3 + norm(claps) * 0.6
    fade = np.clip((sec - t) / 0.5, 0, 1) * np.clip(t / 0.08, 0, 1)
    return norm(out * fade)


def coin_clink():
    y = np.zeros(int(SR * 0.6))
    for o, g in ((0, 1.0), (0.075, 0.6)):
        t = T(0.5)
        k = rng.uniform(0.97, 1.03)
        s = sum(a * np.sin(2 * np.pi * f * k * t) * env(t, 0.0008, d) for f, d, a in
                ((2350, 0.18, 1), (3960, 0.12, 0.7), (5480, 0.08, 0.5), (7210, 0.05, 0.35)))
        s += hp(noise(0.5), 5000) * env(t, 0.0005, 0.004) * 0.6
        p = int(o * SR)
        y[p:p + len(s)] += s * g
    return norm(y)


def popper():
    t = T(1.0)
    pop = bp(noise(1.0), 500, 4000) * env(t, 0.001, 0.02)
    rustle = hp(noise(1.0), 2500) * env(t, 0.01, 0.35) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 23 * t)))
    return norm(pop + rustle * 0.35)


def party_horn():
    t = T(0.45)
    f = 410 * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))
    ph = np.cumsum(f) / SR
    buzz = np.sign(np.sin(2 * np.pi * ph)) * 0.5 + (2 * (ph % 1) - 1) * 0.5
    return norm(lp(buzz, 2200) * env(t, 0.02, 0.3) * np.clip((0.45 - t) / 0.06, 0, 1))


def ding(f):
    a = bell(f, 1.2)
    b = bell(f * 1.5, 1.4)
    y = np.zeros(int(SR * 1.6))
    y[:len(a)] += a * 0.8
    o = int(0.09 * SR)
    y[o:o + len(b)] += b
    return norm(y)


def cork_pop():
    t = T(1.6)
    s, _ = sweep_sine(1300, 260, 0.03)
    pop = np.zeros_like(t)
    pop[:len(s)] = s * np.hanning(len(s) * 2)[len(s):]
    trans = bp(noise(1.6), 600, 6000) * env(t, 0.0005, 0.006)
    fizz = hp(noise(1.6), 4500) * env(t, 0.05, 0.5) * 0.18 * (0.7 + 0.3 * rng.random(len(t)))
    return norm(pop + trans * 0.7 + fizz)


def bonk():
    t = T(0.25)
    return norm(sum(a * np.sin(2 * np.pi * f * t) * env(t, 0.001, d) for f, d, a in ((720, 0.06, 1), (1480, 0.03, 0.5), (2900, 0.015, 0.25))))


def slide_whistle_down():
    t = T(0.55)
    f = 1700 * (480 / 1700) ** (t / 0.55)
    f = f * (1 + 0.015 * np.sin(2 * np.pi * 7 * t))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * hp(noise(0.55), 3000)
    return norm(s * env(t, 0.02, 0.6) * np.clip((0.55 - t) / 0.05, 0, 1))


def thud():
    t = T(0.6)
    s, _ = sweep_sine(120, 50, 0.6)
    return norm(s * env(t, 0.003, 0.09) + lp(noise(0.6), 600) * env(t, 0.002, 0.04) * 0.5)


def boing():
    t = T(0.45)
    f = 180 * (2.4 ** np.clip(t / 0.12, 0, 1)) * (1 + 0.08 * np.sin(2 * np.pi * 24 * t) * np.exp(-t / 0.2))
    ph = np.cumsum(f) / SR
    s = np.sin(2 * np.pi * ph) + 0.3 * np.sin(4 * np.pi * ph)
    return norm(s * env(t, 0.005, 0.18))


def notify():
    a = bell(1318.5, 0.6)
    b = bell(1760, 0.9)
    y = np.zeros(int(SR * 1.1))
    y[:len(a)] += a * 0.8
    o = int(0.11 * SR)
    y[o:o + len(b)] += b
    return norm(y)


def whoosh():
    sec = 0.62
    t = T(sec)
    fc = 500 + 2600 * np.sin(np.pi * t / sec) ** 2
    y = svf_bp(noise(sec), fc, q=1.6)
    return norm(y * np.sin(np.pi * t / sec) ** 2)


def shimmer(sec=1.8):
    t = T(sec)
    y = np.zeros_like(t)
    for _ in range(70):
        p = rng.uniform(0, sec - 0.15)
        f = rng.uniform(2800, 8000)
        tt = np.clip(t - p, 0, None)
        y += np.sin(2 * np.pi * f * tt) * env(tt, 0.004, 0.05) * (t >= p) * np.exp(-p / 1.2)
    y += hp(noise(sec), 6000) * np.exp(-t / 0.6) * 0.15
    return norm(y)


def final_chime():
    # one bell strike (inharmonic partials), not a melody
    return bell(784, 3.0, ratios=(1, 2.76, 5.4, 8.93), decays=(1, 0.55, 0.3, 0.18), amps=(1, 0.45, 0.25, 0.12))


def bus():
    return np.zeros((N, 2))


def place(buf, x, at, gain_db=0.0, pan=0.0):
    i = int(round(at * SR))
    if i >= N or i + len(x) <= 0:
        return
    if i < 0:
        x, i = x[-i:], 0
    x = x[:N - i] * 10 ** (gain_db / 20)
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * l * np.sqrt(2)
    buf[i:i + len(x), 1] += x * r * np.sqrt(2)


def read_wav(path):
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768
        if w.getnchannels() == 2:
            a = a.reshape(-1, 2).mean(axis=1)
    return a


def reverb_ir(sec=1.1):
    t = T(sec)
    ir = rng.standard_normal((len(t), 2)) * np.exp(-t / 0.28)[:, None]
    ir[:, 0] = lp(ir[:, 0], 6000)
    ir[:, 1] = lp(ir[:, 1], 6000)
    return ir / np.sqrt((ir ** 2).sum(axis=0))


# ── score ──────────────────────────────────────────────────────────────────

def build():
    sfx = bus()
    # 1 · hook: loud ticks, heartbeat, a comic 'waiting' sound
    for i, c in enumerate(CUE['ticks']):
        place(sfx, tick(tock=i % 2 == 1), c, -2, pan=0.15 if i % 2 else -0.15)
    for c in CUE['heartbeat']:
        place(sfx, heartbeat(), c, -5)
    place(sfx, waiting(), CUE['waiting'], -9, pan=0.2)

    # 2 · countdown: rising tension, a hit per number, the boom at zero
    cd = CUE['countdown']
    r = riser(CUE['zero'] - cd[0])
    place(sfx, r, cd[0], -9)
    for i, c in enumerate(cd):
        place(sfx, count_hit(), c, -6 + i * 0.8)
        place(sfx, tick(), c, -8)
    place(sfx, boom(), CUE['zero'], 0)

    # 3 · burst: firework pops, cheer + claps
    for i, c in enumerate(CUE['s3Bursts']):
        if i > 0:
            place(sfx, rocket_whistle(), c - 0.5, -20, pan=(-0.5 if i % 2 else 0.5))
        place(sfx, firework_pop(big=i == 0), c, -4 if i == 0 else -10, pan=0 if i == 0 else (-0.5 if i % 2 else 0.5))
    place(sfx, shimmer(1.4), CUE['logoIn'], -16)
    place(sfx, cheer(2.0), CUE['cheer'], -11)

    # 4 · celebration: coin clinks on each candle, soft party sounds
    for i, c in enumerate(CUE['s4Candles']):
        place(sfx, coin_clink(), c, -11, pan=-0.6 + i * 0.2)
    for i, c in enumerate(CUE['s4Poppers']):
        place(sfx, popper(), c, -14, pan=(-0.6 if i != 1 else 0.6))
    place(sfx, party_horn(), CUE['s4Poppers'][0] + 0.25, -22, pan=-0.3)
    place(sfx, party_horn(), CUE['s4Poppers'][2] + 0.2, -23, pan=0.3)
    place(sfx, cheer(5.8, people=18), TL['scenes']['s4'][0] + 0.1, -27)

    # 5 · wishes: an achievement ding on each goal word
    l5 = next(v for v in TL['vo'] if v['key'] == 'l5')['at']
    words = VO['l5']['words']
    for i, w in enumerate(CUE['goalWords']):
        t0 = l5 + next(x for x in words if x['text'] == w)['start']
        place(sfx, ding([1046.5, 1174.7, 1318.5, 1568.0][i]), t0, -13, pan=(-0.25 if i % 2 else 0.25))

    # 6 · comedy beat
    place(sfx, cork_pop(), CUE['cork'], -5, pan=0.3)
    place(sfx, bonk(), CUE['corkHit'], -9, pan=-0.4)
    place(sfx, slide_whistle_down(), CUE['corkHit'] + 0.03, -17, pan=-0.4)
    place(sfx, thud(), CUE['candleLand'], -8, pan=-0.4)
    place(sfx, notify(), CUE['notify'], -11)
    for j in CUE['jump']:
        place(sfx, boing(), j, -17, pan=0.3)
    place(sfx, popper(), CUE['jump'][0] + 0.1, -16, pan=0.3)

    # 7 · close: soft shimmer, distant fireworks, quiet final chime
    place(sfx, shimmer(1.8), CUE['shimmer'], -15)
    for i, c in enumerate(CUE['s7Bursts']):
        place(sfx, firework_pop(), c, -20, pan=(-0.6 if i % 2 else 0.6))
    place(sfx, final_chime(), CUE['chime'], -17)

    # scene wipes
    for w in CUE['wipes']:
        place(sfx, whoosh(), w - 0.31, -20)

    # shared room on the SFX
    ir = reverb_ir()
    wet = np.stack([signal.fftconvolve(sfx[:, c], ir[:, c])[:N] for c in range(2)], axis=1)
    sfx = sfx + wet * 0.12

    # voice-over (off when timeline.json has "voiceOver": false; subtitles keep the same timing)
    vo = np.zeros(N)
    for v in (TL['vo'] if TL.get('voiceOver', True) else []):
        x = read_wav(os.path.join(ROOT, 'public', 'vo', v['key'] + '.wav'))
        x = x / (np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) + 1e-9) * 0.16  # same loudness for every line
        i = int(v['at'] * SR)
        vo[i:i + len(x)] += x[:N - i]
    vo = hp(vo, 70)

    # duck the SFX under the voice
    e = np.abs(vo)
    e = signal.sosfilt(signal.butter(1, 8, fs=SR, output='sos'), e)
    duck = 1 - 0.55 * np.clip(e / 0.05, 0, 1)  # all ones when there is no VO
    duck = signal.sosfilt(signal.butter(1, 6, fs=SR, output='sos'), duck)
    sfx *= duck[:, None]

    mix = sfx * 0.55 + np.stack([vo, vo], axis=1)
    # fade the very end
    mix[-int(0.25 * SR):] *= np.linspace(1, 0, int(0.25 * SR))[:, None]
    mix = np.tanh(mix * 1.1) / 1.1
    return mix


def write(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == '__main__':
    out_dir = os.path.join(ROOT, 'public', 'audio')
    os.makedirs(out_dir, exist_ok=True)
    raw = os.path.join(out_dir, 'mix-raw.wav')
    write(raw, build())
    # two-pass loudness normalisation to social-media level
    meas = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-2.5:LRA=11:print_format=json', '-f', 'null', '-'],
                          capture_output=True, text=True).stderr
    j = json.loads(meas[meas.rindex('{'):meas.rindex('}') + 1])
    af = ('loudnorm=I=-14:TP=-2.5:LRA=11:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:'
          'measured_thresh={input_thresh}:offset={target_offset}:linear=true').format(**j)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', af, '-ar', str(SR), '-c:a', 'pcm_s16le',
                    os.path.join(out_dir, 'mix.wav')], check=True)
    os.remove(raw)
    print('wrote public/audio/mix.wav', f'(input {j["input_i"]} LUFS)')
