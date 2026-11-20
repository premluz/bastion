"""
Offline render of the Bastion cube (Cycles). Geometry comes from `pnpm blender:export` (cubes.json beside this file).

  Blender -b --factory-startup -P scene.py -- --material carbon --camera wide --out /path/render.png

Add --save scene.blend to keep an editable scene. Run with --help after the `--` for every option.
"""
import argparse
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import cube  # noqa: E402
import materials  # noqa: E402
import stage  # noqa: E402

BLOOM_THRESHOLD = 1.5
BLOOM_SIZE = 0.22


def options():
    parser = argparse.ArgumentParser(description='Render the Bastion cube')
    parser.add_argument('--material', default='carbon', choices=sorted(materials.BODIES))
    parser.add_argument('--variant', default='chevron-keystone', help='seam layout id, as in the live cube')
    parser.add_argument('--camera', default='wide', choices=sorted(stage.CAMERAS))
    parser.add_argument('--floor', default='satin', choices=['none', *sorted(stage.FLOORS)])
    parser.add_argument('--walls', action='store_true', help='two dark walls behind the cube')
    parser.add_argument('--float', dest='gap', type=float, default=0.0, help='gap between cube and floor, model units')
    parser.add_argument('--turn', type=float, default=0.0, help='degrees the cube is turned about its vertical axis')
    parser.add_argument('--bevel', type=float, default=0.0012, help='edge chamfer width; the cube spans 2')
    parser.add_argument('--seam', type=float, default=20.0, help='emission strength of the light inside the seams')
    parser.add_argument('--light', type=float, default=1.0, help='multiplies every studio light')
    parser.add_argument('--bloom', type=float, default=0.3, help='glow around the seam light; 0 turns it off')
    parser.add_argument('--samples', type=int, default=384)
    parser.add_argument('--width', type=int, default=1920)
    parser.add_argument('--height', type=int, default=1080)
    parser.add_argument('--out', required=True, help='PNG path')
    parser.add_argument('--save', help='also save the scene as a .blend at this path')
    arguments = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return parser.parse_args(arguments)


def configure_render(scene, opts):
    scene.render.engine = 'CYCLES'
    preferences = bpy.context.preferences.addons['cycles'].preferences
    preferences.compute_device_type = 'METAL'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    scene.cycles.device = 'GPU'
    scene.cycles.samples = opts.samples
    scene.cycles.use_denoising = True
    # Mirror metal beside a slot of light needs more bounces than the default to carry the glow between pieces.
    scene.cycles.max_bounces = 16
    scene.cycles.glossy_bounces = 12
    scene.cycles.transmission_bounces = 16
    scene.render.resolution_x, scene.render.resolution_y = opts.width, opts.height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = opts.out
    scene.view_settings.view_transform = 'AgX'
    world = bpy.data.worlds.new('Black')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    scene.world = world


def add_bloom(scene, strength):
    tree = bpy.data.node_groups.new('BastionGlow', 'CompositorNodeTree')
    tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    layers = tree.nodes.new('CompositorNodeRLayers')
    layers.scene = scene
    glare = tree.nodes.new('CompositorNodeGlare')
    glare.inputs['Type'].default_value = 'Bloom'
    glare.inputs['Threshold'].default_value = BLOOM_THRESHOLD
    glare.inputs['Strength'].default_value = strength
    glare.inputs['Size'].default_value = BLOOM_SIZE
    output = tree.nodes.new('NodeGroupOutput')
    tree.links.new(layers.outputs['Image'], glare.inputs['Image'])
    tree.links.new(glare.outputs['Image'], output.inputs['Image'])
    scene.compositing_node_group = tree


def main():
    opts = options()
    scene = bpy.context.scene
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    configure_render(scene, opts)
    root = cube.build_cube(os.path.join(HERE, 'cubes.json'), opts.variant, opts.bevel, materials.BODIES[opts.material](),
                           materials.core(opts.seam * materials.CORE_SHARE.get(opts.material, 1.0)))
    root.rotation_euler.z = math.radians(opts.turn)
    stage.build_room(opts.floor, opts.walls, -1.0 - opts.gap)
    stage.build_lights((0, 0, 0), opts.light)
    stage.build_camera(scene, opts.camera)
    if opts.bloom > 0:
        add_bloom(scene, opts.bloom)
    if opts.save:
        bpy.ops.wm.save_as_mainfile(filepath=opts.save)
    bpy.ops.render.render(write_still=True)


main()
