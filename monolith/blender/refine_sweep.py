"""Sweeps a profile of (half-extent, height) points around a square: every part of the cube is a square lathe."""
import math

import bmesh
import bpy

ARC = 4  # segments in each rounded vertical corner
SHARP_ANGLE = math.radians(30.0)
# Corners take this share of each side's u range; u only has to be continuous, not metric.
CORNER_U = 0.1
U_SCALE = 0.4
WELD = 1e-7


def _ring(radius, height, corner):
    points = []
    for quarter in range(4):
        start = quarter * math.pi / 2
        middle = start + math.pi / 4
        cx = math.copysign(radius - corner, math.cos(middle))
        cy = math.copysign(radius - corner, math.sin(middle))
        for step in range(ARC + 1):
            angle = start + step / ARC * math.pi / 2
            points.append((cx + corner * math.cos(angle), cy + corner * math.sin(angle), height))
    return points


def _ring_u():
    values = [(quarter + CORNER_U * step / ARC) * U_SCALE for quarter in range(4) for step in range(ARC + 1)]
    return values + [4 * U_SCALE]


def _profile_v(profile):
    lengths = [0.0]
    for (r0, z0, _), (r1, z1, _) in zip(profile, profile[1:]):
        lengths.append(lengths[-1] + math.hypot(r1 - r0, z1 - z0))
    return lengths


def finish(bm, name, materials, parent):
    """Shared tail for every mesh in the cube: weld, face outward, smooth except across real edges."""
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=WELD)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for face in bm.faces:
        face.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.set_sharp_from_angle(angle=SHARP_ANGLE)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for material in materials:
        mesh.materials.append(material)
    obj.parent = parent
    return obj


def sweep(name, profile, materials, parent, bevel=0.0, half=0.0):
    """`profile` is [(half-extent, height, slot)]: slot is the material of the span to the next point, None leaves
    it open. `bevel` rounds the vertical corners of rings at `half` and fades to a mitre further in."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UV')
    rings = [[bm.verts.new(p) for p in _ring(r, z, max(0.0, bevel - (half - r)))] for r, z, _ in profile]
    us, vs = _ring_u(), _profile_v(profile)
    count = 4 * (ARC + 1)
    for j, (_, _, slot) in enumerate(profile[:-1]):
        if slot is None:
            continue
        for i in range(count):
            k = (i + 1) % count
            face = bm.faces.new((rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]))
            face.material_index = slot
            for loop, coordinate in zip(face.loops, ((us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1]))):
                loop[uv].uv = coordinate
    return finish(bm, name, materials, parent)


def arc(centre_r, centre_z, radius, start_degrees, end_degrees, slot, segments=ARC):
    """Profile points of a rounded horizontal edge, excluding its first point."""
    points = []
    for step in range(1, segments + 1):
        angle = math.radians(start_degrees + (end_degrees - start_degrees) * step / segments)
        points.append((centre_r + radius * math.cos(angle), centre_z + radius * math.sin(angle), slot))
    return points
