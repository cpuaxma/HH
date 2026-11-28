"""Generate the Arabic voice-over with edge-tts and write the scene timeline.

For each scene this script:
  1. sends the TTS text (numbers spelled out in Arabic words) to edge-tts,
  2. saves public/vo/<scene>.mp3 and the word timings,
  3. lays the scenes out back to back and writes src/timeline.json,
  4. writes ../script.txt (display text with digits, plus timestamps).

Run from the project folder:  python3 scripts/make_vo.py
Needs network access to speech.platform.bing.com.
"""
import array
import asyncio
import json
import os
import subprocess
import sys
import wave

import edge_tts

VOICE = os.environ.get("VO_VOICE", "ar-SA-HamedNeural")
RATE = os.environ.get("VO_RATE", "+38%")
FPS = 30
MAX_SECONDS = 40.0

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO_DIR = os.path.join(ROOT, "public", "vo")

# display: what script.txt shows (digits). tts: what the voice reads (numbers as words).
# lead: silence before the voice starts in the scene (s). tail: hold after it ends (s).
SCENES = [
    {
        "id": "hook",
        "display": "هل تعرف كيف يُحسب ربحك في الذهب؟",
        "tts": "هل تعرف كيف يُحسب ربحك في الذهب؟",
        "lead": 0.45, "tail": 0.3,
    },
    {
        "id": "formula",
        "display": "حجم اللوت، في 100، في حركة السعر. "
                   "اللوت حجم صفقتك، وكل لوت 100 أونصة، "
                   "والحركة هي الفرق بين الدخول والخروج.",
        "tts": "حجم اللوت، في مئة، في حركة السعر. "
               "اللوت حجم صفقتك، وكل لوت مئة أونصة، "
               "والحركة هي الفرق بين الدخول والخروج.",
        "lead": 0.15, "tail": 0.3,
    },
    {
        "id": "example",
        "display": "مثال حقيقي: صفقة بيع، "
                   "دخلنا عند 3,527.91، وخرجنا عند 3,515.86.",
        "tts": "مثال حقيقي: صفقة بيع، "
               "دخلنا عند ثلاثة آلاف وخمسمئة وسبعة وعشرين فاصلة واحد وتسعين، "
               "وخرجنا عند ثلاثة آلاف وخمسمئة وخمسة عشر فاصلة ستة وثمانين.",
        "lead": 0.15, "tail": 0.3,
    },
    {
        "id": "move",
        "display": "في البيع نربح عندما ينخفض السعر، وهنا نزل 12.05 دولار.",
        "tts": "في البيع نربح عندما ينخفض السعر، "
               "وهنا نزل اثني عشر فاصلة صفر خمسة دولار.",
        "lead": 0.15, "tail": 0.3,
    },
    {
        "id": "calc",
        "display": "0.05، في 100، في 12.05، يساوي 60.25 دولار.",
        "tts": "صفر فاصلة صفر خمسة، في مئة، في اثني عشر فاصلة صفر خمسة، "
               "يساوي ستين فاصلة خمسة وعشرين دولار.",
        "lead": 0.15, "tail": 0.45,
    },
    {
        "id": "takeaway",
        "display": "افهم حساباتك قبل أن تدخل السوق.",
        "tts": "افهم حساباتك قبل أن تدخل السوق.",
        "lead": 0.15, "tail": 0.3,
    },
    {
        "id": "end",
        "display": "تابعنا للمزيد، والرابط في البايو.",
        "tts": "تابعنا للمزيد، والرابط في البايو.",
        "lead": 0.25, "tail": 0.9,
    },
]


SR = 24000  # edge-tts sample rate
SENT_GAP = 0.32  # longest pause kept after a sentence (s)
COMMA_GAP = 0.17  # longest pause kept at a comma (s)


