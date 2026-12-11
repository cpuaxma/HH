#!/usr/bin/env bash
# Full pipeline: VO (optional, needs network) → SFX + mix → Remotion render → final MP4 + preview stills.
# Usage: bash scripts/render.sh [--with-vo]
# Set REMOTION_BROWSER to a Chrome/Chromium headless shell if Remotion cannot download its own.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out
mkdir -p "$OUT" build
if [[ "${1:-}" == "--with-vo" ]]; then python3 scripts/make-vo.py; fi
python3 scripts/make-audio.py
npx remotion render src/index.ts MiranGoldNewYear build/render.mp4 \
  --codec=h264 --crf=17 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=192k --concurrency=4 --log=error
# +faststart (moov atom first) for social uploads; streams are copied, not re-encoded
ffmpeg -y -v error -i build/render.mp4 -c copy -movflags +faststart "$OUT/miran-gold-new-year.mp4"
# one still per scene
node scripts/stills.mjs "$OUT/preview-frames" 1 \
  75:scene1-hook 222:scene2-countdown 425:scene3-burst 600:scene4-celebration 875:scene5-wishes 1015:scene6-comedy 1150:scene7-close
python3 scripts/write-vo-lines.py > "$OUT/voiceover-lines.txt"
echo "done: $OUT/miran-gold-new-year.mp4"
