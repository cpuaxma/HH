#!/bin/bash
# Regenerates public/vo/line-N.wav (+ word timings) with Microsoft Edge neural TTS.
# Needs: pip install edge-tts ; ffmpeg on PATH. Behind a TLS-intercepting proxy, set EDGE_TTS_CA to its CA bundle.
set -e
cd "$(dirname "$0")/.."
VOICE=${VOICE:-ar-SA-HamedNeural}
RATE=${RATE:-+18%}
mkdir -p public/vo
n=0
while IFS= read -r line; do
  n=$((n+1))
  python3 scripts/tts_edge.py "$VOICE" "$RATE" "$line" "/tmp/vo-$n.mp3"
  ffmpeg -nostdin -v error -y -i "/tmp/vo-$n.mp3" -ar 48000 -ac 1 "public/vo/line-$n.wav"
  cp "/tmp/vo-$n.mp3.json" "public/vo/line-$n.words.json"
  echo "line $n done"
done < scripts/vo-lines.txt
