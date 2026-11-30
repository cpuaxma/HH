"""Crop and size the Wikimedia Commons source images for the reel.

    python3 scripts/prep_photos.py <dir with downloaded originals> public/photos

Sources, licenses and authors are listed in CREDITS.md.
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageOps

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)

def crop_rel(im, x0, y0, x1, y1):
    w, h = im.size
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))

def fit(im, max_w):
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    return im

def save(im, name, q=90):
    path = f"{out}/{name}"
    if name.endswith(".png"): im.save(path, optimize=True)
    elif name.endswith(".webp"): im.save(path, quality=q, method=6)
    else: im.convert("RGB").save(path, quality=q, optimize=True)
    print(name, im.size)

# 1. Hook: real syringes with needles (moody product photo), cropped to the syringes
im = Image.open(f"{src}/Syringe_with_needle_2_.jpg")
save(fit(crop_rel(im, 0.30, 0.0, 1.0, 0.92), 900), "syringes.jpg")

# 2. Three-zone map: Patrick J. Lynch lateral head; white background keyed out -> cutout
im = Image.open(f"{src}/Lateral_head_skull.jpg").convert("RGB")
a = np.asarray(im).astype(np.float32)
whiteness = a.min(2)                                  # near-white paper -> high
alpha = np.clip((250 - whiteness) / 14, 0, 1)         # soft key
m = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
im.putalpha(m)
save(fit(im, 720), "head-map.webp")

# 3. Temple: real skull photo with the temporal fossa highlighted
save(Image.open(f"{src}/Temporal_fossa.jpg"), "temporal-fossa.jpg")

# 4. Cheekbone: Anatomography render, zygomatic bone highlighted
save(Image.open(f"{src}/Zygomatic_bone_lateral.png").convert("RGB"), "zygomatic.jpg")

# 5. Smile lines: Sobotta 1906 engraving, cropped to the labelled nasolabial sulcus
im = Image.open(f"{src}/Sobo_1906_324.png").convert("L")
save(fit(crop_rel(im, 0.0, 0.33, 0.62, 0.80), 800), "nasolabial.jpg")

# 6. Lower face: "Ageing of the human face" sagging vectors (right-hand drawing)
im = Image.open(f"{src}/Ageing_of_the_human_face.jpg").convert("L")
save(fit(crop_rel(im, 0.52, 0.0, 1.0, 1.0), 700), "ageing-vectors.jpg")

# 7/8. Volume over time: young marble head vs. Roman veristic portrait
im = Image.open(f"{src}/Head_of_a_young_woman_SK_Dresden_Hm_136_01.jpg").convert("RGB")
save(fit(crop_rel(im, 0.08, 0.02, 0.92, 0.70), 900), "marble-young.jpg")
im = Image.open(f"{src}/Portrait_of_a_Roman_man_Dresden_Skulpturensammlu.jpg").convert("RGB")
save(ImageOps.grayscale(crop_rel(im, 0.12, 0.08, 0.90, 0.72)).convert("RGB"), "marble-old.jpg")
