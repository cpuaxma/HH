#!/usr/bin/env python3
"""Generates the storybook's paper and watercolor textures into public/tex/.

  paper.png     1080x1920 greyscale paper grain with fibres, laid over the whole
                frame with mix-blend-mode: multiply.
  wash-N.png    soft watercolor blooms (alpha only, with darker pooled edges and
                pigment granulation). The video uses them as CSS masks and tints
                them with the palette colours.

Seeded, so re-running gives identical files.
Usage: python3 scripts/make-textures.py   (needs numpy, scipy, pillow)
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'tex')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(20261214)


def smooth_noise(h, w, sigma):
    return ndi.gaussian_filter(rng.standard_normal((h, w)), sigma, mode='wrap')


def unit(a):
    a = a - a.min()
    return a / (a.max() + 1e-9)


# ── paper grain ──────────────────────────────────────────────────────────────
H, W = 1920, 1080
grain = rng.standard_normal((H, W)) * 0.6 + ndi.gaussian_filter(rng.standard_normal((H, W)), 0.8) * 2.2
mottle = smooth_noise(H, W, 40)
mottle = mottle / np.abs(mottle).max()
paper = 255 - 7 - grain * 3.2 - mottle * 6

# fibres: short, gently curved strokes, some darker and some lighter than the sheet
fib = np.zeros((H, W))
for _ in range(2600):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    ang = rng.uniform(0, np.pi)
    length = rng.uniform(8, 38)
    bend = rng.uniform(-0.05, 0.05)
    tone = rng.choice([-1.0, 1.0], p=[0.6, 0.4]) * rng.uniform(0.4, 1.0)
    for s in np.linspace(0, length, int(length * 1.5)):
        a = ang + bend * s
        px, py = int(x + np.cos(a) * s), int(y + np.sin(a) * s)
        if 0 <= px < W and 0 <= py < H:
            fib[py, px] += tone
fib = ndi.gaussian_filter(fib, 0.7)
paper = np.clip(paper - fib * 9, 0, 255)
Image.fromarray(paper.astype(np.uint8), 'L').save(os.path.join(OUT, 'paper.png'), optimize=True)

# ── watercolor washes ────────────────────────────────────────────────────────
S = 768
yy, xx = np.mgrid[0:S, 0:S] / S - 0.5
for n in range(4):
    r = np.sqrt(xx ** 2 * rng.uniform(0.8, 1.3) + yy ** 2 * rng.uniform(0.8, 1.3))
    n1 = smooth_noise(S, S, 48)
    n2 = smooth_noise(S, S, 14)
    field = 0.36 - r + n1 / np.abs(n1).max() * 0.12 + n2 / np.abs(n2).max() * 0.03
    body = ndi.gaussian_filter((field > 0).astype(float), 2.2)
    # pigment pools at the drying edge: a narrow band just inside the shape
    inside = ndi.gaussian_filter((field > 0.012).astype(float), 3.5)
    edge = np.clip(body - inside, 0, 1)
    edge = unit(ndi.gaussian_filter(edge, 1.4))
    interior = 0.38 + 0.22 * unit(smooth_noise(S, S, 22)) + 0.14 * unit(smooth_noise(S, S, 6))
    granulate = 1 - 0.22 * unit(rng.standard_normal((S, S)) + ndi.gaussian_filter(rng.standard_normal((S, S)), 1.2) * 2)
    alpha = np.clip(body * interior * granulate + edge * 0.55, 0, 1)
    img = np.zeros((S, S, 4), np.uint8)
    img[..., :3] = 255
    img[..., 3] = (alpha * 255).astype(np.uint8)
    Image.fromarray(img, 'RGBA').save(os.path.join(OUT, f'wash-{n}.png'), optimize=True)

print('textures written to', os.path.normpath(OUT))
