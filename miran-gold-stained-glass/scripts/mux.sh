#!/usr/bin/env bash
# Joins the silent render and the SFX track into final.mp4, hard-capped at 39.5s.
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg -y -loglevel error -i out/video-silent.mp4 -i out/sfx-track.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -t 39.5 -shortest -movflags +faststart final.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact final.mp4
