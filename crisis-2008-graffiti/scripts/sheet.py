# Tile stills into a contact sheet: python3 scripts/sheet.py out/sheet.png out/still-1.00.png ...
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
w, h = 360, 640
cols = min(4, len(files)); rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h), 'black')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
    d.text(((i % cols) * w + 8, (i // cols) * h + 8), f.split('still-')[-1][:-4], fill='yellow')
sheet.save(out)
