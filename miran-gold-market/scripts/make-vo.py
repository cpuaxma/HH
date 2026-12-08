"""Generate the Arabic voice-over with edge-tts (ar-SA-HamedNeural).

Each line in scripts/lines.json is synthesised at RATE, decoded, trimmed of leading and
trailing silence and saved as audio/vo-<id>.wav (48 kHz mono). audio/vo-raw.json holds each
line's trimmed duration and word boundaries (relative to the trimmed start).
scripts/build-timeline.py then lays the lines out on the 40-second timeline.
Run: python3 scripts/make-vo.py            (RATE=12 by default, in percent)
"""
import asyncio, json, os, subprocess
import numpy as np
import certifi
# the session proxy re-signs TLS; trust its bundle if present
if os.path.exists("/root/.ccr/ca-bundle.crt"):
    certifi.where = lambda: "/root/.ccr/ca-bundle.crt"
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = "ar-SA-HamedNeural"
RATE = int(os.environ.get("RATE", "12"))
PITCH = "-2Hz"
SR = 48000

async def synth(text, rate, path):
    c = edge_tts.Communicate(text, VOICE, rate=f"{rate:+d}%", pitch=PITCH, boundary="WordBoundary")
    words = []
    with open(path, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    return words

def decode(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                                   "-f", "f32le", "-"])
    return np.frombuffer(raw, dtype=np.float32)

def trim(x, thresh_db=-45, pad=0.04):
    win = int(0.01 * SR)
    n = len(x) // win
    rms = np.sqrt((x[: n * win].reshape(n, win) ** 2).mean(axis=1) + 1e-12)
    loud = np.where(20 * np.log10(rms) > thresh_db)[0]
    a = max(0, loud[0] * win - int(pad * SR))
    b = min(len(x), (loud[-1] + 1) * win + int(pad * SR))
    return x[a:b], a / SR

def write_wav(path, x):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1",
                          "-i", "-", "-c:a", "pcm_s16le", path], stdin=subprocess.PIPE)
    p.communicate(x.astype(np.float32).tobytes())

async def main():
    lines = json.load(open(os.path.join(ROOT, "scripts", "lines.json"), encoding="utf-8"))
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    out = []
    for ln in lines:
        rate = RATE + ln.get("rate_extra", 0)
        mp3 = os.path.join(ROOT, "audio", f"vo-{ln['id']}.mp3")
        words = await synth(ln["tts"], rate, mp3)
        x, lead = trim(decode(mp3))
        write_wav(os.path.join(ROOT, "audio", f"vo-{ln['id']}.wav"), x)
        os.remove(mp3)
        for w in words:
            w["t"] = round(w["t"] - lead, 3)
        d = len(x) / SR
        print(f"{ln['id']:8s} rate {rate:+d}%  {d:.2f}s")
        out.append({"id": ln["id"], "rate": rate, "duration": round(d, 3), "words": words})
    json.dump(out, open(os.path.join(ROOT, "audio", "vo-raw.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print("total speech", round(sum(o["duration"] for o in out), 2), "s")

asyncio.run(main())
