"""Voice the Arabic script with a Microsoft neural voice (edge-tts) and lay each scene at its slot.

usage: python3 tools/voiceover.py voiceover-script-ar.md build/vo.wav [voice]
The script's blocks (separated by blank lines) map, in order, to the SLOTS below.
Each block is spoken at the normal rate, then faster only if it would overrun its slot (max +28%).
"""
import asyncio
import os
import re
import subprocess
import sys
import tempfile
import wave

import edge_tts
import edge_tts.communicate
import numpy as np

# behind a TLS-inspecting proxy, trust the CA bundle named by SSL_CERT_FILE
if os.environ.get('SSL_CERT_FILE'):
    import ssl
    edge_tts.communicate.SSL_CTX = ssl.create_default_context(cafile=os.environ['SSL_CERT_FILE'])

SR = 48000
# (start, must-end-by) in seconds, one per scene, synced to the on-screen text
SLOTS = [(0.55, 5.1), (5.4, 13.45), (14.35, 22.65), (22.8, 32.0), (32.15, 36.0), (36.15, 39.9)]


def blocks(path):
    txt = open(path, encoding='utf-8').read()
    body = txt[txt.index('مَا'):]  # skip the English header
    return [' '.join(b.split('\n')).strip() for b in re.split(r'\n\s*\n', body.strip()) if b.strip()]


async def speak(text, voice, rate, out_mp3):
    await edge_tts.Communicate(text, voice, rate=f'{rate:+d}%').save(out_mp3)


def load(mp3):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
    loud = np.flatnonzero(np.abs(x) > 0.01)
    pad = int(0.03 * SR)
    x = x[max(0, loud[0] - pad):loud[-1] + pad] if len(loud) else x
    return squeeze_pauses(x)


def squeeze_pauses(x, max_gap=0.2, win=0.01, floor=0.012):
    """shorten pauses between phrases to at most max_gap seconds (keeps the speech itself untouched)"""
    n = int(win * SR)
    frames = len(x) // n
    rms = np.sqrt((x[:frames * n].reshape(frames, n) ** 2).mean(1))
    quiet = rms < floor
    keep, i = [], 0
    while i < frames:
        j = i
        while j < frames and quiet[j] == quiet[i]:
            j += 1
        seg = x[i * n:j * n]
        if quiet[i] and (j - i) * win > max_gap:
            h = int(max_gap * SR / 2)
            fade = np.linspace(1, 0, min(h, 240))
            a, b = seg[:h].copy(), seg[-h:].copy()
            a[-len(fade):] *= fade; b[:len(fade)] *= fade[::-1]
            seg = np.concatenate([a, b])
        keep.append(seg)
        i = j
    keep.append(x[frames * n:])
    return np.concatenate(keep)


def main():
    script, out = sys.argv[1:3]
    voice = sys.argv[3] if len(sys.argv) > 3 else 'ar-SA-HamedNeural'
    parts = blocks(script)
    assert len(parts) == len(SLOTS), f'{len(parts)} blocks for {len(SLOTS)} slots'
    track = np.zeros(int(40.0 * SR), np.float32)
    tmp = tempfile.mkdtemp()
    for i, (text, (a, b)) in enumerate(zip(parts, SLOTS)):
        room, rate = b - a, 0
        for _ in range(5):
            mp3 = os.path.join(tmp, f'{i}_{rate}.mp3')
            asyncio.run(speak(text, voice, rate, mp3))
            x = load(mp3)
            L = len(x) / SR
            if L <= room or rate >= 28:
                break
            rate = min(28, int(np.ceil((L / room - 1) * 100 + rate + 2)))
        at = int(a * SR)
        track[at:at + len(x)] += x[:len(track) - at]
        flag = '' if L <= room + 0.05 else '  <-- runs long'
        print(f'{a:6.2f}s  {L:4.2f}s of {room:4.2f}s  rate {rate:+d}%{flag}')
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(track, -1, 1) * 32767).astype('<i2').tobytes())
    print('wrote', out)


if __name__ == '__main__':
    main()
