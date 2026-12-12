"""Mixes public/sfx/*.wav onto the cue list in src/timeline.json -> out/sfx-track.wav (48 kHz stereo, exactly the video length).
Kept quiet: peaks at -10 dBFS, so the effects sit under the visuals.
If a file named public/sfx/elevenlabs/<name>.wav exists it is used instead of the synthesized one."""
import json
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
tl = json.loads((ROOT / 'src' / 'timeline.json').read_text())
N = int(round(tl['duration'] * SR))
mix = np.zeros((N, 2))

def load(name):
    for p in (ROOT / 'public' / 'sfx' / 'elevenlabs' / f'{name}.wav', ROOT / 'public' / 'sfx' / f'{name}.wav'):
        if p.exists():
            sr, x = wavfile.read(p)
            x = x.astype(np.float64) / (32768 if x.dtype == np.int16 else 1)
            if x.ndim > 1: x = x.mean(axis=1)
            if sr != SR: x = resample_poly(x, SR, sr)
            return x
    raise FileNotFoundError(name)

def put(x, at, gain, pan):
    i = int(at * SR); n = min(len(x), N - i)
    if n <= 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    mix[i:i + n, 0] += x[:n] * gain * l * 1.414
    mix[i:i + n, 1] += x[:n] * gain * r * 1.414

for c in tl['sfx']:
    name, g, p = c['s'], c['g'], c.get('p', 0)
    if 'd' in c:
        x = load(name)
        n = int(c['d'] * SR)
        x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
        put(x, c['t'], g, p)
    elif 'repeat' in c:
        k, t = 0, c['t']
        while t <= c['until'] + 1e-6:
            put(load('tick' if k % 2 == 0 else 'tock'), t, g * (0.8 if k % 2 else 1), p)
            k += 1; t = c['t'] + k * c['repeat']
    else:
        put(load(name), c['t'], g, p)

# end fade so the track never clicks at the cut
fade = int(0.25 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
peak = np.abs(mix).max()
mix *= 10 ** (-10 / 20) / peak
out = ROOT / 'out' / 'sfx-track.wav'
out.parent.mkdir(exist_ok=True)
wavfile.write(out, SR, (mix * 32767).astype(np.int16))
print(out, f'{N / SR:.3f}s, {len(tl["sfx"])} cues')
