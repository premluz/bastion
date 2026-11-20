"""Index marks: V-grooves engraved in a strip of terrace floor, every tenth one longer, like the dial of a vault."""
import bmesh

import refine_spec as spec
import refine_sweep

FLOOR, GROOVE = 0, 1
# Run-out of a groove's end, so the cut ends in a short ramp instead of a wall.
RAMP = 0.00005


def _stations(inner):
    """Positions along a side: three per tick (shoulder, bottom, shoulder), with the tick's reach from the edge."""
    last = int((inner - spec.TICK_END_MARGIN) / spec.TICK_PITCH)
    stations = [(-inner, 0.0)]
    for index in range(-last, last + 1):
        centre = index * spec.TICK_PITCH
        reach = spec.TICK_LENGTH_TENTH if index % 10 == 0 else spec.TICK_LENGTH
        stations += [(centre - spec.TICK_WIDTH / 2, 0.0), (centre, reach), (centre + spec.TICK_WIDTH / 2, 0.0)]
    return stations + [(inner, 0.0)]


def _rows(inner, outer):
    start = inner + spec.TICK_EDGE_GAP
    ends = (start + spec.TICK_LENGTH, start + spec.TICK_LENGTH_TENTH)
    return [inner, start - RAMP, start, ends[0], ends[0] + RAMP, ends[1], ends[1] + RAMP, outer], start


def _depth(reach, row, start):
    return -spec.TICK_DEPTH if reach > 0 and start - 1e-9 <= row <= start + reach + 1e-9 else 0.0


def _strip(bm, turn, inner, outer, height):
    """One side's strip. `turn` quarter-turns it about the cube's axis."""
    rows, start = _rows(inner, outer)
    grid = []
    for along, reach in _stations(inner):
        column = []
        for row in rows:
            x, y, depth = along, -row, _depth(reach, row, start)
            for _ in range(turn):
                x, y = -y, x
            column.append((bm.verts.new((x, y, height + depth)), depth))
        grid.append(column)
    for a, b in zip(grid, grid[1:]):
        for j in range(len(rows) - 1):
            corners = (a[j], a[j + 1], b[j + 1], b[j])
            face = bm.faces.new([vertex for vertex, _ in corners])
            face.material_index = GROOVE if any(depth < 0 for _, depth in corners) else FLOOR


def _corner(bm, sx, sy, inner, outer, height):
    points = [(sx * inner, sy * inner), (sx * outer, sy * inner), (sx * outer, sy * outer), (sx * inner, sy * outer)]
    bm.faces.new([bm.verts.new((x, y, height)) for x, y in points]).material_index = FLOOR


def build(parent, inner, outer, height, floor_material, groove_material):
    """Fills the square band between half-extents `inner` and `outer` that the body's sweep leaves open."""
    bm = bmesh.new()
    for turn in range(4):
        _strip(bm, turn, inner, outer, height)
    for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        _corner(bm, sx, sy, inner, outer, height)
    marks = refine_sweep.finish(bm, 'index marks', [floor_material, groove_material], parent)
    # An open sheet has no outside for the weld's normal pass to find; the floor must face up.
    if marks.data.polygons[0].normal.z < 0:
        marks.data.flip_normals()
    return marks
