"""
The final Bastion vault (Cycles): closed, opening, thinking, answering, closing. Beats are in timeline.py.

  Blender -b --factory-startup -P film.py -- --out /path/frames              every frame of the film, as PNGs
  Blender -b --factory-startup -P film.py -- --out /path/open.png --still 6  one frame, at that second
"""
import argparse
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]

import finish  # noqa: E402
import shots  # noqa: E402
import studio  # noqa: E402
import timeline  # noqa: E402
import vault  # noqa: E402

LAST_FRAME = round(timeline.DURATION * timeline.FPS)
FILM_BOUNCES = 5
FILM_NOISE = 0.03


def options():
    parser = argparse.ArgumentParser(description='Render the final Bastion vault film or a still from it')
    parser.add_argument('--out', required=True, help='folder for the frames, or the PNG path with --still')
    parser.add_argument('--still', type=float, help='render only the frame at this second')
    parser.add_argument('--start', type=float, default=0.0, help='first second to render')
    parser.add_argument('--end', type=float, default=timeline.DURATION, help='last second to render')
    parser.add_argument('--width', type=int, default=1920)
    parser.add_argument('--height', type=int, default=1080)
    parser.add_argument('--samples', type=int, default=96)
    parser.add_argument('--save', help='also save the animated scene as a .blend at this path')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])


def configure_render(scene, opts):
    scene.render.engine = 'CYCLES'
    preferences = bpy.context.preferences.addons['cycles'].preferences
    preferences.compute_device_type = 'METAL'
    # Measured on this film: specialised kernels are rebuilt for every frame and cost more than they save.
    preferences.kernel_optimization_level = 'OFF'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    scene.cycles.device = 'GPU'
    scene.cycles.samples = opts.samples
    scene.cycles.use_denoising = True
    # The gap between lid and deck traps light; past a few bounces it adds render time and nothing visible.
    scene.cycles.max_bounces = FILM_BOUNCES
    scene.cycles.adaptive_threshold = FILM_NOISE
    scene.render.use_persistent_data = True
    # A stopped film render picks up where it left off: frames already on disk are kept.
    scene.render.use_overwrite = opts.still is not None
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = opts.width, opts.height, 100
    scene.render.fps = timeline.FPS
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode = 'PNG', 'RGB'
    settings.color_depth = '16' if opts.still is not None else '8'
    scene.view_settings.view_transform = 'AgX'
    scene.frame_start, scene.frame_end = round(opts.start * timeline.FPS), min(LAST_FRAME, round(opts.end * timeline.FPS))


def bake(lid, deck, spill):
    """Keys every moving value on every frame, so the saved scene plays without this script."""
    for frame in range(LAST_FRAME + 1):
        values = timeline.state(frame / timeline.FPS)
        lid.location.z = values['lift']
        lid.keyframe_insert('location', index=2, frame=frame)
        for name in finish.DRIVEN:
            deck[name] = values[name]
            deck.keyframe_insert(f'["{name}"]', frame=frame)
        spill.data.energy = studio.SPILL_WATTS * values['spill']
        spill.data.keyframe_insert('energy', frame=frame)


def main():
    opts = options()
    scene = bpy.context.scene
    scene.name = 'BastionVaultFilm'
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    configure_render(scene, opts)
    root, lid, deck = vault.build(finish.body(), finish.slit(), finish.lines())
    spill = studio.build(scene, root.children)
    bake(lid, deck, spill)
    shots.build(scene)
    if opts.save:
        bpy.ops.wm.save_as_mainfile(filepath=opts.save)
    if opts.still is not None:
        scene.frame_set(round(opts.still * timeline.FPS))
        scene.render.filepath = opts.out
        bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath = os.path.join(opts.out, 'frame_')
        bpy.ops.render.render(animation=True)


main()
