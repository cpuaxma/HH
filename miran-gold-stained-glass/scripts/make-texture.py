"""Glass texture overlay (980x1000, grey = neutral for CSS 'overlay' blending): mottling, ripples, seed bubbles."""
import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path
rng = np.random.default_rng(7)
W, H = 980, 1000
def blur_noise(scale, sx=1.0, sy=1.0):
    n = Image.fromarray((rng.random((H // scale + 2, W // scale + 2)) * 255).astype(np.uint8))
    n = n.resize((int(W * sx), int(H * sy)), Image.BICUBIC).crop((0, 0, W, H))
    return np.asarray(n, dtype=np.float32) / 255 - 0.5
img = 0.55 * blur_noise(40) + 0.35 * blur_noise(12) + 0.25 * blur_noise(5, 1.0, 1.0)
y, x = np.mgrid[0:H, 0:W]
img += 0.10 * np.sin(x * 0.045 + np.sin(y * 0.013) * 3.0)          # hand-rolled ripples
img += 0.06 * np.sin(y * 0.09 + np.sin(x * 0.02) * 2.0)
fine = rng.normal(0, 0.05, (H, W))
img += fine
img = (img - img.mean()) / (img.std() * 3.2)
out = np.clip(128 + img * 128, 0, 255).astype(np.uint8)
im = Image.fromarray(out, 'L').filter(ImageFilter.GaussianBlur(0.6)).convert('RGB')
px = im.load()
from PIL import ImageDraw
d = ImageDraw.Draw(im)
for _ in range(260):                                                 # seed bubbles
    cx, cy, r = rng.integers(0, W), rng.integers(0, H), rng.uniform(1.2, 4.5)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(200, 200, 200), width=1)
    d.point((cx - r * 0.3, cy - r * 0.3), fill=(235, 235, 235))
dst = Path(__file__).resolve().parent.parent / 'public' / 'glass-texture.png'
im.save(dst, optimize=True)
print(dst, dst.stat().st_size)
