#!/usr/bin/env python3
"""Generates the Arabic voice-over with edge-tts (ar-SA-HamedNeural).

For each line it writes public/vo/<key>.wav (48 kHz mono, leading/trailing silence trimmed,
long "..." pauses tightened to PAUSE_MAX so the reel stays under 40 s) and
src/vo.json with each clip's duration and per-word start/end times (used for subtitles
and sound cues). Needs network access to speech.platform.bing.com, numpy and ffmpeg.

Usage: python3 scripts/make-vo.py
Behind a TLS-intercepting proxy, set VO_CA_BUNDLE to its CA file.
"""
import asyncio, json, os, subprocess
import numpy as np
import certifi
if os.environ.get('VO_CA_BUNDLE'):
    certifi.where = lambda: os.environ['VO_CA_BUNDLE']  # edge_tts builds its SSL context from certifi at import
import edge_tts

VOICE = 'ar-SA-HamedNeural'
RATE = '+16%'          # energetic, news-anchor pace
SR = 48000
PAUSE_MAX = 0.42       # internal pauses longer than this are shortened to it
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'vo')

# Wording is fixed by the brief: do not edit.
LINES = {
    'l1': 'السنة الجديدة على الأبواب... وبعض التجار ما زالوا ينتظرون الشمعة الخضراء!',
    'n5': '5', 'n4': '4', 'n3': '3', 'n2': '2', 'n1': '1',
    'l3': 'عام جديد سعيد لكل أفراد مجتمع Miran Gold!',
    'l4': 'عام مضى بكل ما حمله من فرص ودروس، وها نحن نبدأ عامًا جديدًا أقوى وأكبر.',
    'l5': 'نتمنى أن يكون 2027 عامًا مليئًا بالأرباح والفرص والقرارات الذكية، ونحقق أهدافنا معًا خطوة بخطوة.',
    'l6': 'وحتى وأنت تحتفل... إدارة المخاطر لا تأخذ إجازة!',
    'l7': 'كل عام وأنتم بخير... انضموا إلى عائلة Miran Gold.',
}


async def fetch(key, text):
    rate = '+0%' if key.startswith('n') else RATE
    c = edge_tts.Communicate(text, VOICE, rate=rate, boundary='WordBoundary')
    audio, words = bytearray(), []
    async for chunk in c.stream():
        if chunk['type'] == 'audio':
            audio += chunk['data']
        elif chunk['type'] == 'WordBoundary':
            s = chunk['offset'] / 1e7
            words.append({'text': chunk['text'], 'start': s, 'end': s + chunk['duration'] / 1e7})
    mp3 = os.path.join(OUT, key + '.mp3')
    with open(mp3, 'wb') as f:
        f.write(audio)
    return mp3, words


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def tighten(x, words):
    """Trim edges, shorten long internal pauses; remap word times."""
    win = int(0.01 * SR)
    n = len(x) // win
    rms = np.sqrt((x[:n * win].reshape(n, win) ** 2).mean(axis=1) + 1e-12)
    loud = 20 * np.log10(rms) > -42
    idx = np.where(loud)[0]
    first, last = idx[0], idx[-1]
    # silent runs inside [first, last]
    segs, keep_from, t = [], first * win, first
    cuts = []  # (start_sample, removed_samples)
    i = first
    while i <= last:
        if not loud[i]:
            j = i
            while j <= last and not loud[j]:
                j += 1
            dur = (j - i) * win / SR
            if dur > PAUSE_MAX:
                keep = int(PAUSE_MAX * SR)
                a = i * win + keep // 2
                b = j * win - keep // 2
                cuts.append((a, b))
            i = j
        else:
            i += 1
    start = max(0, first * win - int(0.03 * SR))
    end = min(len(x), (last + 1) * win + int(0.08 * SR))
    pieces, pos = [], start
    for a, b in cuts:
        pieces.append(x[pos:a]); pos = b
    pieces.append(x[pos:end])
    # short crossfades at the joins
    y = pieces[0]
    fade = int(0.01 * SR)
    for p in pieces[1:]:
        r = np.linspace(0, 1, fade, dtype=np.float32)
        y = np.concatenate([y[:-fade], y[-fade:] * (1 - r) + p[:fade] * r, p[fade:]])
    y[:int(0.005 * SR)] *= np.linspace(0, 1, int(0.005 * SR))
    y[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))

    def remap(t):
        s = t * SR
        shift = start
        for a, b in cuts:
            if s >= b:
                shift += b - a
            elif s > a:
                s = a
        return max(0.0, (s - shift) / SR)

    for w in words:
        w['start'], w['end'] = round(remap(w['start']), 3), round(remap(w['end']), 3)
    return y, words


def write_wav(path, y):
    import wave
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


async def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for key, text in LINES.items():
        mp3, words = await fetch(key, text)
        y, words = tighten(decode(mp3), words)
        write_wav(os.path.join(OUT, key + '.wav'), y)
        os.remove(mp3)
        meta[key] = {'text': text, 'duration': round(len(y) / SR, 3), 'words': words}
        print(f'{key}: {len(y) / SR:.2f}s  ' + ' '.join(f"{w['text']}@{w['start']:.2f}" for w in words))
    with open(os.path.join(ROOT, 'src', 'vo.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

asyncio.run(main())
