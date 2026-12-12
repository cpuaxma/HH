#!/usr/bin/env bash
# Renders the reel, then makes deliverables/final.mp4: hard-capped at 39.5s, audio normalised to -14 LUFS / -1.5 dBTP,
# H.264 high profile, faststart, phone-friendly bitrate. Usage: scripts/finalize.sh [draft]
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/compute.py > /dev/null || { echo 'A spoken claim no longer holds: see deliverables/data-table.md'; exit 1; }
python3 scripts/captions.py > /dev/null
npx remotion render Gold1971AR out/master.mp4 --log=error --concurrency="${CONCURRENCY:-4}"
name=${1:-final}
ffmpeg -y -v error -i out/master.mp4 -t 39.5 \
  -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M -profile:v high -level:v 4.2 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 "deliverables/$name.mp4"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "deliverables/$name.mp4"
