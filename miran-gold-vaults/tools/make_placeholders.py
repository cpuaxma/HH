#!/usr/bin/env python3
"""Paper-textured PLACEHOLDER layers for every scene (transparent PNGs).

    python3 tools/make_placeholders.py            # writes assets/layers/sN/*.png
    python3 tools/make_placeholders.py --force    # also overwrites PNGs you replaced

Each scene has 5 layers: sky, far, mid, hero, fg. Without --force, a file that
is not a placeholder (no "miran-placeholder" PNG text chunk) is never touched,
so your Midjourney layers are safe. Shadows *between* layers are added live in
Remotion; the small shadows drawn here are between pieces of one layer.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, PngImagePlugin

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "layers")
SS = 2  # supersampling for smooth cut edges
FORCE = "--force" in sys.argv
RNG = np.random.default_rng(11)

C = {
    "sky0": (110, 26, 26), "sky1": (176, 52, 32), "sky2": (222, 96, 40), "sky3": (244, 150, 66),
    "sun": (248, 206, 120), "cream": (243, 230, 204), "cream2": (232, 212, 176), "peach": (240, 190, 150),
    "teal0": (22, 84, 80), "teal1": (34, 112, 102), "teal2": (58, 146, 128), "teal3": (112, 186, 160),
    "gold": (226, 168, 58), "goldL": (248, 212, 120), "goldD": (164, 108, 32),
    "navy": (30, 37, 66), "navy2": (44, 55, 92), "navyD": (18, 22, 40),
    "red": (196, 52, 40), "redD": (120, 30, 28), "maroon": (104, 32, 30), "rust": (162, 64, 36),
    "earth0": (138, 58, 34), "earth1": (110, 42, 30), "earth2": (70, 34, 32), "rock": (46, 50, 70),
    "stone": (226, 206, 168), "stoneD": (190, 162, 120), "skin": (236, 194, 156), "hair": (40, 28, 26),
    "white": (250, 244, 232),
}


def texture(h, w):
    """Paper grain: fine noise + soft blotches + horizontal fibres (multiplier ~1)."""
    fine = RNG.normal(0, 0.028, (h, w))
    blot = Image.fromarray((RNG.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8))
    blot = np.asarray(blot.resize((w, h), Image.BICUBIC), np.float32) / 255.0 - 0.5
    fib = Image.fromarray((RNG.random((h, w)) * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))
    fib = np.asarray(fib.resize((w // 6 + 1, h), Image.BILINEAR).resize((w, h), Image.BILINEAR), np.float32) / 255.0 - 0.5
    return (1.0 + fine + blot * 0.06 + fib * 0.05).astype(np.float32)


class Layer:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.P = np.zeros((h, w, 3), np.float32)  # premultiplied rgb
        self.A = np.zeros((h, w), np.float32)
        self.tex = texture(h, w)

    # ---- mask building -------------------------------------------------
    def _mask(self, shapes, pad=24):
        pts = []
        for s in shapes:
            if s[0] == "poly":
                pts += s[1]
            else:
                x0, y0, x1, y1 = s[1]
                pts += [(x0, y0), (x1, y1)]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        bx0 = max(0, int(min(xs)) - pad); by0 = max(0, int(min(ys)) - pad)
        bx1 = min(self.w, int(max(xs)) + pad); by1 = min(self.h, int(max(ys)) + pad)
        if bx1 <= bx0 or by1 <= by0:
            return None
        m = Image.new("L", ((bx1 - bx0) * SS, (by1 - by0) * SS), 0)
        d = ImageDraw.Draw(m)
        for s in shapes:
            kind, fill = s[0], (0 if (len(s) > 3 and s[3] == "cut") else 255)
            if kind == "poly":
                d.polygon([((x - bx0) * SS, (y - by0) * SS) for x, y in s[1]], fill=fill)
            else:
                x0, y0, x1, y1 = s[1]
                box = [(x0 - bx0) * SS, (y0 - by0) * SS, (x1 - bx0) * SS, (y1 - by0) * SS]
                if kind == "ellipse":
                    d.ellipse(box, fill=fill)
                elif kind == "rect":
                    d.rectangle(box, fill=fill)
                elif kind == "rrect":
                    d.rounded_rectangle(box, radius=s[2] * SS, fill=fill)
        m = m.resize((bx1 - bx0, by1 - by0), Image.LANCZOS)
        return (bx0, by0, bx1, by1), np.asarray(m, np.float32) / 255.0

    def _over(self, box, rgb, a):
        x0, y0, x1, y1 = box
        P, A = self.P[y0:y1, x0:x1], self.A[y0:y1, x0:x1]
        P *= (1 - a)[..., None]
        P += rgb * a[..., None]
        A *= 1 - a
        A += a

    def piece(self, shapes, color, shadow=0.38, sdy=5, sblur=5, rim=True, light=True):
        r = self._mask(shapes, pad=sblur * 3 + abs(sdy) + 4)
        if r is None:
            return
        box, m = r
        x0, y0, x1, y1 = box
        if shadow:
            sm = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sblur))
            sm = np.asarray(sm, np.float32) / 255.0
            sm = np.roll(sm, sdy, axis=0)
            if sdy > 0:
                sm[:sdy] = 0
            self._over(box, np.array((40, 12, 8), np.float32) / 255.0, sm * shadow)
        tex = self.tex[y0:y1, x0:x1]
        rgb = np.array(color, np.float32)[None, None, :] / 255.0 * tex[..., None]
        if light:  # soft top-lit gradient inside the piece
            ys = np.where(m.max(axis=1) > 0.5)[0]
            if len(ys):
                t = np.clip((np.arange(m.shape[0]) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)
                rgb = rgb * (1.05 - 0.10 * t)[:, None, None]
        if rim:  # lighter cut edge along the top of the piece
            edge = np.clip(m - np.roll(m, 3, axis=0), 0, 1)
            rgb = rgb + edge[..., None] * 0.10
        self._over(box, np.clip(rgb, 0, 1), m)

    def cut(self, shapes):
        """Erase (transparent hole) in this layer."""
        r = self._mask(shapes, pad=4)
        if r is None:
            return
        (x0, y0, x1, y1), m = r
        self.P[y0:y1, x0:x1] *= (1 - m)[..., None]
        self.A[y0:y1, x0:x1] *= 1 - m

    def gradient(self, stops, y0=0, y1=None, glow=None):
        """Opaque vertical gradient (sky). stops: [(t, color)], glow: (x, y, r, color, strength)."""
        y1 = self.h if y1 is None else y1
        ys = np.linspace(0, 1, y1 - y0)
        ts = [s[0] for s in stops]
        cols = np.stack([np.interp(ys, ts, [s[1][i] for s in stops]) for i in range(3)], -1) / 255.0
        rgb = np.repeat(cols[:, None, :], self.w, axis=1).astype(np.float32)
        if glow:
            gx, gy, gr, gc, gs = glow
            yy, xx = np.mgrid[y0:y1, 0:self.w]
            g = np.exp(-(((xx - gx) ** 2 + (yy - gy) ** 2) / (2 * gr ** 2)))[..., None] * gs
            rgb = rgb * (1 - g) + np.array(gc, np.float32) / 255.0 * g
        rgb *= self.tex[y0:y1, :, None]
        self.P[y0:y1] = np.clip(rgb, 0, 1)
        self.A[y0:y1] = 1

    def save(self, path):
        a = np.clip(self.A, 0, 1)
        rgb = np.where(a[..., None] > 1e-4, self.P / np.maximum(a[..., None], 1e-4), 0)
        img = np.dstack([np.clip(rgb, 0, 1) * 255, a * 255]).astype(np.uint8)
        if os.path.exists(path) and not FORCE:
            try:
                if Image.open(path).text.get("miran-placeholder") != "1":
                    print(f"  keep {os.path.relpath(path, ROOT)} (your file)")
                    return
            except Exception:
                pass
        info = PngImagePlugin.PngInfo()
        info.add_text("miran-placeholder", "1")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        Image.fromarray(img, "RGBA").save(path, pnginfo=info, optimize=True)
        print(f"  wrote {os.path.relpath(path, ROOT)}")


# ---- shape helpers ---------------------------------------------------------
def wave(y, amp, period, phase, x0=0, x1=1080, bottom=1920, step=12):
    pts = [(x, y + amp * math.sin((x / period) * 2 * math.pi + phase)) for x in range(x0, x1 + step, step)]
    return ("poly", pts + [(x1, bottom), (x0, bottom)])


def hills(L, base, colors, amp=40, period=700, bottom=1920, seed=0):
    for i, col in enumerate(colors):
        L.piece([wave(base + i * 70, amp - i * 4, period - i * 60, seed + i * 1.7, -20, 1100, bottom)], col, shadow=0.42, sdy=-6, sblur=8)


def sun(L, x, y, r):
    for k, col in enumerate([C["sky3"], (246, 178, 90), C["sun"]]):
        rr = r * (1.0 - k * 0.22)
        L.piece([("ellipse", (x - rr, y - rr, x + rr, y + rr))], col, shadow=0.25, sdy=4, sblur=10)


def cloud(L, x, y, w, col):
    L.piece([("rrect", (x, y, x + w, y + 34), 17), ("rrect", (x + w * 0.18, y - 26, x + w * 0.7, y + 10), 18)], col, shadow=0.3, sdy=6, sblur=6)


def sunset_sky(L, y1=None, sunxy=(760, 820), sun_r=150, clouds=True):
    L.gradient([(0, C["sky0"]), (0.35, C["sky1"]), (0.7, C["sky2"]), (1, C["sky3"])], 0, y1 or L.h)
    sun(L, *sunxy, sun_r)
    if clouds:
        for (x, y, w, col) in [(60, 300, 330, C["peach"]), (640, 220, 300, (236, 160, 110)), (420, 520, 260, C["cream2"]), (-40, 640, 280, (236, 160, 110))]:
            cloud(L, x, y, w, col)


def skyline(L, ground, rng, cols, hmin=160, hmax=520, windows=True, spires=True):
    x = -30
    while x < 1100:
        w = int(rng.integers(60, 130)); h = int(rng.integers(hmin, hmax))
        col = cols[int(rng.integers(0, len(cols)))]
        shapes = [("rect", (x, ground - h, x + w, ground + 4))]
        if spires and rng.random() < 0.3:
            shapes.append(("rect", (x + w * 0.25, ground - h - 40, x + w * 0.75, ground - h + 2)))
            shapes.append(("poly", [(x + w * 0.42, ground - h - 40), (x + w * 0.5, ground - h - 120), (x + w * 0.58, ground - h - 40)]))
        L.piece(shapes, col, shadow=0.3, sdy=4, sblur=6)
        if windows:
            for wy in range(ground - h + 24, ground - 20, 34):
                for wx in range(x + 12, x + w - 14, 22):
                    if rng.random() < 0.45:
                        L.piece([("rect", (wx, wy, wx + 9, wy + 14))], (246, 196, 110), shadow=0, rim=False, light=False)
        x += w + int(rng.integers(-10, 8))


def gold_bar(L, x, y, w=70, shadow=0.35):
    h = w * 0.36
    L.piece([("poly", [(x, y + h), (x + w, y + h), (x + w * 0.86, y), (x + w * 0.14, y)])], C["gold"], shadow=shadow, sdy=4, sblur=3, rim=False)
    L.piece([("poly", [(x + w * 0.14, y), (x + w * 0.86, y), (x + w * 0.78, y - h * 0.45), (x + w * 0.22, y - h * 0.45)])], C["goldL"], shadow=0, rim=False, light=False)


def gold_stack(L, cx, base, rows, w=70, gap=4):
    for r in range(rows):
        n = rows - r
        y = base - r * (w * 0.36 + gap)
        x0 = cx - n * (w + gap) / 2
        for i in range(n):
            gold_bar(L, x0 + i * (w + gap), y - w * 0.36, w)


def figure(L, x, y, s=1.0, back=False, flag=None, lean=0, arm_fwd=False):
    """Little suited paper person. (x, y) = feet centre; ~150*s tall."""
    def P(px, py):
        return (x + px * s + lean * (-py) * s * 0.0035 * 100 / 100, y + py * s)
    legs = [("rect", (x - 16 * s, y - 52 * s, x - 3 * s, y)), ("rect", (x + 3 * s, y - 52 * s, x + 16 * s, y))]
    L.piece(legs, C["navyD"], shadow=0.3, sdy=3, sblur=3)
    L.piece([("rect", (x - 20 * s, y - 4 * s, x - 1 * s, y + 3 * s)), ("rect", (x + 1 * s, y - 4 * s, x + 20 * s, y + 3 * s))], (20, 16, 18), shadow=0, rim=False)
    body = [("poly", [P(-26, -50), P(26, -50), P(22, -112), P(-22, -112)])]
    L.piece(body, C["navy"], shadow=0.35, sdy=3, sblur=4)
    if not back:
        L.piece([("poly", [P(-9, -112), P(9, -112), P(0, -88)])], C["white"], shadow=0, rim=False)
        L.piece([("poly", [P(-3, -106), P(3, -106), P(4, -80), P(0, -74), P(-4, -80)])], C["red"], shadow=0, rim=False)
    # arms
    if arm_fwd:
        L.piece([("poly", [P(-24, -108), P(-12, -108), P(-50, -80), P(-58, -88)])], C["navy2"], shadow=0.25, sdy=3, sblur=3)
        L.piece([("ellipse", (*P(-64, -92), *P(-50, -78)))], C["skin"], shadow=0, rim=False)
    else:
        L.piece([("poly", [P(-26, -108), P(-18, -108), P(-24, -62), P(-32, -62)])], C["navy2"], shadow=0.25, sdy=3, sblur=3)
    L.piece([("poly", [P(18, -108), P(26, -108), P(32, -62), P(24, -62)])], C["navy2"], shadow=0.25, sdy=3, sblur=3)
    hx, hy = P(0, -132)
    L.piece([("ellipse", (hx - 19 * s, hy - 21 * s, hx + 19 * s, hy + 19 * s))], C["skin"] if not back else C["hair"], shadow=0.3, sdy=3, sblur=3)
    if not back:
        L.piece([("poly", [(hx - 20 * s, hy - 4 * s), (hx - 18 * s, hy - 18 * s), (hx, hy - 24 * s), (hx + 18 * s, hy - 18 * s), (hx + 20 * s, hy - 4 * s), (hx + 12 * s, hy - 12 * s), (hx - 12 * s, hy - 12 * s)])], C["hair"], shadow=0, rim=False)
    if flag:
        fx, fy = P(30, -70)
        L.piece([("rect", (fx, fy - 110 * s, fx + 4 * s, fy))], C["cream2"], shadow=0.25, sdy=3, sblur=3)
        stripes = len(flag)
        for i, col in enumerate(flag):
            L.piece([("rect", (fx + 4 * s, fy - 110 * s + i * 42 * s / stripes, fx + 60 * s, fy - 110 * s + (i + 1) * 42 * s / stripes))], col, shadow=0.2 if i == 0 else 0, sdy=3, sblur=3, rim=False)


def cage(L, x0, y0, x1, y1, bars=8):
    L.piece([("rect", (x0, y0, x1, y0 + 14)), ("rect", (x0, y1 - 14, x1, y1))], C["navy2"], shadow=0.35, sdy=4, sblur=4)
    for i in range(bars + 1):
        bx = x0 + (x1 - x0 - 10) * i / bars
        L.piece([("rect", (bx, y0, bx + 10, y1))], C["cream2"], shadow=0.35, sdy=4, sblur=4, rim=False)
    for yy in (y0 + (y1 - y0) * 0.5,):
        L.piece([("rect", (x0, yy, x1, yy + 8))], C["cream2"], shadow=0.3, sdy=4, sblur=4, rim=False)


def vault_door(L, cx, cy, r, glow=False):
    L.piece([("ellipse", (cx - r, cy - r, cx + r, cy + r))], C["goldD"], shadow=0.5, sdy=10, sblur=14)
    L.piece([("ellipse", (cx - r * 0.92, cy - r * 0.92, cx + r * 0.92, cy + r * 0.92))], C["gold"], shadow=0.3, sdy=5, sblur=6)
    L.piece([("ellipse", (cx - r * 0.72, cy - r * 0.72, cx + r * 0.72, cy + r * 0.72))], C["goldL"], shadow=0.3, sdy=5, sblur=6)
    L.piece([("ellipse", (cx - r * 0.55, cy - r * 0.55, cx + r * 0.55, cy + r * 0.55))], C["gold"], shadow=0.3, sdy=5, sblur=6)
    for k in range(12):  # bolts
        a = k / 12 * 2 * math.pi
        bx, by = cx + math.cos(a) * r * 0.82, cy + math.sin(a) * r * 0.82
        L.piece([("ellipse", (bx - r * 0.04, by - r * 0.04, bx + r * 0.04, by + r * 0.04))], C["goldD"], shadow=0.2, sdy=2, sblur=2, rim=False)
    for k in range(3):  # wheel spokes
        a = k / 3 * math.pi + 0.3
        dx, dy = math.cos(a) * r * 0.48, math.sin(a) * r * 0.48
        nx, ny = -math.sin(a) * r * 0.035, math.cos(a) * r * 0.035
        L.piece([("poly", [(cx - dx + nx, cy - dy + ny), (cx + dx + nx, cy + dy + ny), (cx + dx - nx, cy + dy - ny), (cx - dx - nx, cy - dy - ny)])], C["navy"], shadow=0.35, sdy=4, sblur=4, rim=False)
    L.piece([("ellipse", (cx - r * 0.12, cy - r * 0.12, cx + r * 0.12, cy + r * 0.12))], C["navyD"], shadow=0.35, sdy=4, sblur=4)


def no_entry(L, x, y, r):
    L.piece([("rect", (x - 8, y, x + 8, y + r * 3.2))], C["cream2"], shadow=0.35, sdy=4, sblur=4)
    L.piece([("ellipse", (x - r, y - r, x + r, y + r))], C["red"], shadow=0.4, sdy=6, sblur=6)
    L.piece([("rrect", (x - r * 0.66, y - r * 0.17, x + r * 0.66, y + r * 0.17), 6)], C["white"], shadow=0.2, sdy=3, sblur=3, rim=False)


def save(L, scene, name):
    L.save(os.path.join(OUT, scene, f"{name}.png"))


# ---- scenes ------------------------------------------------------------------
def s1_hook():
    """Manhattan cut open like a cake; layers are 1080x3600 for the vertical dolly."""
    W, H, G = 1080, 3600, 1250  # G = street level
    VAULT = (540, 2720)
    rng = np.random.default_rng(1)
    L = Layer(W, H)  # sky + underground backdrop with the vault glow
    L.gradient([(0, C["sky0"]), (0.4, C["sky1"]), (0.8, C["sky2"]), (1, C["sky3"])], 0, G + 40)
    sun(L, 770, 760, 160)
    for (x, y, w, col) in [(60, 300, 330, C["peach"]), (640, 200, 300, (236, 160, 110)), (380, 520, 260, C["cream2"])]:
        cloud(L, x, y, w, col)
    L.gradient([(0, C["earth2"]), (0.6, (36, 26, 36)), (1, C["navyD"])], G + 40, H, glow=(VAULT[0], VAULT[1] + 168, 420, (250, 196, 96), 0.85))  # +168: the sky lags the camera by 10%
    save(L, "s1", "sky")

    L = Layer(W, H)
    skyline(L, G, rng, [C["maroon"], C["redD"]], 260, 620)
    skyline(L, G, rng, [C["rust"], (140, 50, 34)], 120, 340)
    save(L, "s1", "far")

    L = Layer(W, H)  # the "cake": strata with a subway tunnel and the vault chamber cut out
    bands = [(G - 6, C["navy"]), (G + 70, C["earth0"]), (G + 300, C["teal1"]), (G + 420, C["earth1"]),
             (G + 640, C["teal0"]), (G + 760, C["rust"]), (G + 960, C["earth2"]), (G + 1120, C["rock"])]
    for i, (y, col) in enumerate(bands):
        L.piece([wave(y, 0 if i == 0 else 18, 520 + i * 40, i * 1.3, -20, 1100, H)], col, shadow=0.45, sdy=-7, sblur=9)
    L.piece([("rect", (-20, G - 6, 1100, G + 16))], (70, 74, 96), shadow=0.3, sdy=3, sblur=3)  # street surface
    for xx in range(40, 1080, 140):
        L.piece([("rect", (xx, G + 2, xx + 60, G + 8))], C["goldL"], shadow=0, rim=False, light=False)
    L.cut([("ellipse", (170, G + 470, 470, G + 760))])  # subway tunnel
    L.cut([("rrect", (VAULT[0] - 400, VAULT[1] - 380, VAULT[0] + 400, VAULT[1] + 330), 80)])  # vault chamber
    for y in (G + 140, G + 210):  # pipes
        L.piece([("rect", (560, y, 1100, y + 18))], C["cream2"], shadow=0.35, sdy=4, sblur=4)
    L.piece([("rect", (600, G + 140, 618, G + 330))], C["cream2"], shadow=0.35, sdy=4, sblur=4)
    save(L, "s1", "mid")

    L = Layer(W, H)  # hero: glowing vault door + gold in the chamber
    gold_stack(L, VAULT[0] - 270, VAULT[1] + 300, 4, 56)
    gold_stack(L, VAULT[0] + 270, VAULT[1] + 300, 4, 56)
    vault_door(L, VAULT[0], VAULT[1] - 30, 250)
    L.piece([("rect", (180, G + 640, 460, G + 700))], C["cream"], shadow=0.4, sdy=5, sblur=5)  # subway car
    for wx in range(196, 450, 44):
        L.piece([("rect", (wx, G + 652, wx + 28, G + 676))], C["sky3"], shadow=0, rim=False)
    save(L, "s1", "hero")

    L = Layer(W, H)  # foreground: street life + framing rock on the edges
    for x, col in [(140, C["gold"]), (720, C["teal2"])]:
        L.piece([("rrect", (x, G - 46, x + 120, G - 8), 14), ("rrect", (x + 22, G - 72, x + 92, G - 40), 12)], col, shadow=0.4, sdy=5, sblur=5)
        for wx in (x + 26, x + 94):
            L.piece([("ellipse", (wx - 14, G - 22, wx + 14, G + 6))], C["navyD"], shadow=0, rim=False)
    for x in (60, 470, 960):
        L.piece([("rect", (x, G - 230, x + 10, G))], C["navy"], shadow=0.35, sdy=4, sblur=4)
        L.piece([("ellipse", (x - 12, G - 246, x + 22, G - 222))], C["goldL"], shadow=0.2, sdy=3, sblur=3)
    figure(L, 360, G - 2, 0.55)
    figure(L, 620, G - 2, 0.5)
    figure(L, 900, G - 2, 0.55)
    for side in (0, 1):
        y = G + 380
        while y < H:
            hgt = int(rng.integers(220, 420)); dep = int(rng.integers(60, 140))
            pts = [(-20, y), (dep, y + hgt * 0.3), (dep * 0.7, y + hgt * 0.7), (-20, y + hgt)]
            if side:
                pts = [(W - x, yy) for x, yy in pts]
            L.piece([("poly", pts)], C["navyD"] if rng.random() < 0.5 else C["earth2"], shadow=0.5, sdy=8, sblur=10)
            y += hgt + int(rng.integers(40, 200))
    save(L, "s1", "fg")


def s2_newyork():
    W, H, G = 1080, 1920, 470
    rng = np.random.default_rng(2)
    L = Layer(W, H)
    L.gradient([(0, C["sky0"]), (0.5, C["sky1"]), (1, C["sky3"])], 0, G + 30)
    sun(L, 800, 360, 110)
    cloud(L, 80, 150, 300, C["peach"]); cloud(L, 600, 90, 260, (236, 160, 110))
    L.gradient([(0, (54, 40, 46)), (0.5, C["navy"]), (1, C["navyD"])], G + 30, H, glow=(540, 1060, 520, (220, 150, 70), 0.35))
    for y in range(G + 380, 1420, 70):  # stone blocks on the vault's back wall
        off = 0 if (y // 70) % 2 else 60
        for x in range(-60 + off, 1100, 120):
            L.piece([("rect", (x + 4, y + 4, x + 116, y + 66))], (40, 48, 80), shadow=0.25, sdy=3, sblur=3, rim=True)
    save(L, "s2", "sky")

    L = Layer(W, H)
    skyline(L, G, rng, [C["maroon"], C["redD"]], 200, 470)
    skyline(L, G, rng, [C["rust"], (140, 50, 34)], 90, 230, spires=False)
    save(L, "s2", "far")

    L = Layer(W, H)  # ground strata above the vault, rock walls, and the cages
    for i, (y, col) in enumerate([(G - 4, C["navy"]), (G + 50, C["earth0"]), (G + 150, C["teal1"]), (G + 230, C["earth1"]), (G + 300, C["teal0"])]):
        L.piece([wave(y, 0 if i == 0 else 12, 480, i, -20, 1100, G + 380)], col, shadow=0.45, sdy=-6, sblur=8)
    L.piece([("rect", (-20, G - 4, 1100, G + 12))], (70, 74, 96), shadow=0.3, sdy=3, sblur=3)
    L.piece([("rect", (-20, G + 372, 1100, G + 400))], C["rock"], shadow=0.5, sdy=8, sblur=8)  # vault ceiling
    for x in (180, 540, 900):
        L.piece([("poly", [(x - 50, G + 400), (x + 50, G + 400), (x + 20, G + 430), (x - 20, G + 430)])], C["goldL"], shadow=0.3, sdy=4, sblur=4)
    for cx in (210, 870):
        cx0, cx1 = cx - 160, cx + 160
        L.piece([("rect", (cx0, 960, cx1, 1340))], (26, 30, 52), shadow=0.4, sdy=6, sblur=6)
        gold_stack(L, cx, 1330, 6, 46, 3)
        cage(L, cx0, 960, cx1, 1340, 9)
    L.piece([("rect", (-20, 1340, 1100, 1370))], C["stoneD"], shadow=0.45, sdy=-5, sblur=6)  # floor lip
    save(L, "s2", "mid")

    L = Layer(W, H)  # hero: figures with flags pushing a cart of bars (animated sideways in Remotion)
    cx, fy = 540, 1400
    L.piece([("rrect", (cx - 150, fy - 70, cx + 150, fy - 30), 8)], C["navy2"], shadow=0.45, sdy=6, sblur=6)
    for wx in (cx - 110, cx + 110):
        L.piece([("ellipse", (wx - 22, fy - 44, wx + 22, fy))], C["navyD"], shadow=0.3, sdy=3, sblur=3)
        L.piece([("ellipse", (wx - 8, fy - 30, wx + 8, fy - 14))], C["cream2"], shadow=0, rim=False)
    for r, n in enumerate((5, 4, 3)):
        for i in range(n):
            gold_bar(L, cx - n * 54 / 2 + i * 54, fy - 92 - r * 24, 52)
    L.piece([("rect", (cx + 150, fy - 120, cx + 160, fy - 40))], C["cream2"], shadow=0.3, sdy=3, sblur=3)
    figure(L, cx + 210, fy, 0.95, flag=[C["teal2"], C["cream"], C["teal2"]], arm_fwd=True)
    figure(L, cx + 300, fy, 0.9, flag=[C["red"], C["white"]], arm_fwd=True)
    figure(L, cx - 230, fy, 0.9, flag=[C["gold"], C["navy2"], C["gold"]])
    save(L, "s2", "hero")

    L = Layer(W, H)  # foreground: bedrock + teal paper waves
    L.piece([wave(1440, 16, 540, 0.4, -20, 1100)], C["rock"], shadow=0.5, sdy=-8, sblur=10)
    hills(L, 1580, [C["teal0"], C["teal1"], C["teal2"]], amp=26, period=560, seed=1)
    for x, y in [(0, 980), (1080, 1080)]:
        pts = [(x, y), (x + (70 if x == 0 else -70), y + 180), (x + (40 if x == 0 else -40), y + 420), (x, y + 520)]
        L.piece([("poly", pts)], C["navyD"], shadow=0.5, sdy=8, sblur=10)
    save(L, "s2", "fg")


def s3_london():
    W, H = 1080, 1920
    rng = np.random.default_rng(3)
    L = Layer(W, H)
    sunset_sky(L, sunxy=(820, 720), sun_r=150)
    save(L, "s3", "sky")

    L = Layer(W, H)  # London skyline: domes, a clock tower, the river
    ground = 1020
    skyline(L, ground, rng, [C["maroon"], C["redD"]], 120, 330, spires=False)
    L.piece([("ellipse", (120, ground - 400, 360, ground - 160)), ("rect", (140, ground - 280, 340, ground + 4)), ("rect", (230, ground - 470, 250, ground - 390))], C["redD"], shadow=0.3, sdy=4, sblur=6)
    L.piece([("rect", (850, ground - 560, 930, ground + 4)), ("poly", [(840, ground - 560), (940, ground - 560), (890, ground - 680)])], C["maroon"], shadow=0.3, sdy=4, sblur=6)
    L.piece([("ellipse", (866, ground - 520, 914, ground - 472))], C["sun"], shadow=0.2, sdy=3, sblur=3)
    hills(L, ground, [C["teal0"], C["teal1"]], amp=14, period=420, seed=2)
    save(L, "s3", "far")

    L = Layer(W, H)  # the bank: neoclassical facade
    x0, x1, top, base = 110, 970, 560, 1180
    L.piece([("poly", [(x0 - 20, top + 120), (x1 + 20, top + 120), (540, top - 40)])], C["stone"], shadow=0.45, sdy=8, sblur=8)
    L.piece([("poly", [(x0 + 60, top + 104), (x1 - 60, top + 104), (540, top + 10)])], C["stoneD"], shadow=0.3, sdy=4, sblur=4)
    L.piece([("rect", (x0 - 10, top + 120, x1 + 10, top + 180))], C["cream"], shadow=0.4, sdy=6, sblur=6)
    L.piece([("rect", (x0, top + 180, x1, base))], C["stoneD"], shadow=0.4, sdy=6, sblur=6)
    for i in range(8):
        cx = x0 + 50 + i * (x1 - x0 - 100) / 7
        L.piece([("rect", (cx - 26, top + 190, cx + 26, base - 60)), ("rect", (cx - 36, top + 180, cx + 36, top + 200)), ("rect", (cx - 36, base - 70, cx + 36, base - 50))], C["cream"], shadow=0.4, sdy=5, sblur=5)
    for i in range(7):
        cx = x0 + 50 + (i + 0.5) * (x1 - x0 - 100) / 7
        L.piece([("rrect", (cx - 22, top + 260, cx + 22, top + 400), 20)], C["navy"], shadow=0, rim=False)
    for k in range(4):
        L.piece([("rect", (x0 - 30 - k * 20, base - 50 + k * 26, x1 + 30 + k * 20, base - 24 + k * 26))], C["stone"], shadow=0.4, sdy=5, sblur=5)
    save(L, "s3", "mid")

    L = Layer(W, H)  # hero: the huge stack of bars
    gold_stack(L, 600, 1330, 9, 62, 4)
    save(L, "s3", "hero")

    L = Layer(W, H)  # foreground: museum pedestal with exactly two bars, rope barrier, waves
    px = 250
    L.piece([("rect", (px - 120, 1260, px + 120, 1300))], C["cream"], shadow=0.45, sdy=6, sblur=6)
    L.piece([("rect", (px - 95, 1300, px + 95, 1640))], C["cream2"], shadow=0.45, sdy=6, sblur=6)
    L.piece([("rect", (px - 130, 1640, px + 130, 1690))], C["cream"], shadow=0.45, sdy=6, sblur=6)
    L.piece([("rrect", (px - 105, 1110, px + 105, 1262), 26)], (214, 232, 226), shadow=0.25, sdy=4, sblur=6)  # glass case
    L.cut([("rrect", (px - 97, 1118, px + 97, 1258), 20)])
    gold_bar(L, px - 84, 1220, 80)
    gold_bar(L, px + 4, 1220, 80)
    for x in (520, 760, 1000):
        L.piece([("rect", (x - 8, 1460, x + 8, 1680)), ("ellipse", (x - 18, 1440, x + 18, 1476))], C["gold"], shadow=0.4, sdy=5, sblur=5)
    for a, b in ((520, 760), (760, 1000)):
        pts = [(a, 1480)] + [(a + (b - a) * t / 10, 1480 + 50 * math.sin(math.pi * t / 10)) for t in range(11)] + [(b, 1494)] + [(a + (b - a) * t / 10, 1494 + 50 * math.sin(math.pi * t / 10)) for t in range(10, -1, -1)]
        L.piece([("poly", pts)], C["red"], shadow=0.35, sdy=5, sblur=5)
    hills(L, 1720, [C["teal1"], C["teal2"]], amp=22, period=520, seed=3)
    save(L, "s3", "fg")


def s4_fortknox():
    W, H = 1080, 1920
    rng = np.random.default_rng(4)
    L = Layer(W, H)
    sunset_sky(L, sunxy=(230, 700), sun_r=140)
    save(L, "s4", "sky")

    L = Layer(W, H)  # rolling teal hills + paper trees
    hills(L, 960, [C["teal0"], C["teal1"], C["teal2"]], amp=40, period=760, seed=0.5)
    for x in range(30, 1080, 95):
        y = 980 + 30 * math.sin(x / 120)
        L.piece([("poly", [(x - 26, y), (x + 26, y), (x, y - 90 - rng.integers(0, 40))])], C["teal0"], shadow=0.35, sdy=4, sblur=5)
    save(L, "s4", "far")

    L = Layer(W, H)  # the fortress
    x0, x1, top, base = 90, 990, 760, 1260
    L.piece([("rect", (x0, top + 80, x1, base))], C["stoneD"], shadow=0.45, sdy=8, sblur=8)
    L.piece([("rect", (300, top - 60, 780, base))], C["stone"], shadow=0.45, sdy=8, sblur=8)
    L.piece([("rect", (280, top - 80, 800, top - 40))], C["cream"], shadow=0.4, sdy=5, sblur=5)
    for x in list(range(x0 + 30, 290, 56)) + list(range(810, x1 - 20, 56)):
        L.piece([("rect", (x, top + 130, x + 18, top + 300))], C["navy"], shadow=0, rim=False)
    for x in (x0 - 10, 280, 780, x1 - 50):
        L.piece([("rect", (x, top + 40, x + 60, base))], C["cream2"], shadow=0.4, sdy=5, sblur=5)
    for x in range(-10, 1100, 36):  # perimeter fence
        L.piece([("rect", (x, base - 10, x + 8, base + 120))], C["navy2"], shadow=0.3, sdy=4, sblur=4, rim=False)
    L.piece([("rect", (-20, base + 20, 1100, base + 32)), ("rect", (-20, base + 80, 1100, base + 92))], C["navy2"], shadow=0.3, sdy=4, sblur=4)
    save(L, "s4", "mid")

    L = Layer(W, H)  # hero: giant round vault door set in the fortress
    vault_door(L, 540, 1000, 230)
    save(L, "s4", "hero")

    L = Layer(W, H)  # foreground: small crowd seen from behind + no-entry sign + waves
    no_entry(L, 900, 1140, 70)
    hills(L, 1290, [C["teal1"], C["teal2"]], amp=20, period=600, seed=4)
    for i, (x, s) in enumerate([(120, 0.95), (250, 1.05), (380, 0.9), (520, 1.1), (660, 0.95), (790, 1.0)]):
        figure(L, x, 1370 + (i % 2) * 26, s * 1.08, back=True)
    hills(L, 1560, [C["teal2"], C["teal3"]], amp=18, period=480, seed=5)
    save(L, "s4", "fg")


def s5_cta():
    W, H = 1080, 1920
    L = Layer(W, H)
    L.gradient([(0, C["sky0"]), (0.4, C["sky1"]), (0.75, C["sky2"]), (1, C["sky3"])])
    cx, cy = 540, 820
    for k in range(18):  # paper sun-rays
        a0, a1 = k / 18 * 2 * math.pi, (k + 0.5) / 18 * 2 * math.pi
        L.piece([("poly", [(cx, cy), (cx + math.cos(a0) * 1600, cy + math.sin(a0) * 1600), (cx + math.cos(a1) * 1600, cy + math.sin(a1) * 1600)])], (236, 128, 56) if k % 2 else (214, 86, 40), shadow=0, rim=False, light=False)
    sun(L, cx, cy, 300)
    save(L, "s5", "sky")

    L = Layer(W, H)
    hills(L, 1080, [C["teal0"], C["teal1"]], amp=36, period=620, seed=1.2)
    save(L, "s5", "far")

    L = Layer(W, H)  # side stacks
    gold_stack(L, 150, 1300, 4, 50)
    gold_stack(L, 930, 1300, 4, 50)
    hills(L, 1300, [C["teal2"]], amp=22, period=520, seed=2.4)
    save(L, "s5", "mid")

    L = Layer(W, H)  # hero: the stack the logo rises out of
    gold_stack(L, 540, 1420, 7, 74, 4)
    save(L, "s5", "hero")

    L = Layer(W, H)
    hills(L, 1520, [C["teal1"], C["teal2"], C["teal3"]], amp=26, period=560, seed=3.1)
    save(L, "s5", "fg")


def grain():
    """Static full-frame paper grain overlay (not a placeholder: always regenerated)."""
    t = texture(1920, 1080)
    g = np.clip((t - 1) * 3 + 0.5, 0, 1)
    Image.fromarray((g * 255).astype(np.uint8), "L").save(os.path.join(ROOT, "assets", "paper-grain.png"))


if __name__ == "__main__":
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    for name, fn in [("s1", s1_hook), ("s2", s2_newyork), ("s3", s3_london), ("s4", s4_fortknox), ("s5", s5_cta)]:
        if not only or name in only:
            print(name)
            fn()
    grain()
