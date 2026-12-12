#!/usr/bin/env bash
# Muxes the rendered picture with the SFX track and holds the file to the 39.5 s hard cap
# (Remotion's own AAC adds ~9 ms of padding past it).
# Usage: scripts/mux.sh out/_picture.mp4 out/final.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg -loglevel error -y -i "$1" -i public/audio/sfx_track.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 256k -t 39.5 -movflags +faststart "$2"
rm -f "$1"
ffprobe -v error -show_entries format=duration -of default=nw=1 "$2"
