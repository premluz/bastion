"""Measures a rendered frame against the brief: face brightness as displayed, the slit's glow along its length and
its colour temperature, and the cube's proportions from the meshes themselves."""
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

import refine_cube
import refine_spec as spec

LUMA = np.array([0.2126, 0.7152, 0.0722])
# Linear Rec.709 to CIE XYZ, for the glow's chromaticity.
TO_XYZ = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
INSET = 0.008
# Noise must not pass for a bright point: brightness is read through a box of this share of the frame's width.
SMOOTH_SHARE = 1 / 500
# The window at each station spans the slit's height in the wide shots, so a station cannot land on its dim edge.
SLIT_WINDOW_SHARE = 0.004
# How far outside the cube's left edge the backdrop is read.
BACKDROP_OFFSET_SHARE = 0.02
SLIT_STATIONS = (0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94)
_H = spec.HALF
# Cube-local faces as (origin, edge u, edge v); the visible sides are the local -y (lit) and -x faces.
SIDES = {'lit side': ((-_H, -_H), (1.0, 0.0)), 'dark side': ((-_H, _H), (0.0, -1.0))}


def _pixels(path, colorspace):
    image = bpy.data.images.load(path)
    image.colorspace_settings.name = colorspace
    width, height = image.size
    data = np.array(image.pixels[:], dtype=np.float32).reshape(height, width, 4)[:, :, :3]
    bpy.data.images.remove(image)
    return data


def _smooth(luma):
    radius = max(1, int(luma.shape[1] * SMOOTH_SHARE))
    size = 2 * radius + 1
    padded = np.pad(luma, radius, mode='edge')
    sums = np.cumsum(np.cumsum(np.pad(padded, ((1, 0), (1, 0))), axis=0), axis=1)
    return (sums[size:, size:] - sums[:-size, size:] - sums[size:, :-size] + sums[:-size, :-size]) / size ** 2


TURN = Matrix.Rotation(np.radians(spec.TURN_DEGREES), 4, 'Z')


def _project(scene, camera, local, shape):
    view = world_to_camera_view(scene, camera, TURN @ Vector(local))
    return view.x * shape[1], view.y * shape[0]


def _faces_camera(camera, quad):
    """Whether the quad's outward side (its corners run anticlockwise seen from outside) is turned to the camera."""
    a, b, c = (TURN @ Vector(point) for point in quad[:3])
    return (b - a).cross(c - b).dot(camera.matrix_world.translation - a) > 0


def _mask(shape, corners):
    """Pixels inside a convex quad given as four (x, y) points in order."""
    ys, xs = np.mgrid[0:shape[0], 0:shape[1]]
    signs = []
    for (x0, y0), (x1, y1) in zip(corners, corners[1:] + corners[:1]):
        signs.append((x1 - x0) * (ys + 0.5 - y0) - (y1 - y0) * (xs + 0.5 - x0))
    return np.all(np.array(signs) > 0, axis=0) | np.all(np.array(signs) < 0, axis=0)


def _side_quads(lift):
    """Each visible side as its body and lid rectangles, inset from every edge."""
    bands = {'body': (INSET, spec.BODY_TOP - INSET), 'lid': (spec.LID_BOTTOM + INSET + lift, spec.EDGE - INSET + lift)}
    for side, ((ox, oy), (ux, uy)) in SIDES.items():
        for part, (low, high) in bands.items():
            ends = [(ox + ux * t, oy + uy * t) for t in (INSET, spec.EDGE - INSET)]
            yield f'{side} {part}', [(*ends[0], low), (*ends[1], low), (*ends[1], high), (*ends[0], high)]
    reach = _H - INSET
    yield 'top', [(-reach, -reach, spec.EDGE + lift), (reach, -reach, spec.EDGE + lift), (reach, reach, spec.EDGE + lift), (-reach, reach, spec.EDGE + lift)]


def _faces(scene, camera, display, lift):
    luma = _smooth(display @ LUMA)
    for name, quad in _side_quads(lift):
        if not _faces_camera(camera, quad):
            continue
        mask = _mask(luma.shape, [_project(scene, camera, point, luma.shape) for point in quad])
        if not mask.any():
            print(f'MEASURE {name}: out of frame')
            continue
        values = luma[mask]
        print(f'MEASURE {name}: brightest {values.max():.3f}  darkest {values.min():.3f}  mean {values.mean():.3f}')
    _backdrop(scene, camera, luma)


