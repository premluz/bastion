"""The aura: the light on the underside of the lid's plug. Not an even panel but a field of flowing noise, after the
AuraBeam orb in premlab: a pale core over the cube's axis, amber round it, ember red at the rim, its outline warped
and its body drawn into wisps, so the deck below carries light that looks alive."""
import bpy

import refine_spec as spec

# Core, body and rim of the ember palette, scene-linear.
CORE, BODY, RIM = (1.0, 0.86, 0.68, 1.0), (1.0, 0.65, 0.39, 1.0), (0.92, 0.46, 0.25, 1.0)
# How far the outline is pushed about (metres), and the size of those pushes and of the wisps (features per metre).
WARP, WARP_SCALE, WISP_SCALE = 0.07, 5.0, 4.0
# Wisps: noise below the first value is dark, above the second is full.
WISP_RANGE = (0.3, 0.75)
# Share of the light that is there whatever the wisps do, at the rim and at the core.
FLOOR_RIM, FLOOR_CORE = 0.07, 2.0


def _math(nodes, operation, *values):
    node = nodes.new('ShaderNodeMath')
    node.operation = operation
    for socket, value in enumerate(values):
        node.inputs[socket].default_value = value
    return node


def _noise(nodes, scale, detail, distortion):
    noise = nodes.new('ShaderNodeTexNoise')
    for socket, value in (('Scale', scale), ('Detail', detail), ('Distortion', distortion)):
        noise.inputs[socket].default_value = value
    return noise


def _warped(nodes, links):
    """Object coordinates pushed about by slow noise, so nothing in the field follows the cube's square."""
    coordinates, push = nodes.new('ShaderNodeTexCoord'), _noise(nodes, WARP_SCALE, 2.0, 0.6)
    centre, scale, moved = (nodes.new('ShaderNodeVectorMath') for _ in range(3))
    centre.operation, scale.operation, moved.operation = 'SUBTRACT', 'SCALE', 'ADD'
    centre.inputs[1].default_value = (0.5, 0.5, 0.5)
    scale.inputs['Scale'].default_value = 2.0 * WARP
    links.new(coordinates.outputs['Object'], push.inputs['Vector'])
    links.new(push.outputs['Color'], centre.inputs[0])
    links.new(centre.outputs['Vector'], scale.inputs[0])
    links.new(coordinates.outputs['Object'], moved.inputs[0])
    links.new(scale.outputs['Vector'], moved.inputs[1])
    return moved.outputs['Vector']


def material(strength):
    aura = bpy.data.materials.new('Aura')
    aura.use_nodes = True
    nodes, links = aura.node_tree.nodes, aura.node_tree.links
    nodes.clear()
    position = _warped(nodes, links)
    # Depth: 1 over the axis, 0 at the faces.
    reach, depth = nodes.new('ShaderNodeVectorMath'), nodes.new('ShaderNodeMapRange')
    reach.operation, depth.interpolation_type = 'LENGTH', 'SMOOTHSTEP'
    depth.inputs['From Min'].default_value, depth.inputs['From Max'].default_value = spec.HALF, 0.0
    links.new(position, reach.inputs[0])
    links.new(reach.outputs['Value'], depth.inputs['Value'])
    wisp_noise, wisps = _noise(nodes, WISP_SCALE, 2.0, 1.4), nodes.new('ShaderNodeMapRange')
    wisps.interpolation_type = 'SMOOTHSTEP'
    wisps.inputs['From Min'].default_value, wisps.inputs['From Max'].default_value = WISP_RANGE
    links.new(position, wisp_noise.inputs['Vector'])
    links.new(wisp_noise.outputs['Fac'], wisps.inputs['Value'])
    # Light = (a floor that climbs with depth) x (wisps on top of a little of everything).
    base = nodes.new('ShaderNodeMapRange')
    base.inputs['To Min'].default_value, base.inputs['To Max'].default_value = FLOOR_RIM, FLOOR_CORE
    lifted, level, scaled = _math(nodes, 'ADD', 0.0, 0.1), _math(nodes, 'MULTIPLY'), _math(nodes, 'MULTIPLY', 0.0, strength)
    links.new(depth.outputs['Result'], base.inputs['Value'])
    links.new(wisps.outputs['Result'], lifted.inputs[0])
    links.new(base.outputs['Result'], level.inputs[0])
    links.new(lifted.outputs[0], level.inputs[1])
    links.new(level.outputs[0], scaled.inputs[0])
    # Colour runs rim to core with depth, and the wisps carry a little of the core's colour outward.
    tone, ramp = _math(nodes, 'MULTIPLY_ADD', 0.0, 0.3), nodes.new('ShaderNodeValToRGB')
    links.new(wisps.outputs['Result'], tone.inputs[0])
    links.new(depth.outputs['Result'], tone.inputs[2])
    stops = ramp.color_ramp.elements
    stops[0].color, stops[1].color = RIM, CORE
    stops.new(0.45).color = BODY
    links.new(tone.outputs[0], ramp.inputs['Fac'])
    glow, output = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    links.new(ramp.outputs['Color'], glow.inputs['Color'])
    links.new(scaled.outputs[0], glow.inputs['Strength'])
    links.new(glow.outputs[0], output.inputs['Surface'])
    return aura
