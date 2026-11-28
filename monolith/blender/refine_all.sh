#!/bin/sh
# Renders the refine stills and the two scene files into the folder given as the argument. Each still gets its 100 %
# crop and a .measure.txt holding its HYGIENE, MEASURE and TEST lines; a still whose measured tests fail is reported.
set -eu
OUT="${1:?usage: refine_all.sh <output folder>}"
VERSION="${2:-v06}"
HERE="$(cd "$(dirname "$0")" && pwd)"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
# The brief's small size: the closed wide still, scaled so its longer side is this many pixels.
SMALL=96
mkdir -p "$OUT"
still() {
  name="$1"; shift
  echo "== $name"
  "$BLENDER" -b --factory-startup -P "$HERE/refine.py" -- --out "$OUT/$name.png" "$@" 2>&1 | grep -E "HYGIENE|MEASURE|TEST|Error|Traceback" > "$OUT/$name.measure.txt" || true
  test -f "$OUT/$name.png" || { echo "FAILED $name: no image"; cat "$OUT/$name.measure.txt"; exit 1; }
  grep -E "TEST measured" "$OUT/$name.measure.txt" || { echo "FAILED $name: tests did not run"; cat "$OUT/$name.measure.txt"; exit 1; }
}

still a_closed_wide --state closed --shot hero --save "$OUT/bastion_refine_$VERSION.blend"
still b_closed_macro_slit --state closed --shot macro_slit
still c_open_wide --state open --shot open_wide --save "$OUT/bastion_refine_${VERSION}_open.blend"
still d_open_macro_interior --state open --shot open_macro
# Not a delivered frame: no delivery camera can see the lid's underside, so this one looks up at it.
still z_check_under_lid --state open --shot under_lid
sips -Z "$SMALL" "$OUT/a_closed_wide.png" --out "$OUT/e_closed_wide_${SMALL}px.png" >/dev/null
echo "DONE $OUT"
