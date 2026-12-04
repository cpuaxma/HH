"""Original score + sound design for the reel, synthesized from scratch (no samples),
layered with crowd audio from the source clips. 48 kHz stereo, exactly 40.000 s.
120 BPM, F minor, phonk/trap: distorted 808, cowbell riff, trap hats, claps."""
import os, sys, wave, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from timeline import SHOTS, out_time_of_src, DUR
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly

SR = 48000
N = int(SR * DUR)
S = '/tmp/claude-0/s/820227438406/scratchpad'
rng = np.random.default_rng(7)
BEAT = 0.5
STEP = BEAT / 4  # 16th


def T(n): return np.arange(n) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def env_exp(n, tau): return np.exp(-T(n) / tau)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)


class Bus:
    def __init__(s): s.x = np.zeros((N, 2))
    def add(s, sig, t, gain=1.0, pan=0.0):
        if sig.ndim == 1:
            l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            sig = np.stack([sig * l * 1.414, sig * r * 1.414], 1)
        i = int(round(t * SR))
        if i < 0: sig = sig[-i:]; i = 0
        n = min(len(sig), N - i)
        if n > 0: s.x[i:i + n] += sig[:n] * gain


def reverb_ir(sec=2.0, damp=3.0, seed=1):
    r = np.random.default_rng(seed)
    n = int(sec * SR)
    ir = r.standard_normal((n, 2)) * np.exp(-T(n) * damp)[:, None]
    ir = lp(ir, 6000)
    ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]
    return ir / np.sqrt((ir ** 2).sum(0))


def reverb(x, sec=2.0, damp=3.0, wet=0.3):
    ir = reverb_ir(sec, damp)
    if x.ndim == 1: x = np.stack([x, x], 1)
    y = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet


# ---------------------------------------------------------------- instruments
def kick808(dur=0.9, f0=48, punch=1.0, drive=2.5):
    n = int(dur * SR); t = T(n)
    f = f0 + 140 * np.exp(-t / 0.035) * punch
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(n, dur * 0.45)
    click = hp(rng.standard_normal(n), 2500) * env_exp(n, 0.004) * 0.5
    return np.tanh((x + click) * drive) / np.tanh(drive)


def bass808(note, dur, glide_from=None, drive=3.0):
    n = int(dur * SR); t = T(n)
    f = np.full(n, mtof(note))
    if glide_from is not None:
        f = mtof(note) + (mtof(glide_from) - mtof(note)) * np.exp(-t / 0.06)
    ph = 2 * np.pi * np.cumsum(f) / SR
    a = np.minimum(t / 0.004, 1) * np.exp(-t / (dur * 0.8))
    rel = int(0.03 * SR); a[-rel:] *= np.linspace(1, 0, rel)
    x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)
    return np.tanh(x * a * drive) * 0.8


def clap(dur=0.35):
    n = int(dur * SR); t = T(n)
    nz = bp(rng.standard_normal(n), 900, 5000)
    e = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022, 0.031]):
        i = int(d * SR); e[i:] += np.exp(-(t[:n - i]) / (0.006 if k < 3 else 0.09))
    body = np.sin(2 * np.pi * 190 * t) * env_exp(n, 0.04) * 0.5
    return (nz * e + body) * 0.7


def snare(dur=0.25):
    n = int(dur * SR); t = T(n)
    nz = hp(rng.standard_normal(n), 1500) * env_exp(n, 0.06)
    body = np.sin(2 * np.pi * 200 * t * (1 + 0.3 * np.exp(-t / 0.01))) * env_exp(n, 0.05)
    return (nz * 0.7 + body * 0.6) * 0.7


def hat(dur=0.05, open_=False):
    n = int((0.3 if open_ else dur) * SR)
    # metallic: sum of detuned squares, then highpass
    t = T(n); x = np.zeros(n)
    for f in [205.3, 304.4, 369.6, 522.7, 540, 800]:
        x += np.sign(np.sin(2 * np.pi * f * 3.1 * t))
    x = hp(x + rng.standard_normal(n) * 2, 7000, 4)
    return x * env_exp(n, 0.09 if open_ else 0.018) * 0.12


