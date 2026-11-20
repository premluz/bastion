"""Three finishes and the light behind them: bead-blasted black, polished lips, satin copper lit by hidden emitters.
Every copper surface is metal; the only emission is the hidden strips, and no camera sees one."""
import bpy

import materials as shared

COPPER = (0.955, 0.638, 0.538, 1.0)  # linear reflectance of clean copper
BODY_VALUE, BODY_ROUGHNESS = 0.02, 0.5
LIP_ROUGHNESS = 0.1
COPPER_ROUGHNESS = 0.2
POLISHED_ROUGHNESS = 0.08
# Bead-blast grain: features of about 0.025 mm. At 0.25 mm it read as leather in the macros. This is below a pixel
# in every frame, so it shows as the softness of the sheen and never as a pattern.
GRAIN_SCALE, GRAIN_STRENGTH = 40000.0, 0.05
DRIFT_SCALE, DRIFT = 9.0, 0.03
# Brushing runs round the cube (u); the lines are about 0.15 mm apart (v, metres).
BRUSH_SCALE = (40.0, 6500.0, 1.0)
BRUSH_STRENGTH, BRUSH_ROUGHNESS, BRUSH_ANISOTROPY = 0.12, 0.04, 0.5
LIGHT_KELVIN = 2400.0
# The strips are seen only by their light on copper, which takes the green and blue out of it. Each is filtered by
# the copper reflections its light makes on the way out, in reverse, so the glow that reaches the lens is the amber
# asked for: off the cove and the floor out of the closed slit, off the lid's rim when it is lifted.
CLOSED_BOUNCES, OPEN_BOUNCES = 2.2, 1.0
FLOOR_VALUE, FLOOR_ROUGHNESS = 0.0008, 0.8


def _bump(material, shader, height, strength, distance):
    bump = material.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    material.node_tree.links.new(height, bump.inputs['Height'])
    material.node_tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])


def blasted(name, value, roughness):
    material, shader = shared._principled(name)
    shared._set(shader, {'Base Color': shared._grey(value), 'Metallic': 1.0})
    drift = shared._ranged(material, shared._noise(material, DRIFT_SCALE, 3.0), roughness - DRIFT, roughness + DRIFT)
    material.node_tree.links.new(drift.outputs['Result'], shader.inputs['Roughness'])
    _bump(material, shader, shared._noise(material, GRAIN_SCALE, 2.0).outputs['Fac'], GRAIN_STRENGTH, 1.0 / GRAIN_SCALE)
    return material


def polished(name, colour, roughness):
    material, shader = shared._principled(name)
    shared._set(shader, {'Base Color': colour, 'Metallic': 1.0, 'Roughness': roughness})
    return material


def brushed_copper():
    material, shader = shared._principled('Satin Copper')
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shared._set(shader, {'Base Color': COPPER, 'Metallic': 1.0, 'Anisotropic': BRUSH_ANISOTROPY})
    coordinates, mapping, noise, tangent = (nodes.new(kind) for kind in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexNoise', 'ShaderNodeTangent'))
    mapping.inputs['Scale'].default_value = BRUSH_SCALE
    noise.inputs['Scale'].default_value = 1.0
    tangent.direction_type = 'UV_MAP'
    links.new(coordinates.outputs['UV'], mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'], noise.inputs['Vector'])
    links.new(tangent.outputs['Tangent'], shader.inputs['Tangent'])
    polish = shared._ranged(material, noise, COPPER_ROUGHNESS - BRUSH_ROUGHNESS, COPPER_ROUGHNESS + BRUSH_ROUGHNESS)
    links.new(polish.outputs['Result'], shader.inputs['Roughness'])
    _bump(material, shader, noise.outputs['Fac'], BRUSH_STRENGTH, 1.0 / BRUSH_SCALE[1])
    return material


def hidden_light(name, strength, bounces):
    """Warm emission, the same along the whole strip: any gradient in the glow comes from the cavity, not the source."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    warm, correction = nodes.new('ShaderNodeBlackbody'), nodes.new('ShaderNodeVectorMath')
    glow, output = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    warm.inputs['Temperature'].default_value = LIGHT_KELVIN
    correction.operation = 'MULTIPLY'
    gains = [channel ** -bounces for channel in COPPER[:3]]
    correction.inputs[1].default_value = [gain / max(gains) for gain in gains]
    glow.inputs['Strength'].default_value = strength
    links.new(warm.outputs[0], correction.inputs[0])
    links.new(correction.outputs['Vector'], glow.inputs['Color'])
    links.new(glow.outputs[0], output.inputs['Surface'])
    return material


def floor():
    """Matte dark sweep, with no light of its own."""
    material, shader = shared._principled('Studio Floor')
    # No specular layer: at the camera's grazing angle a sheen would mirror the softbox as a pool of light.
    shared._set(shader, {'Base Color': shared._grey(FLOOR_VALUE), 'Roughness': FLOOR_ROUGHNESS, 'Specular IOR Level': 0.0})
    return material


def panel_light(name, strength, falloff, axis):
    """A light panel whose output falls from `strength` to `strength * falloff` along its local `axis` (X or Y)."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    coordinates, split, fade = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeMapRange')
    glow, output = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    fade.interpolation_type = 'SMOOTHSTEP'
    fade.inputs['To Min'].default_value, fade.inputs['To Max'].default_value = strength, strength * falloff
    links.new(coordinates.outputs['Generated'], split.inputs['Vector'])
    links.new(split.outputs[axis], fade.inputs['Value'])
    links.new(fade.outputs['Result'], glow.inputs['Strength'])
    links.new(glow.outputs[0], output.inputs['Surface'])
    return material


def cube_set(channel, well, is_open):
    """Every material the cube's slots name, for the given emitter strengths."""
    copper = brushed_copper()
    bounces = OPEN_BOUNCES if is_open else CLOSED_BOUNCES
    return {
        'body': blasted('Bead-Blasted Black', BODY_VALUE, BODY_ROUGHNESS),
        'lip': polished('Polished Black Lip', shared._grey(BODY_VALUE), LIP_ROUGHNESS),
        'copper': copper,
        'copper_polished': polished('Polished Copper', COPPER, POLISHED_ROUGHNESS),
        'engraving': polished('Engraved Copper', COPPER, COPPER_ROUGHNESS),
        # The lid's underside: the same satin copper without the brushing, which would draw the lathe's mitres on a flat plate.
        'underside': polished('Satin Copper Plate', COPPER, COPPER_ROUGHNESS),
        'channel_light': hidden_light('Channel Light', channel, bounces),
        'well_light': hidden_light('Well Light', well, OPEN_BOUNCES),
    }
