"""Compositor for the Hussein Ghaddar comeback reel.
usage: render.py START END OUTDIR   (output frame range, writes PNGs)"""
import os, sys, pickle, math, functools, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from timeline import SHOTS, FPS, NFRAMES, SRC_FPS, RED, GREEN, WHITE, shot_at, src_time, out_time_of_src
from PIL import Image, ImageDraw, ImageFont

cv2.setNumThreads(2)
S = '/tmp/claude-0/s/820227438406/scratchpad'
OW, OH = 1080, 1920
ANTON = S + '/fonts/Anton-Regular.ttf'
INTER = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
INTER_SB = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
PICKS = pickle.load(open(S + '/track.pkl', 'rb'))
SID = {s['id']: s for s in SHOTS}
C_RED = np.array(RED, np.float32) / 255
C_GREEN = np.array(GREEN, np.float32) / 255
C_WHITE = np.array(WHITE, np.float32) / 255


# ------------------------------------------------------------------ source access
@functools.lru_cache(maxsize=48)
def load(clip, idx):
    """Native-resolution source frame (the AI upscale happens per output frame on the crop)."""
    for d in (0, 1, -1, 2, -2, 3, -3):
        p = f'{S}/frames/{clip}/{idx + d:05d}.png'
        if os.path.exists(p):
            im = cv2.imread(p, cv2.IMREAD_COLOR)[:, :, ::-1]
            return np.ascontiguousarray(im)
    raise FileNotFoundError(clip, idx)


import sr as SR


def nearest_pick(clip, fidx, role='h', maxd=6):
    P = PICKS.get(clip, {})
    best = None
    for d in range(0, maxd + 1):
        for f in (int(round(fidx)) - d, int(round(fidx)) + d):
            if f in P and P[f].get(role) is not None:
                return f, P[f][role]
    return None, None


def unpack(d):
    h, w = d['shape']
    return np.unpackbits(d['mask'])[:h * w].reshape(h, w)


# ------------------------------------------------------------------ easing
def clamp01(x): return min(max(x, 0.0), 1.0)
def ease_io(x): x = clamp01(x); return x * x * (3 - 2 * x)
def ease_out(x): x = clamp01(x); return 1 - (1 - x) ** 3
def ease_back(x, k=1.9):
    x = clamp01(x); x -= 1; return 1 + (k + 1) * x ** 3 + k * x ** 2


# ------------------------------------------------------------------ camera
def subject(s, st):
    clip = s['clip']; fidx = st * SRC_FPS[clip]
    f, h = nearest_pick(clip, fidx, 'h', 10)
    _, o = nearest_pick(clip, fidx, 'o', 3)
    if h is None: return None
    W, H = h['W'], h['H']
    x1, y1, x2, y2 = h['box']
    hc = np.array([(x1 + x2) / 2 / W, (y1 + y2) / 2 / H]); hh = (y2 - y1) / H
    foc = s['focus']
    if foc == 'face':
        kp = h.get('kpts')
        if kp is not None and kp[0, 2] > 0.3:
            p = np.array([kp[0, 0] / W, kp[0, 1] / H])
        else:
            p = np.array([hc[0], y1 / H + 0.1 * hh])
        return p, 0.36, hh
    if foc == 'pair' and o is not None:
        ox1, oy1, ox2, oy2 = o['box']
        oc = np.array([(ox1 + ox2) / 2 / W, (oy1 + oy2) / 2 / H])
        if abs(oc[0] - hc[0]) < 0.45:
            p = hc * 0.62 + oc * 0.38
            return p, 0.53, hh
    return hc, 0.52, hh


@functools.lru_cache(maxsize=64)
def cam_path(sid):
    s = SID[sid]
    n = int(round((s['t1'] - s['t0']) * FPS)) + 1
    ts = s['t0'] + np.arange(n) / FPS
    pts = []
    for t in ts:
        r = subject(s, src_time(s, t))
        pts.append(r)
    good = [i for i, r in enumerate(pts) if r is not None]
    sx = np.zeros(n); sy = np.zeros(n); an = np.zeros(n); hh = np.zeros(n)
    if not good:
        sx[:] = 0.5; sy[:] = 0.55; an[:] = 0.5
    else:
        gi = np.array(good)
        for arr, k in [(sx, 0), (sy, 1)]:
            arr[:] = np.interp(np.arange(n), gi, [pts[i][0][k] for i in good])
        an[:] = np.interp(np.arange(n), gi, [pts[i][1] for i in good])
        hh[:] = np.interp(np.arange(n), gi, [pts[i][2] for i in good])
    sig = 3.5 if abs((src_time(s, s['t1']) - src_time(s, s['t0'])) / (s['t1'] - s['t0'])) > 0.6 else 6
    sx = gauss_smooth(sx, sig); sy = gauss_smooth(sy, sig)
    hh = gauss_smooth(hh, 8)
    return ts, sx, sy, an, hh