def cowbell(note, dur=0.22):
    # 808-style cowbell: two squares a fifth-ish apart, bandpassed; tuned to the riff
    n = int(dur * SR); t = T(n)
    f = mtof(note)
    x = np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.4818 * t))
    x = bp(x, f * 0.9, f * 4, 2)
    e = 0.65 * env_exp(n, 0.012) + 0.35 * env_exp(n, 0.11)
    return np.tanh(x * e * 1.6) * 0.35


def pad(notes, dur, cutoff=900):
    n = int(dur * SR); t = T(n); x = np.zeros((n, 2))
    for m in notes:
        for d, p in [(-0.08, 0), (0.0, 1), (0.08, 0)]:
            f = mtof(m + d)
            saw = 2 * ((f * t + rng.random()) % 1) - 1
            x[:, p] += saw * 0.5; x[:, 1 - p] += saw * 0.3
    x = lp(x, cutoff, 2)
    a = np.minimum(t / 0.8, 1) * np.minimum((dur - t) / 0.6, 1)
    return x * a[:, None] * 0.12


def heartbeat(gain=1.0):
    def thump(f, d, a):
        n = int(d * SR); t = T(n)
        return np.sin(2 * np.pi * f * t * (1 + 0.6 * np.exp(-t / 0.02))) * env_exp(n, d / 3) * a
    lub = thump(52, 0.22, 1.0); dub = thump(46, 0.2, 0.75)
    out = np.zeros(int(0.5 * SR)); out[:len(lub)] += lub
    i = int(0.17 * SR); out[i:i + len(dub)] += dub
    return np.tanh(lp(out, 180) * 2.2) * gain


def impact(size=1.0, dur=2.5, low=38):
    n = int(dur * SR); t = T(n)
    boom = np.sin(2 * np.pi * np.cumsum(low + 90 * np.exp(-t / 0.05)) / SR) * env_exp(n, 0.45 * size)
    crack = bp(rng.standard_normal(n), 300, 6000) * env_exp(n, 0.03)
    thud = lp(rng.standard_normal(n), 400) * env_exp(n, 0.08) * 1.5
    x = np.tanh((boom * 1.4 + crack * 0.6 + thud) * 1.8) * 0.8
    return reverb(x, 2.2, 2.2, 0.35)


def punch_hit():
    n = int(0.4 * SR); t = T(n)
    body = np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-t / 0.015)) / SR) * env_exp(n, 0.07)
    smack = bp(rng.standard_normal(n), 800, 7000) * env_exp(n, 0.018) * 1.6
    return np.tanh((body + smack) * 2.0) * 0.7


def whoosh(dur=0.35, up=True):
    n = int(dur * SR); t = T(n); x = rng.standard_normal(n)
    out = np.zeros(n); seg = 256
    for k in range(0, n, seg):
        u = k / n if up else 1 - k / n
        fc = 400 + 5000 * u ** 2
        out[k:k + seg] = bp(x[k:k + seg + 512], fc * 0.6, min(fc * 1.6, 20000))[:len(out[k:k + seg])]
    a = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return out * a * 0.5


def riser(dur, f0=200, f1=2400):
    n = int(dur * SR); t = T(n); u = t / dur
    f = f0 * (f1 / f0) ** (u ** 2)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    nz = hp(rng.standard_normal(n), 1000) * 0.25
    return (tone + nz) * u ** 2.5


def rev_cymbal(dur=1.0):
    n = int(dur * SR)
    x = hp(rng.standard_normal(n), 4000) * env_exp(n, 0.35)
    return x[::-1] * 0.35


def tape_rewind(dur=0.65):
    n = int(dur * SR); t = T(n)
    f = 900 + 700 * np.sin(2 * np.pi * 14 * t) + 2500 * (t / dur)
    chirp = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.15
    nz = bp(rng.standard_normal(n), 1500, 7000) * 0.3
    am = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 22 * t))
    a = np.minimum(t / 0.05, 1) * np.minimum((dur - t) / 0.08, 1)
    return lp((chirp + nz) * am * a, 7000)


def braam(dur=1.4, note=29):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for m, g in [(note, 1), (note + 12, 0.6), (note + 7 + 12, 0.3)]:
        f = mtof(m)
        x += g * (2 * ((f * t) % 1) - 1)
    x = lp(np.tanh(x * 2), 700, 2)
    return x * np.minimum(t / 0.02, 1) * env_exp(n, 0.7) * 0.4


