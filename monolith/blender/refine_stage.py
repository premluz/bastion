"""The set for the refine pass: a dark sweep, one graded softbox, one strip, the rims and two lights for the floor
alone. The cameras are in refine_cameras."""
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
STRIP = ((1.2, -1.2, 0.6), (0.0, 0.0, 0.3), 0.05, 1.2, 14.0, 1.0, 'Y')
# Narrow rims for the outline, on the shells only. All stand behind the cube, so the two front faces are turned
# away from them and only the edges' rounding answers: high and to either side for the front top edges, where the
# top face is far off its own mirror angle, and behind and left of the left corner, edge-on to the dark face, where the
# middle of that corner's rounding mirrors it to the lens.
RIMS = {
    'rim top left': ((-0.8, 1.2, 1.78), (0.0, 0.0, 0.4), 0.06, 0.6, 90.0, 1.0, 'Y'),
    'rim top right': ((0.8, 1.2, 1.78), (0.0, 0.0, 0.4), 0.06, 0.6, 90.0, 1.0, 'Y'),
    'rim left': ((-1.68, 1.4, 0.2), (-0.283, 0.0, 0.2), 0.5, 0.4, 10.0, 1.0, 'Y'),
    # The dark face's lift: a dim panel near the direction that face mirrors to the wide camera.
    'fill left': ((-2.0, -0.3, 0.2), (0.0, 0.0, 0.2), 0.6, 0.4, 0.6, 1.0, 'X'),
    # Cards lying on the floor either side. A camera above the cube sees its side faces mirror the floor, which is
    # black; these stand in for a lit floor, so both faces carry a sheen that is strongest at their feet.
    'apron left': ((-0.85, -0.25, 0.002), (-0.85, -0.25, 1.0), 1.0, 1.2, 1.2, 0.2, 'X'),
    'apron right': ((0.85, -0.25, 0.002), (0.85, -0.25, 1.0), 1.0, 1.2, 0.4, 0.2, 'X'),
}
# A soft pool on the wall behind the cube: (position, aim, watts, cone degrees)
BACKDROP = ((0.0, 0.7, 2.6), (0.0, 3.4, 0.55), 4500.0, 46.0)

# The floor alone is lit by these two, so the cube stands on something: a broad cool panel overhead, which the cube
# shades into a soft contact shadow, and a warm ring outside the faces for the slit's spill. The slit's own
# light leaves it within 25 degrees of level and lands a metre away, too thin to see.
# (height, watts, cone degrees, source radius): a pool round the cube that never reaches the wall
FLOOR_FILL = (2.4, 1000.0, 50.0, 0.6)
# (height above the floor, distance outside the faces, length, width, watts, kelvin)
SPILL = (0.26, 0.03, 0.36, 0.03, 5.0, 2400.0)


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
    # A panel is a light, not a thing on the set: the cards on the floor would otherwise shade the floor's own fill
    # and show in it as pale rectangles. Everything a panel is meant to light is metal.
    panel.visible_camera = panel.visible_shadow = panel.visible_diffuse = False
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


def set_world(scene):
    world = bpy.data.worlds.new('Studio Black')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    scene.world = world
