"""The cube as two square lathes: a lid with the slit's ceiling, cove and plug, and a body with the channel and a
level deck ringed in copper. The plug's underside carries the aura that lights the deck. Each is built as a shell
(what the studio lights) and a lining (what only the hidden light reaches)."""
import math

import bpy

import refine_hygiene
import refine_spec as spec
import refine_sweep

SLOTS = ('body', 'lip', 'copper', 'copper_polished', 'channel_light', 'deck', 'aura')
BODY, LIP, COPPER, POLISHED, CHANNEL_LIGHT, DECK, AURA = range(len(SLOTS))


def _chamfer(from_point, to_point):
    """A lip chamfer with its crown, as [start, crown]: both spans polished."""
    (r0, z0), (r1, z1) = from_point, to_point
    length = math.hypot(r1 - r0, z1 - z0)
    # Outward is to the right of the direction of travel on the lid and to the left on the body: both have r falling.
    side = 1.0 if z1 < z0 else -1.0
    normal = (side * (z0 - z1) / length, side * (r1 - r0) / length)
    crown = ((r0 + r1) / 2 + normal[0] * spec.LIP_CROWN, (z0 + z1) / 2 + normal[1] * spec.LIP_CROWN)
    return [(r0, z0, LIP), (*crown, LIP)]


def _lid_profiles():
    """(shell, lining): the lining starts where the lip's chamfer ends."""
    half, bevel, lip, low = spec.HALF, spec.BEVEL, spec.LIP_CHAMFER, spec.LID_BOTTOM
    back = half - spec.SLIT_DEPTH
    plug = spec.BODY_TOP + spec.PLUG_CLEARANCE
    profile = [(0.0, spec.EDGE, BODY), (half - bevel, spec.EDGE, BODY)]
    profile += refine_sweep.arc(half - bevel, spec.EDGE - bevel, bevel, 90, 0, BODY)
    profile += _chamfer((half, low + lip), (half - lip, low))
    cove = spec.COVE_RADIUS
    lining = [(half - lip, low, BODY), (half - spec.COPPER_SETBACK, low, COPPER), (back + cove, low, COPPER)]
    lining += refine_sweep.arc(back + cove, low - cove, cove, 90, 180, COPPER, spec.COVE_SEGMENTS)
    # The plug's underside is the interior's only light. No camera above the gap can see it.
    lining += [(back, plug, AURA), (0.0, plug, AURA)]
    return profile + lining[:1], lining


def _deck_profile():
    """From the land in to the axis, level, with the copper rings set flush in it."""
    top, profile = spec.BODY_TOP, []
    for index in range(1, spec.RINGS + 1):
        radius = spec.ring_radius(index)
        profile += [(radius + spec.RING_WIDTH / 2, top, POLISHED), (radius - spec.RING_WIDTH / 2, top, DECK)]
    return profile + [(0.0, top, DECK)]


def _body_profiles():
    """(shell, lining), split like the lid's."""
    half, bevel, lip, top = spec.HALF, spec.BEVEL, spec.LIP_CHAMFER, spec.BODY_TOP
    inner, outer = half - spec.SLIT_DEPTH, half - spec.SLIT_DEPTH + spec.CHANNEL_WIDTH
    bed = top - spec.CHANNEL_DEPTH
    profile = [(0.0, 0.0, None), (half - bevel, 0.0, BODY)]
    profile += refine_sweep.arc(half - bevel, bevel, bevel, -90, 0, BODY)
    profile += _chamfer((half, top - lip), (half - lip, top))
    lining = [
        (half - lip, top, BODY), (half - spec.COPPER_SETBACK, top, COPPER), (outer, top, COPPER), (outer, bed, CHANNEL_LIGHT),
        (inner, bed, CHANNEL_LIGHT), (inner, bed + spec.SLIT_STRIP_HEIGHT, COPPER), (inner, top, DECK),
    ]
    lining += _deck_profile()
    return profile + lining[:1], lining


def build(materials, lift):
    """`materials` maps every name in SLOTS to a material. Returns the two shells; the lid is raised by `lift`."""
    ordered = [materials[name] for name in SLOTS]
    root = bpy.data.objects.new('Bastion', None)
    bpy.context.collection.objects.link(root)
    shells = []
    for name, (shell, lining), raise_by, lining_faces in (('body', _body_profiles(), 0.0, 'up'), ('lid', _lid_profiles(), lift, 'down')):
        for part, profile, faces in ((name, shell, 'out'), (f'{name} lining', lining, lining_faces)):
            piece = refine_sweep.sweep(part, profile, ordered, root, spec.BEVEL, spec.HALF)
            piece.location.z = raise_by
            refine_hygiene.orient(piece, faces)
        shells.append(bpy.data.objects[name])
    root.rotation_euler.z = math.radians(spec.TURN_DEGREES)
    return shells
