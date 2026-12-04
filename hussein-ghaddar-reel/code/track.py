"""Identify Hussein (black shorts w/ green+red trim, shirtless) and his opponent (white shorts)
in every analysed frame, then build smoothed per-output-frame camera paths.
Writes track.pkl: {clip: {frame: dict(h=det|None, o=det|None)}} and cams: {shot_id: arrays}"""
import os, sys, pickle, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from timeline import SHOTS, SRC_FPS, FPS, src_time
from PIL import Image

S = '/tmp/claude-0/s/820227438406/scratchpad'


def unpack(d):
    h, w = d['shape']
    return np.unpackbits(d['mask'])[:h * w].reshape(h, w).astype(bool)


def appearance(img, d):
    """Return (hussein_score, opponent_score) for one detection."""
    m = unpack(d)
    x1, y1, x2, y2 = d['box']; H = y2 - y1
    hsv = np.asarray(img.convert('HSV')).astype(np.float32) / 255
    rgb = np.asarray(img).astype(np.float32) / 255
    ys = np.arange(m.shape[0])[:, None]

    def band(a, b):
        sel = m & (ys >= y1 + a * H) & (ys < y1 + b * H)
        return sel

    hip = band(0.42, 0.62); tor = band(0.15, 0.40)
    if hip.sum() < 20 or tor.sum() < 20: return -1, -1
    V = hsv[..., 2]; Sat = hsv[..., 1]
    dark_h = (V[hip] < 0.28).mean()
    white_h = ((V[hip] > 0.62) & (Sat[hip] < 0.25)).mean()
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = (r > g) & (g > b) & (r - b > 0.08) & (V > 0.25)
    skin_t = skin[tor].mean(); dark_t = (V[tor] < 0.22).mean()
    hs = dark_h * 1.2 - white_h * 1.5 + skin_t * 0.8 - dark_t * 1.2 + 0.2 * d['conf']
    os_ = white_h * 1.5 - dark_h * 0.8 + skin_t * 0.8 - dark_t * 1.2 + 0.2 * d['conf']
    return hs, os_


def main():
    det = {c: pickle.load(open(f'{S}/det/{c}.pkl', 'rb')) for c in ['c1', 'c2', 'c3'] if os.path.exists(f'{S}/det/{c}.pkl')}
    out = {}
    for clip, D in det.items():
        res = {}
        frames = sorted(D)
        for f in frames:
            img = Image.open(f'{S}/frames/{clip}/{f:05d}.png').convert('RGB')
            W, H = img.size
            scored = []
            for d in D[f]:
                x1, y1, x2, y2 = d['box']
                if (y2 - y1) < 0.08 * H: continue  # crowd
                hs, os_ = appearance(img, d)
                d = dict(d); d['hs'] = hs; d['os'] = os_
                d['c'] = np.array([(x1 + x2) / 2 / W, (y1 + y2) / 2 / H]); d['hgt'] = (y2 - y1) / H
                d['W'] = W; d['H'] = H
                scored.append(d)
            res[f] = scored
        out[clip] = res
        print(clip, 'scored', len(res), flush=True)

    # Viterbi per shot over its source frames: choose Hussein consistently
    picks = {}
    for s in SHOTS:
        clip = s['clip']
        if clip not in out: continue
        fps = SRC_FPS[clip]
        a, b = sorted([src_time(s, s['t0']), src_time(s, s['t1'])])
        fr = [f for f in sorted(out[clip]) if a * fps - 2 <= f <= b * fps + 2]
        if not fr: continue
        for role, key in [('h', 'hs'), ('o', 'os')]:
            states = [out[clip][f] + [None] for f in fr]
            cost = [np.array([(-d[key] if d is not None else 0.35) for d in st]) for st in states]
            acc = cost[0].copy(); back = []
            for k in range(1, len(fr)):
                prev, cur = states[k - 1], states[k]
                T = np.zeros((len(prev), len(cur)))
                for i, p in enumerate(prev):
                    for j, c in enumerate(cur):
                        if p is None or c is None: T[i, j] = 0.15
                        else:
                            T[i, j] = 2.5 * np.linalg.norm(p['c'] - c['c']) / max(p['hgt'], 0.05) * 0.25 \
                                + 3 * abs(np.log(c['hgt'] / p['hgt']))
                tot = acc[:, None] + T
                back.append(tot.argmin(0)); acc = tot.min(0) + cost[k]
            j = int(acc.argmin()); path = [j]
            for bk in reversed(back): j = int(bk[j]); path.append(j)
            path = path[::-1]
            for k, f in enumerate(fr):
                picks.setdefault(clip, {}).setdefault(f, {})[role] = states[k][path[k]]
        # opponent must not be Hussein
        for f in fr:
            p = picks[clip][f]
            if p.get('o') is not None and p.get('h') is not None and p['o'] is p['h']:
                p['o'] = None
    pickle.dump(picks, open(f'{S}/track.pkl', 'wb'))
    print('picks written')


if __name__ == '__main__':
    main()
