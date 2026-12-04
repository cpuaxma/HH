"""Real-ESRGAN (realesr-general-x4v3, SRVGGNetCompact) upscale of extracted frames.
usage: upscale.py IN_DIR OUT_DIR OUT_SCALE"""
import sys, os, glob, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
torch.set_num_threads(4)

class SRVGG(nn.Module):
    def __init__(s, nf=64, nc=32, up=4):
        super().__init__()
        s.up = up
        b = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)]
        for _ in range(nc):
            b += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)]
        b += [nn.Conv2d(nf, 3 * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(b)
        s.ps = nn.PixelShuffle(up)
    def forward(s, x):
        o = x
        for m in s.body: o = m(o)
        o = s.ps(o)
        return o + F.interpolate(x, scale_factor=s.up, mode='nearest')

ind, outd, osc = sys.argv[1], sys.argv[2], float(sys.argv[3])
os.makedirs(outd, exist_ok=True)
m = SRVGG()
sd = torch.load(os.path.join(os.path.dirname(__file__), '../models/realesr-general-x4v3.pth'), map_location='cpu')
sd = sd.get('params', sd.get('params_ema', sd))
m.load_state_dict(sd); m.eval()
files = sorted(glob.glob(ind + '/*.png'))
for i, f in enumerate(files):
    o = os.path.join(outd, os.path.basename(f)[:-4] + '.jpg')
    if os.path.exists(o): continue
    im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    x = torch.from_numpy(im).permute(2, 0, 1)[None]
    with torch.no_grad():
        y = m(x).clamp(0, 1)
        if osc != 4:
            y = F.interpolate(y, scale_factor=osc / 4, mode='area')
    a = (y[0].permute(1, 2, 0).numpy() * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a).save(o + '.tmp.jpg', quality=95); os.replace(o + '.tmp.jpg', o)
    if i % 20 == 0: print(i, len(files), flush=True)
print('DONE')
