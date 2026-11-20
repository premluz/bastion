"""The cube as two square lathes: a lid with the slit's ceiling, cove and plug, and a body with the channel and terraces.
Each is built as a shell (what the studio lights) and a lining (what only the hidden strips light)."""
import math

import bpy

import refine_spec as spec
import refine_sweep
import refine_ticks

SLOTS = ('body', 'lip', 'copper', 'copper_polished', 'underside', 'channel_light', 'well_light')
BODY, LIP, COPPER, POLISHED, UNDERSIDE, CHANNEL_LIGHT, WELL_LIGHT = range(len(SLOTS))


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
    lining += [(back, plug, UNDERSIDE), (0.0, plug, UNDERSIDE)]
    return profile + lining[:1], lining


def _terrace_profile():
    """From the land inside the channel down to the mouth of the well, leaving the index-mark band open."""
    cut, profile = spec.TERRACE_CHAMFER_LEG, []
    for index in range(spec.TERRACES + 1):
        radius, top = spec.terrace_radius(index), spec.terrace_height(index)
        profile += [(radius, top, POLISHED), (radius - cut, top - cut, COPPER)]
        if index == spec.TERRACES:
            break
        floor = spec.terrace_height(index + 1)
        profile.append((radius - cut, floor, COPPER))
        if index + 1 == spec.TICK_TERRACE:
            inner, outer = tick_band()
            profile += [(outer, floor, None), (inner, floor, COPPER)]
    return profile


def tick_band():
    inner = spec.terrace_radius(spec.TICK_TERRACE)
    return inner, inner + spec.TICK_ZONE + spec.TICK_EDGE_GAP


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
        (inner, bed, COPPER), (inner, top, COPPER),
    ]
    lining += _terrace_profile()
    mouth = spec.terrace_radius(spec.TERRACES) - spec.TERRACE_CHAMFER_LEG
    rim = spec.terrace_height(spec.TERRACES) - spec.WELL_LIP
    floor = spec.terrace_height(spec.TERRACES) - spec.WELL_DEPTH
    wall = mouth + spec.WELL_UNDERCUT
    # The well's whole floor is the light under a lifted lid. The terraces and the lid's underside are facing copper
    # mirrors, so its glow runs outward between them, a little dimmer and redder at each step.
    lining += [(mouth, rim, COPPER), (wall, rim, COPPER), (wall, floor, WELL_LIGHT), (0.0, floor, WELL_LIGHT)]
    return profile + lining[:1], lining


def build(materials, lift):
    """`materials` maps every name in SLOTS, and 'engraving', to a material. Returns the two shells; the lid is raised by `lift`."""
    ordered = [materials[name] for name in SLOTS]
    root = bpy.data.objects.new('Bastion', None)
    bpy.context.collection.objects.link(root)
    shells = []
    for name, (shell, lining), raise_by in (('body', _body_profiles(), 0.0), ('lid', _lid_profiles(), lift)):
        for part, profile in ((name, shell), (f'{name} lining', lining)):
            piece = refine_sweep.sweep(part, profile, ordered, root, spec.BEVEL, spec.HALF)
            piece.location.z = raise_by
        shells.append(bpy.data.objects[name])
    inner, outer = tick_band()
    refine_ticks.build(root, inner, outer, spec.terrace_height(spec.TICK_TERRACE), materials['copper'], materials['engraving'])
    root.rotation_euler.z = math.radians(spec.TURN_DEGREES)
    return shells
