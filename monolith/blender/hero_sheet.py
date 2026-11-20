"""
Contact sheets and the combined scene file for the hero stills.

  Blender -b --factory-startup -P hero_sheet.py -- sheet out.png --columns 3 a.png b.png c.png
  Blender -b --factory-startup -P hero_sheet.py -- combine out.blend a.blend b.blend
"""
import argparse
import sys

import bpy
import numpy

GUTTER = 12


def _pixels(path):
    image = bpy.data.images.load(path)
    # Read the stored display values as they are; a sheet is a paste-up, not a re-grade.
    image.colorspace_settings.name = 'Non-Color'
    width, height = image.size
    data = numpy.empty(width * height * 4, dtype=numpy.float32)
    image.pixels.foreach_get(data)
    return data.reshape(height, width, 4)


def sheet(out, columns, paths):
    tiles = [_pixels(path) for path in paths]
    height, width = tiles[0].shape[:2]
    if any(tile.shape[:2] != (height, width) for tile in tiles):
        raise ValueError('Every image on a sheet must be the same size')
    rows = -(-len(tiles) // columns)
    board = numpy.zeros((rows * height + (rows - 1) * GUTTER, columns * width + (columns - 1) * GUTTER, 4), dtype=numpy.float32)
    board[..., 3] = 1.0
    for index, tile in enumerate(tiles):
        # Image rows run bottom-up, so the first tile goes to the top row.
        row, column = rows - 1 - index // columns, index % columns
        y, x = row * (height + GUTTER), column * (width + GUTTER)
        board[y:y + height, x:x + width] = tile
    image = bpy.data.images.new('sheet', board.shape[1], board.shape[0], alpha=True)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(board.ravel())
    image.filepath_raw, image.file_format = out, 'PNG'
    image.save()


def combine(out, paths):
    """One file, one scene per variation."""
    for path in paths:
        with bpy.data.libraries.load(path, link=False) as (source, target):
            target.scenes = list(source.scenes)
    for scene in list(bpy.data.scenes):
        if scene.name == 'Scene' and len(bpy.data.scenes) > 1:
            bpy.data.scenes.remove(scene)
    bpy.ops.wm.save_as_mainfile(filepath=out)
    print('SCENES', sorted(scene.name for scene in bpy.data.scenes))


def main():
    parser = argparse.ArgumentParser(description='Hero contact sheets and combined scene file')
    parser.add_argument('action', choices=['sheet', 'combine'])
    parser.add_argument('out')
    parser.add_argument('inputs', nargs='+')
    parser.add_argument('--columns', type=int, default=3)
    opts = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    if opts.action == 'sheet':
        sheet(opts.out, opts.columns, opts.inputs)
    else:
        combine(opts.out, opts.inputs)


main()
