"""The vault: a body and a lid parted by one seam that falls toward the front corner, and the deck of lines between."""
import math

import bpy

import cube as shared

SIZE = 1.0  # half the cube's edge, in metres
BEVEL = 0.004
BEVEL_SEGMENTS = 3
# The seam of 05 Chevron Slip (variants/chevronSlip.ts): one plane, level at the side corners, falling 7.5 degrees
# along each front face, so it reads as a chevron from the front and the cut is higher at the back than the front.
SEAM_SIDE = 0.66
SEAM_SLOPE = math.tan(math.radians(7.5))
SLIT_GAP = 0.024
SLIT_DEPTH = 0.035
# The deck reaches this far into the lid and body, so no dark line shows where the slit light meets them.
OVERLAP = 0.01
# Turn that brings the corner the seam falls toward, (-SIZE, -SIZE), round to face a camera on the -y axis.
FRONT_TURN = 45.0
DECK_HALF = SIZE - SLIT_DEPTH
WALLS, LINES = 0, 1  # material slots of the deck


def seam(x, y):
    return SEAM_SIDE + SEAM_SLOPE * (x + y)


def _block(name, half, low, high, parent):
    """A box whose bottom and top follow `low(x, y)` and `high(x, y)`."""
    corners = [(x, y, edge(x, y)) for edge in (low, high) for y in (-half, half) for x in (-half, half)]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(corners, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    return obj


def _solid(name, low, high, material, parent):
    obj = _block(name, SIZE, low, high, parent)
    obj.data.materials.append(material)
    shared._bevel(obj, BEVEL, BEVEL_SEGMENTS)
    return obj


def build(body_material, wall_material, line_material):
    """Centred on the origin, closed. Returns (root, lid, deck): raise the lid along z to open it."""
    root = bpy.data.objects.new('BastionVault', None)
    bpy.context.collection.objects.link(root)
    half_gap = SLIT_GAP / 2
    _solid('body', lambda x, y: -SIZE, lambda x, y: seam(x, y) - half_gap, body_material, root)
    lid = _solid('lid', lambda x, y: seam(x, y) + half_gap, lambda x, y: SIZE, body_material, root)
    deck = _block('deck', DECK_HALF, lambda x, y: seam(x, y) - half_gap - OVERLAP,
                  lambda x, y: seam(x, y) + half_gap + OVERLAP, root)
    deck.data.materials.append(wall_material)
    deck.data.materials.append(line_material)
    # Face 1 is the top: it carries the lines; the walls are what glows through the closed slit.
    deck.data.polygons[1].material_index = LINES
    root.rotation_euler.z = math.radians(FRONT_TURN)
    return root, lid, deck
