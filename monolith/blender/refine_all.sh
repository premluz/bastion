#!/bin/sh
# Renders the five refine stills and the two scene files into the folder given as the argument, with their MEASURE lines.
set -eu
OUT="${1:?usage: refine_all.sh <output folder>}"
VERSION="${2:-v05}"
HERE="$(cd "$(dirname "$0")" && pwd)"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
# The brief's small size: the closed wide still, scaled so its longer side is this many pixels.
SMALL=96
mkdir -p "$OUT"
still() {
  name="$1"; shift
  echo "== $name"
  "$BLENDER" -b --factory-startup -P "$HERE/refine.py" -- --out "$OUT/$name.png" "$@" 2>&1 | grep -E "MEASURE|Error|Traceback" || true
  test -f "$OUT/$name.png" || { echo "FAILED $name"; exit 1; }
}

still a_closed_wide --state closed --shot hero --save "$OUT/bastion_refine_$VERSION.blend"
still b_closed_macro_slit --state closed --shot macro_slit
still c_open_wide --state open --shot hero --save "$OUT/bastion_refine_${VERSION}_open.blend"
still d_open_macro_interior --state open --shot macro_terrace
sips -Z "$SMALL" "$OUT/a_closed_wide.png" --out "$OUT/e_closed_wide_${SMALL}px.png" >/dev/null
echo "DONE $OUT"
