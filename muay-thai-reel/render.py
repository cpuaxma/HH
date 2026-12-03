"""Frame renderer for the Muay Thai reel.

Usage:
  python3 render.py <workdir> video  <out.mp4> [workers]   full render (no audio)
  python3 render.py <workdir> stills <outdir> t1,t2,...     single frames for QA

<workdir> holds src/clipA.mov, src/clipB.mov, models/, and cache/ written by
analyze.py (pose + camera motion) and upscale.py (Real-ESRGAN Clip B band).
"""
import sys, os, math, subprocess, functools
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
import edl
from remap import Remap
from upscale import BAND_Y0, BAND_Y1

WD = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = edl.W, edl.H, edl.FPS
SHOTS, IMPACTS, TOTAL = edl.timeline()
NFRAMES = int(round(TOTAL * FPS))

ACCENT = (28, 38, 232)          # BGR of #E8261C, a red pulled from the pads and the LED strips
WHITE = (234, 241, 244)         # warm off-white

# ----------------------------------------------------------------------------- easing

def clamp01(x):
    return max(0.0, min(1.0, x))

def ease_out_expo(x):
    x = clamp01(x)
    return 1 - 2 ** (-10 * x) if x < 1 else 1.0

def ease_in_out(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)

# ----------------------------------------------------------------------------- time remap

# ----------------------------------------------------------------------------- sources

class Clip:
    def __init__(self, name):
        self.name = name
        self.path = f"{WD}/src/clip{name}.mov"
        cap = cv2.VideoCapture(self.path)
        self.fps = cap.get(cv2.CAP_PROP_FPS)
        self.n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        cap.release()
        self.cap = None; self.pos = -1
        self.cache = {}
        pose = np.load(f"{WD}/cache/pose_{name}.npz", allow_pickle=True)
        self.pose = pose["dets"]
        if name == "A":
            self.size = (720, 1280)
            m = np.load(f"{WD}/cache/motion_A.npz")["motion"]
            traj = np.cumsum(m, axis=0)
            smooth = np.stack([gaussian_filter1d(traj[:, i], 10) for i in range(3)], 1)
            corr = (smooth - traj) * 0.6  # remove 60% of the jitter, keep the handheld energy
            corr[:, 0:2] = np.clip(corr[:, 0:2], -24, 24)
            corr[:, 2] = np.clip(corr[:, 2], -0.012, 0.012)
            self.corr = corr
        else:
            self.size = (478, 850)

    def _read(self, i):
        i = int(np.clip(i, 0, self.n - 1))
        if i in self.cache:
            return self.cache[i]
        if self.name == "B":
            p = f"{WD}/cache/B_up/{i:05d}.jpg"
            img = cv2.imread(p)
            if img is None:  # not upscaled: fall back to Lanczos so a missing frame never breaks a render
                img = self._raw(i)[BAND_Y0:BAND_Y1]
                img = cv2.resize(img, (img.shape[1] * 4, img.shape[0] * 4), interpolation=cv2.INTER_LANCZOS4)
        else:
            img = self._raw(i)
        if len(self.cache) > 40:
            self.cache.pop(next(iter(self.cache)))
        self.cache[i] = img
        return img

    def _raw(self, i):
        if self.cap is None:
            self.cap = cv2.VideoCapture(self.path)
        if i != self.pos + 1:
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, i)
        ok, img = self.cap.read()
        self.pos = i
        return img

    def frame_index(self, t):
        return t * self.fps

    def stab(self, i):
        """Affine (2x3) in source coords that removes part of the handheld shake (Clip A only)."""
        if self.name != "A":
            return np.array([[1, 0, 0], [0, 1, 0]], np.float64)
        i = int(np.clip(round(i), 0, len(self.corr) - 1))
        dx, dy, da = self.corr[i]
        cx, cy = self.size[0] / 2, self.size[1] / 2
        c, s = math.cos(da), math.sin(da)
        return np.array([[c, -s, cx - c * cx + s * cy + dx], [s, c, cy - s * cx - c * cy + dy]], np.float64)

    def persons(self, t, min_h=None):
        """Up to two largest people at source time t: list of (x1,y1,x2,y2,kpts)."""
        i = int(np.clip(round(t * self.fps), 0, len(self.pose) - 1))
        dets = self.pose[i]
        min_h = min_h or (400 if self.name == "A" else 150)
        ps = [d for d in dets if d[3] - d[1] > min_h]
        ps.sort(key=lambda d: -(d[3] - d[1]))
        return ps[:2]


CLIPS = {}

def clip(name):
    if name not in CLIPS:
        CLIPS[name] = Clip(name)
    return CLIPS[name]


def mat3(m):
    return np.vstack([m, [0, 0, 1]])


# ----------------------------------------------------------------------------- framing

