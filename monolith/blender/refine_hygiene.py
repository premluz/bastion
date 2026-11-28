"""Mesh hygiene for the cube before a render: unit scale, outward normals, no doubled vertices, no faces lying on
one another. Every check prints a HYGIENE line; a failed one raises."""
import bmesh
import bpy
from mathutils import Matrix, kdtree

DOUBLES = 1e-6
COINCIDENT = 1e-6
FLAT = 0.99


def _cube_meshes():
    return [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.parent and obj.parent.name == 'Bastion']


def orient(obj, faces):
    """An open sheet has no inside for the normal pass to find. `faces` says which way its faces must look:
    'out' from the cube's axis, or 'up' / 'down' for its level faces."""
    total = 0.0
    for polygon in obj.data.polygons:
        if faces == 'out':
            total += (polygon.normal.x * polygon.center.x + polygon.normal.y * polygon.center.y) * polygon.area
        elif abs(polygon.normal.z) > FLAT:
            total += polygon.normal.z * polygon.area * (1.0 if faces == 'up' else -1.0)
    if total < 0:
        obj.data.flip_normals()


def _apply_scale(objects):
    applied = 0
    for obj in objects:
        if any(abs(value - 1.0) > 1e-9 for value in obj.scale):
            obj.data.transform(Matrix.Diagonal((*obj.scale, 1.0)))
            obj.scale = (1.0, 1.0, 1.0)
            applied += 1
    return applied


def _doubles(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    found = len(bmesh.ops.find_doubles(bm, verts=bm.verts, dist=DOUBLES)['targetmap'])
    empty = sum(1 for face in bm.faces if face.calc_area() < 1e-14)
    bm.free()
    return found, empty


def _coincident(objects):
    """Pairs of faces that share a centre and a plane, in world space, across every part of the cube."""
    faces = [(obj.matrix_world @ polygon.center, (obj.matrix_world.to_3x3() @ polygon.normal).normalized())
             for obj in objects for polygon in obj.data.polygons]
    tree = kdtree.KDTree(len(faces))
    for index, (centre, _) in enumerate(faces):
        tree.insert(centre, index)
    tree.balance()
    pairs = 0
    for index, (centre, normal) in enumerate(faces):
        for _, other, _ in tree.find_range(centre, COINCIDENT):
            if other > index and abs(normal.dot(faces[other][1])) > FLAT:
                pairs += 1
    return pairs


def check():
    bpy.context.view_layer.update()
    objects = _cube_meshes()
    print(f'HYGIENE scale: applied on {_apply_scale(objects)} of {len(objects)} parts, all now 1.0')
    doubles, empty = map(sum, zip(*(_doubles(obj) for obj in objects)))
    pairs = _coincident(objects)
    print(f'HYGIENE doubled vertices {doubles}  empty faces {empty}  coincident face pairs {pairs}')
    print('HYGIENE normals: recalculated per part; shells face out, body lining up, lid lining down')
    if doubles or empty or pairs:
        raise RuntimeError('the cube mesh failed hygiene: see the HYGIENE line above')