def _backdrop(scene, camera, luma):
    """The background beside the dark side's outer edge, at three heights: what that face has to stand out from."""
    levels = []
    for height in (0.1, 0.2, 0.3):
        x, y = _project(scene, camera, (-_H, _H, height), luma.shape)
        column = int(x - luma.shape[1] * BACKDROP_OFFSET_SHARE)
        if 0 <= column < luma.shape[1] and 0 <= int(y) < luma.shape[0]:
            levels.append(f'{luma[int(y), column]:.3f}')
    if levels:
        print(f"MEASURE backdrop beside dark side: {'  '.join(levels)}")


def _kelvin(rgb):
    """Correlated colour temperature by McCamy's formula."""
    x, y, z = TO_XYZ @ rgb
    cx, cy = x / (x + y + z), y / (x + y + z)
    n = (cx - 0.3320) / (0.1858 - cy)
    return 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33


def _slit(scene, camera, display, linear):
    """The glow at stations along both visible sides: how bright it is displayed, how even, and what colour."""
    height = spec.BODY_TOP + spec.SLIT_GAP / 2
    for side, ((ox, oy), (ux, uy)) in SIDES.items():
        levels, colour = [], np.zeros(3)
        for t in SLIT_STATIONS:
            x, y = _project(scene, camera, (ox + ux * t * spec.EDGE, oy + uy * t * spec.EDGE, height), display.shape)
            reach = int(display.shape[0] * SLIT_WINDOW_SHARE) + 1
            if not (reach <= y < display.shape[0] - reach and 2 <= x < display.shape[1] - 2):
                continue
            window = (slice(int(y) - reach, int(y) + reach + 1), slice(int(x) - 2, int(x) + 3))
            levels.append(float((display[window] @ LUMA).max()))
            colour += linear[window].reshape(-1, 3).mean(axis=0)
        if not levels:
            continue
        row = '  '.join(f'{level:.3f}' for level in levels)
        print(f'MEASURE slit {side}: {row}  evenness {min(levels) / max(levels):.2f}  colour {_kelvin(colour):.0f} K')


def geometry():
    """Read from the built meshes with the lid down, not from the spec they were built from."""
    lid, body = bpy.data.objects['lid'].data, bpy.data.objects['body'].data
    linings = [obj.data for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.split()[0] in ('lid', 'body') and obj.name not in ('lid', 'body')]
    points = [vertex.co for mesh in (lid, body, *linings) for vertex in mesh.vertices]
    size = [max(p[axis] for p in points) - min(p[axis] for p in points) for axis in range(3)]
    on_face = lambda mesh: [v.co.z for v in mesh.vertices if max(abs(v.co.x), abs(v.co.y)) > spec.HALF - 1e-6]
    gap_top, gap_bottom = min(on_face(lid)), max(on_face(body))
    centre = (gap_top + gap_bottom) / 2
    print(f'MEASURE cube: {size[0] * 1000:.2f} x {size[1] * 1000:.2f} x {size[2] * 1000:.2f} mm')
    print(f'MEASURE slit on the face: {gap_bottom * 1000:.2f} to {gap_top * 1000:.2f} mm, centre {centre * 1000:.2f} mm')
    print(f'MEASURE lid share of height: {(size[2] - centre) / size[2] * 100:.2f} %')
    reach = max(max(abs(mesh.vertices[i].co.x), abs(mesh.vertices[i].co.y)) for mesh in linings
                for polygon in mesh.polygons if polygon.material_index == refine_cube.COPPER for i in polygon.vertices)
    print(f'MEASURE copper stops {(spec.HALF - reach) * 1000:.2f} mm inside the faces')


def report(scene, camera, display_path, linear_path, lift):
    display, linear = _pixels(display_path, 'Non-Color'), _pixels(linear_path, 'Linear Rec.709')
    _faces(scene, camera, display, lift)
    if lift == 0.0:
        _slit(scene, camera, display, linear)
