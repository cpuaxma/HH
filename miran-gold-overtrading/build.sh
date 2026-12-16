#!/usr/bin/env bash
# Rebuilds out/miran-gold-overtrading-ar.mp4 from source/original.mp4.
# Needs ffmpeg and: pip install numpy opencv-python-headless pillow soundfile  (+ edge-tts to regenerate the voice)
set -euo pipefail
cd "$(dirname "$0")"
export WORK="$(realpath -m "${WORK:-work}")"
mkdir -p "$WORK/all" "$WORK/clean" out
echo "1/7 frames";            ffmpeg -v error -y -i source/original.mp4 "$WORK/all/f%03d.png"
echo "2/7 hook + scene 3";    python3 scripts/clean_captions.py
echo "3/7 balance card";      python3 scripts/track_card.py > /dev/null && python3 scripts/clean_card.py > /dev/null
echo "4/7 trade popup";       python3 scripts/track_popup.py > /dev/null && python3 scripts/clean_popup.py > /dev/null
echo "5/7 voiceover"
if [ -z "${NEW_VOICE:-}" ] && [ -f assets/vo/vo.json ]; then cp assets/vo/* "$WORK/vo_final/"; else python3 scripts/make_vo.py && cp "$WORK"/vo_final/* assets/vo/; fi
echo "6/7 render";            python3 scripts/render.py "$WORK/out_silent.mp4"
echo "7/7 mix";               python3 scripts/mix.py "$WORK/vo_track.wav"
ffmpeg -v error -y -i "$WORK/out_silent.mp4" -i "$WORK/vo_track.wav" \
  -filter:a "loudnorm=I=-14:TP=-1.0:LRA=11,aresample=48000" -c:v copy -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart -shortest out/miran-gold-overtrading-ar.mp4
echo "done: out/miran-gold-overtrading-ar.mp4"
