#!/usr/bin/env python3
"""Voices the Arabic script with Microsoft Edge neural TTS (edge-tts) and writes:

  public/vo/s1.wav ... s8.wav      one clip per scene, silence trimmed, 48 kHz mono
  src/vo.json                      clip lengths and per-word timings (seconds)

The clips are placed on the timeline by src/sound.tsx at the start times in
src/timeline.ts, so the video and voice stay in sync if a scene is retimed.

Usage: python3 scripts/make-voiceover.py [voice=ar-SA-HamedNeural] [rate=+8%]
Needs: pip install edge-tts numpy soundfile, and ffmpeg on PATH.
"""
import asyncio
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf
import ssl

import edge_tts
import edge_tts.communicate

# Behind a TLS-terminating proxy, trust its CA bundle (falls back to the default store).
_CA = os.environ.get('SSL_CERT_FILE')
if _CA and os.path.exists(_CA):
    edge_tts.communicate.SSL_CTX = ssl.create_default_context(cafile=_CA)
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'ar-SA-HamedNeural'
RATE = sys.argv[2] if len(sys.argv) > 2 else '+10%'
MAX_RATE = 32
MAX_GAP = 0.28   # longer silences (sentence breaks) are shortened to this

# Each line with the longest it may run (seconds, after pause tightening). The rate is
# raised from RATE only as far as needed to fit, and never past MAX_RATE.
LINES = [
    ('s1', 'الذهب عمره 5000 سنة... وبيتكوين عمره 17 سنة فقط. فهل يستطيع الصغير أن يصبح ذهبًا جديدًا؟', 6.0),
    ('s2', 'منذ آلاف السنين، اختارت الشعوب الذهب لأنه نادر، لا يصدأ، ولا يمكن لأحد أن يطبعه.', 6.4),
    ('s3', 'ثم في سنة 2009، ظهرت فكرة جديدة من شخص مجهول باسم ساتوشي ناكاموتو: عملة رقمية بلا بنك ولا حكومة.', 7.7),
    ('s4', 'وهنا السرّ: مثل الذهب، بيتكوين نادر. لن يوجد منه أكثر من 21,000,000 عملة، وهذا الرقم مكتوب في الكود ولا يتغيّر.', 8.7),
    ('s5', 'لكن الفرق كبير. الذهب تلمسه وتحفظه في خزنة، أما بيتكوين فيعيش في محفظة رقمية، ويمكن إرساله إلى أي مكان في العالم خلال دقائق.', 9.6),
    ('s6', 'والتاريخ أيضًا مختلف. الذهب أثبت نفسه عبر العصور، وبيتكوين ما زال شابًا، وتتحرك أسعاره بقوة صعودًا وهبوطًا.', 8.2),
    ('s7', 'فهل هو ذهب رقمي حقًا؟ الجواب يختلف من شخص لآخر، والأهم أن تفهم قبل أن تقرر.', 5.2),
    ('s8', 'انضم إلى مجتمعنا على تيليجرام... والرابط في البايو.', 3.8),
]

SR = 48000


def rate_str(v):
    return f'{int(round(v)):+d}%'


async def synth(key, text, rate):
    comm = edge_tts.Communicate(text, VOICE, rate=rate_str(rate), boundary='WordBoundary', proxy=PROXY)
    mp3 = os.path.join(ROOT, 'out', f'{key}.mp3')
    words = []
    with open(mp3, 'wb') as f:
        async for chunk in comm.stream():
            if chunk['type'] == 'audio':
                f.write(chunk['data'])
            elif chunk['type'] == 'WordBoundary':
                words.append({'w': chunk['text'], 't': chunk['offset'] / 1e7, 'd': chunk['duration'] / 1e7})
    return mp3, words


def decode(mp3):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def tighten(x, words):
    """Trims the ends and shortens long silences to MAX_GAP, moving word times to match."""
    win = int(0.01 * SR)
    rms = np.sqrt(np.convolve(x * x, np.ones(win) / win, mode='same'))
    quiet = rms < 0.006
    loud = np.flatnonzero(~quiet)
    head = max(0, loud[0] - int(0.02 * SR))
    tail = min(len(x), loud[-1] + int(0.08 * SR))
    cuts = []  # (start, end) sample ranges to remove
    i = head
    while i < tail:
        if quiet[i]:
            j = i
            while j < tail and quiet[j]:
                j += 1
            if (j - i) / SR > MAX_GAP:
                keep = int(MAX_GAP * SR / 2)
                cuts.append((i + keep, j - keep))
            i = j
        else:
            i += 1
    xf = int(0.008 * SR)
    out, pos = [], head
    for a, b in cuts:
        seg = x[pos:a].copy()
        seg[-xf:] *= np.linspace(1, 0, xf)
        out.append(seg)
        pos = b
        x[pos:pos + xf] *= np.linspace(0, 1, xf)
    out.append(x[pos:tail])
    y = np.concatenate(out)
    fade = int(0.01 * SR)
    y[:fade] *= np.linspace(0, 1, fade)
    y[-fade:] *= np.linspace(1, 0, fade)

    def remap(t):
        s = int(t * SR)
        removed = sum(min(b, max(a, s)) - a for a, b in cuts)
        return (s - head - removed) / SR

    for w in words:
        end = remap(w['t'] + w['d'])
        w['t'] = round(remap(w['t']), 3)
        w['d'] = round(max(0.05, end - w['t']), 3)
    return y, words


async def main():
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'public', 'vo'), exist_ok=True)
    meta = {'voice': VOICE, 'rate': RATE, 'clips': {}}
    base = int(RATE.strip('%'))
    for key, text, target in LINES:
        rate = base
        for _ in range(5):  # speed up only as much as the slot needs
            mp3, words = await synth(key, text, rate)
            y, words = tighten(decode(mp3), words)
            length = len(y) / SR
            if length <= target or rate >= MAX_RATE:
                break
            rate = min(MAX_RATE, (100 + rate) * length / target * 1.01 - 100)
        sf.write(os.path.join(ROOT, 'public', 'vo', f'{key}.wav'), y, SR, subtype='PCM_16')
        meta['clips'][key] = {'text': text, 'rate': rate_str(rate), 'length': round(length, 3), 'words': words}
        print(f'{key}: {length:5.2f}s / {target}s  rate {rate_str(rate)}  {len(words)} words')
    with open(os.path.join(ROOT, 'src', 'vo.json'), 'w') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)


asyncio.run(main())
