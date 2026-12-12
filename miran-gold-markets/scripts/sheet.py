# Contact sheet of out/stills/f-*.jpg for the given frames: python3 scripts/sheet.py out.jpg 1 2 3 ...
import sys
from PIL import Image, ImageDraw
out, frames = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'out/stills/f-{f}.jpg') for f in frames]
w, h = ims[0].size
cols = min(5, len(ims)); rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (w * cols, h * rows), 'black')
for i, (im, f) in enumerate(zip(ims, frames)):
    x, y = (i % cols) * w, (i // cols) * h
    sheet.paste(im, (x, y))
    ImageDraw.Draw(sheet).text((x + 8, y + 8), f'{f} ({int(f)/30:.1f}s)', fill='yellow')
sheet.save(out, quality=88)