@functools.lru_cache(maxsize=None)
def framing_path(shot_id, part_key, out_w, out_h):
    """Smoothed virtual-camera path for a shot or split half: arrays over local frames of (cx, cy, crop_w)."""
    shot = next(s for s in SHOTS if s["id"] == shot_id)
    if part_key is None:
        cl = clip(shot["clip"]); remaps = [(Remap(shot["anchors"], shot.get("freeze")), 0, shot["dur"])]
    else:
        half = shot[part_key]; cl = clip(half["clip"])
        remaps = [(Remap(p), p[0][1], p[-1][1]) for p in half["parts"]]
    n = int(round(shot["dur"] * FPS))
    aspect = out_w / out_h
    cxs, cys, ws = [], [], []
    for k in range(n):
        lt = k / FPS
        rm = next((r for r in remaps if r[1] - 1e-6 <= lt < r[2] + 1e-6), remaps[-1])[0]
        ts = rm(lt)
        ps = cl.persons(ts)
        if cl.name == "A":
            if ps:
                x1 = min(p[0] for p in ps); x2 = max(p[2] for p in ps)
                y1 = min(p[1] for p in ps); y2 = max(p[3] for p in ps)
                cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
            else:
                cx, cy = 360, 640
            cw = 720 / shot.get("zoom", 1.10) if part_key is None else 720 / 1.0
            cxs.append(cx); cys.append(cy); ws.append(cw)
        else:
            if ps:
                x1 = min(p[0] for p in ps); x2 = max(p[2] for p in ps)
                y1 = min(p[1] for p in ps); y2 = max(p[3] for p in ps)
                cx, cy = (x1 + x2) / 2, (y1 + y2) / 2 - 0.04 * (y2 - y1)
                span = x2 - x1
            else:
                cx, cy, span = 239, 430, 260
            if part_key is None:
                cw = float(np.clip(span + 70, 250, 300))
            else:
                cw = float(np.clip(span + 120, 380, 470))
            cxs.append(cx); cys.append(cy); ws.append(cw)
    sig = 7 if cl.name == "B" else 5
    cxs = gaussian_filter1d(np.array(cxs, float), sig, mode="nearest")
    cys = gaussian_filter1d(np.array(cys, float), sig, mode="nearest")
    ws = gaussian_filter1d(np.array(ws, float), sig * 1.5, mode="nearest")
    # clamp crop windows inside the usable source area
    out = []
    for cx, cy, cw in zip(cxs, cys, ws):
        ch = cw / aspect
        if cl.name == "A":
            x0, x1, y0, y1 = 0, 720, 0, 1280
        else:
            x0, x1, y0, y1 = 0, 478, BAND_Y0, BAND_Y1
        cw = min(cw, x1 - x0); ch = cw / aspect
        if ch > y1 - y0:
            ch = y1 - y0; cw = ch * aspect
        cx = float(np.clip(cx, x0 + cw / 2, x1 - cw / 2)); cy = float(np.clip(cy, y0 + ch / 2, y1 - ch / 2))
        out.append((cx, cy, cw))
    return np.array(out)


# ----------------------------------------------------------------------------- impacts: punch-in + shake

def impact_fx(t, shot_id):
    """Returns (zoom_mult, dx, dy, rot_rad) from every impact near output time t (same shot only)."""
    z, dx, dy, rot = 1.0, 0.0, 0.0, 0.0
    seen = set()
    for imp in IMPACTS:
        if imp["shot"] != shot_id or imp["t"] in seen:
            continue
        dt = t - imp["t"]
        if dt < -0.5 / FPS or dt > 0.6:
            continue
        seen.add(imp["t"])
        heavy = imp["kind"] == "heavy"
        amp_z = 0.065 if heavy else 0.022
        z += amp_z * math.exp(-max(dt, 0) / 0.14)
        if heavy:
            a = 15 * math.exp(-max(dt, 0) / 0.075)
            rng = np.random.default_rng(int(t * FPS) * 7 + 3)
            dx += rng.uniform(-a, a); dy += rng.uniform(-a, a)
            rot += math.radians(rng.uniform(-0.45, 0.45)) * math.exp(-max(dt, 0) / 0.075)
        else:
            a = 3.5 * math.exp(-max(dt, 0) / 0.06)
            rng = np.random.default_rng(int(t * FPS) * 11 + 5)
            dx += rng.uniform(-a, a); dy += rng.uniform(-a, a)
    return z, dx, dy, rot


# ----------------------------------------------------------------------------- grading

def _lut(gains, contrast, lift=0.0, crush=0.015):
    x = np.arange(256) / 255.0
    luts = []
    for g in gains:
        y = np.clip(x * g, 0, 1)
        y = (1 - contrast) * y + contrast * (y * y * (3 - 2 * y))
        y = np.clip((y - crush) / (1 - crush), 0, 1)
        y = lift + (1 - lift) * y
        luts.append(np.clip(y * 255 + 0.5, 0, 255).astype(np.uint8))
    return np.stack(luts, 1)[None]  # 1x256x3

LUT_A = _lut((0.94, 1.0, 1.055), 0.26)          # warm Thai daylight, more contrast (BGR gains)
LUT_B = _lut((1.10, 1.0, 0.915), 0.30)          # kill the red LED cast, then the same warm/contrast as A