def gauss_smooth(a, sig):
    if len(a) < 3: return a
    r = int(3 * sig); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sig) ** 2); k /= k.sum()
    p = np.pad(a, r, mode='edge')
    return np.convolve(p, k, mode='valid')


SHAKES = []  # (time, amplitude in crop fraction, decay)


def shake(t):
    dx = dy = 0.0
    for t0, amp, dec in SHAKES:
        if t0 <= t < t0 + 6 * dec:
            e = amp * math.exp(-(t - t0) / dec)
            dx += e * (math.sin(91 * t + 1.3) + 0.6 * math.sin(57 * t + 0.4))
            dy += e * (math.sin(77 * t + 2.1) + 0.6 * math.sin(43 * t + 0.9))
    return dx, dy


def camera(s, t, extra_zoom=1.0, xoff=0.0):
    ts, sx, sy, an, hh = cam_path(s['id'])
    u = (t - s['t0']) / max(s['t1'] - s['t0'], 1e-6)
    z0, z1 = s['zoom']
    z = (z0 + (z1 - z0) * ease_io(u)) * extra_zoom
    k = np.clip((t - s['t0']) * FPS, 0, len(ts) - 1)
    cx = np.interp(k, np.arange(len(ts)), sx); syv = np.interp(k, np.arange(len(ts)), sy)
    a = np.interp(k, np.arange(len(ts)), an)
    if s['focus'] != 'face':  # never crop his head/feet: subject <= 86% of frame height
        hmax = float(hh.max()) if len(hh) else 0
        if hmax > 0: z = min(z, 0.86 / hmax * extra_zoom)
    w = 1 / z; h = 1 / z
    cy = syv - a * h + h / 2
    dx, dy = shake(t)
    cx += dx * w + xoff * w; cy += dy * h
    cx = min(max(cx, w / 2), 1 - w / 2); cy = min(max(cy, h / 2), 1 - h / 2)
    return cx, cy, w, h


def affine(cx, cy, w, h, W, H):
    sc = OW / (w * W)
    x0 = (cx - w / 2) * W; y0 = (cy - h / 2) * H
    return np.array([[sc, 0, -x0 * sc], [0, sc, -y0 * sc]], np.float32)


def warp(img, M, interp=cv2.INTER_CUBIC):
    return cv2.warpAffine(img, M, (OW, OH), flags=interp, borderMode=cv2.BORDER_REFLECT)


def to_out(pt_norm, cam):
    cx, cy, w, h = cam
    return ((pt_norm[0] - (cx - w / 2)) / w * OW, (pt_norm[1] - (cy - h / 2)) / h * OH)


# ------------------------------------------------------------------ frame fetch + slow-mo interpolation
DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


