"""Contact strip of stills: python3 scripts/strip.py out/stills out/sheet.png [cols]"""
import glob, sys
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/t*.png'))
cols = int(sys.argv[3]) if len(sys.argv) > 3 else len(fs)
w, h = 270, 480
ims = [Image.open(f).convert('RGB').resize((w, h)) for f in fs]
rows = (len(ims) + cols - 1) // cols
G = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): G.paste(im, ((i % cols) * w, (i // cols) * h))
G.save(sys.argv[2])
