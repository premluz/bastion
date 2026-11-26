"""The set for the refine pass: a dark sweep, one graded softbox, one strip, two lights for the floor alone, and the
cameras for the five frames."""
import math

import bpy
from mathutils import Matrix, Vector

import hero_stage
import refine_materials
import refine_spec as spec

# The v01 sweep was drawn round a 2 m cube standing on z = -1; this brings it to the desk cube on z = 0.
SWEEP_SCALE = 0.35
# (position, aim, width, height, strength at one end, share of it left at the other end, axis of that falloff)
SOFTBOX = ((0.0, -0.65, 1.3), (0.0, 0.0, 0.25), 5.0, 2.2, 0.66, 12.5, 'X')
# The strip stands square to the lit face.
STRIP = ((1.2, -1.2, 0.6), (0.0, 0.0, 0.3), 0.05, 1.2, 30.0, 1.0, 'Y')
# Narrow rims for the outline, on the shells only. All stand behind the cube, so the two front faces are turned
# away from them and only the edges' rounding answers: high and to either side for the front top edges, where the
# top face is far off its own mirror angle, and straight behind the left corner, below the top, for its vertical edge.
RIMS = {
    'rim top left': ((-0.8, 1.2, 1.78), (0.0, 0.0, 0.4), 0.06, 0.6, 90.0, 1.0, 'Y'),
    'rim top right': ((0.8, 1.2, 1.78), (0.0, 0.0, 0.4), 0.06, 0.6, 90.0, 1.0, 'Y'),
    'rim left': ((-0.38, 2.0, 0.2), (-0.283, 0.0, 0.2), 0.06, 0.4, 1500.0, 1.0, 'Y'),
    # The dark face's lift: a dim panel near the direction that face mirrors to the wide camera.
    'fill left': ((-2.0, -0.3, 0.2), (0.0, 0.0, 0.2), 0.6, 0.4, 2.5, 1.0, 'X'),
}
# A soft pool on the wall behind the cube: (position, aim, watts, cone degrees)
BACKDROP = ((0.0, 0.7, 2.6), (0.0, 3.4, 0.55), 4500.0, 46.0)

SENSOR = 36.0
# A long lens from far back: at 85 mm and 3.7 m the near corner was drawn 8 % larger than the far ones and the lid
# looked wider than the body. The camera stands this many degrees above the slit, half of v03's 5.3, so it is a shallow V.
HERO_LENS, HERO_DISTANCE, HERO_CENTRE, HERO_ELEVATION = 200.0, 8.7, 0.2, 2.65
HERO_HEIGHT = spec.EDGE * (1 - spec.SLIT_FROM_TOP) + HERO_DISTANCE * math.tan(math.radians(HERO_ELEVATION))
# The floor alone is lit by these two, so the cube stands on something: a broad cool panel overhead, which the cube
# shades into a soft contact shadow, and a warm ring outside the faces for the slit's spill. The slit's own
# light leaves it within 25 degrees of level and lands a metre away, too thin to see.
# (height, watts, cone degrees, source radius): a pool round the cube that never reaches the wall
FLOOR_FILL = (2.4, 5000.0, 50.0, 0.6)
# (height above the floor, distance outside the faces, length, width, watts, kelvin)
SPILL = (0.26, 0.03, 0.36, 0.03, 5.0, 2400.0)
MACRO_FSTOP = 11.0
# On a 36 mm frame, f/11 at these distances holds about 10 mm in focus, and the interior behind the front corner is
# 300 mm deep. The macros keep f/11 and their angle of view on a frame this share of the size, which holds it all.
MACRO_FORMAT = 0.04
# name: (lens on a 36 mm frame, target in cube-local metres, bearing in degrees from the front diagonal, elevation,
# distance, frame shift as a share of its width). Every macro is focused on the front corner.
_CORNER = (-spec.HALF, -spec.HALF, spec.BODY_TOP + spec.SLIT_GAP / 2)
# The open interior, through the gap from just off the front diagonal and nearly level: under 4 degrees the sight lines
# clear the lid and reach the far terraces, whose step edges face the lens.
_STEPS = (-0.05, -0.05, spec.BODY_TOP + 0.007)
_UNDER = (-spec.HALF + 0.03, -spec.HALF + 0.03, spec.LID_BOTTOM + spec.LID_LIFT)
MACROS = {
    'macro_slit': (100.0, _CORNER, 14.0, 7.0, 0.42, 0.0),
    'macro_terrace': (100.0, _STEPS, 25.0, 3.5, 0.62, 0.0),
    'under_lid': (100.0, _UNDER, 10.0, -7.0, 0.55, 0.0),
}


def build_sweep():
    sweep = hero_stage.build_sweep(refine_materials.floor())
    sweep.data.transform(Matrix.Translation((0, 0, SWEEP_SCALE)) @ Matrix.Scale(SWEEP_SCALE, 4))
    return sweep


