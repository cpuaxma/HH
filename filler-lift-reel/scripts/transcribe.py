"""Word-level transcript of the voice (faster-whisper large-v3, CPU int8).

    python3 scripts/transcribe.py work/audio16k.wav work/transcript.json

Make the 16 kHz mono input with: ffmpeg -i assets/source.mp4 -ac 1 -ar 16000 work/audio16k.wav
Whisper hallucinates a credit line over trailing silence; the edit cuts that tail anyway.
"""
import json, sys
import numpy as np, subprocess
from faster_whisper import WhisperModel

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
m = WhisperModel("large-v3", device="cpu", compute_type="int8")
segs, info = m.transcribe(audio, language="ar", word_timestamps=True, beam_size=5,
                          initial_prompt="فيلر، كانيولا، Temple Area، Upper Face، Mid Face، Lower Face، Smile Lines، Volume، Jowls")
out = []
for s in segs:
    print(f"[{s.start:.2f}-{s.end:.2f}] {s.text}")
    out.append({"start": s.start, "end": s.end, "text": s.text, "words": [{"w": w.word, "s": w.start, "e": w.end} for w in s.words]})
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
