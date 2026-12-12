#!/usr/bin/env bash
# Checks .env without printing any key: shows only whether each one is set and what it starts with.
cd "$(dirname "$0")/.." || exit 1
[ -f .env ] || { echo "No .env here. Run: cp .env.example .env  then fill it in."; exit 1; }
set -a; . ./.env; set +a
check() { local name=$1 prefix=$2 val=${!1}
  if [ -z "$val" ]; then echo "MISSING  $name"
  elif [[ "$val" != "$prefix"* ]]; then echo "CHECK    $name (expected it to start with '$prefix')"
  else echo "OK       $name (${#val} chars)"; fi; }
check OPENAI_API_KEY sk-
check ELEVENLABS_API_KEY sk_
echo "Image cap: ${MAX_IMAGE_GENERATIONS:-0} | SFX cap: ${MAX_SFX_GENERATIONS:-0}  (0 = no paid calls)"
