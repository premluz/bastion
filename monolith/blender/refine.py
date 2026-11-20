"""
Bastion refine pass v04 (Cycles): the 0.4 m desk cube, closed or with its lid lifted.

  Blender -b --factory-startup -P refine.py -- --state closed --shot hero --out /path/a_closed_wide.png

Every run prints MEASURE lines: the cube's proportions from its meshes, then the frame's face brightness as
displayed and the slit's glow. --probe does the same on a small, quick frame.
"""
import argparse
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import refine_cube  # noqa: E402
import refine_materials  # noqa: E402
import refine_probe  # noqa: E402
import refine_spec as spec  # noqa: E402
import refine_stage  # noqa: E402

# Emission of the hidden strips. The channel's bed is lit in both states; the well only under a lifted lid.
CHANNEL_CLOSED, CHANNEL_OPEN, WELL_STRENGTH = 5.0, 0.8, 0.7
SHOTS = ('hero', *refine_stage.MACROS)
PROBE_SIZE, PROBE_SAMPLES = (1280, 720), 128
# The light reaches the camera only after several bounces between copper walls.
BOUNCES = 24
CLAMP_INDIRECT = 20.0


def options():
    parser = argparse.ArgumentParser(description='Render a Bastion refine still')
    parser.add_argument('--state', default='closed', choices=('closed', 'open'))
    parser.add_argument('--shot', default='hero', choices=SHOTS)
    parser.add_argument('--out', required=True, help='PNG path')
    parser.add_argument('--width', type=int, default=2560)
    parser.add_argument('--height', type=int, default=1440)
    parser.add_argument('--samples', type=int, default=1024)
    parser.add_argument('--probe', action='store_true', help='render a small, quick frame')
    parser.add_argument('--save', help='also save the scene as a .blend at this path')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])


def configure_render(scene, opts):
    scene.render.engine = 'CYCLES'
    preferences = bpy.context.preferences.addons['cycles'].preferences
    preferences.compute_device_type = 'METAL'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    cycles = scene.cycles
    cycles.device = 'GPU'
    cycles.samples = PROBE_SAMPLES if opts.probe else opts.samples
    cycles.use_denoising = True
    cycles.max_bounces = cycles.glossy_bounces = BOUNCES
    cycles.sample_clamp_indirect = CLAMP_INDIRECT
    width, height = PROBE_SIZE if opts.probe else (opts.width, opts.height)
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.filepath = opts.out
    scene.view_settings.view_transform = 'AgX'
    set_format(scene, 'PNG', '16')


def set_format(scene, file_format, depth):
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth = file_format, 'RGB', depth


def render_and_measure(scene, camera, opts, lift):
    """The still as displayed, plus the same frame in scene-linear light for the glow's colour."""
    bpy.ops.render.render(write_still=True)
    linear = os.path.splitext(opts.out)[0] + '.linear.exr'
    set_format(scene, 'OPEN_EXR', '32')
    bpy.data.images['Render Result'].save_render(linear, scene=scene)
    set_format(scene, 'PNG', '16')
    refine_probe.geometry()
    refine_probe.report(scene, camera, opts.out, linear, lift)
    os.remove(linear)


def main():
    opts = options()
    is_open = opts.state == 'open'
    lift = spec.LID_LIFT if is_open else 0.0
    scene = bpy.context.scene
    scene.name = f'{opts.state}_{opts.shot}'
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    configure_render(scene, opts)
    materials = refine_materials.cube_set(CHANNEL_OPEN if is_open else CHANNEL_CLOSED, WELL_STRENGTH if is_open else 0.0, is_open)
    shells = refine_cube.build(materials, lift)
    refine_stage.build_lights([*shells, refine_stage.build_sweep()])
    refine_stage.set_world(scene)
    # A saved scene carries every camera; the one asked for is built last, which leaves it active.
    others = [shot for shot in SHOTS if shot != opts.shot] if opts.save else []
    for shot in (*others, opts.shot):
        camera = refine_stage.hero_camera(scene) if shot == 'hero' else refine_stage.macro_camera(scene, shot, lift)
    if opts.save:
        bpy.ops.wm.save_as_mainfile(filepath=opts.save)
    render_and_measure(scene, camera, opts, lift)


main()
