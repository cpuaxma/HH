"""Soundtrack for the Muay Thai reel: synthesized phonk / Thai-percussion beat at 150 BPM,
enhanced pad cracks with sub-bass hits, time-mapped gym ambience, and ducking.

Usage: python3 audio.py <workdir> <out.wav>
Needs <workdir>/src/A.wav and B.wav (mono 48 kHz dumps of the clips' audio).
Every musical event is placed on the same 0.1 s (16th-note) grid the picture is cut to.
"""
import sys, math, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
import edl

SR = 48000
WD, OUT = sys.argv[1], sys.argv[2]
SHOTS, IMPACTS, TOTAL = edl.timeline()
N = int((TOTAL + 0.6) * SR)
STEP = edl.BEAT / 4          # 16th note = 0.1 s
DROP = 2.0                   # beat drops on the smash cut out of the hook
rng = np.random.default_rng(42)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)

def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)

def env(n, attack, decay):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / decay)

def add(buf, x, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= buf.shape[0]:
        return
    if i < 0:
        x = x[-i:]; i = 0
    n = min(len(x), buf.shape[0] - i)
    l = math.cos((pan + 1) * math.pi / 4); r = math.sin((pan + 1) * math.pi / 4)
    buf[i:i + n, 0] += x[:n] * gain * l * 1.4142
    buf[i:i + n, 1] += x[:n] * gain * r * 1.4142

# ----------------------------------------------------------------------------- instruments

def kick(pitch_end=46, dur=0.45, punch=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = pitch_end + (165 - pitch_end) * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.22)
    click = hp(rng.standard_normal(n), 2500) * np.exp(-t / 0.003) * 0.35 * punch
    return np.tanh((body + click) * 1.8) * 0.8

def bass808(freq, dur, glide_from=None, drive=2.4):
    n = int(dur * SR); t = np.arange(n) / SR
    f = np.full(n, freq, float)
    if glide_from:
        g = np.exp(-t / 0.06)
        f = freq + (glide_from - freq) * g
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph)
    e = np.clip(t / 0.004, 0, 1) * np.exp(-t / max(dur * 0.9, 0.2))
    e[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    return np.tanh(x * e * drive) * 0.55

def clap():
    n = int(0.35 * SR); t = np.arange(n) / SR
    noise = bp(rng.standard_normal(n), 900, 5000)
    e = np.zeros(n)
    for k, d in enumerate((0.0, 0.011, 0.022)):
        i = int(d * SR); e[i:] += np.exp(-(t[: n - i]) / (0.008 if k < 2 else 0.13))
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05) * 0.3
    return (noise * e * 0.5 + body)

def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 7500, 4)
    return x * np.exp(-t / (0.09 if open_ else 0.014)) * 0.35

def cowbell(semis):
    n = int(0.32 * SR); t = np.arange(n) / SR
    k = 2 ** (semis / 12)
    x = np.sign(np.sin(2 * np.pi * 540 * k * t)) + np.sign(np.sin(2 * np.pi * 800 * k * t))
    x = bp(x, 450 * k, 3800, 2)
    e = np.exp(-t / 0.08) * 0.75 + np.exp(-t / 0.012) * 0.25
    return x * e * 0.22

def ching(open_=True):
    """Thai finger cymbals: inharmonic metallic partials (open 'ching' / closed 'chap')."""
    n = int((0.9 if open_ else 0.08) * SR); t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f, a in ((2630, 1), (3917, .7), (5290, .5), (7140, .35), (8820, .2)))
    x = x * np.exp(-t / (0.16 if open_ else 0.018))
    x += hp(rng.standard_normal(n), 6000) * np.exp(-t / 0.004) * 0.6
    return x * 0.06

def glong(freq=120):
    """Low hand drum (klong) slap: pitched body + skin noise."""
    n = int(0.4 * SR); t = np.arange(n) / SR
    f = freq * (1 + 0.6 * np.exp(-t / 0.02))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    x += bp(rng.standard_normal(n), 300, 2000) * np.exp(-t / 0.012) * 0.4
    return x * 0.45

