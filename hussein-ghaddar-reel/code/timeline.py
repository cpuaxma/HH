"""Edit decision list for the Hussein Ghaddar comeback reel.
All times in seconds. Output: 30 fps, 1200 frames (40.000 s), 1080x1920.
Each shot maps output time -> source time with monotone (PCHIP) keyframes, so
speed ramps ease in and out instead of jumping."""
import numpy as np
from scipy.interpolate import PchipInterpolator

FPS = 30
DUR = 40.0
NFRAMES = int(FPS * DUR)
SRC_FPS = {'c1': 30, 'c2': 30, 'c3': 60}
BPM = 120
BEAT = 60 / BPM

RED = (226, 35, 45)
GREEN = (24, 170, 92)
WHITE = (245, 242, 236)


def strike(D, c, at, slow=0.4, zone=(0.10, 0.14)):
    """Keyframes for a speed-ramped strike: full speed -> `slow` through the contact
    window [c-zone0, c+zone1] -> snap back to full speed. Contact lands at shot-relative
    output time `at` (placed on the beat grid)."""
    zl = (zone[0] + zone[1]) / slow
    t1 = at - zone[0] / slow
    return [(0, c - zone[0] - t1), (t1, c - zone[0]), (t1 + zl, c + zone[1]), (D, c + zone[1] + (D - t1 - zl))]


# shot: id, clip, out start, out end, keyframes (relative out time, src time), extras
SHOTS = [
    # ---- 0:00-0:03 HOOK: flash-forward to his knockdown, slow-mo, freeze, rewind
    dict(id='H1', clip='c1', t0=0.00, t1=2.35, kf=[(0, 123.00), (0.35, 123.333), (1.95, 123.733), (2.35, 123.734)],
         focus='pair', zoom=(1.9, 2.1), section='hook'),
    dict(id='H2', clip='c1', t0=2.35, t1=3.00, kf=[(0, 123.733), (0.65, 121.00)],
         focus='pair', zoom=(2.1, 1.8), section='hook', rewind=True),
    # ---- 0:03-0:07 HERO INTRO
    dict(id='I1', clip='c3', t0=3.00, t1=4.50, kf=[(0, 0.40), (1.5, 1.75)],
         focus='hero', zoom=(1.25, 1.4), section='hero'),
    dict(id='I2', clip='c2', t0=4.50, t1=7.00, kf=[(0, 48.70), (2.5, 50.55)],
         focus='hero', zoom=(1.65, 1.9), section='hero', roto=True),
    # ---- 0:07-0:16 THE WORK (cuts on the beat, ramps into every impact)
    dict(id='W1', clip='c1', t0=7.00, t1=9.00, kf=strike(2.0, 5.53, 0.83, slow=0.3, zone=(0.22, 0.25)), focus='pair', zoom=(1.45, 1.6),
         section='work', label='KICK', contact=5.53, arc=True, roto=True),
    dict(id='W2', clip='c1', t0=9.00, t1=10.50, kf=strike(1.5, 91.65, 0.5), focus='pair', zoom=(1.95, 2.05),
         section='work', label='KNEE', contact=91.65, arc=True, roto=True),
    dict(id='W3', clip='c1', t0=10.50, t1=12.50, kf=strike(2.0, 115.40, 1.0), focus='pair', zoom=(1.8, 1.95),
         section='work', label='KICK', contact=115.40, arc=True, roto=True),
    dict(id='W4', clip='c2', t0=12.50, t1=14.00, kf=strike(1.5, 17.55, 0.5), focus='pair', zoom=(1.3, 1.4),
         section='work', label='CLINCH', contact=17.55, roto=True),
    dict(id='W5', clip='c1', t0=14.00, t1=16.00, kf=strike(2.0, 28.20, 0.83, slow=0.3, zone=(0.22, 0.25)), focus='pair', zoom=(1.7, 1.85),
         section='work', label='KICK', contact=28.20, arc=True, roto=True),
    # ---- 0:16-0:22 THE DROP
    dict(id='D1', clip='c3', t0=16.00, t1=17.00, kf=[(0, 23.50), (1.0, 24.25)], focus='hero', zoom=(1.5, 1.6),
         section='drop'),
    dict(id='D2', clip='c3', t0=17.00, t1=19.60, kf=[(0, 24.25), (2.6, 25.00)], focus='hero', zoom=(1.6, 1.8),
         section='drop'),
    dict(id='D3', clip='c3', t0=19.60, t1=22.00, kf=[(0, 26.00), (2.4, 26.65)], focus='hero', zoom=(1.6, 1.75),
         section='drop'),
    # ---- 0:22-0:25 THE RISE
    dict(id='R1', clip='c3', t0=22.00, t1=23.20, kf=[(0, 26.65), (1.2, 27.65)], focus='hero', zoom=(1.5, 1.6),
         section='rise', roto=True),
    dict(id='R2', clip='c3', t0=23.20, t1=25.00, kf=[(0, 27.70), (1.8, 28.45)], focus='face', zoom=(1.9, 2.6),
         section='rise', roto=True),
    # ---- 0:25-0:29 THE RESPONSE (faster)
    dict(id='P1', clip='c3', t0=25.00, t1=26.00, kf=strike(1.0, 5.20, 0.5, slow=0.6, zone=(0.06, 0.08)), focus='pair',
         zoom=(1.4, 1.55), section='response', contact=5.20, arc=True),
    dict(id='P2', clip='c1', t0=26.00, t1=27.00, kf=strike(1.0, 118.20, 0.5, slow=0.6, zone=(0.06, 0.08)), focus='pair',
         zoom=(1.75, 1.9), section='response', contact=118.20),
    dict(id='P3', clip='c2', t0=27.00, t1=28.00, kf=strike(1.0, 53.75, 0.5, slow=0.6, zone=(0.06, 0.08)), focus='pair',
         zoom=(1.8, 1.95), section='response', contact=53.75),
    dict(id='P4', clip='c1', t0=28.00, t1=29.00, kf=strike(1.0, 3.95, 0.5, slow=0.6, zone=(0.06, 0.08)), focus='pair',
         zoom=(1.25, 1.35), section='response', contact=3.95),
    # ---- 0:29-0:36 THE FINISH
    dict(id='F1', clip='c1', t0=29.00, t1=36.00,
         kf=[(0, 121.70), (1.5, 123.20), (3.8, 123.80), (7.0, 126.80)],
         focus='pair', zoom=(1.9, 2.1), section='finish', contact=123.367, roto=True),
    # ---- 0:36-0:40 CELEBRATION
    dict(id='C1', clip='c1', t0=36.00, t1=38.10, kf=[(0, 126.80), (2.1, 128.50)], focus='face', zoom=(1.5, 2.05),
         section='celebration', roto=True),
    dict(id='C2', clip='c1', t0=38.10, t1=40.00, kf=[(0, 128.50), (1.9, 128.501)], focus='face', zoom=(2.05, 2.15),
         section='celebration', roto=True, freeze=True),
]

