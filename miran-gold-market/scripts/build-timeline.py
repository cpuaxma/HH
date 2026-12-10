"""Lay the voice-over out on the 40-second timeline.

Reads audio/vo-raw.json (from make-vo.py) and writes:
  src/timeline.js      VO starts and subtitle cues (word-timed) for the page
  out/subtitles.srt    the burned-in subtitles as a separate SRT file
  audio/mix.wav        voice-over + very subtle synthesised sound effects (no music)
Run: python3 scripts/build-timeline.py
"""
import json, os, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DURATION = 40.0

# where each line sits: ("start", t) puts the line's start at t; (i, t) lands its i-th word at t,
# so the key word hits its visual beat (the city appearing, the countdown, the calendar)
ANCHOR = {
    "hook": ("start", 0.25),
    "tokyo": (3, 5.1),        # طوكيو as Tokyo comes into view
    "london": (3, 11.95),     # لندن as London's buildings pop up
    "ny1": (2, 18.95),        # نيويورك as New York rises
    "ny2": (4, 23.95),        # أربع as the 4-hour countdown starts
    "recap1": (2, 30.45),     # أربعًا (24) as the ring completes its first turn
    "recap2": ("start", 33.1),
    "cta": ("start", 35.3),
}

# subtitle chunks: (first TTS word index, text). "\n" = line break (max 2 short lines)
CHUNKS = {
    "hook":   [(0, "وأنت نائم..."), (2, "من يحرّك الذهب؟")],
    "tokyo":  [(0, "تبدأ الرحلة من طوكيو...\nويبدأ التداول.")],
    "london": [(0, "بعد ساعات، تستيقظ لندن،"), (4, "أكبر مركز تداول في العالم.")],
    "ny1":    [(0, "ثم تفتح نيويورك،\nويلتقي السوقان.")],
    "ny2":    [(0, "هنا ذروة التداول:"), (3, "نحو 4 ساعات من أعلى سيولة.")],
    "recap1": [(0, "يُتداول الذهب 24 ساعة يوميًا،")],
    "recap2": [(0, "5 أيام أسبوعيًا.")],
    "cta":    [(0, "تابع Miran Gold..."), (3, "لتعرف متى تتداول.")],
}
# which subtitle word lights up for each spoken word (recap1 says "24" as two words)
WORD_MAP = {"recap1": [0, 1, 2, 2, 3, 4]}

# sound effects: (time, kind, gain)
SFX = [
    (3.05, "whoosh", 0.16), (4.95, "ding", 0.10), (6.6, "chime", 0.05),
    (10.05, "whoosh", 0.14), (12.75, "ding", 0.09),
    (18.05, "whoosh", 0.14), (20.55, "ding", 0.08), (22.15, "chime", 0.07),
    (29.0, "whoosh", 0.15), (32.45, "flip", 0.05), (32.9, "flip", 0.05), (33.35, "flip", 0.05),
    (33.8, "flip", 0.05), (34.25, "flip", 0.05),
    (35.2, "whoosh", 0.14), (36.25, "ding", 0.12),
]


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def synth(kind, rng):
    if kind in ("ding", "chime"):
        f0 = 1318.5 if kind == "ding" else 1760.0
        n = int(SR * (1.6 if kind == "ding" else 2.2))
        t = np.arange(n) / SR
        y = np.zeros(n)
        for ratio, amp, dec in ((1, 1.0, 2.2), (2.0, 0.35, 3.5), (2.76, 0.25, 4.5), (5.4, 0.08, 7.0)):
            y += amp * np.sin(2 * np.pi * f0 * ratio * t) * np.exp(-dec * t)
        if kind == "chime":  # a second soft note a fifth below
            t2 = np.clip(t - 0.09, 0, None)
            y += 0.7 * np.sin(2 * np.pi * f0 * 0.667 * t2) * np.exp(-2.5 * t2) * (t > 0.09)
        y *= np.minimum(1, t / 0.004)
        return y / np.abs(y).max()
    if kind == "whoosh":
        n = int(SR * 0.75)
        x = rng.standard_normal(n)
        t = np.arange(n) / n
        env = np.sin(np.pi * t) ** 2 * (1 - 0.3 * t)
        fc = 300 + 2600 * np.sin(np.pi * t) ** 1.5      # sweeping band
        y = np.zeros(n); lp = hp = 0.0
        for i in range(n):
            a = 1 - np.exp(-2 * np.pi * fc[i] / SR)
            lp += a * (x[i] - lp)
            hp += 0.02 * (lp - hp)
            y[i] = lp - hp
        y *= env
        return y / np.abs(y).max()
    if kind == "flip":
        n = int(SR * 0.09)
        x = rng.standard_normal(n)
        t = np.arange(n) / n
        y = np.convolve(x, np.ones(6) / 6, mode="same") * np.exp(-6 * t) * np.minimum(1, t * 40)
        return y / np.abs(y).max()
    raise ValueError(kind)