def riser(dur, lo=300, hi=6000):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n); seg = 2048
    for i in range(0, n, seg):
        c = lo * (hi / lo) ** (i / n)
        out[i:i + seg] = bp(x[i:i + seg], c * 0.7, min(c * 1.4, SR / 2 - 100), 1)
    return out * (t / dur) ** 2.2 * 0.5

def whoosh(dur=0.32):
    n = int(dur * SR); t = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 400, 3500)
    return x * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2 * (t / dur) * 0.6

def boom(dur=1.6, f0=58):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 1.4 * np.exp(-t / 0.05))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55)
    x += lp(rng.standard_normal(n), 500) * np.exp(-t / 0.25) * 0.25
    return np.tanh(x * 1.6) * 0.9

def sub_hit(dur=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 42 + 80 * np.exp(-t / 0.045)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18) * 0.9

def reverb_ir(dur=1.8, decay=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-t / decay)[:, None]
    ir[:, 0] = lp(ir[:, 0], 5000); ir[:, 1] = lp(ir[:, 1], 5000)
    return ir / np.sqrt((ir ** 2).sum(0))

# ----------------------------------------------------------------------------- music

E1, G1, A1, B1, D1, C2, D2 = 41.20, 49.00, 55.00, 61.74, 36.71, 65.41, 73.42

def music():
    m = np.zeros((N, 2)); drums = np.zeros((N, 2))
    # hook: sub drone + reverse-cymbal swell into the drop
    d = bass808(E1, 2.0, drive=1.2) * 0.6
    add(m, d, 0.0, 0.5)
    add(m, riser(1.55), DROP - 1.55, 0.55)
    # frame 1 must not be silent: an air swell straight into the hook kick at 0.40
    add(m, riser(0.4, 1200, 9000), 0.0, 0.9)
    add(m, glong(70) * 0.8, 0.0, 0.7)
    add(m, hp(rng.standard_normal(int(0.6 * SR)), 5000) * np.linspace(0, 1, int(0.6 * SR)) ** 3 * 0.4, DROP - 0.6, 0.6)

    spin = next(s for s in SHOTS if s["id"] == "spin")
    grin = next(s for s in SHOTS if s["id"] == "grin")
    freeze = next(s for s in SHOTS if s["id"] == "freeze")
    montage0 = next(s for s in SHOTS if s["id"] == "m_a_kick")["start"]
    mute = (spin["start"] + 0.4, spin["start"] + 0.8)      # silence for the spin, back on the backfist
    outro = grin["start"]

    bass_bar = [(0, E1, 6), (6, G1, 4), (10, E1, 4), (14, D1, 2)]
    bass_bar2 = [(0, E1, 6), (6, B1, 3), (9, A1, 3), (12, G1, 2), (14, D1, 2)]
    bell_bar = [(0, 0), (2, 0), (3, 3), (6, 0), (8, 5), (10, 3), (11, 0), (14, -2)]
    bell_bar2 = [(0, 0), (2, 0), (3, 3), (6, 7), (8, 5), (10, 3), (12, 0), (14, 3)]
    kick_bar = [0, 6, 10]
    prev_bass = None
    nsteps = int((TOTAL - DROP) / STEP)
    for s in range(nsteps):
        t = DROP + s * STEP
        bar, st = divmod(s, 16)
        if mute[0] - 1e-6 <= t < mute[1] - 1e-6:
            continue
        outro_mode = t >= outro
        dense = montage0 <= t < spin["start"]
        # drums
        if st in kick_bar or (dense and st == 13):
            add(drums, kick(), t, 0.75 if not outro_mode else 0.5)
        if st == 8 or (dense and st == 15 and bar % 2 == 1):
            add(drums, clap(), t, 0.55 if st == 8 else 0.3)
        if not outro_mode or st % 4 == 2:
            roll = (bar % 2 == 1 and st >= 12) or dense and st >= 14
            if st % 2 == 0 or roll:
                add(drums, hat(open_=(st == 14 and not roll)), t, 0.5 if st % 4 == 2 else 0.33, pan=0.25)
        if st in (4, 12):
            add(drums, ching(True), t, 1.0, pan=-0.35)
        if st in (6, 14):
            add(drums, ching(False), t, 1.0, pan=-0.35)
        if st in (3, 11) or (dense and st == 7):
            add(drums, glong(118 if st == 3 else 96), t, 0.5, pan=0.15)
        # 808 + cowbell
        for (s0, f, ln) in (bass_bar2 if bar % 2 else bass_bar):
            if st == s0:
                add(m, bass808(f, ln * STEP + 0.05, glide_from=prev_bass if prev_bass and abs(prev_bass - f) > 1 else None), t, 0.5)
                prev_bass = f
        for (s0, semi) in (bell_bar2 if bar % 2 else bell_bar):
            if st == s0 and t >= DROP + 1.6:  # bell enters on bar 2
                add(m, cowbell(semi), t, 0.9 if not outro_mode else 0.6, pan=0.1)
    # freeze: the beat drops to a muffled low-pass while the frame holds
    a, b = int((freeze["start"] + 0.5) * SR), int((freeze["start"] + freeze["dur"]) * SR)
    for buf in (m, drums):
        seg = buf[a:b].copy()
        muff = np.stack([lp(seg[:, 0], 350, 4), lp(seg[:, 1], 350, 4)], 1)
        x = np.linspace(0, 1, b - a)[:, None]
        mixw = np.clip(np.minimum(x / 0.15, (1 - x) / 0.25), 0, 1)
        buf[a:b] = seg * (1 - mixw) + muff * mixw
    # spin: riser into the silence
    add(m, riser(0.8, 500, 9000), spin["start"], 0.45)
    # outro: fade the loop away under the CTA
    fade_a = int((outro + 2.6) * SR)
    fade = np.ones(N); fade[fade_a:] = np.clip(1 - (np.arange(N - fade_a) / SR) / 2.4, 0, 1)
    out = (m + drums) * fade[:, None]
    # final hit with the last line
    add(out, boom(2.0, 52), outro + 0.4 + 0.8, 0.55)
    return out

