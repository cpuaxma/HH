#!/usr/bin/env bash
# Builds public/music/bed.wav: the ambient pad from ../miran-gold-tensions/public/sfx/bed.wav
# (synthesised in this repo, so royalty-free), looped with a crossfade to 40s and faded in and out.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=../miran-gold-tensions/public/sfx/bed.wav
mkdir -p public/music
ffmpeg -y -v error -i "$SRC" -i "$SRC" \
  -filter_complex "[0][1]acrossfade=d=4:c1=tri:c2=tri,atrim=0:40,afade=t=in:d=1.5,afade=t=out:st=37.4:d=2.2" \
  -ar 48000 public/music/bed.wav
