#!/bin/bash
# Render all 1200 frames with N parallel workers, then encode + mux the final reel.
set -e
S=/tmp/claude-0/s/820227438406/scratchpad
OUT=${1:-$S/out_frames}
N=${N:-4}
cd $S/code
python3 audio.py
python3 -c "import render" >/dev/null  # warm caches / fail fast
pids=()
for k in $(seq 0 $((N-1))); do
  # interleave in 60-frame blocks so workers finish together
  ( for b in $(seq $((k*60)) $((N*60)) 1199); do python3 render.py $b $((b+60 > 1200 ? 1200 : b+60)) $OUT; done ) > $S/render_$k.log 2>&1 &
  pids+=($!)
done
for p in ${pids[@]}; do wait $p; done
ls $OUT/*.png | wc -l
ffmpeg -v error -y -framerate 30 -i $OUT/%05d.png -i $S/audio/mix.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -profile:v high -level 4.2 \
  -x264-params "keyint=30:min-keyint=1" -r 30 -c:a aac -b:a 320k -ar 48000 -t 40 -movflags +faststart \
  $S/hussein_ghaddar_comeback_reel.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact $S/hussein_ghaddar_comeback_reel.mp4
