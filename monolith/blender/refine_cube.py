"""The cube as two square lathes: a lid with the slit's ceiling, cove and plug, and a body with the channel and terraces.
Each is built as a shell (what the studio lights) and a lining (what only the hidden strips light)."""
import math

import bpy

import refine_spec as spec
import refine_sweep
import refine_ticks

SLOTS = ('body', 'lip', 'copper', 'copper_polished', 'channel_light', 'interior_light')
BODY, LIP, COPPER, POLISHED, CHANNEL_LIGHT, INTERIOR_LIGHT = range(len(SLOTS))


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
    rail_in = spec.TERRACE_OUTER + spec.INTERIOR_CHANNEL_FROM_TERRACE + spec.RAIL_CLEARANCE
    rail_out, tip = rail_in + spec.INTERIOR_CHANNEL_WIDTH - 2 * spec.RAIL_CLEARANCE, plug - spec.RAIL_HEIGHT
    # The plug's underside is the body's black; the step edges' reflections of the strip reach it as a soft wash.
    lining += [(back, plug, BODY), (rail_out, plug, BODY), (rail_out, tip, BODY), (rail_in, tip, INTERIOR_LIGHT), (rail_in, plug, BODY), (0.0, plug, BODY)]
    return profile + lining[:1], lining


def _terrace_profile():
    """From the land down five steps to the flat black centre, leaving the index-mark band open. Only the step
    edges are copper."""
    cut, profile = spec.TERRACE_CHAMFER_RADIUS, []
    for index in range(spec.TERRACES):
        radius, top = spec.terrace_radius(index), spec.terrace_height(index)
        edge = refine_sweep.arc(radius, top - cut, cut, 90, 180, POLISHED, spec.TERRACE_CHAMFER_SEGMENTS)
        floor = spec.terrace_height(index + 1)
        profile += [(radius, top, POLISHED), *edge[:-1], (*edge[-1][:2], BODY), (radius - cut, floor, BODY)]
        if index + 1 == spec.TICK_TERRACE:
            inner, outer = tick_band()
            profile += [(outer, floor, None), (inner, floor, BODY)]
    return profile + [(0.0, spec.terrace_height(spec.TERRACES), BODY)]


def tick_band():
    inner = spec.terrace_radius(spec.TICK_TERRACE)
    return inner, inner + spec.TICK_ZONE + spec.TICK_EDGE_GAP


def _body_profiles():
    """(shell, lining), split like the lid's."""
    half, bevel, lip, top = spec.HALF, spec.BEVEL, spec.LIP_CHAMFER, spec.BODY_TOP
    inner, outer = half - spec.SLIT_DEPTH, half - spec.SLIT_DEPTH + spec.CHANNEL_WIDTH
    bed = top - spec.CHANNEL_DEPTH
    groove_in = spec.TERRACE_OUTER + spec.INTERIOR_CHANNEL_FROM_TERRACE
    groove_out, groove_bed = groove_in + spec.INTERIOR_CHANNEL_WIDTH, top - spec.INTERIOR_CHANNEL_DEPTH
    profile = [(0.0, 0.0, None), (half - bevel, 0.0, BODY)]
    profile += refine_sweep.arc(half - bevel, bevel, bevel, -90, 0, BODY)
    profile += _chamfer((half, top - lip), (half - lip, top))
    lining = [
        (half - lip, top, BODY), (half - spec.COPPER_SETBACK, top, COPPER), (outer, top, COPPER), (outer, bed, CHANNEL_LIGHT),
        (inner, bed, CHANNEL_LIGHT), (inner, bed + spec.SLIT_STRIP_HEIGHT, COPPER), (inner, top, BODY),
        (groove_out, top, BODY), (groove_out, groove_bed, BODY), (groove_in, groove_bed, BODY), (groove_in, top, BODY),
    ]
    lining += _terrace_profile()
    return profile + lining[:1], lining


def _only(profile, keep):
    """The profile with every span whose slot fails `keep` left open."""
    return [(r, z, slot if slot is not None and keep(slot) else None) for r, z, slot in profile]


def build(materials, lift):
    """`materials` maps every name in SLOTS, and 'engraving', to a material. Returns the two shells; the lid is raised by `lift`."""
    ordered = [materials[name] for name in SLOTS]
    root = bpy.data.objects.new('Bastion', None)
    bpy.context.collection.objects.link(root)
    shells = []
    for name, (shell, lining), raise_by in (('body', _body_profiles(), 0.0), ('lid', _lid_profiles(), lift)):
        parts = [(name, shell), (f'{name} lining', _only(lining, lambda slot: slot != POLISHED)), (f'{name} edges', _only(lining, lambda slot: slot == POLISHED))]
        for part, profile in parts:
            if all(slot is None for _, _, slot in profile):
                continue
            piece = refine_sweep.sweep(part, profile, ordered, root, spec.BEVEL, spec.HALF)
            piece.location.z = raise_by
        shells.append(bpy.data.objects[name])
    # The rail's strip lights the copper step edges and nothing else directly. A black floor is a mirror at the angle
    # these cameras see it from, and would show the strip as a sheet of light.
    edges = bpy.data.collections.new('strip lit')
    edges.objects.link(bpy.data.objects['body edges'])
    bpy.data.objects['lid lining'].light_linking.receiver_collection = edges
    inner, outer = tick_band()
    refine_ticks.build(root, inner, outer, spec.terrace_height(spec.TICK_TERRACE), materials['body'], materials['engraving'])
    root.rotation_euler.z = math.radians(spec.TURN_DEGREES)
    return shells