def flow_interp(A, B, a):
    sa = cv2.resize(A, (OW // 2, OH // 2), interpolation=cv2.INTER_AREA)
    sb = cv2.resize(B, (OW // 2, OH // 2), interpolation=cv2.INTER_AREA)
    ga = cv2.cvtColor(sa, cv2.COLOR_RGB2GRAY); gb = cv2.cvtColor(sb, cv2.COLOR_RGB2GRAY)
    f01 = DIS.calc(ga, gb, None); f10 = DIS.calc(gb, ga, None)
    f01 = cv2.resize(f01, (OW, OH)) * 2; f10 = cv2.resize(f10, (OW, OH)) * 2
    gx, gy = np.meshgrid(np.arange(OW, dtype=np.float32), np.arange(OH, dtype=np.float32))
    w0 = cv2.remap(A, gx - a * f01[..., 0], gy - a * f01[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    w1 = cv2.remap(B, gx - (1 - a) * f10[..., 0], gy - (1 - a) * f10[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return (w0.astype(np.float32) * (1 - a) + w1.astype(np.float32) * a)


def speed_at(s, t):
    dt = 0.5 / FPS
    return (src_time(s, t + dt) - src_time(s, t - dt)) / (2 * dt)


def base_frame(s, t, cam):
    clip = s['clip']; fps = SRC_FPS[clip]
    st = src_time(s, t); fidx = st * fps
    sp = speed_at(s, t)
    def get(i):
        return SR.render_crop(load(clip, i), cam, OW, OH, key=(clip, i))
    if abs(sp) > 2.0:  # rewind / fast: temporal blur over the step
        step = sp * fps / FPS
        acc = None; nsub = 4
        for k in range(nsub):
            i = int(round(fidx + step * (k / nsub - 0.5)))
            f = get(i).astype(np.float32)
            acc = f if acc is None else acc + f
        return acc / nsub / 255, fidx
    i0 = int(math.floor(fidx)); a = fidx - i0
    if a < 0.07 or abs(sp) > 0.85 and a < 0.5:
        return get(i0).astype(np.float32) / 255, i0
    if a > 0.93 or abs(sp) > 0.85:
        return get(i0 + 1).astype(np.float32) / 255, i0 + 1
    A = get(i0); B = get(i0 + 1)
    return flow_interp(A, B, a) / 255, fidx


def sharpen(img, amt=0.55, sig=1.2):
    """Luminance-only unsharp mask (no colour fringing on the upscaled edges)."""
    d = (img - cv2.GaussianBlur(img, (0, 0), sig)).mean(2, keepdims=True)
    return np.clip(img + amt * d, 0, 1)


# ------------------------------------------------------------------ matte
def box(x, r): return cv2.blur(x, (2 * r + 1, 2 * r + 1))


def guided(I, p, r=8, eps=2e-3):
    mI, mp = box(I, r), box(p, r)
    a = (box(I * p, r) - mI * mp) / (box(I * I, r) - mI * mI + eps)
    b = mp - a * mI
    return box(a, r) * I + box(b, r)


def matte(s, fidx, cam, img):
    clip = s['clip']
    f, h = nearest_pick(clip, fidx, 'h', 4)
    if h is None or h.get('mask') is None: return None
    m = unpack(h).astype(np.float32)
    Hm, Wm = m.shape
    m = cv2.warpAffine(m, affine(*cam, Wm, Hm), (OW, OH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    small = cv2.resize(img, (OW // 2, OH // 2), interpolation=cv2.INTER_AREA)
    g = cv2.cvtColor(small.astype(np.float32), cv2.COLOR_RGB2GRAY)
    ms = cv2.resize(m, (OW // 2, OH // 2), interpolation=cv2.INTER_AREA)
    q = guided(g, ms, 6, 1e-3)
    q = cv2.resize(np.clip(q, 0, 1), (OW, OH), interpolation=cv2.INTER_LINEAR)
    q = np.clip((q - 0.15) / 0.7, 0, 1)
    return cv2.GaussianBlur(q, (0, 0), 1.2)


def hero_box_out(s, fidx, cam):
    f, h = nearest_pick(s['clip'], fidx, 'h', 8)
    if h is None: return None
    W, H = h['W'], h['H']
    x1, y1, x2, y2 = h['box']
    a = to_out((x1 / W, y1 / H), cam); b = to_out((x2 / W, y2 / H), cam)
    return a[0], a[1], b[0], b[1]


# ------------------------------------------------------------------ grade
@functools.lru_cache(maxsize=4)
def clip_gains(clip):
    P = PICKS[clip]; fs = sorted(P)[::max(1, len(P) // 12)]
    acc = []
    for f in fs:
        im = load(clip, f).astype(np.float32) / 255
        im = cv2.resize(im, (180, 320))
        l = im.mean(2); sel = (l > 0.15) & (l < 0.8)
        acc.append(im[sel].mean(0))
    m = np.mean(acc, 0)
    g = m.mean() / m
    return 1 + 0.65 * (g - 1)


def grade(img, clip, desat=0.0, crush=0.0, warmth=0.0):
    x = img * clip_gains(clip)[None, None, :]
    x = np.clip((x - 0.03 - 0.03 * crush) / (0.97 - 0.05 * crush), 0, 1)
    s = x * x * (3 - 2 * x)
    x = x + (s - x) * (0.42 + 0.2 * crush)
    lum = x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    sat = 1.08 * (1 - desat)
    x = lum[..., None] + (x - lum[..., None]) * sat
    sh = (1 - lum) ** 3
    x = x + sh[..., None] * np.array([-0.012, 0.0, 0.018], np.float32) * (1 - desat)
    if warmth: x = x + np.array([0.02, 0.008, -0.015], np.float32) * warmth
    return np.clip(x, 0, 1)


def spotlight(img, bx, strength=0.42, rad=1.0):
    gx = np.linspace(0, 1, OW // 8, dtype=np.float32)[None, :] * OW
    gy = np.linspace(0, 1, OH // 8, dtype=np.float32)[:, None] * OH
    if bx is None:
        cx, cy, rx, ry = OW / 2, OH * 0.55, OW * 0.75, OH * 0.55
    else:
        x1, y1, x2, y2 = bx
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        rx = max((x2 - x1) * 1.1, 330) * rad; ry = max((y2 - y1) * 0.85, 520) * rad
    d = ((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2
    m = np.exp(-0.5 * d)
    v = 1 - strength * (1 - m)
    # global corner vignette
    vx = (gx / OW - 0.5) * 2; vy = (gy / OH - 0.5) * 2
    v *= 1 - 0.22 * np.clip(vx ** 2 + vy ** 2 - 0.4, 0, None)
    v = cv2.resize(v, (OW, OH), interpolation=cv2.INTER_LINEAR)
    return img * v[..., None]


# ------------------------------------------------------------------ text
@functools.lru_cache(maxsize=256)
def font(path, size): return ImageFont.truetype(path, int(size))


def text_layer(items):
    """items: list of dict(text, font, size, color(0-1 rgb), x(center), y(top), alpha, track(letterspacing px),
    shadow). Returns premultiplied RGBA float32 full-frame."""
    can = Image.new('RGBA', (OW, OH), (0, 0, 0, 0))
    sh = Image.new('L', (OW, OH), 0)
    d = ImageDraw.Draw(can); ds = ImageDraw.Draw(sh)
    for it in items:
        if it.get('alpha', 1) <= 0.003: continue
        f = font(it.get('font', ANTON), max(it['size'], 4))
        col = tuple(int(c * 255) for c in it['color']) + (int(255 * clamp01(it.get('alpha', 1))),)
        tr = it.get('track', 0)
        if tr:
            widths = [f.getlength(ch) for ch in it['text']]
            tw = sum(widths) + tr * (len(widths) - 1)
            x = it['x'] - tw / 2
            for ch, wd in zip(it['text'], widths):
                d.text((x, it['y']), ch, font=f, fill=col)
                if it.get('shadow'): ds.text((x, it['y']), ch, font=f, fill=int(255 * it.get('alpha', 1)))
                x += wd + tr
        else:
            tw = f.getlength(it['text'])
            d.text((it['x'] - tw / 2, it['y']), it['text'], font=f, fill=col)
            if it.get('shadow'): ds.text((it['x'] - tw / 2, it['y']), it['text'], font=f, fill=int(255 * it.get('alpha', 1)))
    for it in items:
        if it.get('rect'):
            x1, y1, x2, y2 = it['rect']
            col = tuple(int(c * 255) for c in it['color']) + (int(255 * clamp01(it.get('alpha', 1))),)
            if x2 > x1: d.rectangle([x1, y1, x2, y2], fill=col)
    a = np.asarray(can).astype(np.float32) / 255
    rgb = a[..., :3] * a[..., 3:4]
    shadow = None
    if any(it.get('shadow') for it in items):
        shadow = cv2.GaussianBlur(np.asarray(sh).astype(np.float32) / 255, (0, 0), 14) * 0.55
    return rgb, a[..., 3], shadow


def comp(img, layer):
    rgb, al, shadow = layer
    if shadow is not None: img = img * (1 - shadow[..., None])
    return img * (1 - al[..., None]) + rgb


def fit_size(text, width, fnt=ANTON, track=0):
    f = font(fnt, 100); w = f.getlength(text) + track * (len(text) - 1)
    return 100 * width / w


def slam(t, t0, dur=0.16):
    """scale, alpha for a slam-in"""
    if t < t0: return 1.5, 0.0
    p = (t - t0) / dur
    return 1.0 + 0.5 * (1 - ease_back(p, 1.2)), clamp01((t - t0) / 0.05)


# ------------------------------------------------------------------ graphics
def rope_band(p, img_out, img_in, angle=-7.0):
    """Ring-rope wipe: a rope sweeps top->bottom; above it the incoming shot."""
    gy, gx = np.mgrid[0:OH, 0:OW].astype(np.float32)
    th = math.radians(angle)
    yr = gy * math.cos(th) - (gx - OW / 2) * math.sin(th)
    pos = -260 + p * (OH + 520)
    half = 95.0
    d = (yr - pos) / half  # -1..1 inside rope
    inc = (d < 0).astype(np.float32)
    inc = cv2.GaussianBlur(inc, (0, 0), 2)
    out = img_out * (1 - inc[..., None]) + img_in * inc[..., None]
    # shadow below rope
    sh = np.exp(-np.clip(d - 1, 0, None) * 1.8) * (d > 1) * 0.55
    out *= (1 - sh[..., None])
    inside = np.abs(d) < 1
    shade = np.sqrt(np.clip(1 - d ** 2, 0, 1))
    twist = 0.5 + 0.5 * np.sin((gx * math.cos(th) + yr * 0.9) / 26.0 + d * 2.2)
    base = np.array([0.88, 0.85, 0.78], np.float32)
    rope = base[None, None, :] * (0.35 + 0.65 * shade[..., None]) * (0.82 + 0.18 * twist[..., None])
    rope = cv2.GaussianBlur(rope, (0, 0), sigmaX=0.6, sigmaY=6)  # vertical motion blur
    a = np.clip((1 - np.abs(d)) * 6, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), sigmaX=0.6, sigmaY=4)
    out = out * (1 - a[..., None]) + rope * a[..., None]
    # thin accent lines riding the rope edges
    for off, col in [(-1.12, C_GREEN), (1.12, C_RED)]:
        ln = np.exp(-((d - off) * half / 2.2) ** 2)
        out = out * (1 - ln[..., None]) + col * ln[..., None]
    return out


def whip_blur(img, amt):
    if amt <= 0.01: return img
    L = int(10 + 150 * amt)
    k = np.ones((1, L), np.float32) / L
    return cv2.filter2D(img, -1, k, borderType=cv2.BORDER_REFLECT)


def flare(img, t, t0, dur, y=360):
    u = (t - t0) / dur
    if not 0 <= u <= 1: return img
    e = math.sin(math.pi * u) ** 1.5
    cx = -200 + (OW + 400) * ease_io(u)
    gy, gx = np.mgrid[0:OH // 4, 0:OW // 4].astype(np.float32) * 4
    streak = np.exp(-((gx - cx) / 520) ** 2 - ((gy - y) / 7) ** 2)
    orb = np.exp(-(((gx - cx) ** 2 + (gy - y) ** 2) / (2 * 70 ** 2)))
    ghost = np.exp(-(((gx - (OW - cx)) ** 2 + (gy - (OH * 0.5 + (OH * 0.5 - y) * 0.6)) ** 2) / (2 * 50 ** 2))) * 0.25
    L = cv2.resize((streak * 0.55 + orb * 0.6)[..., None] * np.array([1.0, 0.93, 0.84], np.float32) +
                   ghost[..., None] * C_GREEN, (OW, OH))
    return 1 - (1 - img) * (1 - L * e * 0.55)  # screen


def arc_layer(s, t, cam):
    """Thin tracked arc tracing his kicking ankle through the slow-mo window."""
    if not s.get('arc'): return None
    clip = s['clip']; fps = SRC_FPS[clip]; c = s['contact']
    st = src_time(s, t)
    if not (c - 0.33 <= st <= c + 0.42): return None
    # gather ankle positions
    pts = {15: [], 16: []}
    for f in range(int((c - 0.40) * fps), int((c + 0.30) * fps) + 1):
        P = PICKS.get(clip, {}).get(f)
        if not P or P.get('h') is None or P['h'].get('kpts') is None: continue
        h = P['h']; kp = h['kpts']
        for j in (15, 16):
            if kp[j, 2] > 0.35:
                pts[j].append((f / fps, kp[j, 0] / h['W'], kp[j, 1] / h['H'], kp[11, 1] / h['H'] if kp[11, 2] > 0.3 else None))
    # kicking leg = ankle that rises most relative to its hip
    best, bj = -1, None
    for j in (15, 16):
        if len(pts[j]) < 4: continue
        ys = np.array([p[2] for p in pts[j]])
        rng_ = ys.max() - ys.min()
        if rng_ > best: best, bj = rng_, j
    if bj is None or best < 0.03: return None
    P = np.array([(p[0], p[1], p[2]) for p in pts[bj]])
    # smooth + resample
    tt = np.linspace(P[0, 0], min(st, P[-1, 0]), 40)
    if tt[-1] - tt[0] < 0.03: return None
    xs = gauss_smooth(np.interp(tt, P[:, 0], P[:, 1]), 2); ys = gauss_smooth(np.interp(tt, P[:, 0], P[:, 2]), 2)
    fade = 1.0 if st <= c + 0.12 else clamp01(1 - (st - c - 0.12) / 0.3)
    head = clamp01((st - (c - 0.33)) / 0.08)
    can = Image.new('L', (OW * 2, OH * 2), 0); d = ImageDraw.Draw(can)
    n = len(tt)
    o = [to_out((xs[i], ys[i]), cam) for i in range(n)]
    for i in range(1, n):
        w = 2 + 7 * (i / n)
        a = int(255 * (0.15 + 0.85 * i / n))
        d.line([(o[i - 1][0] * 2, o[i - 1][1] * 2), (o[i][0] * 2, o[i][1] * 2)], fill=a, width=int(w * 2))
    al = np.asarray(can.resize((OW, OH), Image.LANCZOS)).astype(np.float32) / 255 * fade * head
    glow = cv2.GaussianBlur(al, (0, 0), 9) * 0.9
    return al, glow


# ------------------------------------------------------------------ per-shot text design
HEAD_CACHE = {}


def head_anchor(s, bx, size):
    """Top y for a behind-him word so his head/shoulders break through it but it stays readable.
    Fixed per shot (median of his box top over the shot) so the word doesn't jitter."""
    if s['id'] not in HEAD_CACHE:
        tops = []
        for k in range(0, int((s['t1'] - s['t0']) * FPS), 2):
            t = s['t0'] + k / FPS
            cam = camera(s, t, punch(s, t))
            b = hero_box_out(s, src_time(s, t) * SRC_FPS[s['clip']], cam)
            if b is not None: tops.append(b[1])
        HEAD_CACHE[s['id']] = float(np.median(tops)) if tops else OH * 0.3
    capH = size * 0.74  # Anton cap height ~0.74em, glyph top offset ~0.17em
    top_glyph = HEAD_CACHE[s['id']] - capH * 0.55
    return min(max(top_glyph - size * 0.17, 230), OH * 0.5)

def texts(s, t, behind, bx=None):
    """Return list of text items for time t. behind=True: items placed behind Hussein."""
    it = []
    sec = s['section']
    if sec == 'hook' and not behind and t >= 1.95:
        sc, al = slam(t, 1.95)
        sz1 = fit_size('HE WENT', 560) * sc; sz2 = fit_size('DOWN FIRST.', 900) * sc
        y0 = 360
        it += [dict(text='HE WENT', size=sz1, color=C_WHITE, x=OW / 2, y=y0 - (sc - 1) * 60, alpha=al, shadow=True),
               dict(text='DOWN FIRST.', size=sz2, color=C_RED, x=OW / 2, y=y0 + 190 + (sc - 1) * 40, alpha=al, shadow=True)]
        w = 720 * ease_out((t - 2.05) / 0.25)
        it.append(dict(text='', size=10, color=C_GREEN, x=0, y=0, alpha=al, rect=(OW / 2 - w / 2, y0 + 520, OW / 2 + w / 2, y0 + 528)))
    if s['id'] == 'I1' and not behind:
        u = t - 3.0
        al = ease_out(u / 0.4) * (1 - ease_io((u - 1.3) / 0.2))
        it += [dict(text='MUAY CLUBBING', font=INTER, size=40, color=C_WHITE, x=OW / 2, y=300, alpha=al, track=14, shadow=True)]
        w = 360 * ease_out((u - 0.1) / 0.5)
        it.append(dict(text='', size=1, color=C_GREEN, x=0, y=0, alpha=al, rect=(OW / 2 - w, 366, OW / 2, 371)))
        it.append(dict(text='', size=1, color=C_RED, x=0, y=0, alpha=al, rect=(OW / 2, 366, OW / 2 + w, 371)))
        it.append(dict(text='THE COMEBACK', font=INTER_SB, size=30, color=C_WHITE, x=OW / 2, y=392, alpha=al * 0.8, track=10))
    if s['id'] == 'I2' and behind:
        u = t - 4.5
        al = ease_out((u - 0.15) / 0.35)
        rise = 40 * (1 - ease_out((u - 0.15) / 0.8))
        drift = 18 * u
        it += [dict(text='HUSSEIN', size=fit_size('HUSSEIN', 1000), color=C_GREEN, x=OW / 2 - drift, y=190 + rise, alpha=al * 0.97),
               dict(text='GHADDAR', size=fit_size('GHADDAR', 1000), color=C_RED, x=OW / 2 + drift, y=590 + rise, alpha=clamp01(al * 1.2 - 0.2) * 0.97)]
    if s['id'] == 'I2' and not behind:
        u = t - 4.5
        al = ease_out((u - 0.6) / 0.4)
        it.append(dict(text='BLACK SHORTS  ·  RED & GREEN TRIM', font=INTER_SB, size=26, color=C_WHITE, x=OW / 2, y=1380, alpha=al * 0.0))
    if sec == 'work' and behind:
        tc = out_time_of_src(s, s['contact'])
        sc, al = slam(t, tc - 0.04)
        col = C_RED if s['label'] in ('KICK',) else C_GREEN
        if s['id'] == 'W3': col = C_GREEN
        sz = fit_size(s['label'], 1020 if len(s['label']) > 4 else 900) * sc
        out_a = 1 - ease_io((t - (s['t1'] - 0.08)) / 0.08)
        sz0 = sz / sc
        top = head_anchor(s, bx, sz0)
        it.append(dict(text=s['label'], size=sz, color=col, x=OW / 2, y=top - (sz - sz0) * 0.35, alpha=al * out_a * 0.95))
    if sec == 'work' and not behind:
        tc = out_time_of_src(s, s['contact'])
        n = [x['id'] for x in SHOTS if x['section'] == 'work'].index(s['id']) + 1
        al = clamp01((t - tc + 0.04) / 0.08) * (1 - ease_io((t - (s['t1'] - 0.08)) / 0.08))
        it.append(dict(text=f'0{n}', font=INTER, size=34, color=C_WHITE, x=92, y=250, alpha=al))
        it.append(dict(text='', size=1, color=C_RED if n % 2 else C_GREEN, x=0, y=0, alpha=al, rect=(70, 296, 70 + 110 * ease_out((t - tc) / 0.2), 300)))
    if s['id'] == 'D3' and not behind:
        u = t - 19.9
        al = ease_io(u / 0.9) * 0.85
        it.append(dict(text='DOWN.', font=INTER_SB, size=58, color=np.array([0.86, 0.86, 0.86], np.float32), x=OW / 2, y=560, alpha=al, track=18 + 6 * clamp01(u / 2)))
        w = 46 * ease_out((u - 0.5) / 0.8)
        it.append(dict(text='', size=1, color=C_RED, x=0, y=0, alpha=al * 0.8, rect=(OW / 2 - w, 640, OW / 2 + w, 642)))
    if sec == 'rise' and behind:
        sc, al = slam(t, 22.2, 0.18)
        sz0 = fit_size('NOT OUT.', 1040); sz = sz0 * sc
        top = head_anchor(s, bx, sz0) if s['id'] == 'R1' else 250
        it.append(dict(text='NOT OUT.', size=sz, color=C_RED, x=OW / 2, y=top - (sz - sz0) * 0.35, alpha=al * 0.96))
    if s['id'] == 'F1' and not behind and t >= 33.0:
        sc, al = slam(t, 33.0)
        sz1 = fit_size('RECEIPT', 640) * sc; sz2 = fit_size('DELIVERED.', 960) * sc
        it += [dict(text='RECEIPT', size=sz1, color=C_WHITE, x=OW / 2, y=300, alpha=al, shadow=True),
               dict(text='DELIVERED.', size=sz2, color=C_GREEN, x=OW / 2, y=300 + sz1 * 1.12, alpha=al, shadow=True)]
        w = 800 * ease_out((t - 33.12) / 0.25)
        yb = 300 + sz1 * 1.12 + sz2 * 1.2
        it.append(dict(text='', size=1, color=C_RED, x=0, y=0, alpha=al, rect=(OW / 2 - w / 2, yb, OW / 2 + w / 2, yb + 8)))
    if s['id'] == 'C2' and behind:
        u = t - 38.1
        sc, al = slam(t, 38.12, 0.2)
        it += [dict(text='HUSSEIN', size=fit_size('HUSSEIN', 1010) * sc, color=C_GREEN, x=OW / 2, y=170, alpha=al * 0.97),
               dict(text='GHADDAR', size=fit_size('GHADDAR', 1010) * sc, color=C_RED, x=OW / 2, y=560, alpha=clamp01((u - 0.08) / 0.08) * 0.97)]
    if s['id'] == 'C2' and not behind:
        u = t - 38.1
        a1 = ease_out((u - 0.35) / 0.35); a2 = ease_out((u - 0.6) / 0.35)
        w = 260 * ease_out((u - 0.3) / 0.4)
        it += [dict(text='', size=1, color=C_GREEN, x=0, y=0, alpha=a1, rect=(OW / 2 - w, 1296, OW / 2, 1301)),
               dict(text='', size=1, color=C_RED, x=0, y=0, alpha=a1, rect=(OW / 2, 1296, OW / 2 + w, 1301)),
               dict(text='THE STUBBORNS', font=INTER, size=40, color=C_WHITE, x=OW / 2, y=1326, alpha=a1, track=14, shadow=True),
               dict(text='FOLLOW FOR THE NEXT FIGHT NIGHT', font=INTER, size=34, color=C_WHITE, x=OW / 2, y=1418, alpha=a2, track=4, shadow=True)]
        it.append(dict(text='', size=1, color=C_RED, x=0, y=0, alpha=a2, rect=(OW / 2 - 330 * a2, 1470, OW / 2 + 330 * a2, 1474)))
    return it


# ------------------------------------------------------------------ transitions
CUTS = {}  # time -> type
for a, b in zip(SHOTS, SHOTS[1:]):
    t = b['t0']
    typ = 'cut'
    if b['id'] in ('I1', 'D1', 'F1'): typ = 'rope'
    elif b['id'] in ('I2', 'W3', 'W4', 'W5', 'P1'): typ = 'whip'
    elif b['id'] == 'D3': typ = 'dip'
    CUTS[round(t, 3)] = (typ, a, b)
ROPE_N = 5  # frames each side
WHIP_N = 3

# shakes
for s in SHOTS:
    if s['section'] in ('work', 'response') and 'contact' in s:
        SHAKES.append((out_time_of_src(s, s['contact']), 0.022 if s['section'] == 'work' else 0.016, 0.09))
SHAKES += [(out_time_of_src(SHOTS[0], 123.367), 0.03, 0.12), (17.0, 0.02, 0.15), (22.2, 0.018, 0.1),
           (out_time_of_src(SID['F1'], 123.367), 0.05, 0.22), (33.0, 0.015, 0.1), (38.1, 0.02, 0.08)]


def punch(s, t):
    z = 1.0
    if 'contact' in s and s['section'] in ('work', 'response'):
        tc = out_time_of_src(s, s['contact'])
        z *= 1 + 0.07 * math.exp(-((t - tc - 0.04) / 0.18) ** 2)
    if s['id'] == 'F1':
        tc = out_time_of_src(s, s['contact'])
        z *= 1 + 0.06 * math.exp(-((t - tc) / 0.35) ** 2)
    return z


def render_shot(s, t, xoff=0.0):
    """Full treatment for one shot at time t (may be outside [t0,t1] for transitions)."""
    tt = min(max(t, s['t0']), s['t1'] - 1e-4)
    cam = camera(s, tt, punch(s, tt), xoff)
    img, fidx = base_frame(s, tt, cam)
    if s['id'] != 'H2': img = sharpen(img)
    sec = s['section']
    # colour
    desat = 0.0; crush = 0.0; warmth = 0.0
    if s['id'] == 'H1' and tt >= 1.95: desat = 0.35 * ease_out((tt - 1.95) / 0.1)
    if s['id'] == 'H2': desat = 0.5
    if sec == 'drop':
        if s['id'] == 'D1': desat = 0.0
        else: desat = 0.92 * ease_out((tt - 17.0) / 0.5); crush = 0.6
    if s['id'] == 'C2': warmth = 0.6
    g = grade(img, s['clip'], desat, crush, warmth)
    bx = hero_box_out(s, fidx, cam)
    focus_box = bx
    g = spotlight(g, focus_box, 0.48 if sec != 'drop' else 0.55, 1.0 if s['focus'] != 'face' else 1.3)
    m = matte(s, fidx, cam, g) if (s.get('roto') or sec == 'work') else None
    if m is not None:
        g = np.clip(g * (1 + 0.07 * m[..., None]), 0, 1)
    if s['id'] == 'C2':
        dim = 1 - 0.38 * ease_out((tt - 38.1) / 0.3)
        g = g * (m[..., None] + (1 - m[..., None]) * dim) if m is not None else g * dim
    # text behind him
    tb = texts(s, tt, True, bx)
    if tb:
        lay = text_layer(tb)
        comp_ = comp(g, lay)
        g = comp_ * (1 - m[..., None]) + g * m[..., None] if m is not None else comp_
    # kick arcs
    if s.get('arc'):
        r = arc_layer(s, tt, cam)
        if r is not None:
            al, glow = r
            g = 1 - (1 - g) * (1 - glow[..., None] * C_GREEN[None, None, :] * 0.9)
            core = C_GREEN * 0.45 + 0.55
            g = g * (1 - al[..., None]) + core * al[..., None]
    if s['id'] == 'I2': g = flare(g, tt, 4.55, 1.6, y=330)
    if s['id'] == 'I1': g = flare(g, tt, 3.2, 1.3, y=250)
    # rewind look
    if s['id'] == 'H2':
        u = (tt - 2.35) / 0.65
        rows = np.arange(OH)
        jit = (np.sin(rows / 7.0 + tt * 90) * 6 + (np.sin(rows / 53.0 + tt * 31) > 0.93) * 40).astype(np.int32)
        idx = (np.arange(OW)[None, :] - jit[:, None]) % OW
        g = g[rows[:, None], idx]
        g[..., 0] = np.roll(g[..., 0], 6, axis=1); g[..., 2] = np.roll(g[..., 2], -6, axis=1)
        g *= (0.9 + 0.1 * (rows % 4 < 2))[:, None, None]
    # front text
    tf = texts(s, tt, False)
    if tf: g = comp(g, text_layer(tf))
    # exposure pops
    if s['id'] == 'C2': g = g * (1 + 0.35 * math.exp(-(tt - 38.1) / 0.06))
    if s['id'] == 'R1': g = g * (1 + 0.25 * math.exp(-max(tt - 22.0, 0) / 0.07))
    return np.clip(g, 0, 1)


def render(i):
    t = i / FPS
    s = shot_at(t)
    # transitions
    for tc, (typ, a, b) in CUTS.items():
        if typ == 'rope' and tc - ROPE_N / FPS <= t < tc + ROPE_N / FPS:
            p = (t - (tc - ROPE_N / FPS)) / (2 * ROPE_N / FPS)
            return rope_band(ease_io(p), render_shot(a, t), render_shot(b, t))
        if typ == 'whip' and tc - WHIP_N / FPS <= t < tc + WHIP_N / FPS:
            d = (t - tc) * FPS + 0.5  # -2.5..2.5
            amt = 1 - abs(d) / (WHIP_N + 0.5)
            if t < tc:
                img = render_shot(a, t, xoff=0.25 * amt ** 2)
            else:
                img = render_shot(b, t, xoff=-0.25 * amt ** 2)
            return whip_blur(img, amt)
        if typ == 'dip' and tc - 4 / FPS <= t < tc + 4 / FPS:
            u = abs((t - tc) * FPS + 0.5) / 4.5
            img = render_shot(a if t < tc else b, t)
            return img * (0.25 + 0.75 * u)
    return render_shot(s, t)


GRAIN = np.random.default_rng(3)


def finish(img, i):
    n = GRAIN.standard_normal((OH // 2, OW // 2)).astype(np.float32)
    n = cv2.resize(n, (OW, OH), interpolation=cv2.INTER_LINEAR) * 0.005
    img = np.clip(img + n[..., None] * (0.4 + 0.6 * (1 - img)), 0, 1)
    return (img * 255 + 0.5).astype(np.uint8)


if __name__ == '__main__':
    a, b, od = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    os.makedirs(od, exist_ok=True)
    for i in range(a, b):
        p = f'{od}/{i:05d}.png'
        if os.path.exists(p): continue
        try:
            out = finish(render(i), i)
        except FileNotFoundError as e:
            print('skip', i, e, flush=True); continue
        cv2.imwrite(p + '.tmp.png', out[:, :, ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1]); os.replace(p + '.tmp.png', p)
        if i % 20 == 0: print('frame', i, flush=True)
    print('DONE', a, b)
