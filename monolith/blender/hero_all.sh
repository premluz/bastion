#!/bin/sh
# Renders every hero still, the contact sheets and the combined scene file into the folder given as the argument.
set -eu
OUT="${1:?usage: hero_all.sh <output folder>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
mkdir -p "$OUT/scenes"
still() { "$BLENDER" -b --factory-startup -P "$HERE/hero.py" -- "$@" 2>&1 | grep -iE "error|traceback" && exit 1 || true; }
tools() { "$BLENDER" -b --factory-startup -P "$HERE/hero_sheet.py" -- "$@" 2>&1 | grep -iE "error|traceback|SCENES" || true; }

still --variation A_base --out "$OUT/bastion_A_base.png" --save "$OUT/scenes/A_base.blend"
still --variation A_base --out "$OUT/bastion_A_base_square.png" --width 2048 --height 2048
still --variation A_base --out "$OUT/bastion_A_base_transparent.png" --transparent
for name in B1_lowcam B2_front B3_aluminium B4_slit25 B4_slit50 B5_off B5_dim B6_light B7_water B8_lifted; do
  still --variation "$name" --out "$OUT/bastion_$name.png" --save "$OUT/scenes/$name.blend"
done
tools sheet "$OUT/bastion_B3_materials.png" --columns 2 "$OUT/bastion_A_base.png" "$OUT/bastion_B3_aluminium.png"
tools sheet "$OUT/bastion_B4_slitheight.png" --columns 3 "$OUT/bastion_B4_slit25.png" "$OUT/bastion_A_base.png" "$OUT/bastion_B4_slit50.png"
tools sheet "$OUT/bastion_B5_states.png" --columns 3 "$OUT/bastion_B5_off.png" "$OUT/bastion_B5_dim.png" "$OUT/bastion_A_base.png"
tools combine "$OUT/bastion_refine_v01.blend" "$OUT"/scenes/*.blend
echo "DONE $OUT"