# ----------------------------------------------------------------------------- impacts + ambience

def load(name):
    x, sr = sf.read(f"{WD}/src/{name}.wav")
    if x.ndim > 1:
        x = x.mean(1)
    return x

SRC = {"A": load("A"), "B": load("B")}


def pad_crack(clip, src_t):
    """Lift the real pad crack from the clip at its transient, then make it louder and punchier."""
    x = SRC[clip]
    i = int(src_t * SR)
    win = x[max(i - int(0.04 * SR), 0): i + int(0.04 * SR)]
    pk = max(i - int(0.04 * SR), 0) + int(np.argmax(np.abs(hp(win, 800))))
    a, b = pk - int(0.006 * SR), pk + int(0.16 * SR)
    seg = x[max(a, 0):b].copy()
    seg = hp(seg, 140)
    t = np.arange(len(seg)) / SR
    shaper = 1 + 2.5 * np.exp(-t / 0.025)          # transient shaper: exaggerate the snap
    seg = seg * shaper * np.exp(-t / 0.09)
    seg = seg / (np.abs(seg).max() + 1e-9)
    presence = bp(seg, 1800, 5500) * 0.8           # pad "crack" band
    seg = np.tanh((seg + presence) * 2.2) * 0.8
    return seg, pk / SR - max(a, 0) / SR             # offset of the transient within seg


def synth_crack():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 1500, 7000) * np.exp(-t / 0.008) * 0.6


