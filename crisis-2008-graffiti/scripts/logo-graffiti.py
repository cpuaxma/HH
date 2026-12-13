"""Graffiti treatment of the Miran Gold logo (assets/logo.png -> build/logo_graffiti.png).

Keeps the original shape and proportions: every pixel stays where it is. The
brushed-metal rendering is smoothed and posterized into flat spray-paint tones
(gold: 3 tones + highlight; the brain: a classic graffiti "chrome" ramp), the
deep grooves become ink-black marker lines, and dark tones get halftone dots.
The square corners outside the gold ring become transparent so the emblem sits
on the wall.
"""
import numpy as np
from PIL import Image, ImageFilter
import colorsys, os

src = Image.open('assets/logo.png').convert('RGB')
W, H = src.size
sm = np.asarray(src.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.SMOOTH_MORE)).astype(np.float32) / 255
r, g, b = sm[..., 0], sm[..., 1], sm[..., 2]
mx, mn = sm.max(-1), sm.min(-1)
v = mx
s = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
hue = np.zeros_like(v)
# hue only matters to separate gold (warm) from silver
warm = (r >= b) & (s > 0.32) & (v > 0.25)
dark = v < 0.16
silver = (~warm) & (~dark)

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
GOLD = [hexrgb('#8a5208'), hexrgb('#c98a14'), hexrgb('#F2B632'), hexrgb('#ffe08a')]
CHROME = [hexrgb('#3d424c'), hexrgb('#7d8592'), hexrgb('#b9c0cb'), hexrgb('#e9edf2'), hexrgb('#ffffff')]
INK = hexrgb('#0B0B0D')

out = np.zeros((H, W, 3), np.float32)
out[:] = INK
gv = np.clip((v - 0.35) / 0.6, 0, 0.999)
gi = (gv * len(GOLD)).astype(int)
sv = np.clip((v - 0.18) / 0.72, 0, 0.999)
si = (sv * len(CHROME)).astype(int)
for i, c in enumerate(GOLD): out[warm & (gi == i)] = c
for i, c in enumerate(CHROME): out[silver & (si == i)] = c

# halftone dots on the darker tones (spray-stencil shading)
yy, xx = np.mgrid[0:H, 0:W]
step = 9
cx = (xx + (yy // step % 2) * step / 2) % step - step / 2
cy = yy % step - step / 2
dots = (cx ** 2 + cy ** 2) < 2.6 ** 2
shade = (silver & (si <= 1)) | (warm & (gi <= 1))
out[shade & dots] *= 0.55

# outside the gold ring -> transparent (soft edge)
R = np.hypot(xx - W / 2 + 0.5, yy - H / 2 + 0.5)
ring_r = 0.488 * W
alpha = np.clip((ring_r - R) / 2.0 + 0.5, 0, 1)
img = Image.fromarray(np.dstack([out * 255, alpha * 255]).astype(np.uint8), 'RGBA')
os.makedirs('build', exist_ok=True)
img.save('build/logo_graffiti.png')
print('wrote build/logo_graffiti.png', img.size, 'gold px', int(warm.sum()), 'silver px', int(silver.sum()))