def saturate(img, amt):
    f = img.astype(np.float32)
    l = f @ np.array([0.114, 0.587, 0.299], np.float32)
    out = l[..., None] + (f - l[..., None]) * amt
    return np.clip(out, 0, 255).astype(np.uint8)

def grade(img, which):
    if which == "A":
        g = cv2.LUT(img, LUT_A)
        return saturate(g, 1.07)
    # Clip B: neutralise the red cast but keep the strong red accents (LED strips, red ropes) as mood
    f = img.astype(np.int16)
    b, gch, r = f[..., 0], f[..., 1], f[..., 2]
    accent = np.clip(((r - np.maximum(gch, b)) - 70) / 50.0, 0, 1).astype(np.float32)
    accent = cv2.GaussianBlur(accent, (0, 0), 3)
    g = cv2.LUT(img, LUT_B)
    g = saturate(g, 1.0)
    boosted = saturate(img, 1.25)
    a = accent[..., None]
    out = g.astype(np.float32) * (1 - a) + boosted.astype(np.float32) * a
    return np.clip(out, 0, 255).astype(np.uint8)


_VIG = None
_GRAIN = None

def finish(img):
    """Vignette + fine grain over the whole frame, so both cameras sit in the same world."""
    global _VIG, _GRAIN
    if _VIG is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        _VIG = (1 - 0.30 * np.clip(r - 0.55, 0, 1) ** 1.4)[..., None].astype(np.float32)
        rng = np.random.default_rng(7)
        _GRAIN = [cv2.GaussianBlur(rng.normal(0, 4.0, (H, W)).astype(np.float32), (0, 0), 0.7)[..., None] for _ in range(6)]
    k = finish.k = getattr(finish, "k", 0) + 1
    out = img.astype(np.float32) * _VIG + _GRAIN[k % 6]
    return np.clip(out, 0, 255).astype(np.uint8)


# ----------------------------------------------------------------------------- frame sampling (with optical-flow slow motion)

_dis = None

