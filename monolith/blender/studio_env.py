"""Writes the Bastion metal studio as an equirectangular Radiance HDR: python3 studio_env.py <out.hdr>.

The studio is defined by direction, not by placed lamps: an environment map sits at infinity, and a flat cube face
mirrors only about 12 degrees of it. So every source is a soft ramp whose falloff crosses the patch a face mirrors,
which gives each face a gradient, and the rounded edges sweep through the brighter regions between those patches.

Directions follow three.js (y up): azimuth is atan2(z, x), elevation is asin(y). The live camera sits at azimuth 45,
elevation 30, so the top face mirrors (azimuth -135, elevation 30), the left face (135, -30), the right face (-45, -30).
"""
import math
import sys

WIDTH, HEIGHT = 512, 256
ROOM = 0.015

# Overhead softbox: its lower edge falls across the patch the top face mirrors.
OVERHEAD = {'level': 1.0, 'from': 14.0, 'to': 52.0}
# Soft panels as (level, azimuth, azimuth spread, lowest elevation, highest elevation, edge softness), in degrees.
PANELS = (
    (1.6, 45.0, 30.0, -70.0, 18.0, 16.0),    # front key, behind the camera: the leading vertical edge
    (0.8, 122.0, 13.0, -62.0, -4.0, 14.0),   # left face: centred off its mirror direction, so it grades across
    (0.4, -58.0, 11.0, -58.0, -8.0, 14.0),  # right face: dimmer, so the two sides separate
    (0.6, -135.0, 26.0, -20.0, 12.0, 10.0),  # back wall glow, low: the rear edges
)


def smoothstep(low: float, high: float, value: float) -> float:
    t = min(1.0, max(0.0, (value - low) / (high - low)))
    return t * t * (3.0 - 2.0 * t)


def radiance(azimuth: float, elevation: float) -> float:
    total = ROOM + OVERHEAD['level'] * smoothstep(OVERHEAD['from'], OVERHEAD['to'], elevation)
    for level, centre, spread, low, high, soft in PANELS:
        turn = (azimuth - centre + 180.0) % 360.0 - 180.0
        band = smoothstep(low - soft, low + soft, elevation) * (1.0 - smoothstep(high - soft, high + soft, elevation))
        total += level * math.exp(-((turn / spread) ** 2)) * band
    return total


def rgbe(value: float) -> bytes:
    mantissa, exponent = math.frexp(value)
    channel = min(255, int(mantissa * 256.0))
    return bytes((channel, channel, channel, exponent + 128))


def main(path: str) -> None:
    rows = bytearray()
    for row in range(HEIGHT):
        elevation = 90.0 - (row + 0.5) / HEIGHT * 180.0
        for column in range(WIDTH):
            azimuth = (column + 0.5) / WIDTH * 360.0 - 180.0
            rows += rgbe(radiance(azimuth, elevation))
    header = f'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {HEIGHT} +X {WIDTH}\n'.encode('ascii')
    with open(path, 'wb') as file:
        file.write(header + bytes(rows))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('usage: python3 studio_env.py <out.hdr>')
    main(sys.argv[1])
