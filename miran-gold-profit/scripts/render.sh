#!/usr/bin/env bash
# Renders the reel and writes miran_gold_profit_reel.mp4 (1080x1920, 30fps, H.264 + AAC).
# Step 1: Remotion renders out/raw.mp4 at high quality. Step 2: ffmpeg normalises the audio to
# -14 LUFS (Instagram level) and re-encodes the video with a bitrate cap for a phone-friendly size.
set -euo pipefail
cd "$(dirname "$0")/.."
BROWSER_ARGS=()
if [[ -n "${REMOTION_BROWSER:-}" ]]; then BROWSER_ARGS=(--browser-executable="$REMOTION_BROWSER"); fi
npx remotion render ProfitReel out/raw.mp4 --codec=h264 --crf=17 --audio-codec=aac --audio-bitrate=192k "${BROWSER_ARGS[@]}"
ffmpeg -y -v error -i out/raw.mp4 \
  -c:v libx264 -preset slow -crf 19 -maxrate 9M -bufsize 18M -profile:v high -level:v 4.1 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -tag:v avc1 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k \
  -movflags +faststart miran_gold_profit_reel.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact miran_gold_profit_reel.mp4
