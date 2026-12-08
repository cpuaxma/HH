"""Extract 6 frames across the final video and draw the safe zones on a contact sheet.
Run: python3 scripts/check-frames.py [out/miran-gold-market.mp4]
Writes out/check/frame-<t>.png (clean) and out/check/contact-sheet.png (with 250px safe-zone guides).
"""
import os, subprocess, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEO = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "miran-gold-market.mp4")
TIMES = [2.6, 8.4, 15.8, 26.5, 33.6, 38.5]       # one frame per scene
SAFE = 250
out = os.path.join(ROOT, "out", "check")
os.makedirs(out, exist_ok=True)
frames = []
for t in TIMES:
    f = os.path.join(out, f"frame-{t:05.2f}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", VIDEO, "-frames:v", "1", f], check=True)
    im = Image.open(f).convert("RGB")
    d = ImageDraw.Draw(im, "RGBA")
    for y0, y1 in ((0, SAFE), (1920 - SAFE, 1920)):
        d.rectangle([0, y0, 1080, y1], fill=(255, 0, 60, 60))
        d.line([0, y1 if y0 == 0 else y0, 1080, y1 if y0 == 0 else y0], fill=(255, 40, 80, 255), width=4)
    frames.append(im.resize((540, 960)))
sheet = Image.new("RGB", (540 * 3, 960 * 2))
for i, im in enumerate(frames):
    sheet.paste(im, ((i % 3) * 540, (i // 3) * 960))
sheet.save(os.path.join(out, "contact-sheet.png"))
print("wrote", os.path.join(out, "contact-sheet.png"))
