"""Mix the voiceover over the sound effects, ducking the effects while the voice speaks.

usage: python3 tools/mix.py build/sfx.wav build/vo.wav build/mix.wav
Both inputs 48 kHz; sfx stereo, voice mono (placed centre). Output 48 kHz stereo, peak ~-1 dBFS.
"""
import sys
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
DUCK_DB = -8.0      # effects level under speech
VOICE_DB = 0.0      # voice gain after normalising its peak to -3 dBFS


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR, path
        ch = w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    return x.reshape(-1, ch)


def voice_envelope(v):
    """0..1 'speaking' envelope: fast attack (60 ms), slow release (350 ms)"""
    a = np.abs(v)
    n = int(0.02 * SR)
    blk = a[:len(a) // n * n].reshape(-1, n).max(1)
    on = (blk > 0.02).astype(np.float32)
    att, rel = np.exp(-0.02 / 0.06), np.exp(-0.02 / 0.35)
    env, e = np.empty_like(on), 0.0
    for i, s in enumerate(on):
        k = att if s > e else rel
        e = s + (e - s) * k
        env[i] = e
    return np.interp(np.arange(len(v)), np.arange(len(env)) * n + n / 2, env)


def main():
    sfx_p, vo_p, out = sys.argv[1:4]
    sfx = read(sfx_p)
    vo = read(vo_p)[:, 0]
    n = len(sfx)
    vo = np.pad(vo, (0, max(0, n - len(vo))))[:n]
    # gentle voice polish: high-pass rumble, a touch of presence
    vo = sosfilt(butter(2, 80, 'hp', fs=SR, output='sos'), vo)
    pres = sosfilt(butter(2, [2500, 6000], 'bp', fs=SR, output='sos'), vo)
    vo = vo + 0.25 * pres
    vo *= 10 ** (-3 / 20) / (np.abs(vo).max() + 1e-9) * 10 ** (VOICE_DB / 20)
    env = voice_envelope(vo)
    gain = 10 ** (DUCK_DB * env / 20)
    mix = sfx * gain[:, None] + vo[:, None]
    # soft limiter, then peak to -1 dBFS
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix *= 10 ** (-1 / 20) / (np.abs(mix).max() + 1e-9)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
    print('wrote', out)


if __name__ == '__main__':
    main()