def interp_flow(a, b, alpha):
    global _dis
    if _dis is None:
        _dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    h, w = a.shape[:2]
    sw, sh = w // 3, h // 3
    ga = cv2.cvtColor(cv2.resize(a, (sw, sh), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    gb = cv2.cvtColor(cv2.resize(b, (sw, sh), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    f01 = _dis.calc(ga, gb, None); f10 = _dis.calc(gb, ga, None)
    f01 = cv2.resize(f01, (w, h)) * 3; f10 = cv2.resize(f10, (w, h)) * 3
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    wa = cv2.remap(a, gx - alpha * f01[..., 0], gy - alpha * f01[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, gx - (1 - alpha) * f10[..., 0], gy - (1 - alpha) * f10[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(wa, 1 - alpha, wb, alpha, 0)


def source_to_out(cl, fi, cx, cy, cw, out_w, out_h, z, dx, dy, rot):
    """3x3 matrix: source pixel coords (stabilised) -> output pixel coords."""
    s = out_w / cw * z
    c, sn = math.cos(rot), math.sin(rot)
    M = np.array([[s * c, -s * sn, 0], [s * sn, s * c, 0], [0, 0, 1]])
    M[0, 2] = out_w / 2 + dx - (M[0, 0] * cx + M[0, 1] * cy)
    M[1, 2] = out_h / 2 + dy - (M[1, 0] * cx + M[1, 1] * cy)
    return M @ mat3(cl.stab(fi))


def image_to_source(cl):
    """3x3 matrix: pixel coords of the image we warp -> source coords (B images are the 4x upscaled band)."""
    if cl.name == "B":
        return np.array([[0.25, 0, 0], [0, 0.25, BAND_Y0], [0, 0, 1]])
    return np.eye(3)


def render_view(cl, ts, speed, cx, cy, cw, out_w, out_h, fx):
    """Warp (and flow-interpolate if needed) the source at time ts into an out_w x out_h view."""
    z, dx, dy, rot = fx
    fi = cl.frame_index(ts)
    i0 = int(math.floor(fi)); a = fi - i0
    need_interp = (cl.name == "B" or speed < 0.9) and 0.12 < a < 0.88
    idx = [i0, i0 + 1] if need_interp else [int(round(fi))]
    views = []
    for i in idx:
        M = source_to_out(cl, i, cx, cy, cw, out_w, out_h, z, dx, dy, rot) @ image_to_source(cl)
        views.append(cv2.warpAffine(cl._read(i), M[:2], (out_w, out_h), flags=cv2.INTER_LANCZOS4 if cl.name == "A" else cv2.INTER_LINEAR,
                                    borderMode=cv2.BORDER_REFLECT))
    img = interp_flow(views[0], views[1], a) if need_interp else views[0]
    M_src = source_to_out(cl, fi, cx, cy, cw, out_w, out_h, z, dx, dy, rot)
    return img, M_src


# ----------------------------------------------------------------------------- kicking-leg tracking (pose)

LEAD, TAIL = 0.36, 0.06       # tracked window around each contact (source seconds)
COMET = 0.24                  # how much of the foot's path the trail shows at once (source seconds)
SIDE = {0: (11, 13, 15), 1: (12, 14, 16)}   # COCO hip, knee, ankle: left, right


def dets_at(cl, f):
    """Pose detections at source frame f, in source pixel coords. Clip B runs pose on the
    Real-ESRGAN frames (the native 478 px frames are too small for reliable ankles), cached on disk."""
    f = int(np.clip(f, 0, cl.n - 1))
    if cl.name == "A":
        return cl.pose[min(f, len(cl.pose) - 1)]
    path = f"{WD}/cache/pose_Bup/{f:05d}.npy"
    if os.path.exists(path):
        return np.load(path)
    import analyze
    d = analyze.pose(cl._read(f))
    d = np.array(d, np.float64).reshape(-1, 56)
    d[:, [0, 2]] /= 4; d[:, [1, 3]] = d[:, [1, 3]] / 4 + BAND_Y0
    k = d[:, 5:].reshape(-1, 17, 3); k[:, :, 0] /= 4; k[:, :, 1] = k[:, :, 1] / 4 + BAND_Y0
    d[:, 5:] = k.reshape(-1, 51)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.save(path + ".tmp.npy", d); os.replace(path + ".tmp.npy", path)
    return d


def _center(d):
    return np.array([(d[0] + d[2]) / 2, (d[1] + d[3]) / 2])


@functools.lru_cache(maxsize=None)
def leg_track(clip_name, c):
    """Kicking leg around contact c: (times, P) with P[n, 3, 2] = hip, knee, ankle in source coords.
    The kicking leg is the one whose ankle is raised highest (relative to body height) at contact."""
    for (mc, mt), spec in edl.MANUAL_TRACKS.items():
        if mc == clip_name and abs(mt - c) < 1e-6:
            return manual_track(spec)
    cl = clip(clip_name)
    fc = int(round(c * cl.fps))
    best = None
    for f in (fc - 1, fc, fc + 1):
        for d in dets_at(cl, f):
            hgt = d[3] - d[1]
            if hgt < (300 if cl.name == "A" else 120):
                continue
            k = d[5:].reshape(17, 3)
            for side, (h, kn, an) in SIDE.items():
                if k[an, 2] < 0.25 or k[kn, 2] < 0.25:
                    continue
                rel = (d[3] - k[an, 1]) / hgt
                if best is None or rel > best[0]:
                    best = (rel, side, f, d)
    if best is None:
        return None
    _, side, f_best, d0 = best
    joints = SIDE[side]
    f0, f1 = int(round((c - LEAD) * cl.fps)), int(round((c + TAIL) * cl.fps))
    rows = {}
    for direction in (-1, 1):
        pc = _center(d0)
        f = f_best
        while f0 <= f <= f1:
            ds = dets_at(cl, f)
            if len(ds):
                q = min(ds, key=lambda d: np.linalg.norm(_center(d) - pc))
                if np.linalg.norm(_center(q) - pc) < 0.6 * (d0[3] - d0[1]):
                    pc = _center(q)
                    k = q[5:].reshape(17, 3)
                    rows[f] = [(k[j, 0], k[j, 1]) if k[j, 2] > 0.25 else (np.nan, np.nan) for j in joints]
            f += direction
    fs = np.arange(f0, f1 + 1)
    P = np.full((len(fs), 3, 2), np.nan)
    for i, f in enumerate(fs):
        if f in rows:
            P[i] = rows[f]
    ts = fs / cl.fps
    for j in range(3):
        for a in range(2):
            v = P[:, j, a]; ok = ~np.isnan(v)
            if ok.sum() < 5:
                return None
            P[:, j, a] = robust_curve(ts, v, ok)
    return ts, P


def robust_curve(t, v, ok, deg=3, iters=4):
    """A kick's path is one smooth sweep: fit a cubic in time, dropping outliers (pose jitter,
    left/right ankle swaps) by iterative reweighting, instead of following every noisy keypoint."""
    u = (t - t.mean()) / (np.ptp(t) / 2 + 1e-9)
    w = ok.astype(float)
    for _ in range(iters):
        c = np.polyfit(u[w > 0], v[w > 0], deg, w=w[w > 0])
        r = np.abs(np.polyval(c, u) - v)
        r[~ok] = 0
        mad = np.median(r[ok]) * 1.4826 + 1.0
        w = np.where(ok, np.clip(1 - (r / (3 * mad)) ** 2, 0, 1) ** 2, 0)
        if (w > 0).sum() <= deg + 1:
            break
    return np.polyval(c, u)


def manual_track(spec):
    """Hand-placed path for a kick pose estimation can't follow (the finale: a blurred leg
    swinging out of frame past the lens). Positions were read off the source frames."""
    t = np.array(spec["t"]); knee = np.array(spec["knee"], float); toe = np.array(spec["toe"], float)
    tt = np.linspace(t[0], t[-1], 40)
    knee = np.stack([np.interp(tt, t, knee[:, a]) for a in range(2)], 1)
    toe = np.stack([np.interp(tt, t, toe[:, a]) for a in range(2)], 1)
    ok = np.ones(len(tt), bool)
    knee = gaussian_filter1d(knee, 2.0, axis=0, mode='nearest')
    toe = gaussian_filter1d(toe, 2.0, axis=0, mode='nearest')
    ankle = (toe + 0.22 * knee) / 1.22
    P = np.stack([knee, knee, ankle], 1)   # no thigh: the afterimage mask follows the shin only
    return tt, P


def leg_at(track, t):
    ts, P = track
    return np.stack([[np.interp(t, ts, P[:, j, a]) for a in range(2)] for j in range(3)])


def toe_of(leg):
    """Point a little past the ankle along the shin: where the foot meets the pad."""
    return leg[2] + 0.22 * (leg[2] - leg[1])


def to_out(M, pts):
    pts = np.asarray(pts, np.float64).reshape(-1, 2)
    return (np.hstack([pts, np.ones((len(pts), 1))]) @ M.T)[:, :2]


# ----------------------------------------------------------------------------- kick trail: glowing ribbon + shin sweep

HOT = (96, 112, 255)        # BGR: the accent pushed toward white, for the ribbon's hot edge


def screen(f, color, a):
    c = np.array(color, np.float32)
    return 255 - (255 - f) * (1 - a[..., None] * c / 255)


def draw_trail(img, track, c, ts, M, fade):
    """Ribbon trail from the foot (tapered, white-hot core in a red glow) plus a translucent sweep
    of the shin. Shows the last COMET seconds of the path; after contact it holds and fades."""
    if track is None or fade <= 0.01:
        return img
    t_end = min(ts, c + 0.03, track[0][-1])
    t_beg = max(track[0][0], t_end - COMET)
    if t_end - t_beg < 0.02:
        return img
    tt = np.linspace(t_beg, t_end, 56)
    legs = np.array([leg_at(track, t) for t in tt])
    toe = to_out(M, [toe_of(l) for l in legs]); knee = to_out(M, legs[:, 1])
    shin = float(np.linalg.norm(toe[-1] - knee[-1]))
    wmax = float(np.clip(0.22 * shin, 10, 40))
    h, w = img.shape[:2]
    glow = np.zeros((h, w), np.float32); hot = np.zeros((h, w), np.float32)
    core = np.zeros((h, w), np.float32); sweep = np.zeros((h, w), np.float32)
    n = len(tt)
    for i in range(1, n):
        age = i / (n - 1)
        q = np.array([knee[i - 1], toe[i - 1], toe[i], knee[i]]) * 4
        cv2.fillConvexPoly(sweep, np.round(q).astype(np.int32), 0.26 * age ** 1.6, cv2.LINE_AA, shift=2)
    for i in range(1, n):
        age = i / (n - 1)
        wi = wmax * (0.12 + 0.88 * age ** 1.3)
        p0 = tuple(np.round(toe[i - 1] * 4).astype(int)); p1 = tuple(np.round(toe[i] * 4).astype(int))
        cv2.line(glow, p0, p1, age ** 0.8, max(int(wi * 2.6), 2), cv2.LINE_AA, shift=2)
        cv2.line(hot, p0, p1, age ** 1.1, max(int(wi), 2), cv2.LINE_AA, shift=2)
        cv2.line(core, p0, p1, age ** 1.4, max(int(wi * 0.38), 1), cv2.LINE_AA, shift=2)
    glow = cv2.GaussianBlur(glow, (0, 0), 9) * 0.95 * fade
    hot = cv2.GaussianBlur(hot, (0, 0), 1.6) * 0.85 * fade
    core = cv2.GaussianBlur(core, (0, 0), 0.8) * fade
    sweep = cv2.GaussianBlur(sweep, (0, 0), 2.5) * fade
    f = img.astype(np.float32)
    f = screen(f, ACCENT, np.clip(sweep * 1.6, 0, 1) * 0.55)
    f = screen(f, ACCENT, np.clip(glow, 0, 1))
    f = f * (1 - hot[..., None]) + np.array(HOT, np.float32) * hot[..., None]
    f = f * (1 - core[..., None]) + np.array(WHITE, np.float32) * core[..., None]
    return np.clip(f, 0, 255).astype(np.uint8)


# ----------------------------------------------------------------------------- leg afterimages (slow motion only)

def capsule_mask(h, w, segs, thick):
    m = np.zeros((h, w), np.float32)
    for p0, p1 in segs:
        cv2.line(m, tuple(np.round(p0 * 4).astype(int)), tuple(np.round(p1 * 4).astype(int)), 1.0, max(int(thick), 2), cv2.LINE_AA, shift=2)
    return m


def ghosts(view, cl, track, c, ts, speed, frame_args):
    """Afterimages of the kicking leg trailing behind it: earlier source frames, warped with the same
    camera, kept only where they differ from the current frame inside the leg's path (so the
    background never doubles), tinted toward the accent and faded with age."""
    if track is None or speed > 0.75 or not (c - 0.30 <= ts <= c + 0.20):
        return view
    cx, cy, cw, out_w, out_h, fx = frame_args
    z, dx, dy, rot = fx
    step = 0.03 if cl.name == "A" else 0.042
    h, w = view.shape[:2]
    Mnow = source_to_out(cl, cl.frame_index(ts), cx, cy, cw, out_w, out_h, z, dx, dy, rot)
    leg_now = to_out(Mnow, leg_at(track, ts))
    shin = float(np.linalg.norm(toe_of(leg_now) - leg_now[1]))
    thick = max(0.55 * shin, 24)
    cur_mask = cv2.GaussianBlur(capsule_mask(h, w, [(leg_now[0], leg_now[1]), (leg_now[1], toe_of(leg_now))], thick * 0.9), (0, 0), 6)
    out = view.astype(np.float32)
    cur = view.astype(np.int16)
    for k in (4, 3, 2, 1):
        te = ts - k * step
        if te < track[0][0]:
            continue
        idx = int(round(cl.frame_index(te)))
        M = source_to_out(cl, idx, cx, cy, cw, out_w, out_h, z, dx, dy, rot) @ image_to_source(cl)
        echo = cv2.warpAffine(cl._read(idx), M[:2], (out_w, out_h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        leg = to_out(Mnow, leg_at(track, te))
        dom = capsule_mask(h, w, [(leg[0], leg[1]), (leg[1], toe_of(leg))], thick)
        dom = cv2.GaussianBlur(dom, (0, 0), 7)
        diff = np.abs(echo.astype(np.int16) - cur).max(2).astype(np.float32)
        diff = cv2.GaussianBlur(diff, (0, 0), 2)
        m = np.clip((diff - 22) / 30, 0, 1) * dom * (1 - np.clip(cur_mask * 1.3, 0, 1))
        a = (0.62 - 0.12 * (k - 1)) * m
        tint = echo.astype(np.float32) * 0.62 + np.array(ACCENT, np.float32) * 0.38 + 18
        out = out * (1 - a[..., None]) + tint * a[..., None]
    return np.clip(out, 0, 255).astype(np.uint8)


# ----------------------------------------------------------------------------- impact effects

_GRID = {}

def grid(h, w):
    if (h, w) not in _GRID:
        gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
        _GRID[(h, w)] = (gx, gy)
    return _GRID[(h, w)]


SHOCK_DUR = 0.42

def shockwave(img, center, age):
    """A ripple that pushes the picture outward from the contact point, with a thin ring on its crest."""
    if not (0 <= age < SHOCK_DUR):
        return img
    u = age / SHOCK_DUR
    h, w = img.shape[:2]
    R = 24 + 460 * ease_out_expo(u * 0.9)
    amp = 17 * (1 - u) ** 1.6
    width = 34 + 30 * u
    gx, gy = grid(h, w)
    ddx, ddy = gx - np.float32(center[0]), gy - np.float32(center[1])
    r = np.sqrt(ddx * ddx + ddy * ddy) + 1e-3
    g = np.exp(-((r - R) / width) ** 2) * amp
    out = cv2.remap(img, (gx - g * ddx / r).astype(np.float32), (gy - g * ddy / r).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    ring = np.exp(-((r - R) / 2.2) ** 2) * 0.55 * (1 - u) ** 2
    halo = np.exp(-((r - R) / 12) ** 2) * 0.35 * (1 - u) ** 2
    f = out.astype(np.float32)
    f = screen(f, ACCENT, halo.astype(np.float32))
    f = screen(f, WHITE, ring.astype(np.float32))
    return np.clip(f, 0, 255).astype(np.uint8)


def zoom_blur(img, center, strength):
    """Radial blur out of the contact point for the first frames of an impact."""
    if strength <= 0.01:
        return img
    acc = img.astype(np.float32)
    n = 5
    for j in range(1, n):
        s = 1 + 0.009 * strength * j
        M = np.array([[s, 0, center[0] * (1 - s)], [0, s, center[1] * (1 - s)]], np.float32)
        acc += cv2.warpAffine(img, M, (img.shape[1], img.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return np.clip(acc / n, 0, 255).astype(np.uint8)


def chroma(img, amt):
    """Red and blue channels pulled apart radially by amt pixels at the frame edge."""
    if amt < 0.3:
        return img
    h, w = img.shape[:2]
    out = img.copy()
    for ch, sgn in ((2, 1), (0, -1)):
        s = 1 + sgn * amt / (w / 2)
        M = np.array([[s, 0, w / 2 * (1 - s)], [0, s, h / 2 * (1 - s)]], np.float32)
        out[..., ch] = cv2.warpAffine(img[..., ch], M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return out


def impact_layer(img, kicks, t, ts, M):
    """Trails and contact effects for one view. kicks: list of (clip, src_contact, out_contact, track)."""
    for clip_name, c, t_imp, track in kicks:
        age = t - t_imp
        if age < -2.0 or age > 1.2:
            continue
        fade = 1.0 if age <= 0 else math.exp(-age / 0.42)
        img = draw_trail(img, track, c, ts, M, fade)
        if track is not None and 0 <= age < SHOCK_DUR:
            ctr = to_out(M, toe_of(leg_at(track, c)))[0]
            img = shockwave(img, ctr, age)
            k = age * FPS
            if k < 2:
                img = zoom_blur(img, ctr, 1.0 - k / 2)
    return img


def chroma_amount(kicks, t):
    a = 0.0
    for _, _, t_imp, _ in kicks:
        age = t - t_imp
        if -0.5 / FPS <= age < 6 / FPS:
            a = max(a, 9 * math.exp(-max(age, 0) * FPS / 2.0))
    return a


# ----------------------------------------------------------------------------- title: "POV: boxers biggest fear"

FONT = os.path.join(HERE, "fonts", "InterDisplay-ExtraBold.otf")
TITLE_Y = 330            # centre line, clear of the Reels header and the caption area
TITLE_W = 880            # line width the font is sized to
REVEAL = (0.05, 0.25, 0.45, 0.80)   # out times each word lands; "fear" lands on the hook's contact


@functools.lru_cache(maxsize=1)
def title_words():
    """Each word as a premultiplied (BGR float, alpha) sprite plus its resting centre."""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    words = edl.TITLE.split(" ")
    size = 100
    font = ImageFont.truetype(FONT, size)
    space = font.getlength(" ")
    total = sum(font.getlength(wd) for wd in words) + space * (len(words) - 1)
    size = int(size * TITLE_W / total)
    font = ImageFont.truetype(FONT, size)
    space = font.getlength(" ")
    total = sum(font.getlength(wd) for wd in words) + space * (len(words) - 1)
    x = W / 2 - total / 2
    out = []
    for i, wd in enumerate(words):
        wl = font.getlength(wd)
        pad = 40
        bbox = font.getbbox(wd)
        sw, sh = int(wl) + 2 * pad, bbox[3] + 2 * pad
        txt = Image.new("L", (sw, sh), 0)
        ImageDraw.Draw(txt).text((pad, pad), wd, font=font, fill=255)
        shadow = txt.filter(ImageFilter.GaussianBlur(10))
        a_txt = np.asarray(txt, np.float32) / 255
        a_sh = np.roll(np.asarray(shadow, np.float32) / 255, 5, axis=0) * 0.62
        color = np.array(ACCENT if i == 0 else WHITE, np.float32)
        alpha = a_txt + a_sh * (1 - a_txt)
        rgb = a_txt[..., None] * color            # shadow is black: contributes alpha only
        cy_glyph = pad + (bbox[1] + bbox[3]) / 2
        cx = x + wl / 2
        out.append(dict(rgb=rgb, alpha=alpha, anchor=(pad + wl / 2, cy_glyph), center=(cx, TITLE_Y)))
        x += wl + space
    return out


def draw_title(img, t, shake):
    for i, wd in enumerate(title_words()):
        u = (t - REVEAL[i]) / 0.18
        if u < 0:
            continue
        e = ease_out_expo(u)
        big = 1.45 if i == len(REVEAL) - 1 else 1.22   # the last word slams in harder
        s = big + (1 - big) * e
        a = clamp01(u * 2.2)
        cx = wd["center"][0] + 0.35 * shake[0]; cy = wd["center"][1] + 0.35 * shake[1] + 14 * (1 - e)
        ax, ay = wd["anchor"]
        M = np.array([[s, 0, cx - s * ax], [0, s, cy - s * ay]], np.float32)
        rgb = cv2.warpAffine(wd["rgb"], M, (W, H), flags=cv2.INTER_LINEAR)
        al = cv2.warpAffine(wd["alpha"], M, (W, H), flags=cv2.INTER_LINEAR) * a
        x0, y0, x1, y1 = cv2.boundingRect((al > 0.002).astype(np.uint8)) if al.max() > 0.002 else (0, 0, 0, 0)
        if x1 == 0:
            continue
        sl = (slice(y0, y0 + y1), slice(x0, x0 + x1))
        f = img[sl].astype(np.float32)
        img[sl] = np.clip(f * (1 - al[sl][..., None]) + rgb[sl] * a, 0, 255).astype(np.uint8)
    return img


# ----------------------------------------------------------------------------- main frame function

def shot_at(t):
    for s in SHOTS:
        if s["start"] - 1e-6 <= t < s["start"] + s["dur"] - 1e-6:
            return s
    return SHOTS[-1]


def shot_kicks(shot):
    """(clip, source contact, out contact, leg track) for every kick in a single-view shot."""
    return [(i["clip"], i["src"], i["t"], leg_track(i["clip"], i["src"]))
            for i in IMPACTS if i["shot"] == shot["id"] and "src" in i]


def render_frame(n):
    t = n / FPS
    shot = shot_at(t)
    lt = t - shot["start"]
    fx = impact_fx(t, shot["id"])
    fi_local = min(int(round(lt * FPS)), int(round(shot["dur"] * FPS)) - 1)

    if shot["clip"] == "split":
        img = np.zeros((H, W, 3), np.uint8)
        halves = []
        sk = edl.split_kicks(shot)
        for key, y0, hh in (("top", 0, 958), ("bottom", 962, 958)):
            half = shot[key]; cl = clip(half["clip"])
            part = next((p for p in half["parts"] if p[0][1] - 1e-6 <= lt < p[-1][1] + 1e-6), half["parts"][-1])
            rm = Remap(part)
            ts = rm(lt)
            path = framing_path(shot["id"], key, W, hh)
            cx, cy, cw = path[fi_local]
            kicks = [(cn, c, shot["start"] + klt, leg_track(cn, c)) for cn, c, klt in sk[key]
                     if part[0][1] - 1e-6 <= klt <= part[-1][1] + 1e-6]
            view, M = render_view(cl, ts, rm.speed(lt), cx, cy, cw, W, hh, fx)
            for _, c, _, tr in kicks:
                view = ghosts(view, cl, tr, c, ts, rm.speed(lt), (cx, cy, cw, W, hh, fx))
            img[y0:y0 + hh] = grade(view, cl.name)
            halves.append((y0, hh, kicks, ts, M))
        img = finish(img)
        for y0, hh, kicks, ts, M in halves:
            img[y0:y0 + hh] = impact_layer(img[y0:y0 + hh].copy(), kicks, t, ts, M)
        img[958:962] = ACCENT
        img = chroma(img, chroma_amount([k for h in halves for k in h[2]], t))
    else:
        cl = clip(shot["clip"])
        rm = Remap(shot["anchors"], shot.get("freeze"))
        ts = rm(lt)
        path = framing_path(shot["id"], None, W, H)
        cx, cy, cw = path[fi_local]
        if shot.get("ending"):
            # the grin: locked framing with a slow push-in
            fx = (1.0 + 0.06 * ease_in_out(lt / shot["dur"]), 0, 0, 0)
            cx, cy, cw = 360, 640, 720 / 1.03
        view, M = render_view(cl, ts, rm.speed(lt), cx, cy, cw, W, H, fx)
        kicks = shot_kicks(shot)
        for _, c, _, tr in kicks:
            view = ghosts(view, cl, tr, c, ts, rm.speed(lt), (cx, cy, cw, W, H, fx))
        img = finish(grade(view, cl.name))
        img = impact_layer(img, kicks, t, ts, M)
        img = chroma(img, chroma_amount(kicks, t))
        if shot.get("freeze"):
            f0 = shot["freeze"][0]
            k = int(round((lt - f0) * FPS))
            if 0 <= k < 4:
                a = (0.82, 0.45, 0.18, 0.06)[k]
                img = np.clip(img.astype(np.float32) * (1 - a) + 255 * a, 0, 255).astype(np.uint8)
    img = draw_title(img, t, fx[1:3])
    if shot.get("ending"):  # short fade to black on the last frames
        k = int(round((shot["dur"] - lt) * FPS))
        if k < 8:
            img = (img.astype(np.float32) * (k / 8)).astype(np.uint8)
    return img


# ----------------------------------------------------------------------------- entry points

def encode(frames, out):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "10", "-pix_fmt", "yuv420p", out],
                         stdin=subprocess.PIPE)
    for n in frames:
        p.stdin.write(render_frame(n).tobytes())
        if n % 30 == 0:
            print(f"frame {n}/{NFRAMES}", flush=True)
    p.stdin.close(); p.wait()


def _chunk(args):
    a, b, out = args
    encode(range(a, b), out)
    return out


if __name__ == "__main__":
    mode = sys.argv[2]
    if mode == "stills":
        outdir = sys.argv[3]; os.makedirs(outdir, exist_ok=True)
        for tt in sys.argv[4].split(","):
            n = int(round(float(tt) * FPS))
            cv2.imwrite(f"{outdir}/f_{float(tt):06.2f}.jpg", render_frame(n), [cv2.IMWRITE_JPEG_QUALITY, 90])
            print("still", tt, flush=True)
    elif mode == "video":
        out = sys.argv[3]
        workers = int(sys.argv[4]) if len(sys.argv) > 4 else 1
        from multiprocessing import Pool
        # split at shot boundaries so each worker keeps its decoders sequential
        bounds = [0] + [int(round(s["start"] * FPS)) for s in SHOTS[1:]] + [NFRAMES]
        target = NFRAMES / workers
        cuts, acc = [0], 0
        for b in bounds[1:-1]:
            if b - cuts[-1] >= target * 0.9 and len(cuts) < workers:
                cuts.append(b)
        cuts.append(NFRAMES)
        jobs = [(cuts[i], cuts[i + 1], f"{out}.part{i}.mp4") for i in range(len(cuts) - 1)]
        with Pool(len(jobs)) as p:
            parts = p.map(_chunk, jobs)
        lst = f"{out}.txt"
        with open(lst, "w") as f:
            for q in parts:
                f.write(f"file '{os.path.abspath(q)}'\n")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out], check=True)
        for q in parts:
            os.remove(q)
        os.remove(lst)
        print("wrote", out)
