"""
Bastion hero stills (Cycles): one black cube, one level slit of warm light.

  Blender -b --factory-startup -P hero.py -- --variation A_base --out /path/bastion_A_base.png

--probe renders a small linear image and prints the brightness of the faces, slit and background instead of a still.
"""
import argparse
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import hero_cube  # noqa: E402
import hero_materials  # noqa: E402
import hero_stage  # noqa: E402

BASE = {
    'camera': 'three-quarter', 'turn': 45.0, 'material': 'stone', 'slit': 0.38, 'glow': 1.0,
    'studio': 'dark', 'water': False, 'lift': 0.0, 'drop': 0.0,
}
VARIATIONS = {
    'A_base': {},
    'B1_lowcam': {'camera': 'low'},
    'B2_front': {'camera': 'front', 'turn': 0.0, 'drop': 4.0},
    'B3_aluminium': {'material': 'aluminium'},
    'B4_slit25': {'slit': 0.25},
    'B4_slit50': {'slit': 0.50},
    'B5_off': {'glow': 0.0},
    'B5_dim': {'glow': 0.25},
    'B6_light': {'studio': 'pale'},
    'B7_water': {'water': True},
    'B8_lifted': {'lift': 0.14},
}
# Emission of the slit at full: low enough that the core keeps its copper colour and does not clip to white.
SLIT_STRENGTH = 3.5
# studio: (sweep colour, sweep roughness, overhead scale, rim scale, air colour, air strength, exposure stops)
STUDIOS = {
    'dark': ((0.013, 0.013, 0.013, 1.0), 0.45, 1.0, 1.0, (0.0, 0.0, 0.0, 1.0), 0.0, 0.0),
    'pale': (hero_materials.PLASTER, 0.7, 1.0, 0.0, (1.0, 0.94, 0.86, 1.0), 0.6, -1.3),
}
PROBE_SIZE = (640, 360)
PROBE_RADIUS = 4


def options():
    parser = argparse.ArgumentParser(description='Render a Bastion hero still')
    parser.add_argument('--variation', default='A_base', choices=sorted(VARIATIONS))
    parser.add_argument('--out', required=True, help='PNG path (EXR in --probe)')
    parser.add_argument('--width', type=int, default=2560)
    parser.add_argument('--height', type=int, default=1440)
    parser.add_argument('--samples', type=int, default=768)
    parser.add_argument('--transparent', action='store_true', help='the cube alone on a transparent background')
    parser.add_argument('--probe', action='store_true', help='measure brightness instead of rendering a still')
    parser.add_argument('--save', help='also save the scene as a .blend at this path')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])


def configure_render(scene, opts, exposure):
    scene.render.engine = 'CYCLES'
    preferences = bpy.context.preferences.addons['cycles'].preferences
    preferences.compute_device_type = 'METAL'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    scene.cycles.device = 'GPU'
    scene.cycles.samples = 64 if opts.probe else opts.samples
    scene.cycles.use_denoising = True
    width, height = PROBE_SIZE if opts.probe else (opts.width, opts.height)
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    settings = scene.render.image_settings
    settings.file_format = 'OPEN_EXR' if opts.probe else 'PNG'
    settings.color_mode = 'RGBA'
    settings.color_depth = '32' if opts.probe else '16'
    scene.render.film_transparent = opts.transparent
    scene.render.filepath = opts.out
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = exposure


def probe(scene, camera, path, slit):
    """Mean linear brightness at named points of the frame, read back from the rendered EXR."""
    image = bpy.data.images.load(path)
    width, height = image.size
    pixels = list(image.pixels)
    points = {
        'top': (0, 0, 1), 'right face': (0.5, -0.5, -0.3), 'left face': (-0.5, -0.5, -0.3),
        'floor in front': (0, -3.5, -1), 'floor behind': (0, 4, -1), 'floor far left': (-3, 2, -1),
        'backdrop above': (0, 10.5, 0.7), 'backdrop corner': (4.6, 10.5, 0.7),
        'slit': (0.0, -1.414 + hero_cube.SLIT_DEPTH, slit),
    }
    levels = {}
    for name, point in points.items():
        view = world_to_camera_view(scene, camera, Vector(point))
        cx, cy = int(view.x * width), int(view.y * height)
        total, count = 0.0, 0
        for y in range(max(0, cy - PROBE_RADIUS), min(height, cy + PROBE_RADIUS + 1)):
            for x in range(max(0, cx - PROBE_RADIUS), min(width, cx + PROBE_RADIUS + 1)):
                offset = (y * width + x) * 4
                total += 0.2126 * pixels[offset] + 0.7152 * pixels[offset + 1] + 0.0722 * pixels[offset + 2]
                count += 1
        if count == 0:
            raise RuntimeError(f"Probe point '{name}' is outside the frame")
        levels[name] = total / count
        print(f'PROBE {name}: {levels[name]:.5f}')
    print(f"PROBE top / right face: {levels['top'] / levels['right face']:.2f}")


def main():
    opts = options()
    look = {**BASE, **VARIATIONS[opts.variation]}
    colour, roughness, overhead, rim, air, air_strength, exposure = STUDIOS[look['studio']]
    scene = bpy.context.scene
    scene.name = opts.variation
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    configure_render(scene, opts, exposure)
    hairline = hero_materials.copper() if look['lift'] > 0 else None
    hero_cube.build(look['slit'], look['lift'], look['turn'], hero_materials.BODIES[look['material']](),
                    hero_materials.slit(SLIT_STRENGTH * look['glow']), hairline)
    sweep = hero_stage.build_sweep(hero_materials.sweep(colour, roughness), look['drop'])
    sweep.hide_render = opts.transparent
    if look['water'] and not opts.transparent:
        hero_stage.build_water(hero_materials.water())
    hero_stage.build_lights(overhead, rim)
    hero_stage.set_world(scene, air, air_strength)
    slit = hero_cube.slit_height(look['slit'])
    camera = hero_stage.build_camera(scene, look['camera'], slit)
    if not opts.probe:
        hero_stage.add_glare(scene)
    if opts.save:
        bpy.ops.wm.save_as_mainfile(filepath=opts.save)
    bpy.ops.render.render(write_still=True)
    if opts.probe:
        probe(scene, camera, opts.out, slit)


main()
