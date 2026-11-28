"""The brief's measured acceptance tests (8 to 11), run on the delivered PNG, plus the 100 % crop that goes with it.
Regions come from the cube's own geometry seen through the shot's camera, never from thresholds on the picture."""
import subprocess

import numpy as np

import refine_probe as probe
import refine_spec as spec

GAP_RATIO = 4.0
CLIPPED_SHARE = 0.005
FACE_RATIO = 1.5
RED_BLUE = 2.2
WHITE = 0.999
# The background is read in a band this far outside the face's outer edge (metres, in the face's own plane).
BESIDE = (0.03, 0.10)
MIN_PIXELS = 200
CROP = (1280, 720)
_H = spec.HALF


def _region(scene, camera, shape, quad):
    return probe._mask(shape, [probe._project(scene, camera, point, shape) for point in quad])


def _gap_quad(side, lift):
    (ox, oy), (ux, uy) = probe.SIDES[side]
    ends = [(ox + ux * t, oy + uy * t) for t in (probe.INSET, spec.EDGE - probe.INSET)]
    low, high = spec.BODY_TOP, spec.LID_BOTTOM + lift
    return [(*ends[0], low), (*ends[1], low), (*ends[1], high), (*ends[0], high)]


def _beside_quad(name, quad):
    """The face's own plane carried on past its outer vertical edge (sides) or its back edge (top)."""
    near, far = BESIDE
    if name == 'top':
        height = quad[0][2]
        return [(-_H, _H + near, height), (_H, _H + near, height), (_H, _H + far, height), (-_H, _H + far, height)]
    (ox, oy), (ux, uy) = probe.SIDES[name.rsplit(' ', 1)[0]]
    # The dark side starts at the left corner, the lit side ends at the right one.
    spans = (-far, -near) if name.startswith('dark') else (spec.EDGE + near, spec.EDGE + far)
    ends = [(ox + ux * t, oy + uy * t) for t in spans]
    low, high = quad[0][2], quad[2][2]
    return [(*ends[0], low), (*ends[1], low), (*ends[1], high), (*ends[0], high)]


def _verdict(number, passed, text):
    print(f"TEST {number}: {'PASS' if passed else 'FAIL'}  {text}")
    return passed


def _gap_test(scene, camera, display, luma, lift):
    """Tests 8 and 11 on the slit (closed) or the gap under the lid (open), side by side."""
    faces = dict(probe._side_quads(lift))
    passed, glow = True, np.zeros(luma.shape, dtype=bool)
    for side in probe.SIDES:
        gap = _region(scene, camera, luma.shape, _gap_quad(side, lift))
        body = _region(scene, camera, luma.shape, faces[f'{side} body'])
        if gap.sum() < MIN_PIXELS or body.sum() < MIN_PIXELS:
            print(f'TEST 8: {side} not in frame')
            continue
        glow |= gap
        ratio = luma[gap].mean() / luma[body].mean()
        passed &= _verdict(8, ratio >= GAP_RATIO, f'{side}: gap {luma[gap].mean():.3f} / body face {luma[body].mean():.3f} = {ratio:.2f} (needs {GAP_RATIO})')
    red, green, blue = display[glow].mean(axis=0)
    passed &= _verdict(11, red <= RED_BLUE * blue, f'glow red {red:.3f} / blue {blue:.3f} = {red / blue:.2f} (at most {RED_BLUE}); green {green:.3f}')
    return passed


def _face_test(scene, camera, luma, lift):
    """Test 10: the darkest face in frame against the background beside it."""
    faces = {}
    for name, quad in probe._side_quads(lift):
        mask = _region(scene, camera, luma.shape, quad)
        if probe._faces_camera(camera, quad) and mask.sum() >= MIN_PIXELS:
            faces[name] = (luma[mask].mean(), quad)
    name = min(faces, key=lambda key: faces[key][0])
    mean, quad = faces[name]
    beside = _region(scene, camera, luma.shape, _beside_quad(name, quad))
    if beside.sum() < MIN_PIXELS:
        print(f'TEST 10: N/A  darkest face {name} {mean:.3f}; no background beside it in this frame')
        return True
    ratio = mean / luma[beside].mean()
    return _verdict(10, ratio >= FACE_RATIO, f'darkest face {name} {mean:.3f} / background beside it {luma[beside].mean():.3f} = {ratio:.2f} (needs {FACE_RATIO})')


def _crop(scene, camera, path, shape, lift):
    """A window of the PNG's own pixels round the front corner of the slit or gap."""
    x, y = probe._project(scene, camera, (-_H, -_H, spec.BODY_TOP + (spec.SLIT_GAP + lift) / 2), shape)
    width, height = min(CROP[0], shape[1]), min(CROP[1], shape[0])
    left = int(min(max(x - width / 2, 0), shape[1] - width))
    top = int(min(max(shape[0] - y - height / 2, 0), shape[0] - height))
    out = path[:-4] + '.crop100.png'
    subprocess.run(['sips', '-c', str(height), str(width), '--cropOffset', str(top), str(left), path, '--out', out], check=True, capture_output=True)
    print(f'TEST crop: {out} ({width} x {height} at {left},{top})')


def run(scene, camera, path, lift):
    display = probe._pixels(path, 'Non-Color')
    luma = display @ probe.LUMA
    passed = _gap_test(scene, camera, display, luma, lift)
    clipped = float(np.all(display >= WHITE, axis=2).mean())
    passed &= _verdict(9, clipped < CLIPPED_SHARE, f'clipped to white {clipped * 100:.3f} % of pixels (under {CLIPPED_SHARE * 100} %)')
    passed &= _face_test(scene, camera, luma, lift)
    scale = np.hypot(*np.subtract(probe._project(scene, camera, (-_H, -_H, spec.BODY_TOP), luma.shape),
                                  probe._project(scene, camera, (-_H, -_H, spec.BODY_TOP - 0.01), luma.shape))) / 10
    print(f'TEST scale: {scale:.2f} px per mm of height at the front corner')
    print(f"TEST measured 8-11: {'ALL PASS' if passed else 'FAILED'}")
    _crop(scene, camera, path, luma.shape, lift)
