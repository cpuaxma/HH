#!/bin/bash
# Render stills at the given seconds and tile them: scripts/look.sh 1 2.5 4
cd "$(dirname "$0")/.." && node scripts/stills.mjs "$@" | grep -v "404" ; files=""; for t in "$@"; do files="$files out/still-$(printf '%.2f' $t).png"; done; python3 scripts/sheet.py out/sheet.png $files
