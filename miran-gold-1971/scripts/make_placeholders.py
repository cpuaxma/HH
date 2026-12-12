"""Draft-only stand-ins for the scene art, so the full video renders before images are generated.
Each is a soft palette gradient with the scene brief written on it. The real art replaces public/scenes/sN.png."""
import json, pathlib
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
briefs = {s['id']: s['brief'] for s in json.loads((ROOT / 'data/scene-prompts.json').read_text())['scenes']}
pal = {'s1': ((20, 30, 52), (122, 86, 38)), 's2': ((32, 70, 78), (196, 150, 72)), 's3': ((120, 80, 30), (230, 190, 100)),
       's4': ((40, 52, 60), (110, 110, 100)), 's5': ((30, 70, 80), (220, 170, 80)), 's6': ((90, 60, 20), (250, 205, 110)),
       's7': ((28, 44, 70), (200, 160, 100)), 's8': ((14, 20, 36), (170, 120, 50))}
W, H = 1536, 2752
rng = np.random.default_rng(7)
for sid, (a, b) in pal.items():
    y = np.linspace(0, 1, H)[:, None, None]
    img = (np.array(a) * (1 - y) + np.array(b) * y).repeat(W, axis=1)
    img = img + rng.normal(0, 6, img.shape)
    im = Image.fromarray(np.clip(img, 0, 255).astype('uint8'))
    d = ImageDraw.Draw(im)
    for _ in range(14):
        x0, y0, r = rng.integers(0, W), rng.integers(0, H), rng.integers(120, 420)
        c = tuple(int(v) for v in (np.array(b) * rng.uniform(0.6, 1.2)).clip(0, 255))
        d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=c)
    im = im.filter(ImageFilter.GaussianBlur(60))
    d = ImageDraw.Draw(im)
    f = ImageFont.load_default(size=56)
    d.text((W // 2, 900), f'PLACEHOLDER {sid.upper()}', fill=(245, 235, 210), font=f, anchor='mm')
    words, line, lines = briefs[sid].split(), '', []
    for w in words:
        if len(line) + len(w) > 38: lines.append(line); line = ''
        line += w + ' '
    lines.append(line)
    for i, l in enumerate(lines): d.text((W // 2, 1000 + i * 52), l.strip(), fill=(245, 235, 210), font=ImageFont.load_default(size=38), anchor='mm')
    im.save(ROOT / f'public/scenes/{sid}.png')
    print('wrote', sid)
