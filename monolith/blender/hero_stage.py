"""The studio for the hero stills. The camera stands on the -y axis and looks along +y; the cube turns, not the room."""
import math

import bpy
from mathutils import Vector

FLOOR = -1.0
# The sweep: a floor that curves up into a wall with no line between them.
SWEEP_WIDTH = 120.0
SWEEP_FRONT = -40.0
SWEEP_CURVE_START = 4.5
SWEEP_RADIUS = 6.0
SWEEP_TOP = 26.0
SWEEP_STEPS = 24

# (position, size x, size y, watts). Forward and to the right of the cube: the right face is the lit one, the left
# falls away, and the top takes about twice the light of the lit side.
OVERHEAD = ((1.6, -4.8, 7.0), 8.0, 8.0, 1700.0)
# Behind and low, faint: it draws the top's far edges out of the background and nothing else.
RIM = ((0.0, 6.0, 2.6), 7.0, 0.8, 12.0)

CAMERA_DISTANCE = 20.0
LENS = 100.0
SENSOR = 36.0
# Height the frame is centred on: a little below the cube's middle, leaving room for its reflection.
FRAME_CENTRE = -0.15
# name: (camera height, projection). The lens stays level and the frame is shifted, so verticals stay parallel.
CAMERAS = {'three-quarter': (3.6, 'PERSP'), 'low': (None, 'PERSP'), 'front': (0.0, 'ORTHO')}
ORTHO_SCALE = 6.4

WATER_DEPTH = 0.004
GLARE_MIX = 0.08
GLARE_THRESHOLD = 1.0


def build_sweep(material, drop=0.0):
    """`drop` lowers the floor out of an elevation's frame, leaving the wall as a plain backdrop."""
    floor = FLOOR - drop
    profile = [(SWEEP_FRONT, floor), (SWEEP_CURVE_START, floor)]
    for step in range(1, SWEEP_STEPS + 1):
        angle = (step / SWEEP_STEPS) * (math.pi / 2)
        profile.append((SWEEP_CURVE_START + SWEEP_RADIUS * math.sin(angle), floor + SWEEP_RADIUS * (1 - math.cos(angle))))
    profile.append((SWEEP_CURVE_START + SWEEP_RADIUS, SWEEP_TOP))
    half = SWEEP_WIDTH / 2
    vertices = [(x, y, z) for y, z in profile for x in (-half, half)]
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(profile) - 1)]
    mesh = bpy.data.meshes.new('sweep')
    mesh.from_pydata(vertices, [], faces)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    sweep = bpy.data.objects.new('sweep', mesh)
    bpy.context.collection.objects.link(sweep)
    sweep.data.materials.append(material)
    return sweep


def build_water(material):
    bpy.ops.mesh.primitive_plane_add(size=SWEEP_WIDTH, location=(0, 0, FLOOR + WATER_DEPTH))
    water = bpy.context.active_object
    water.name = 'water'
    water.data.materials.append(material)
    return water


def _area(name, spec, scale):
    position, width, height, watts = spec
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'RECTANGLE'
    data.size, data.size_y = width, height
    data.energy = watts * scale
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.location = position
    light.rotation_euler = (Vector((0, 0, 0.4)) - light.location).to_track_quat('-Z', 'Y').to_euler()
    light.visible_camera = False
    return light


def build_lights(overhead, rim):
    _area('overhead', OVERHEAD, overhead)
    _area('rim', RIM, rim)


def build_camera(scene, preset, slit):
    if preset not in CAMERAS:
        raise ValueError(f"Unknown camera '{preset}'; choose from {', '.join(CAMERAS)}")
    height, projection = CAMERAS[preset]
    height = slit if height is None else height
    data = bpy.data.cameras.new(preset)
    data.type = projection
    data.lens, data.sensor_width, data.ortho_scale = LENS, SENSOR, ORTHO_SCALE
    if projection == 'PERSP':
        # Shift is a share of the sensor's width: slide the frame until FRAME_CENTRE sits in its middle.
        data.shift_y = LENS * (FRAME_CENTRE - height) / CAMERA_DISTANCE / SENSOR
    camera = bpy.data.objects.new(f'camera.{preset}', data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, -CAMERA_DISTANCE, height)
    camera.rotation_euler = (math.pi / 2, 0.0, 0.0)
    scene.camera = camera
    return camera


def add_glare(scene, mix=GLARE_MIX):
    """Fog glow at a low mix: enough to soften the slit's edge, never a halo."""
    tree = bpy.data.node_groups.new('BastionHeroGlare', 'CompositorNodeTree')
    tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    layers, glare, output = tree.nodes.new('CompositorNodeRLayers'), tree.nodes.new('CompositorNodeGlare'), tree.nodes.new('NodeGroupOutput')
    layers.scene = scene
    glare.inputs['Type'].default_value = 'Fog Glow'
    glare.inputs['Threshold'].default_value = GLARE_THRESHOLD
    glare.inputs['Strength'].default_value = mix
    tree.links.new(layers.outputs['Image'], glare.inputs['Image'])
    tree.links.new(glare.outputs['Image'], output.inputs['Image'])
    scene.compositing_node_group = tree


def set_world(scene, colour, strength):
    world = bpy.data.worlds.new('Studio Air')
    world.use_nodes = True
    background = world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = colour
    background.inputs['Strength'].default_value = strength
    scene.world = world
