"""The room the cube sits in: floor, walls, lights and camera. Ray traced, so everything here shows up in the cube."""
import math

import bpy
from mathutils import Vector

FLOORS = {  # roughness of the dark surface; lower is closer to a mirror
    'mirror': 0.04, 'gloss': 0.12, 'satin': 0.26, 'matte': 0.5,
}
ROOM = 14.0
WALL_GREY = 0.012
FLOOR_GREY = 0.02
# Slow drift in the surface's polish, so the cube's reflection in it is not a perfect, computer-clean mirror.
FLOOR_DRIFT_SCALE = 1.4
FLOOR_DRIFT = 0.07

# name: (position, width, height, emission, falloff). Panels are lit scrims, not bare lamps: each fades across itself,
# because a gloss body mirrors its lights and a flat rectangle of light reads as a cheap sticker on the face.
#   fall: bright along the bottom edge, fading upward   pool: bright in the centre, fading all round
# The cameras look from +x, -y, low: the top face mirrors the low back, the left face (-y) what stands to the camera's
# left, the right face (+x) what stands to its right. Left is the bright side and right the dim one on purpose.
PANELS = {
    'sweep.back': ((-5.5, 6.5, 1.6), 10.0, 4.5, 1.6, 'pool'),
    'gleam.left': ((-4.2, -5.6, 1.2), 1.4, 6.0, 5.0, 'pool'),
    'glow.right': ((5.6, 3.4, 1.6), 3.0, 4.5, 7.0, 'pool'),
}
# The one hard-ish source, high on the back left: it throws the pool of light and the shadow off to one side, and the
# flakes under the coat spark where they catch it. (position, target, watts, cone degrees, radius)
KEY = ((-5.0, 3.0, 7.5), (0.3, -0.3, -1.0), 4000.0, 50.0, 0.6)

# name: (position, target, focal length mm, f-stop or None for everything sharp)
CAMERAS = {
    'wide': ((10.4, -10.4, 3.1), (0, 0, -0.2), 70.0, 8.0),
    'hero': ((6.4, -7.4, 1.0), (0, 0, 0.0), 85.0, 5.6),
    'app': ((7.4, -7.4, 6.1), (0, 0, 0), 92.0, None),
    'seam': ((2.7, -3.4, 0.62), (1.0, -1.0, 0.42), 100.0, 2.0),
    'edge': ((3.1, -3.3, 1.75), (1.0, -1.0, 1.0), 100.0, 2.0),
}


def _aim(obj, target):
    """Points the object's -Z (a camera's view, a light's beam) at the target, keeping its Y as upright as possible."""
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def _surface(name, colour, roughness, drift=0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (colour, colour, colour, 1.0)
    shader.inputs['Roughness'].default_value = roughness
    if drift > 0:
        noise, polish = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeMapRange')
        noise.inputs['Scale'].default_value = FLOOR_DRIFT_SCALE
        noise.inputs['Detail'].default_value = 5.0
        polish.inputs['To Min'].default_value = roughness - drift
        polish.inputs['To Max'].default_value = roughness + drift
        links.new(noise.outputs['Fac'], polish.inputs['Value'])
        links.new(polish.outputs['Result'], shader.inputs['Roughness'])
    return material


FALLOFFS = ('fall', 'pool')


def _scrim(name, emission, falloff):
    """An emitter that fades across itself; `falloff` picks the coordinate the fade runs along."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    across = nodes.new('ShaderNodeSeparateXYZ')
    links.new(nodes.new('ShaderNodeTexCoord').outputs['Generated'], across.inputs[0])
    if falloff not in FALLOFFS:
        raise ValueError(f"Unknown panel falloff '{falloff}'; choose from {', '.join(FALLOFFS)}")
    if falloff == 'fall':
        distance = across.outputs['Y']
    else:
        # Distance from the panel's centre: 0 there, 1 at the middle of each edge.
        offset, reach, double = nodes.new('ShaderNodeCombineXYZ'), nodes.new('ShaderNodeVectorMath'), nodes.new('ShaderNodeMath')
        reach.operation, double.operation = 'DISTANCE', 'MULTIPLY'
        links.new(across.outputs['X'], offset.inputs['X'])
        links.new(across.outputs['Y'], offset.inputs['Y'])
        links.new(offset.outputs[0], reach.inputs[0])
        reach.inputs[1].default_value = (0.5, 0.5, 0.0)
        links.new(reach.outputs['Value'], double.inputs[0])
        double.inputs[1].default_value = 2.0
        distance = double.outputs[0]
    fade = nodes.new('ShaderNodeMapRange')
    fade.interpolation_type = 'SMOOTHERSTEP'
    fade.inputs['To Min'].default_value, fade.inputs['To Max'].default_value = emission, 0.0
    links.new(distance, fade.inputs['Value'])
    glow, output = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    links.new(fade.outputs['Result'], glow.inputs['Strength'])
    links.new(glow.outputs[0], output.inputs['Surface'])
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
        _plane('floor', (0, 0, floor_height), (0, 0, 0), _surface('Floor', FLOOR_GREY, FLOORS[floor], FLOOR_DRIFT))
    if walls:
        wall = _surface('Wall', WALL_GREY, 0.6)
        # Behind the cube as the cameras see it: they all look from +x, -y.
        _plane('wall.back', (0, ROOM, 0), (math.pi / 2, 0, 0), wall)
        _plane('wall.side', (-ROOM, 0, 0), (0, math.pi / 2, 0), wall)


def build_lights(target, scale):
    for name, (position, width, height, emission, falloff) in PANELS.items():
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=position)
        panel = bpy.context.active_object
        panel.name = name
        panel.scale = (width, height, 1.0)
        panel.data.materials.append(_scrim(name, emission * scale, falloff))
        # The panels show in the cube and the surface, never as objects in the frame.
        panel.visible_camera = False
        _aim(panel, target)
    position, aim, watts, cone, radius = KEY
    data = bpy.data.lights.new('key', 'SPOT')
    data.energy = watts * scale
    data.spot_size, data.spot_blend = math.radians(cone), 1.0
    data.shadow_soft_size = radius
    key = bpy.data.objects.new('key', data)
    bpy.context.collection.objects.link(key)
    key.location = position
    _aim(key, aim)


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