def impacts(duck):
    fx = np.zeros((N, 2))
    ir = reverb_ir(1.4, 0.35)
    slow_heavy = {"hook", "freeze", "spin", "combo1", "combo2", "b_round", "b_knee", "bodykick", "teep", "split"}
    for imp in IMPACTS:
        t = imp["t"]; heavy = imp["kind"] in ("kick", "knee", "teep")
        clip = imp["clip"]
        if clip == "split":  # crack from both gyms, same frame
            sh = next(s for s in SHOTS if s["id"] == "split")
            lt = t - sh["start"]
            srcs = []
            for key in ("top", "bottom"):
                half = sh[key]
                part = next(p for p in half["parts"] if p[0][1] - 1e-6 <= lt <= p[-1][1] + 1e-6)
                st = next(a[0] for a in part if abs(a[1] - lt) < 1e-6)
                srcs.append((half["clip"], st))
            srcs = srcs[: 1] if IMPACTS.index(imp) % 2 else srcs[1:]
        else:
            srcs = [(clip, imp["src"])]
        for c, st in srcs:
            seg, off = pad_crack(c, st)
            add(fx, seg, t - off, 0.9 if heavy else 0.65, pan=rng.uniform(-0.1, 0.1))
        add(fx, synth_crack(), t, 0.45 if heavy else 0.3)
        if heavy:
            add(fx, sub_hit(), t, 0.55)
            if imp["shot"] in slow_heavy:
                add(fx, whoosh(0.3), t - 0.3, 0.35)
                tail = np.zeros((int(1.4 * SR), 2)); seg, off = pad_crack(srcs[0][0], srcs[0][1])
                wet = np.stack([fftconvolve(seg, ir[:, 0])[: len(tail)], fftconvolve(seg, ir[:, 1])[: len(tail)]], 1)
                fx[int((t - off) * SR): int((t - off) * SR) + len(wet)] += wet[: N - int((t - off) * SR)] * 0.25
            if imp["shot"] in ("hook", "freeze", "spin"):
                add(fx, boom(1.8, 55 if imp["shot"] != "spin" else 48), t, 0.55)
        # duck the music under every impact
        i = int(t * SR); a = int(0.008 * SR); r = int((0.26 if heavy else 0.16) * SR)
        depth = 0.55 if heavy else 0.32
        shape = np.concatenate([np.linspace(0, depth, a), depth * np.exp(-np.arange(r) / (r / 3))])
        j = max(i - a, 0)
        duck[j:j + len(shape)] = np.maximum(duck[j:j + len(shape)], shape[: N - j])
    return fx


def ambience():
    """The real gym sound under everything, following the picture's time remap (pitched down in slow motion)."""
    out = np.zeros(N)
    import remap as rr
    for s in SHOTS:
        a, b = int(s["start"] * SR), int((s["start"] + s["dur"]) * SR)
        lt = (np.arange(a, b) - a) / SR
        if s["clip"] == "split":
            parts = [("top", s["top"]), ("bottom", s["bottom"])]
            for key, half in parts:
                for p in half["parts"]:
                    m = (lt >= p[0][1] - 1e-9) & (lt < p[-1][1] + 1e-9)
                    st = rr.remap_array(p, None, lt[m])
                    x = SRC[half["clip"]]
                    v = np.interp(st * SR, np.arange(len(x)), x)
                    out[a:b][m] += v * 0.6
            continue
        st = rr.remap_array(s["anchors"], s.get("freeze"), lt)
        x = SRC[s["clip"]]
        v = np.interp(st * SR, np.arange(len(x)), x)
        spd = np.gradient(st) * SR
        g = np.clip((spd - 0.25) / 0.6, 0.12, 1.0)  # quieter when slowed
        if s.get("ending"):
            g = np.where(spd < 0.05, 0.0, g)       # freeze frame = room tone only (added below)
        seg = v * g
        # 6 ms fades at every cut so splices never click
        f = int(0.006 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        out[a:b] += seg
    # room tone under the freeze, from the clip's quietest moment
    x = SRC["A"]; rt = x[int(28.2 * SR): int(28.9 * SR)]
    grin = next(s for s in SHOTS if s["id"] == "grin")
    for k in range(int(grin["dur"] / 0.6) + 1):
        add_mono(out, rt * np.hanning(len(rt)) * 0.5, grin["start"] + 1.0 + k * 0.35)
    return out


def add_mono(buf, x, t):
    i = int(t * SR); n = min(len(x), len(buf) - i)
    if n > 0:
        buf[i:i + n] += x[:n]


if __name__ == "__main__":
    duck = np.zeros(N)
    mus = music()
    fx = impacts(duck)
    amb = ambience()
    amb = hp(amb, 90)
    duck = lp(duck, 40)
    mus = mus * (1 - duck)[:, None]
    mix = mus * 0.62 + fx * 0.95 + np.stack([amb, amb], 1) * 0.5
    mix = np.stack([hp(mix[:, 0], 32, 2), hp(mix[:, 1], 32, 2)], 1)
    # bus glue: gentle saturation + peak limiting
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.93
    fo = int(0.05 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
    sf.write(OUT, mix.astype(np.float32), SR, subtype="FLOAT")
    print("wrote", OUT, f"{len(mix) / SR:.2f}s")
