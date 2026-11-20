"""The hero cube: a lid and a body, flush, parted by one level slit with the light set back inside it."""
import math

import bpy

import cube as shared

SIZE = 1.0  # half the cube's edge, in metres
BEVEL = 0.0025
BEVEL_SEGMENTS = 3
SLIT_GAP = 0.024  # 1.2 % of the cube's height
SLIT_DEPTH = 0.035
# The emitter reaches this far into the lid and body, so no dark line shows where it meets them.
EMITTER_OVERLAP = 0.01
HAIRLINES = (0.86, 0.72, 0.58, 0.44, 0.30)
HAIRLINE_WIDTH = 0.004
HAIRLINE_LIFT = 0.0006


def _box(name, low, high, material, parent, bevel=0.0):
    (x0, y0, z0), (x1, y1, z1) = low, high
    corners = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(corners, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    if bevel > 0:
        shared._bevel(obj, bevel, BEVEL_SEGMENTS)
    obj.parent = parent
    return obj


def _hairline(name, half, height, material, parent):
    """A flat rectangular frame lying on the body's top face."""
    inner = half - HAIRLINE_WIDTH
    ring = [(sx * r, sy * r, height) for r in (half, inner) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(ring, [], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    obj.parent = parent
    return obj


def slit_height(from_top):
    """Height of the slit's centre for a share of the cube's height measured down from the top."""
    return SIZE - 2 * SIZE * from_top


def build(from_top, lift, turn, body_material, light_material, hairline_material=None):
    """Centred on the origin. `lift` raises the lid; with a hairline material the body's top carries copper frames."""
    root = bpy.data.objects.new('BastionHero', None)
    bpy.context.collection.objects.link(root)
    seam = slit_height(from_top)
    body_top, lid_bottom = seam - SLIT_GAP / 2, seam + SLIT_GAP / 2 + lift
    _box('body', (-SIZE, -SIZE, -SIZE), (SIZE, SIZE, body_top), body_material, root, BEVEL)
    _box('lid', (-SIZE, -SIZE, lid_bottom), (SIZE, SIZE, SIZE + lift), body_material, root, BEVEL)
    inset = SIZE - SLIT_DEPTH
    # Closed, the emitter fills the slit from behind. Lifted, it stays with the lid as a panel on its underside.
    emitter_low = lid_bottom - EMITTER_OVERLAP / 4 if lift > 0 else body_top - EMITTER_OVERLAP
    _box('emitter', (-inset, -inset, emitter_low), (inset, inset, lid_bottom + EMITTER_OVERLAP), light_material, root)
    if hairline_material is not None:
        for index, half in enumerate(HAIRLINES):
            _hairline(f'hairline.{index}', half, body_top + HAIRLINE_LIFT, hairline_material, root)
    root.rotation_euler.z = math.radians(turn)
    return root
