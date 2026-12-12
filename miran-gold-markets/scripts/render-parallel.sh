#!/usr/bin/env bash
# Fast full render on CPU-only machines.
# Software WebGL (swangle) serialises every tab of one browser through a single
# GPU process, so --concurrency does not help. Instead this runs several
# independent Remotion processes on frame chunks, then joins the chunks and
# muxes the mixed SFX track (public/audio/sfx.wav) as AAC.
# Resumable: finished chunks are kept and skipped on re-run.
#   JOBS=4 CHUNK=90 ./scripts/render-parallel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
JOBS=${JOBS:-4}
CHUNK=${CHUNK:-90}
COMP=MiranGoldMarkets
OUT=out/miran-gold-markets.mp4
TOTAL=$(npx tsx -e "import {DURATION_FRAMES} from './src/timeline'; console.log(DURATION_FRAMES)")
mkdir -p out/chunks
echo "Bundling..."
npx remotion bundle --out-dir=out/bundle --log=error >/dev/null
ranges=()
for ((s = 0; s < TOTAL; s += CHUNK)); do
  e=$((s + CHUNK - 1)); ((e >= TOTAL)) && e=$((TOTAL - 1))
  ranges+=("$(printf '%04d-%04d' "$s" "$e")")
done
echo "Rendering $TOTAL frames in ${#ranges[@]} chunks with $JOBS parallel processes..."
printf '%s\n' "${ranges[@]}" | xargs -P "$JOBS" -I{} bash -c '
  r={}; f=out/chunks/c_$r.mp4
  [[ -s $f ]] && { echo "skip $r"; exit 0; }
  a=$((10#${r%-*})); b=$((10#${r#*-}))
  npx remotion render out/bundle '"$COMP"' $f.tmp.mp4 --frames=$a-$b --muted --codec=h264 --crf=18 --concurrency=1 --log=error && mv $f.tmp.mp4 $f && echo "done $r"
'
: > out/chunks/list.txt
for r in "${ranges[@]}"; do echo "file 'c_$r.mp4'" >> out/chunks/list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/chunks/list.txt -c copy out/video-only.mp4
# Final encode: the CRF 18 chunks are the master; this pass caps the bitrate
# (~12 Mbps, ~90 MB) so the film grain does not balloon the delivery file.
echo "Encoding final H.264 + AAC..."
ffmpeg -y -loglevel error -i out/video-only.mp4 -i public/audio/sfx.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 22 -maxrate 14M -bufsize 20M -pix_fmt yuv420p -profile:v high \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "$OUT"
rm -f out/video-only.mp4
echo "Wrote $OUT"
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$OUT" | awk '{printf "Duration: %.3f s\n", $1; if ($1 >= 55 && $1 <= 58) print "OK: between 55 and 58 seconds"; else {print "FAIL: outside 55-58 s"; exit 1}}'