def main():
    raw = {l["id"]: l for l in json.load(open(os.path.join(ROOT, "audio", "vo-raw.json"), encoding="utf-8"))}
    lines, cues = [], []
    for lid, (wi_a, ta) in ANCHOR.items():
        r = raw[lid]
        start = ta if wi_a == "start" else round(ta - max(0.0, r["words"][wi_a]["t"]), 3)
        end = start + r["duration"]
        wmap = WORD_MAP.get(lid, list(range(len(r["words"]))))
        words_abs = [round(start + max(0.0, w["t"]), 3) for w in r["words"]]
        chunks = CHUNKS[lid]
        for k, (wi, text) in enumerate(chunks):
            c0 = start if k == 0 else words_abs[wi] - 0.06
            c1 = (words_abs[chunks[k + 1][0]] - 0.06) if k + 1 < len(chunks) else end + 0.25
            # times at which each subtitle word starts being spoken
            sub_words = len(text.split())
            first_sub = wmap[wi]
            wt = [None] * sub_words
            for ti, ta in enumerate(words_abs):
                si = wmap[ti] - first_sub
                if 0 <= si < sub_words and wt[si] is None:
                    wt[si] = ta
            for i in range(sub_words):  # Latin brand words share their TTS word's time
                if wt[i] is None:
                    wt[i] = wt[i - 1] if i else c0
            cues.append({"line": lid, "t0": round(c0, 3), "t1": round(c1, 3), "text": text, "words": wt})
        lines.append({"id": lid, "start": start, "end": round(end, 3)})
        assert end < DURATION - 0.3, (lid, end)
        if len(lines) > 1:
            assert lines[-2]["end"] + 0.15 <= start, ("lines overlap", lines[-2]["id"], lid)
    for a, b in zip(cues, cues[1:]):  # no overlaps
        a["t1"] = round(min(a["t1"], b["t0"]), 3)

    with open(os.path.join(ROOT, "src", "timeline.js"), "w", encoding="utf-8") as f:
        f.write("// generated by scripts/build-timeline.py\n")
        f.write("export const VO = " + json.dumps(lines, ensure_ascii=False) + ";\n")
        f.write("export const CUES = " + json.dumps(cues, ensure_ascii=False, indent=1) + ";\n")

    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    with open(os.path.join(ROOT, "out", "subtitles.srt"), "w", encoding="utf-8") as f:
        for i, c in enumerate(cues, 1):
            f.write(f"{i}\n{srt_time(c['t0'])} --> {srt_time(c['t1'])}\n{c['text']}\n\n")

    # ---- audio mix ----
    mix = np.zeros(int(SR * DURATION))
    for l in lines:
        pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i",
                                       os.path.join(ROOT, "audio", f"vo-{l['id']}.wav"),
                                       "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"])
        v = np.frombuffer(pcm, dtype=np.float32).astype(np.float64)
        v = v / np.abs(v).max() * 0.89
        a = int(l["start"] * SR)
        mix[a:a + len(v)] += v
    rng = np.random.default_rng(7)
    for t, kind, g in SFX:
        s = synth(kind, rng) * g
        a = int(t * SR)
        b = min(len(mix), a + len(s))
        mix[a:b] += s[: b - a]
    fade = int(0.4 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix, -0.98, 0.98)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-",
                          "-ac", "2", "-c:a", "pcm_s16le", os.path.join(ROOT, "audio", "mix.wav")],
                         stdin=subprocess.PIPE)
    p.communicate(mix.tobytes())
    for c in cues:
        print(f"{c['t0']:6.2f}-{c['t1']:6.2f}  {c['text'].replace(chr(10), ' / ')}")


if __name__ == "__main__":
    main()