def _panel(name, spec_row):
    position, aim, width, height, strength, falloff, axis = spec_row
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(-width / 2, -height / 2, 0), (width / 2, -height / 2, 0), (width / 2, height / 2, 0), (-width / 2, height / 2, 0)], [], [(0, 1, 2, 3)])
    panel = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(panel)
    mesh.materials.append(refine_materials.panel_light(name, strength, falloff, axis))
    panel.location = position
    panel.rotation_euler = (Vector(aim) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    panel.visible_camera = False
    return panel


def build_lights(lit):
    """`lit` is what the softbox and strip may light. They are flagged off everything else, the copper lining above
    all: it is fifty times as reflective as the black, and any studio light in the slit drowns the glow from inside."""
    flagged = bpy.data.collections.new('studio lit')
    for obj in lit:
        flagged.objects.link(obj)
    for name, row in (('softbox', SOFTBOX), ('strip', STRIP)):
        _panel(name, row).light_linking.receiver_collection = flagged
    # The rims and the fill are for the cube alone: on the floor they would draw their own streaks.
    shells = bpy.data.collections.new('rim lit')
    for obj in lit[:-1]:
        shells.objects.link(obj)
    for name, row in RIMS.items():
        _panel(name, row).light_linking.receiver_collection = shells
    _floor_lights(lit[-1])
    position, aim, watts, cone = BACKDROP
    data = bpy.data.lights.new('backdrop', 'SPOT')
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size = watts, math.radians(cone), 1.0, 0.3
    light = bpy.data.objects.new('backdrop', data)
    bpy.context.collection.objects.link(light)
    light.location = position
    light.rotation_euler = (Vector(aim) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()


def _floor_lights(sweep):
    """`sweep` is the only thing these light; the cube still shades the panel overhead."""
    floor = bpy.data.collections.new('floor lit')
    floor.objects.link(sweep)
    height, watts, cone, radius = FLOOR_FILL
    fill = bpy.data.lights.new('floor fill', 'SPOT')
    fill.energy, fill.spot_size, fill.spot_blend, fill.shadow_soft_size = watts, math.radians(cone), 1.0, radius
    pool = bpy.data.objects.new('floor fill', fill)
    bpy.context.collection.objects.link(pool)
    pool.location = (0.0, 0.0, height)
    pool.light_linking.receiver_collection = floor
    lights = []
    low, out, length, width, watts, kelvin = SPILL
    for quarter in range(4):
        angle = math.radians(spec.TURN_DEGREES + 90.0 * quarter)
        reach = spec.HALF + out
        lights.append((f'spill {quarter}', (reach * math.cos(angle), reach * math.sin(angle), low), angle, (width, length), watts, kelvin))
    for name, position, turn, (size_x, size_y), watts, kelvin in lights:
        data = bpy.data.lights.new(name, 'AREA')
        data.shape, data.size, data.size_y, data.energy = 'RECTANGLE', size_x, size_y, watts
        if kelvin:
            data.use_temperature, data.temperature = True, kelvin
        light = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(light)
        light.location, light.rotation_euler.z = position, turn
        light.light_linking.receiver_collection = floor


def _camera(scene, name, lens):
    data = bpy.data.cameras.new(name)
    data.lens, data.sensor_width = lens, SENSOR
    camera = bpy.data.objects.new(f'camera.{name}', data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    return camera


def hero_camera(scene):
    """Level lens, shifted frame: the verticals stay parallel and the camera looks down on the slit, so it reads as a V."""
    camera = _camera(scene, 'hero', HERO_LENS)
    camera.data.shift_y = HERO_LENS * (HERO_CENTRE - HERO_HEIGHT) / HERO_DISTANCE / SENSOR
    camera.location = (0.0, -HERO_DISTANCE, HERO_HEIGHT)
    camera.rotation_euler = (math.pi / 2, 0.0, 0.0)
    return camera


def macro_camera(scene, name, lift):
    lens, local, bearing, elevation, distance, shift = MACROS[name]
    turn = Matrix.Rotation(math.radians(spec.TURN_DEGREES), 4, 'Z')
    target = turn @ Vector(local)
    if name == 'under_lid':
        target.z += lift - spec.LID_LIFT
    azimuth, tilt = math.radians(bearing - 90.0), math.radians(elevation)
    offset = Vector((math.cos(azimuth) * math.cos(tilt), math.sin(azimuth) * math.cos(tilt), math.sin(tilt))) * distance
    camera = _camera(scene, name, lens * MACRO_FORMAT)
    camera.data.sensor_width = SENSOR * MACRO_FORMAT
    camera.location = target + offset
    camera.rotation_euler = (-offset).to_track_quat('-Z', 'Y').to_euler()
    camera.data.shift_y = shift
    corner = turn @ Vector(_CORNER)
    camera.data.dof.use_dof = True
    camera.data.dof.aperture_fstop = MACRO_FSTOP
    camera.data.dof.focus_distance = (corner - camera.location).dot(-offset.normalized())
    return camera


def set_world(scene):
    world = bpy.data.worlds.new('Studio Black')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    scene.world = world