for s in SHOTS:
    k = np.array(s['kf'], float)
    s['_f'] = PchipInterpolator(k[:, 0], k[:, 1])


def shot_at(t):
    for s in SHOTS:
        if s['t0'] <= t < s['t1'] + 1e-9:
            return s
    return SHOTS[-1]


def src_time(s, t):
    r = min(max(t - s['t0'], 0), s['t1'] - s['t0'])
    return float(s['_f'](r))


def out_time_of_src(s, src, n=2000):
    """Inverse lookup: first output time in shot s where source time reaches src."""
    ts = np.linspace(s['t0'], s['t1'], n)
    v = np.array([src_time(s, t) for t in ts])
    rev = v[-1] < v[0]
    idx = np.argmin(np.abs(v - src))
    return float(ts[idx])


def needed_frames():
    """Every source frame index any output frame touches (both neighbours for interpolation)."""
    need = {}
    for i in range(NFRAMES):
        t = (i + 0.5) / FPS if False else i / FPS
        s = shot_at(t)
        st = src_time(s, t) * SRC_FPS[s['clip']]
        need.setdefault(s['clip'], set()).update({int(np.floor(st)), int(np.ceil(st))})
    return need


if __name__ == '__main__':
    for s in SHOTS:
        a, b = src_time(s, s['t0']), src_time(s, s['t1'])
        extra = ''
        if 'contact' in s:
            extra = f" contact@{out_time_of_src(s, s['contact']):.2f}"
        print(f"{s['id']:3} {s['clip']} {s['t0']:5.2f}-{s['t1']:5.2f}  src {a:7.3f}->{b:7.3f}  "
              f"avg {(b - a) / (s['t1'] - s['t0']):+.2f}x{extra}")
    for c, v in needed_frames().items():
        print(c, len(v), min(v), max(v))
