# Checks overlay-only stills (transparent bg) for content in the safe zones.
import sys, glob
from PIL import Image
bad = []
for p in sorted(glob.glob(sys.argv[1] + '/*.png')):
    im = Image.open(p).convert('RGBA'); w, h = im.size; k = w / 1080
    a = im.getchannel('A')
    def hits(x0, y0, x1, y1):
        box = a.crop((int(x0*k), int(y0*k), int(x1*k), int(y1*k)))
        return sum(1 for v in (box.get_flattened_data() if hasattr(box, "get_flattened_data") else box.getdata()) if v > 40)
    top = hits(0, 0, 1080, 220)
    bottom = hits(0, 1540, 1080, 1920)
    right = hits(940, 330, 1080, 1540)  # below the top bar
    if top or bottom or right > 30:
        bad.append((p.split('/')[-1], top, bottom, right))
for b in bad: print('ZONE', *b)
print('checked', len(glob.glob(sys.argv[1] + '/*.png')), 'frames;', len(bad), 'with content in safe zones')
