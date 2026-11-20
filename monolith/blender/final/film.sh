#!/bin/sh
# Renders the final film's frames, encodes them, and renders the stills, into the folder given as the argument.
set -eu
OUT="${1:?usage: film.sh <output folder>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
FPS=24 # timeline.FPS
STILL_SAMPLES=512
mkdir -p "$OUT/frames" "$OUT/stills"
# Blender reports one unfreed block as it quits after an animation render; that notice is not a failure.
film() { "$BLENDER" -b --factory-startup -P "$HERE/film.py" -- "$@" 2>&1 | grep -v "Not freed memory blocks" | grep -iE "error|traceback" && exit 1 || true; }
still() { film --out "$OUT/stills/bastion_vault_$1.png" --still "$2" --width 2560 --height 1440 --samples "$STILL_SAMPLES"; }

film --out "$OUT/frames" --save "$OUT/bastion_vault_film.blend"
# A trace of grain: it dithers the dark gradients, which otherwise band once compressed to 8 bits.
ffmpeg -y -loglevel error -framerate "$FPS" -i "$OUT/frames/frame_%04d.png" -vf "noise=alls=2:allf=t" \
  -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -movflags +faststart "$OUT/bastion_vault_film.mp4"
# name, second of the film: each still is the film's own camera and state at that moment.
still closed 1.5
still signal 4.0
still opening 4.3
still open_close 5.8
still thinking 8.0
still open_wide 13.3
echo "DONE $OUT"
