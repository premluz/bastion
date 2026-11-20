"""The Bastion cube as real geometry: pieces united from their exported cells, bevelled, around a light core."""
import json
import math

import bmesh
import bpy

# A hairline chamfer: wide enough to catch a highlight in a close-up, narrow enough to stay a precise edge. It keeps
# the body's own finish: polished against blasted faces, it mirrored the dark room and split each edge into two lines.
BEVEL_SEGMENTS = 4
BEVEL_ANGLE = math.radians(30)
COPLANAR_ANGLE = math.radians(0.5)
# The light sits this far behind the faces, so a seam is a lit slot with depth rather than a painted line.
CORE_RECESS = 0.03


def to_blender(point):
    """The model is y-up; Blender is z-up."""
    return (point[0], -point[2], point[1])


def _apply(obj, modifier):
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def _cell_object(name, loops):
    index, vertices, faces = {}, [], []
    for loop in loops:
        face = []
        for point in loop:
            key = tuple(round(c, 6) for c in point)
            if key not in index:
                index[key] = len(vertices)
                vertices.append(to_blender(point))
            if index[key] not in face:
                face.append(index[key])
        if len(face) >= 3:
            faces.append(face)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def _piece_object(piece):
    cells = [_cell_object(f"{piece['id']}.{i}", loops) for i, loops in enumerate(piece['cells'])]
    body = cells[0]
    for other in cells[1:]:
        union = body.modifiers.new('union', 'BOOLEAN')
        union.operation = 'UNION'
        union.solver = 'EXACT'
        union.object = other
        _apply(body, union)
        bpy.data.objects.remove(other, do_unlink=True)
    body.name = f"piece.{piece['id']}"
    _merge_coplanar(body.data)
    return body


def _merge_coplanar(mesh):
    """A union leaves each flat face in fragments; whole faces are what bevel and shade cleanly."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_limit(bm, angle_limit=COPLANAR_ANGLE, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()


def _bevel(obj, width, segments=BEVEL_SEGMENTS):
    obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
    if width <= 0:
        return
    bevel = obj.modifiers.new('edge', 'BEVEL')
    bevel.width = width
    bevel.segments = segments
    bevel.limit_method = 'ANGLE'
    bevel.angle_limit = BEVEL_ANGLE
    # Keeps the large faces flat while the chamfer itself turns smoothly.
    bevel.harden_normals = True
    _apply(obj, bevel)


def build_cube(path, variant, bevel, body_material, core_material):
    """Centred on the origin, spanning 2. Returns the parent empty; pieces and core are its children."""
    with open(path, encoding='utf-8') as source:
        cubes = json.load(source)
    if variant not in cubes:
        raise ValueError(f"Unknown seam layout '{variant}'; exported layouts: {', '.join(cubes)}")
    root = bpy.data.objects.new('BastionCube', None)
    bpy.context.collection.objects.link(root)
    for piece in cubes[variant]['pieces']:
        obj = _piece_object(piece)
        # A union leaves an empty material slot behind, and faces on an empty slot render as default grey.
        obj.data.materials.clear()
        obj.data.materials.append(body_material)
        _bevel(obj, bevel)
        obj.parent = root
    bpy.ops.mesh.primitive_cube_add(size=2 * (1 - CORE_RECESS))
    core = bpy.context.active_object
    core.name = 'core'
    core.data.materials.append(core_material)
    core.parent = root
    return root