def tinnitus(dur):
    n = int(dur * SR); t = T(n)
    return np.sin(2 * np.pi * 6200 * t) * 0.012 * np.sin(np.pi * t / dur)


# ---------------------------------------------------------------- arrangement
music = Bus(); sfx = Bus(); crowd = Bus()
F1, Ab1, Bb1, C2, Db2, Eb2 = 29, 32, 34, 36, 37, 39


def beat_bar(t0, energy=1.0, var=0):
    """One 2-second bar of the main groove starting at t0."""
    kicks = [0, 3, 7, 10] if var == 0 else [0, 3, 6, 10, 13]
    for s in kicks: music.add(kick808(), t0 + s * STEP, 0.55)
    for s in [4, 12]: music.add(clap(), t0 + s * STEP, 1.2, 0.05)
    hs = list(range(0, 16, 2)) if energy < 1.2 else list(range(16))
    for s in hs: music.add(hat(), t0 + s * STEP, 1.8 if s % 4 == 0 else 1.2, 0.3)
    if var == 1:  # 32nd roll on the last beat
        for k in range(8): music.add(hat(), t0 + 1.5 + k * STEP / 2, 0.8 + 0.14 * k, 0.3)
    # 808 line
    line = [(0, F1, 3, None), (3, F1, 4, None), (7, Ab1, 3, F1), (10, C2, 3, None), (13, Eb2, 3, C2)] if var == 0 else \
           [(0, F1, 3, None), (3, F1, 3, None), (6, Db2, 4, None), (10, C2, 3, Db2), (13, Bb1, 3, None)]
    for s, nt, ln, gl in line: music.add(bass808(nt, ln * STEP, gl), t0 + s * STEP, 0.4)
    # cowbell riff (F minor)
    riff = [65, 68, 72, 75, 72, 68, 70, 68, 65, 68, 72, 77, 75, 72, 70, 68] if var == 0 else \
           [65, 65, 68, 72, 70, 68, 65, 63, 65, 68, 72, 75, 77, 75, 72, 70]
    for s, nt in enumerate(riff):
        if s in (5, 13) and var == 0: continue
        music.add(cowbell(nt), t0 + s * STEP, 1.6 * energy ** 0.5, -0.25 if s % 2 else 0.25)


# HOOK 0-3 ------------------------------------------------------------
H1 = SHOTS[0]
hook_contact = out_time_of_src(H1, 123.367)
sfx.add(impact(1.2, 3.0, 34), hook_contact - 0.02, 0.9)
music.add(pad([F1 + 12, Ab1 + 12, C2 + 12], 2.4, 500), 0.0, 0.8)
sfx.add(braam(1.6), 1.95, 0.8)
sfx.add(punch_hit(), 1.95, 0.6)
sfx.add(tape_rewind(0.65), 2.35, 0.55)
sfx.add(rev_cymbal(0.6), 2.4, 0.5)

# HERO 3-7 ------------------------------------------------------------
music.add(pad([F1 + 12, C2 + 12, Ab1 + 24, Eb2 + 12], 4.0, 1100), 3.0, 1.0)
for k, tt in enumerate([3.0, 4.0, 5.0, 6.0]):
    sfx.add(heartbeat(), tt, 0.95)
sfx.add(whoosh(0.4), 4.3, 0.5, 0.4)  # whip-pan c3 -> c2
# filtered riff tease
tease = Bus()
for b in range(2):
    for s, nt in enumerate([65, 68, 72, 75, 72, 68, 70, 68, 65, 68, 72, 77, 75, 72, 70, 68]):
        tease.add(cowbell(nt), 5.0 + b * 2 + s * STEP, 0.5)
tease.x[:int(5.0 * SR)] = 0; tease.x[int(6.88 * SR):] = 0
music.x += lp(tease.x, 900) * np.linspace(0.2, 1.0, N)[:, None] * (T(N) < 7)[:, None]
music.add(riser(1.85), 5.0, 0.7)
music.add(rev_cymbal(1.0), 6.0, 0.6)
sfx.add(hp(np.zeros(10), 100), 0, 0)

