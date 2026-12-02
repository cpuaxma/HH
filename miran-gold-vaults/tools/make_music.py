#!/usr/bin/env python3
"""Placeholder background music (synthesised, royalty-free): writes assets/music.mp3.

Warm pad + plucked arpeggio + soft pulse, 100 BPM, 40 s. Replace assets/music.mp3
with your licensed track any time; the reel ducks it under the voice automatically.
"""
import os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, DUR, BPM = 44100, 40.0, 100
beat = 60 / BPM
t = np.arange(int(SR * DUR)) / SR
out = np.zeros((len(t), 2))
rng = np.random.default_rng(5)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
# Dm - Bb - F - C (two beats per bar, one chord per bar of 4 beats)
CHORDS = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]]
bar = 4 * beat

def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR); n = min(len(sig), len(t) - i)
    if n <= 0: return
    out[i:i + n, 0] += sig[:n] * gain * (1 - pan) / 2 * 2 ** 0.5
    out[i:i + n, 1] += sig[:n] * gain * (1 + pan) / 2 * 2 ** 0.5

k = 0
while k * bar < DUR:
    ch = CHORDS[k % 4]; st = k * bar
    n = int(SR * (bar + 0.6)); tt = np.arange(n) / SR
    env = np.minimum(1, tt / 0.6) * np.minimum(1, np.maximum(0, (bar + 0.6 - tt) / 0.6))
    pad = sum(sum(np.sin(2 * np.pi * hz(m) * (1 + d) * tt + rng.random() * 6) * (0.5 ** h) / (h + 1)
                  for h in range(3)) for m in ch for d in (-0.002, 0.002))
    add(pad * env * 0.05, st, pan=0)
    for s in range(8):  # eighth-note arpeggio
        m = ch[[0, 2, 1, 3, 2, 3, 1, 2][s]] + 12
        nn = int(SR * 0.9); tt2 = np.arange(nn) / SR
        pl = (np.sin(2 * np.pi * hz(m) * tt2) + 0.3 * np.sin(4 * np.pi * hz(m) * tt2)) * np.exp(-tt2 * 6) * np.minimum(1, tt2 / 0.004)
        add(pl * 0.07, st + s * beat / 2, pan=0.3 if s % 2 else -0.3)
    for b in range(4):  # soft pulse + shaker
        nn = int(SR * 0.35); tt3 = np.arange(nn) / SR
        kick = np.sin(2 * np.pi * (48 + 90 * np.exp(-tt3 * 30)) * tt3) * np.exp(-tt3 * 9)
        add(kick * 0.22, st + b * beat)
        sh = rng.normal(0, 1, int(SR * 0.08)) * np.exp(-np.arange(int(SR * 0.08)) / SR * 50)
        sh = np.diff(sh, prepend=0)
        add(sh * 0.025, st + b * beat + beat / 2, pan=0.4)
    k += 1

fade_in = np.minimum(1, t / 1.0); fade_out = np.minimum(1, np.maximum(0, (DUR - t) / 2.0))
out *= (fade_in * fade_out)[:, None]
out /= np.abs(out).max() * 1.12
wav = os.path.join(ROOT, "assets", "music.wav")
with wave.open(wav, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "192k", os.path.join(ROOT, "assets", "music.mp3")], check=True)
os.remove(wav)
print("wrote assets/music.mp3")
