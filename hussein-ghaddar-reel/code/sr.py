"""Per-frame AI upscale of exactly the region that ends up on screen.
Real-ESRGAN realesr-general-x4v3 (SRVGGNetCompact) runs on the native-resolution crop,
so the network does the whole enlargement instead of a pre-upscale + resample."""
import os, math, functools, numpy as np, cv2, torch, torch.nn as nn, torch.nn.functional as F

torch.set_num_threads(int(os.environ.get('SR_THREADS', '1')))
S = '/tmp/claude-0/s/820227438406/scratchpad'


class SRVGG(nn.Module):
    def __init__(s, nf=64, nc=32, up=4):
        super().__init__()
        s.up = up
        b = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)]
        for _ in range(nc):
            b += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)]
        b += [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(b)
        s.ps = nn.PixelShuffle(up)

    def forward(s, x):
        o = x
        for m in s.body: o = m(o)
        return s.ps(o) + F.interpolate(x, scale_factor=s.up, mode='nearest')


@functools.lru_cache(maxsize=1)
def model():
    m = SRVGG()
    sd = torch.load(S + '/models/realesr-general-x4v3.pth', map_location='cpu')
    m.load_state_dict(sd.get('params', sd)); m.eval()
    return m


def sr4(img):
    x = torch.from_numpy(img.astype(np.float32) / 255).permute(2, 0, 1)[None]
    with torch.no_grad():
        y = model()(x).clamp(0, 1)
    return (y[0].permute(1, 2, 0).numpy() * 255 + 0.5).astype(np.uint8)


PAD = 10
BORDER = 96


_BCACHE = {}


def bordered(key, img):
    if key not in _BCACHE:
        if len(_BCACHE) > 24: _BCACHE.pop(next(iter(_BCACHE)))
        _BCACHE[key] = cv2.copyMakeBorder(img, BORDER, BORDER, BORDER, BORDER, cv2.BORDER_REFLECT)
    return _BCACHE[key]


def render_crop(img, cam, OW, OH, key=None):
    """img: native HxWx3 uint8. cam: normalized (cx, cy, w, h). Returns OWxOH uint8, AI-upscaled."""
    H, W = img.shape[:2]
    cx, cy, w, h = cam
    x0 = (cx - w / 2) * W; y0 = (cy - h / 2) * H
    cw = w * W
    s = OW / cw  # output px per source px
    ix0 = int(math.floor(x0)) - PAD; iy0 = int(math.floor(y0)) - PAD
    ix1 = int(math.ceil(x0 + cw)) + PAD; iy1 = int(math.ceil(y0 + h * H)) + PAD
    B = bordered(key, img) if key is not None else cv2.copyMakeBorder(img, BORDER, BORDER, BORDER, BORDER, cv2.BORDER_REFLECT)
    crop = B[iy0 + BORDER:iy1 + BORDER, ix0 + BORDER:ix1 + BORDER]
    U = sr4(np.ascontiguousarray(crop))
    f = 1.0
    if s / 4 < 0.98:  # network overshot: area-downsample before the sub-pixel placement
        tw = max(1, int(round(U.shape[1] * s / 4))); th = max(1, int(round(U.shape[0] * s / 4)))
        f = tw / U.shape[1]
        U = cv2.resize(U, (tw, th), interpolation=cv2.INTER_AREA)
    a = s / (4 * f)
    M = np.array([[a, 0, (ix0 - x0) * s], [0, a, (iy0 - y0) * s]], np.float32)
    return cv2.warpAffine(U, M, (OW, OH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