# THE WORK 7-17 -------------------------------------------------------
for b, t0 in enumerate(np.arange(7.0, 17.0, 2.0)):
    beat_bar(t0, 1.0, var=(b % 2))
music.add(impact(0.8, 2.0, 40), 7.0, 0.6)  # drop
contacts = [s for s in SHOTS if s['section'] in ('work', 'response') and 'contact' in s]
for s in contacts:
    tc = out_time_of_src(s, s['contact'])
    sfx.add(punch_hit(), tc, 1.0, 0.1)
    sfx.add(kick808(0.6, 42, 1.2, 4), tc, 0.5)
    sfx.add(whoosh(0.25, True), tc - 0.22, 0.35, -0.3)
for tt in [10.5, 12.5, 14.0, 25.0]:
    sfx.add(whoosh(0.3), tt - 0.18, 0.55, 0.5)

# THE DROP 17-22 (music cut, underwater, heartbeat) -------------------
music.x[int(17.0 * SR):int(22.0 * SR)] = 0
sfx.add(impact(1.0, 3.5, 32), 17.0, 0.85)
for tt in [17.45, 18.65, 19.85, 21.05]:
    sfx.add(heartbeat(), tt, 1.1)
sfx.add(tinnitus(4.6), 17.2, 1.0)

# THE RISE 22-25 ------------------------------------------------------
rise = Bus()
for tt in [22.0, 22.7, 23.3, 23.8, 24.2, 24.5, 24.75]:
    sfx.add(heartbeat(), tt, 1.15)
sfx.add(impact(0.9, 2.0, 36), 22.2, 0.8)  # NOT OUT slam
for k in range(4): rise.add(kick808(), 22.0 + k * 0.5, 0.8)
for k in range(8): rise.add(hat(), 23.0 + k * 0.25, 0.6)
for k in range(16): rise.add(snare(), 24.0 + k * 0.0625, 0.25 + 0.04 * k)
rise.add(bass808(F1, 2.9), 22.0, 0.5)
rise.add(rev_cymbal(1.0), 24.0, 0.8)
rise.add(riser(3.0, 150, 3000), 22.0, 0.6)
# opening low-pass: render in blocks with rising cutoff
seg = int(0.05 * SR)
y = np.zeros_like(rise.x)
a0, a1 = int(22.0 * SR), int(25.0 * SR)
for i in range(a0, a1, seg):
    u = (i - a0) / (a1 - a0)
    fc = 250 * (16000 / 250) ** (u ** 1.5)
    blk = rise.x[max(i - 2048, 0):i + seg]
    y[i:i + seg] = lp(blk, min(fc, 20000))[-len(y[i:i + seg]):]
music.x += y

# RESPONSE 25-29 ------------------------------------------------------
for b, t0 in enumerate([25.0, 27.0]):
    beat_bar(t0, 1.4, var=1 - b)
music.add(impact(0.7, 1.5, 40), 25.0, 0.5)

# THE FINISH 29-36 ----------------------------------------------------
F = [s for s in SHOTS if s['id'] == 'F1'][0]
fin = out_time_of_src(F, F['contact'])
music.x[int(29.0 * SR):int(33.0 * SR)] = 0
sfx.add(riser(fin - 29.0, 120, 1500), 29.0, 0.35)
sfx.add(heartbeat(), 29.2, 0.9); sfx.add(heartbeat(), 30.1, 1.0)
sfx.add(impact(1.6, 4.0, 30), fin - 0.01, 1.15)
sfx.add(kick808(1.6, 36, 1.5, 5), fin - 0.01, 0.8)
sfx.add(braam(2.0, 29), fin, 0.7)
for b, t0 in enumerate([33.0, 35.0, 37.0]):
    beat_bar(t0, 1.2, var=b % 2)
music.add(impact(0.9, 2.0, 38), 33.0, 0.6)  # RECEIPT DELIVERED slam
music.add(rev_cymbal(0.8), 32.2, 0.6)

# CELEBRATION freeze 38.1 -> ring out
music.x[int(38.1 * SR):] *= 0
sfx.add(impact(1.3, 2.0, 32), 38.1, 0.95)
sfx.add(braam(1.9, 29), 38.1, 0.6)
music.add(bass808(F1, 1.8), 38.1, 0.55)
music.add(rev_cymbal(1.0), 37.1, 0.5)

