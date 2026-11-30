"""Write the plate frames Remotion composites.

    python3 scripts/build_plate.py <edited_1080.mp4> <mattes dir> public/plate [first last]

  public/plate/bg/NNNN.jpg   every frame of the edited, graded 1080x1920 footage
  public/plate/fg/NNNN.webp  the speaker only (RGBA), for frames that have a matte

Mattes are the BiRefNet .npy files from scripts/matte.py (uint8, any size). Edges are
de-contaminated (the white wall is unmixed from hair strands) so she can sit over any colour,
and static edges get a light 3-frame temporal blend to stop matte shimmer.
"""
import os, sys
import cv2
import numpy as np
from PIL import Image

video, mdir, out = sys.argv[1], sys.argv[2], sys.argv[3]
first, last = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 10**9)
os.makedirs(f"{out}/bg", exist_ok=True); os.makedirs(f"{out}/fg", exist_ok=True)

def load_matte(i, shape):
    p = f"{mdir}/{i:04d}.npy"
    if not os.path.exists(p): return None
    a = np.load(p).astype(np.float32) / 255.0
    return cv2.resize(a, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1)

def matte(i, shape):
    a = load_matte(i, shape)
    if a is None:  # fill a gap from neighbours (only while matting is still running)
        n = [load_matte(j, shape) for j in (i - 1, i + 1)]
        n = [x for x in n if x is not None]
        return np.mean(n, 0) if n else None
    prev, nxt = load_matte(i - 1, shape), load_matte(i + 1, shape)
    if prev is not None and nxt is not None:
        static = np.abs(prev - nxt) < 0.15
        a = np.where(static, 0.25 * prev + 0.5 * a + 0.25 * nxt, a)
    return a

# decode with ffmpeg and an explicit BT.709 matrix so bg and fg match the encoded plate exactly
import subprocess
Wd, Hd = 1080, 1920
proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", video, "-vf", "scale=in_color_matrix=bt709:in_range=tv,format=bgr24",
                         "-f", "rawvideo", "-"], stdout=subprocess.PIPE, bufsize=Wd * Hd * 3)
i = -1
while True:
    buf = proc.stdout.read(Wd * Hd * 3)
    if len(buf) < Wd * Hd * 3: break
    fr = np.frombuffer(buf, np.uint8).reshape(Hd, Wd, 3)
    i += 1
    if i < first: continue
    if i > last: proc.kill(); break
    cv2.imwrite(f"{out}/bg/{i:04d}.jpg", fr, [cv2.IMWRITE_JPEG_QUALITY, 94])
    a = matte(i, fr.shape[:2])
    if a is None: continue
    a = np.clip((a - 0.03) / 0.94, 0, 1)
    I = fr.astype(np.float32) / 255.0
    # local background colour estimate (normalised convolution of the non-person pixels)
    inv = (1 - a)[..., None]
    k = (0, 0)
    Bnum = cv2.GaussianBlur(I * inv, k, 18)
    Bden = cv2.GaussianBlur(inv, k, 18)
    if Bden.ndim == 2: Bden = Bden[..., None]
    B = Bnum / np.maximum(Bden, 1e-3)
    A = a[..., None]
    F = np.where((A > 0.02) & (A < 0.98), (I - (1 - A) * B) / np.maximum(A, 0.08), I).clip(0, 1)
    rgba = np.dstack([cv2.cvtColor((F * 255).astype(np.uint8), cv2.COLOR_BGR2RGB), (a * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(f"{out}/fg/{i:04d}.webp", quality=90, method=4)
    if i % 50 == 0: print("frame", i, flush=True)
print("done", i)
