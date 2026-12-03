"""Frame renderer for the Muay Thai reel.

Usage:
  python3 render.py <workdir> video  <out.mp4> [workers]   full render (no audio)
  python3 render.py <workdir> stills <outdir> t1,t2,...     single frames for QA

<workdir> holds src/clipA.mov, src/clipB.mov, models/, and cache/ written by
analyze.py (pose + camera motion) and upscale.py (Real-ESRGAN Clip B band).
"""
import sys, os, math, subprocess, functools
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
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
ANTON = f"{HERE}/fonts/Anton-Regular.ttf"
INTER_BLACK = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
INTER_SEMI = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"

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
        heavy = imp["kind"] in ("kick", "knee", "teep")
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


# ----------------------------------------------------------------------------- text sprites

@functools.lru_cache(maxsize=256)
def font(path, size):
    return ImageFont.truetype(path, size)

@functools.lru_cache(maxsize=512)
def text_sprite(text, path, size, color=WHITE, tracking=0, stroke=0, stroke_only=False, shadow=False):
    """RGBA sprite (numpy, BGRA premultiplied-free) for a single line of text."""
    f = font(path, size)
    chars = list(text)
    widths = [f.getlength(ch) for ch in chars]
    tw = int(sum(widths) + tracking * (len(chars) - 1)) + 2 * stroke + 8
    asc, desc = f.getmetrics()
    th = asc + desc + 2 * stroke + 8
    im = Image.new("RGBA", (max(tw, 1), th), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = stroke + 4
    rgb = (color[2], color[1], color[0])
    for ch, w_ in zip(chars, widths):
        if stroke_only:
            d.text((x, stroke + 4), ch, font=f, fill=(0, 0, 0, 0), stroke_width=stroke, stroke_fill=rgb + (255,))
        else:
            d.text((x, stroke + 4), ch, font=f, fill=rgb + (255,))
        x += w_ + tracking
    a = np.array(im)
    if shadow:  # soft dark halo so small type holds up over bright, busy backgrounds
        pad = max(6, size // 5)
        a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
        sh = cv2.GaussianBlur(a[..., 3].astype(np.float32), (0, 0), max(2, size / 14)) * 0.55
        sh = np.roll(sh, (max(1, size // 30), 0), axis=(0, 1))
        al = a[..., 3].astype(np.float32) / 255
        out_a = al + sh / 255 * (1 - al)
        rgb = a[..., :3].astype(np.float32) * (al / np.maximum(out_a, 1e-6))[..., None]
        a = np.dstack([np.clip(rgb, 0, 255), np.clip(out_a * 255, 0, 255)]).astype(np.uint8)
    # crop to ink
    ys, xs = np.where(a[..., 3] > 0)
    if len(ys):
        a = a[max(ys.min() - 2, 0):ys.max() + 3, max(xs.min() - 2, 0):xs.max() + 3]
    return cv2.cvtColor(a, cv2.COLOR_RGBA2BGRA)


def fit_size(text, path, width, tracking=0):
    lo, hi = 10, 1200
    while lo < hi:
        mid = (lo + hi + 1) // 2
        f = font(path, mid)
        w_ = sum(f.getlength(c) for c in text) + tracking * (len(text) - 1)
        if w_ <= width:
            lo = mid
        else:
            hi = mid - 1
    return lo


def paste(dst, spr, cx, cy, scale=1.0, alpha=1.0, mask=None, anchor="center"):
    """Alpha-composite sprite onto dst (in place). mask (HxW float, 1 = person) hides the sprite behind people."""
    if alpha <= 0.003:
        return
    if abs(scale - 1) > 1e-3:
        spr = cv2.resize(spr, (max(1, int(spr.shape[1] * scale)), max(1, int(spr.shape[0] * scale))), interpolation=cv2.INTER_LINEAR)
    h, w = spr.shape[:2]
    if anchor == "center":
        x0, y0 = int(round(cx - w / 2)), int(round(cy - h / 2))
    elif anchor == "left":
        x0, y0 = int(round(cx)), int(round(cy - h / 2))
    else:  # right
        x0, y0 = int(round(cx - w)), int(round(cy - h / 2))
    X0, Y0 = max(x0, 0), max(y0, 0); X1, Y1 = min(x0 + w, dst.shape[1]), min(y0 + h, dst.shape[0])
    if X1 <= X0 or Y1 <= Y0:
        return
    s = spr[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0].astype(np.float32)
    a = s[..., 3:4] / 255.0 * alpha
    if mask is not None:
        a = a * (1 - mask[Y0:Y1, X0:X1, None])
    roi = dst[Y0:Y1, X0:X1].astype(np.float32)
    dst[Y0:Y1, X0:X1] = np.clip(roi * (1 - a) + s[..., :3] * a, 0, 255).astype(np.uint8)


def gradient(dst, y0, y1, strength, top_dark=True):
    h = y1 - y0
    g = np.linspace(strength, 0, h) if top_dark else np.linspace(0, strength, h)
    roi = dst[y0:y1].astype(np.float32)
    dst[y0:y1] = (roi * (1 - g[:, None, None])).astype(np.uint8)


# ----------------------------------------------------------------------------- rotoscoping (U^2-Net human segmentation)

_u2 = None

def person_mask(img, cy):
    """Soft person matte for the 1080-wide square around output row cy, refined with a guided filter."""
    global _u2
    import onnxruntime as ort
    if _u2 is None:
        so = ort.SessionOptions(); so.intra_op_num_threads = 2
        _u2 = ort.InferenceSession(f"{WD}/models/u2net_human_seg.onnx", so, providers=["CPUExecutionProvider"])
    side = W
    y0 = int(np.clip(cy - side / 2, 0, H - side))
    sq = img[y0:y0 + side]
    x = cv2.resize(sq, (320, 320), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype(np.float32) / 255.0
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    pred = _u2.run(None, {"input.1": x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    pred = (pred - pred.min()) / (pred.max() - pred.min() + 1e-8)
    # guided filter at half resolution, guided by the frame itself, for crisp hair/limb edges
    gs = 540
    guide = cv2.cvtColor(cv2.resize(sq, (gs, gs), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    p = cv2.resize(pred.astype(np.float32), (gs, gs), interpolation=cv2.INTER_LINEAR)
    r, eps = 5, 2e-3
    mean = lambda z: cv2.boxFilter(z, -1, (2 * r + 1, 2 * r + 1))
    mI, mp = mean(guide), mean(p)
    a = (mean(guide * p) - mI * mp) / (mean(guide * guide) - mI * mI + eps)
    b = mp - a * mI
    q = mean(a) * guide + mean(b)
    q = np.clip((q - 0.35) / 0.3, 0, 1)
    full = np.zeros((H, W), np.float32)
    full[y0:y0 + side] = cv2.resize(q, (side, side), interpolation=cv2.INTER_LINEAR)
    return full


# ----------------------------------------------------------------------------- kick arcs (pose-tracked ankle path)

@functools.lru_cache(maxsize=None)
def arc_track(clip_name, t0, t1):
    """Source-space points (t, x, y) of the kicking ankle between t0 and t1, tracked back from contact."""
    cl = clip(clip_name)
    f1 = int(round(t1 * cl.fps)); f0 = int(round(t0 * cl.fps))
    best = None
    for p in cl.persons(t1):
        k = p[5:].reshape(17, 3)
        for j in (15, 16):
            rel = (p[3] - k[j, 1]) / (p[3] - p[1])
            if best is None or rel > best[0]:
                best = (rel, j, p)
    if best is None:
        return []
    _, j, p = best
    if clip_name == "B":
        return arc_track_upscaled(t0, t1, j, p)
    k = p[5:].reshape(17, 3)
    pts = [(f1 / cl.fps, float(k[j, 0]), float(k[j, 1]))]
    pc = np.array([(p[0] + p[2]) / 2, (p[1] + p[3]) / 2])
    for f in range(f1 - 1, f0 - 1, -1):
        ps = cl.pose[f]
        if not len(ps):
            continue
        q = min(ps, key=lambda d: np.hypot((d[0] + d[2]) / 2 - pc[0], (d[1] + d[3]) / 2 - pc[1]))
        pc = np.array([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2])
        kk = q[5:].reshape(17, 3)
        if kk[j, 2] < 0.3:  # low confidence: skip, the spline bridges it
            continue
        pts.append((f / cl.fps, float(kk[j, 0]), float(kk[j, 1])))
    pts = pts[::-1]
    while len(pts) > 4 and np.hypot(pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]) < 4:
        pts.pop(0)
    if len(pts) < 4:
        return pts
    arr = np.array(pts)
    arr[:, 1] = gaussian_filter1d(arr[:, 1], 1.0, mode="nearest")
    arr[:, 2] = gaussian_filter1d(arr[:, 2], 1.0, mode="nearest")
    # densify with Catmull-Rom so the line is smooth at 1080p
    dense = []
    P = np.vstack([arr[0], arr, arr[-1]])
    for i in range(1, len(P) - 2):
        for u in np.linspace(0, 1, 8, endpoint=False):
            p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    dense.append(arr[-1])
    return [tuple(d) for d in dense]


def arc_track_upscaled(t0, t1, j, p_contact):
    """Clip B is too small for reliable ankles: re-run pose on the AI-upscaled band for the kick window."""
    import analyze
    cl = clip("B")
    pts = []
    pc = np.array([(p_contact[0] + p_contact[2]) / 2, (p_contact[1] + p_contact[3]) / 2])
    for f in range(int(round(t0 * cl.fps)), int(round(t1 * cl.fps)) + 1):
        dets = analyze.pose(cl._read(f))
        if not len(dets):
            continue
        dets = dets.copy()
        dets[:, [0, 2]] /= 4; dets[:, [1, 3]] = dets[:, [1, 3]] / 4 + BAND_Y0
        k = dets[:, 5:].reshape(-1, 17, 3); k[:, :, 0] /= 4; k[:, :, 1] = k[:, :, 1] / 4 + BAND_Y0
        q = min(range(len(dets)), key=lambda i: np.hypot((dets[i, 0] + dets[i, 2]) / 2 - pc[0], (dets[i, 1] + dets[i, 3]) / 2 - pc[1]))
        if k[q, j, 2] > 0.3:
            pts.append((f / cl.fps, float(k[q, j, 0]), float(k[q, j, 1])))
    if len(pts) < 3:
        return pts
    arr = np.array(pts)
    dense = []
    P = np.vstack([arr[0], arr, arr[-1]])
    for i in range(1, len(P) - 2):
        for u in np.linspace(0, 1, 10, endpoint=False):
            p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    dense.append(arr[-1])
    return [tuple(d) for d in dense]


def draw_arc(img, pts, ts, M, fade):
    vis = [p for p in pts if p[0] <= ts + 1e-6]
    if len(vis) < 2 or fade <= 0.01:
        return
    xy = np.array([[p[1], p[2], 1.0] for p in vis]) @ M.T
    xy = xy[:, :2]
    n = len(xy)
    glow = np.zeros_like(img); core = np.zeros(img.shape[:2], np.float32); gm = np.zeros(img.shape[:2], np.float32)
    for i in range(1, n):
        age = (i / n)
        a = (0.15 + 0.85 * age ** 1.6) * fade
        p0 = tuple(np.round(xy[i - 1] * 4).astype(int)); p1 = tuple(np.round(xy[i] * 4).astype(int))
        cv2.line(core, p0, p1, a, 5, cv2.LINE_AA, shift=2)
        cv2.line(gm, p0, p1, a * 0.55, 18, cv2.LINE_AA, shift=2)
    gm = cv2.GaussianBlur(gm, (0, 0), 6)
    head = tuple(np.round(xy[-1]).astype(int))
    if ts <= vis[-1][0] + 0.02:
        cv2.circle(core, head, 7, fade, -1, cv2.LINE_AA)
    f = img.astype(np.float32)
    acc = np.array(ACCENT, np.float32); wht = np.array(WHITE, np.float32)
    f = f * (1 - gm[..., None] * 0.6) + acc * gm[..., None] * 0.6
    f = f * (1 - core[..., None]) + wht * core[..., None]
    img[:] = np.clip(f, 0, 255).astype(np.uint8)


# ----------------------------------------------------------------------------- overlays

def counter_value(t):
    return sum(1 for i in IMPACTS if i["shot"] != "hook" and i["t"] <= t + 1e-6)

TOTAL_STRIKES = sum(1 for i in IMPACTS if i["shot"] != "hook")
GRIN_START = next(s["start"] for s in SHOTS if s["id"] == "grin")


def draw_counter(img, t):
    if t < 2.0 or t > GRIN_START + 0.25:
        return
    a = clamp01((t - 2.0) / 0.15) * clamp01((GRIN_START + 0.25 - t) / 0.25)
    n = counter_value(t)
    last = max([i["t"] for i in IMPACTS if i["shot"] != "hook" and i["t"] <= t + 1e-6] or [-9])
    pop = math.exp(-(t - last) / 0.09) if t - last < 0.5 else 0
    xr, y = 1010, 205
    paste(img, text_sprite("STRIKES", INTER_SEMI, 28, WHITE, tracking=5, shadow=True), xr, y, alpha=0.78 * a, anchor="right")
    col = tuple(int(WHITE[c] + (ACCENT[c] - WHITE[c]) * min(1, pop * 1.2)) for c in range(3))
    paste(img, text_sprite(f"{n:02d}", ANTON, 110, col, shadow=True), xr, y + 78, scale=1 + 0.22 * pop, alpha=a, anchor="right")
    # round progress bar: one round, compressed into the edit
    prog = clamp01((t - 2.0) / (GRIN_START - 2.0))
    x0, x1, yb = 790, 1010, y + 150
    ov = img.copy()
    cv2.rectangle(ov, (x0, yb), (x1, yb + 4), (255, 255, 255), -1)
    cv2.addWeighted(ov, 0.25 * a, img, 1 - 0.25 * a, 0, img)
    cv2.rectangle(img, (x0, yb), (x0 + int((x1 - x0) * prog), yb + 4), ACCENT, -1)
    paste(img, text_sprite("RD 1", INTER_SEMI, 24, WHITE, tracking=4, shadow=True), x0, yb + 26, alpha=0.7 * a, anchor="left")


def draw_combo(img, shot, lt):
    words = [(imp[0], imp[2]) for imp in shot.get("impacts", []) if imp[2]]
    if not words:
        return
    rm = Remap(shot["anchors"], shot.get("freeze"))
    # local out time of each labelled impact
    loc = []
    for st, label in words:
        lo, hi = 0.0, shot["dur"]
        for _ in range(40):
            mid = (lo + hi) / 2
            if rm(mid) < st:
                lo = mid
            else:
                hi = mid
        loc.append((hi, label))
    size = 58
    sep = "  –  "
    shown = [(lt0, lab) for lt0, lab in loc if lt >= lt0 - 0.5 / FPS]
    if not shown:
        return
    fade = clamp01((shot["dur"] - lt) / 0.12)
    x, y = 80, 1420
    gap = font(INTER_BLACK, size).getlength("  ")
    for k, (lt0, lab) in enumerate(shown):
        p = ease_out_expo((lt - lt0) / 0.16)
        spr = text_sprite(lab, INTER_BLACK, size, WHITE, tracking=2, shadow=True)
        dash = text_sprite("\u2013", INTER_BLACK, size, ACCENT, shadow=True)
        if k > 0:
            if x + 2 * gap + dash.shape[1] + spr.shape[1] > 1000:  # wrap the whole "- WORD" to the next line
                x, y = 80, y + 80
            else:
                paste(img, dash, x + gap, y, alpha=fade * p, anchor="left")
                x += 2 * gap + dash.shape[1]
        sc = 1 + 0.35 * (1 - p)
        paste(img, spr, x + spr.shape[1] * (1 - sc) / 2, y, scale=sc, alpha=fade * p, anchor="left")
        x += spr.shape[1]


def draw_hook_text(img, lt):
    gradient(img, 0, 980, 0.55)
    l1 = text_sprite("THIS IS WHAT", INTER_BLACK, 66, WHITE, tracking=6)
    paste(img, l1, W / 2, 360, alpha=1.0)
    if lt >= 0.4 - 0.5 / FPS:
        p = ease_out_expo((lt - 0.4) / 0.14)
        big = text_sprite("1 ROUND", ANTON, fit_size("1 ROUND", ANTON, 900), WHITE)
        paste(img, big, W / 2, 590, scale=1 + 0.45 * (1 - p), alpha=p)
    if lt >= 0.8 - 0.5 / FPS:
        p = ease_out_expo((lt - 0.8) / 0.14)
        l3 = text_sprite("LOOKS LIKE", INTER_BLACK, 66, WHITE, tracking=6)
        paste(img, l3, W / 2, 820, scale=1 + 0.3 * (1 - p), alpha=p)


def draw_keyword(img, shot, lt, mask, anchor_xy):
    kw = shot["keyword"]
    if lt < kw["t_in"]:
        return
    lines = kw["text"]
    width = 900
    size = min(fit_size(l, ANTON, width) for l in lines)
    size = min(size, 560)
    hit = lt >= kw["t_hit"] - 0.5 / FPS
    pin = ease_out_expo((lt - kw["t_in"]) / 0.2)
    phit = ease_out_expo((lt - kw["t_hit"]) / 0.2) if hit else 0
    sc = (1 + 0.25 * (1 - pin)) * (1 + 0.07 * (1 - phit) if hit else 1)
    fade = clamp01((shot["dur"] - lt) / 0.1)
    cx, cy = anchor_xy
    lh = size * 0.98
    cy = max(cy, 400 + lh * len(lines) / 2)
    y0 = cy - lh * (len(lines) - 1) / 2
    for k, l in enumerate(lines):
        col = ACCENT if kw.get("color") == "accent" else WHITE
        if hit:
            spr = text_sprite(l, ANTON, size, col)
        else:  # outline until the strike lands, then it fills solid
            spr = text_sprite(l, ANTON, size, col, stroke=5, stroke_only=True)
        paste(img, spr, cx, y0 + k * lh * sc, scale=sc, alpha=0.96 * pin * fade, mask=mask)


def draw_split_labels(img, labels):
    for (lab, y) in ((labels[0], 70), (labels[1], 962 + 70)):
        spr = text_sprite(lab, INTER_BLACK, 34, WHITE, tracking=6, shadow=True)
        cv2.rectangle(img, (60, int(y - 22)), (66, int(y + 22)), ACCENT, -1)
        paste(img, spr, 84, y, anchor="left")


def draw_ending(img, lt, shot):
    """Line on top (over the background), payoff under the chin, CTA pill - the grin stays clear."""
    gradient(img, 0, 760, 0.6)
    gradient(img, 1380, H, 0.7, top_dark=False)
    size = 128
    for k, (t0, txt) in enumerate([(0.0, "1 ROUND."), (0.4, f"{TOTAL_STRIKES} STRIKES.")]):
        if lt < t0 - 0.5 / FPS:
            continue
        p = ease_out_expo((lt - t0) / 0.16)
        spr = text_sprite(txt, ANTON, size, WHITE, shadow=True)
        paste(img, spr, 80, 330 + k * 140, scale=1 + 0.3 * (1 - p), alpha=p, anchor="left")
    if lt >= 0.8 - 0.5 / FPS:
        p = ease_out_expo((lt - 0.8) / 0.16)
        spr = text_sprite("STILL SMILING.", ANTON, size, ACCENT, shadow=True)
        paste(img, spr, 80, 1500, scale=1 + 0.3 * (1 - p), alpha=p, anchor="left")
    if lt >= 2.0:
        p = ease_out_expo((lt - 2.0) / 0.2)
        txt = text_sprite("FOLLOW FOR ROUND 2", INTER_BLACK, 44, WHITE, tracking=3)
        pw, ph = txt.shape[1] + 130, 92
        x0, y0 = 80, 1600
        cv2.rectangle(img, (x0, y0), (x0 + int(pw * p), y0 + ph), ACCENT, -1)
        if p > 0.6:
            paste(img, txt, x0 + 40, y0 + ph / 2, alpha=clamp01((p - 0.6) / 0.3), anchor="left")
            ax = x0 + 40 + txt.shape[1] + 26
            cv2.arrowedLine(img, (ax, y0 + ph // 2), (ax + 40, y0 + ph // 2), WHITE, 6, cv2.LINE_AA, tipLength=0.45)


# ----------------------------------------------------------------------------- main frame function

def shot_at(t):
    for s in SHOTS:
        if s["start"] - 1e-6 <= t < s["start"] + s["dur"] - 1e-6:
            return s
    return SHOTS[-1]


def keyword_anchor(shot, cl, rm, k_frames):
    """Where the keyword sits: across the fighter's chest/shoulders, so he occludes part of it."""
    ts = rm(shot["keyword"]["t_hit"])
    ps = cl.persons(ts)
    path = framing_path(shot["id"], None, W, H)
    fi = int(round(shot["keyword"]["t_hit"] * FPS)); fi = min(fi, len(path) - 1)
    cx, cy, cw = path[fi]
    M = source_to_out(cl, cl.frame_index(ts), cx, cy, cw, W, H, 1, 0, 0, 0)
    if ps:
        p = max(ps, key=lambda d: d[3] - d[1])
        k = p[5:].reshape(17, 3)
        sh_y = (k[5, 1] + k[6, 1]) / 2
        if len(shot["keyword"]["text"]) > 1:   # two lines: centre on the torso
            sy = 0.6 * (k[5, 1] + k[6, 1] + k[11, 1] + k[12, 1]) / 4 + 0.4 * sh_y
        else:                                   # one word: sit on the shoulder line, top half clears the heads
            sy = sh_y
        y = (M @ [0, sy, 1])[1]
    else:
        y = H * 0.42
    return W / 2, float(np.clip(y, 520, 1250))


def render_frame(n):
    t = n / FPS
    shot = shot_at(t)
    lt = t - shot["start"]
    fx = impact_fx(t, shot["id"])
    fi_local = min(int(round(lt * FPS)), int(round(shot["dur"] * FPS)) - 1)

    if shot["clip"] == "split":
        img = np.zeros((H, W, 3), np.uint8)
        for key, y0, hh in (("top", 0, 958), ("bottom", 962, 958)):
            half = shot[key]; cl = clip(half["clip"])
            part = next((p for p in half["parts"] if p[0][1] - 1e-6 <= lt < p[-1][1] + 1e-6), half["parts"][-1])
            rm = Remap(part)
            ts = rm(lt)
            path = framing_path(shot["id"], key, W, hh)
            cx, cy, cw = path[fi_local]
            view, _ = render_view(cl, ts, rm.speed(lt), cx, cy, cw, W, hh, fx)
            img[y0:y0 + hh] = grade(view, cl.name)
        img[958:962] = ACCENT
        img = finish(img)
        img[958:962] = ACCENT
        draw_split_labels(img, shot["labels"])
    else:
        cl = clip(shot["clip"])
        rm = Remap(shot["anchors"], shot.get("freeze"))
        ts = rm(lt)
        path = framing_path(shot["id"], None, W, H)
        cx, cy, cw = path[fi_local]
        if shot.get("ending"):
            # freeze on the grin with a slow push-in
            z0 = 1.0 + 0.06 * ease_in_out((lt - 1.0) / 4.2) if lt > 1.0 else 1.0
            fx = (z0, 0, 0, 0)
            cx, cy, cw = 360, 640, 720 / 1.03
        view, M = render_view(cl, ts, rm.speed(lt) if not shot.get("ending") or lt < 1.0 else 0, cx, cy, cw, W, H, fx)
        img = grade(view, cl.name)
        img = finish(img)
        if "keyword" in shot and lt >= shot["keyword"]["t_in"]:
            ax, ay = keyword_anchor(shot, cl, rm, None)
            ax += fx[1]; ay += fx[2]  # the word lives in the background plane: it shakes with the camera
            mask = person_mask(img, ay)
            draw_keyword(img, shot, lt, mask, (ax, ay))
        if "arc" in shot:
            a = shot["arc"]
            pts = arc_track(cl.name, a["t0"], a["t1"])
            # after contact the trail lingers through the slow motion, then fades
            fade = 1.0
            if ts > a["t1"]:
                # local time when ts crossed t1
                lo, hi = 0.0, lt
                for _ in range(30):
                    mid = (lo + hi) / 2
                    if rm(mid) < a["t1"]:
                        lo = mid
                    else:
                        hi = mid
                fade = math.exp(-(lt - hi) / 0.3)
            draw_arc(img, pts, ts, M, fade)
        if shot.get("freeze"):
            f0 = shot["freeze"][0]
            k = int(round((lt - f0) * FPS))
            if 0 <= k < 4:
                a = (0.82, 0.45, 0.18, 0.06)[k]
                img[:] = np.clip(img.astype(np.float32) * (1 - a) + 255 * a, 0, 255).astype(np.uint8)
        if shot.get("hook_text"):
            draw_hook_text(img, lt)
        draw_combo(img, shot, lt)
        if shot.get("ending"):
            draw_ending(img, lt - 0.4, shot)
    draw_counter(img, t)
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
