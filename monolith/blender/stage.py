"""The room the cube sits in: floor, walls, lights and camera. Ray traced, so everything here shows up in the cube."""
import math

import bpy
from mathutils import Vector

FLOORS = {  # roughness of a black floor; lower is closer to a mirror
    'mirror': 0.04, 'gloss': 0.12, 'satin': 0.3,
}
ROOM = 14.0
WALL_GREY = 0.012

# name: (position, size x, size y, watts). Placed by mirror geometry for the low `hero` camera: each standing strip is
# where a side face reflects it as a band a third of the way across; the back softbox is set so its top edge falls
# across the top face; the overhead one lights the floor and the non-metal bodies.
LIGHTS = {
    'strip.left': ((-6.7, -6.5, 1.6), 0.45, 6.0, 45.0),
    'strip.right': ((6.5, 6.7, 1.6), 0.35, 6.0, 36.0),
    'soft.back': ((-7.0, 7.0, 0.7), 7.0, 2.6, 60.0),
    'soft.top': ((1.0, -1.0, 7.5), 5.0, 5.0, 18.0),
    'strip.rim': ((7.5, -1.0, 2.5), 0.25, 5.0, 24.0),
    # Outside every mirror direction of the visible faces, so chrome ignores it while stone and satin bodies get a key.
    'soft.key': ((-3.0, -6.0, 6.0), 4.0, 4.0, 160.0),
}

# name: (position, target, focal length mm, f-stop or None for everything sharp)
CAMERAS = {
    'app': ((7.4, -7.4, 6.1), (0, 0, 0), 92.0, None),
    'hero': ((8.6, -8.6, 2.1), (0, 0, 0.05), 85.0, 8.0),
    'edge': ((3.2, -3.4, 2.3), (0.95, -0.95, 0.75), 100.0, 4.0),
    'seam': ((2.6, -4.2, 0.9), (0.6, -1.0, 0.1), 110.0, 3.2),
}


def _aim(obj, target):
    """Points the object's -Z (a camera's view, a light's beam) at the target, keeping its Y as upright as possible."""
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def _surface(name, colour, roughness):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (colour, colour, colour, 1.0)
    shader.inputs['Roughness'].default_value = roughness
    return material


def _plane(name, location, rotation, material):
    bpy.ops.mesh.primitive_plane_add(size=ROOM * 4, location=location, rotation=rotation)
    plane = bpy.context.active_object
    plane.name = name
    plane.data.materials.append(material)
    return plane


def build_room(floor, walls, floor_height):
    if floor != 'none':
        if floor not in FLOORS:
            raise ValueError(f"Unknown floor '{floor}'; choose from none, {', '.join(FLOORS)}")
        _plane('floor', (0, 0, floor_height), (0, 0, 0), _surface('Floor', WALL_GREY, FLOORS[floor]))
    if walls:
        wall = _surface('Wall', WALL_GREY, 0.6)
        # Behind the cube as the cameras see it: they all look from +x, -y.
        _plane('wall.back', (0, ROOM, 0), (math.pi / 2, 0, 0), wall)
        _plane('wall.side', (-ROOM, 0, 0), (0, math.pi / 2, 0), wall)


def build_lights(target, scale):
    for name, (position, width, height, watts) in LIGHTS.items():
        data = bpy.data.lights.new(name, 'AREA')
        data.shape = 'RECTANGLE'
        data.size, data.size_y = width, height
        data.energy = watts * scale
        light = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(light)
        light.location = position
        _aim(light, target)


def build_camera(scene, preset):
    if preset not in CAMERAS:
        raise ValueError(f"Unknown camera '{preset}'; choose from {', '.join(CAMERAS)}")
    position, target, lens, fstop = CAMERAS[preset]
    data = bpy.data.cameras.new(preset)
    data.lens = lens
    camera = bpy.data.objects.new(f'camera.{preset}', data)
    scene.collection.objects.link(camera)
    aim = Vector(target)
    camera.location = Vector(position)
    _aim(camera, aim)
    if fstop is not None:
        data.dof.use_dof = True
        data.dof.focus_distance = (aim - camera.location).length
        data.dof.aperture_fstop = fstop
    scene.camera = camera