async def synth(scene):
    """TTS one scene, tighten its pauses, save public/vo/<id>.wav. Returns (path, words)."""
    mp3 = os.path.join(VO_DIR, f"{scene['id']}.raw.mp3")
    comm = edge_tts.Communicate(
        scene["tts"], VOICE, rate=RATE, boundary="WordBoundary",
        proxy=os.environ.get("HTTPS_PROXY") or None,
    )
    words = []
    with open(mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7, "w": chunk["text"]})
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", mp3, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"])
    os.remove(mp3)
    samples = array.array("h", pcm)

    # Cut list: (start_s, end_s) spans of silence to drop.
    cuts = [(0.0, max(0.0, words[0]["t"] - 0.06))]  # leading silence
    for a, b in zip(words, words[1:]):
        g0, g1 = a["t"] + a["d"], b["t"]
        gap = g1 - g0
        keep = SENT_GAP if gap > 0.55 else COMMA_GAP
        if gap > keep:
            mid = (g0 + g1) / 2
            cuts.append((mid - (gap - keep) / 2, mid + (gap - keep) / 2))
    end = words[-1]["t"] + words[-1]["d"] + 0.25
    cuts.append((end, len(samples) / SR))  # trailing silence

    def remap(t):
        return t - sum(min(max(t - c0, 0), c1 - c0) for c0, c1 in cuts)

    out = array.array("h")
    pos = 0
    for c0, c1 in cuts:
        i0, i1 = int(c0 * SR), int(c1 * SR)
        out.extend(samples[pos:i0])
        pos = max(pos, i1)
    out.extend(samples[pos:])
    path = os.path.join(VO_DIR, f"{scene['id']}.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(out.tobytes())
    words = [{"t": round(remap(x["t"]), 3), "d": round(x["d"], 3), "w": x["w"]} for x in words]
    return path, words


def duration(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def stamp(s):
    return f"{int(s // 60):02d}:{s % 60:05.2f}"


async def main():
    os.makedirs(VO_DIR, exist_ok=True)
    t = 0.0
    timeline = []
    for sc in SCENES:
        path, words = await synth(sc)
        dur = duration(path)
        # The voice really ends where its last word ends (edge-tts pads the file).
        spoken = words[-1]["t"] + words[-1]["d"] if words else dur
        length = sc["lead"] + spoken + sc["tail"]
        start_f = round(t * FPS)
        len_f = round(length * FPS)
        timeline.append({
            "id": sc["id"],
            "from": start_f,
            "duration": len_f,
            "voFrom": round(sc["lead"] * FPS),
            "words": [{"f": round((sc["lead"] + w["t"]) * FPS), "w": w["w"]} for w in words],
            "display": sc["display"],
            "voStart": round(t + sc["lead"], 2),
            "voEnd": round(t + sc["lead"] + spoken, 2),
        })
        print(f"{sc['id']:9s} file {dur:5.2f}s  spoken {spoken:5.2f}s  scene {length:5.2f}s  starts {t:5.2f}s")
        t = (start_f + len_f) / FPS

    total_f = timeline[-1]["from"] + timeline[-1]["duration"]
    print(f"TOTAL {total_f / FPS:.2f}s ({total_f} frames)")
    if total_f / FPS > MAX_SECONDS:
        sys.exit(f"Too long: {total_f / FPS:.2f}s > {MAX_SECONDS}s. Raise VO_RATE (e.g. VO_RATE=+6%).")

    with open(os.path.join(ROOT, "src", "timeline.json"), "w", encoding="utf-8") as f:
        json.dump({"fps": FPS, "total": total_f, "voice": VOICE, "rate": RATE, "scenes": timeline},
                  f, ensure_ascii=False, indent=1)

    names = {
        "hook": "المشهد 1: الافتتاحية", "formula": "المشهد 2: المعادلة",
        "example": "المشهد 3: مثال حقيقي", "move": "المشهد 4: لماذا ربحت صفقة البيع",
        "calc": "المشهد 5: الحساب", "takeaway": "المشهد 6: الخلاصة", "end": "المشهد 7: الخاتمة",
    }
    lines = [
        "Miran Gold | نص التعليق الصوتي",
        f"Voice: {VOICE} (edge-tts), rate {RATE}. Total length: {total_f / FPS:.2f}s",
        "",
    ]
    for sc in timeline:
        s0, s1 = sc["from"] / FPS, (sc["from"] + sc["duration"]) / FPS
        lines.append(f"[{stamp(s0)} - {stamp(s1)}] {names[sc['id']]}")
        lines.append(f"  (voice {stamp(sc['voStart'])} - {stamp(sc['voEnd'])})")
        lines.append(f"  {sc['display']}")
        lines.append("")
    lines.append("تنويه على الشاشة (المشهدان 6 و7): محتوى تعليمي وليس نصيحة استثمارية. "
                 "الصفقات السابقة لا تضمن نتائج مستقبلية.")
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


asyncio.run(main())