# ---------------------------------------------------------------- crowd from the clips
def rd(p):
    w = wave.open(p)
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float64) / 32768


A = {c: rd(f'{S}/audio/{c}.wav') for c in ['c1', 'c2', 'c3']}


def clip_audio(c, a, b, rate=1.0):
    x = A[c][int(a * SR):int(b * SR)]
    if rate != 1.0:
        up, dn = int(round(100 / rate)), 100
        x = resample_poly(x, up, dn, axis=0)  # slower + lower pitch (tape-style)
    return x


def fade(x, fi=0.05, fo=0.1):
    n = len(x); e = np.ones(n)
    a, b = int(fi * SR), int(fo * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] = np.minimum(e[-b:], np.linspace(1, 0, b))
    return x * e[:, None]


# picture-synced ambience for real-time shots, kept low and band-limited
for s in SHOTS:
    a, b = s['_f'](0), s['_f'](s['t1'] - s['t0'])
    rate = (b - a) / (s['t1'] - s['t0'])
    if rate < 0.6 or s.get('freeze'): continue
    x = clip_audio(s['clip'], min(a, b), max(a, b), max(rate, 0.6))
    x = bp(x, 250, 5000)
    crowd.add(fade(x[:int((s['t1'] - s['t0']) * SR)], 0.03, 0.05), s['t0'], 0.35)
# underwater crowd during the drop
uw = lp(clip_audio('c3', 24.3, 26.9, 0.5), 380, 4)
crowd.add(fade(uw[:int(5.0 * SR)], 0.3, 0.6), 17.0, 1.6)
# finish: tense real-time room before the clinch, then a big boosted roar
crowd.add(fade(bp(clip_audio('c1', 121.7, 123.3), 300, 4000), 0.1, 0.05), 29.0, 0.25)
roar = bp(clip_audio('c1', 123.35, 125.95, 0.75), 200, 6000)
crowd.add(fade(roar, 0.01, 0.6), fin, 1.5)
roar2 = bp(clip_audio('c3', 24.5, 26.5), 250, 6000)
crowd.add(fade(roar2, 0.05, 0.5), fin + 0.05, 1.0)
crowd.add(fade(bp(clip_audio('c1', 123.6, 125.9), 250, 6000), 0.1, 0.8), 33.0, 1.3)
# synthetic crowd swell on the knockdown (shaped noise) so the roar reads as huge
n = int(5.0 * SR); t = T(n)
sw = bp(rng.standard_normal((n, 2)), 300, 2500) * (np.minimum(t / 0.3, 1) * np.exp(-t / 2.2))[:, None]
sw *= (1 + 0.3 * np.sin(2 * np.pi * 3.1 * t))[:, None]
crowd.add(sw * 0.12, fin, 1.0)
crowd.add(fade(bp(clip_audio('c1', 123.6, 125.9), 250, 6000), 0.1, 1.0), 36.0, 0.6)

# ---------------------------------------------------------------- mix + master
def comp_sidechain(x, trig_times, depth=0.35, rel=0.18):
    g = np.ones(N)
    for tt in trig_times:
        i = int(tt * SR); n = int(0.4 * SR)
        e = 1 - depth * np.exp(-T(n) / rel)
        g[i:i + n] = np.minimum(g[i:i + n], e[:len(g[i:i + n])])
    return x * g[:, None]


hits = [out_time_of_src(s, s['contact']) for s in contacts] + [fin, 17.0, 22.2, 33.0, 38.1, hook_contact, 1.95]
mix = comp_sidechain(music.x, hits, 0.5) * 0.85 + sfx.x * 0.9 + comp_sidechain(crowd.x, hits, 0.2)
mix = hp(mix, 25)
# glue: normalise, gentle saturation on the loudest peaks only, then peak-normalise to -1 dBFS
mix /= np.percentile(np.abs(mix), 99.95)
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= 0.89 / np.abs(mix).max()
mix[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))[:, None]
out = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
w = wave.open(f'{S}/audio/mix.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(out.tobytes()); w.close()
print('mix written', out.shape, 'peak', np.abs(mix).max(), 'hook contact', hook_contact, 'finish', fin)
