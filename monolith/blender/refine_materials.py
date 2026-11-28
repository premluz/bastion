"""Three finishes and the light behind them: bead-blasted black, polished lips, satin copper lit by hidden emitters.
Every copper surface is metal; the only emission is the hidden strips, and no camera sees one."""
import bpy

import materials as shared
import refine_aura

# Linear reflectance. Clean copper is (0.955, 0.638, 0.538), which reads rose under a warm light; this is the
# amber of copper with the blue taken out of it, and its green held up so repeated reflections do not go red.
COPPER = (0.93, 0.71, 0.47, 1.0)
BODY_VALUE, BODY_ROUGHNESS = 0.02, 0.5
LIP_ROUGHNESS = 0.1
# 0.2 mirrored the channel as flat stripes; at 0.4 the recess blurs them into one glow that climbs toward the back.
COPPER_ROUGHNESS = 0.4
# The slit's copper is darkened toward its mouth: this share of full reflectance at the lips, full by this depth
# (metres along the lining), so each bounce toward the mouth loses light.
MOUTH_REFLECTANCE, MOUTH_DEPTH = 0.2, 0.011
# The deck is the same copper brushed finer: sharp enough to carry the aura above it as moving light, soft enough
# that it never shows as a picture of the ceiling.
DECK_ROUGHNESS = 0.18
# The deck's rings are matte against its sheen: polished, they mirrored the aura's wisps and broke into dashes.
POLISHED_ROUGHNESS = 0.5
# Bead-blast grain: features of about 0.025 mm. At 0.25 mm it read as leather in the macros. This is below a pixel
# in every frame, so it shows as the softness of the sheen and never as a pattern.
GRAIN_SCALE, GRAIN_STRENGTH = 40000.0, 0.05
DRIFT_SCALE, DRIFT = 9.0, 0.03
# Brushing runs round the cube (u); the lines are about 0.15 mm apart (v, metres).
BRUSH_SCALE = (40.0, 6500.0, 1.0)
BRUSH_STRENGTH, BRUSH_ROUGHNESS, BRUSH_ANISOTROPY = 0.12, 0.04, 0.5
# The strips are a near-white warm light, this share of the way from white to the black body's colour: the copper
# supplies the colour, the light does not.
LIGHT_KELVIN, LIGHT_SATURATION = 2700.0, 0.1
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


def brushed_copper(name, roughness, mouth_fade=False):
    material, shader = shared._principled(name)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shared._set(shader, {'Base Color': COPPER, 'Metallic': 1.0, 'Anisotropic': BRUSH_ANISOTROPY})
    coordinates, mapping, noise, tangent = (nodes.new(kind) for kind in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexNoise', 'ShaderNodeTangent'))
    mapping.inputs['Scale'].default_value = BRUSH_SCALE
    noise.inputs['Scale'].default_value = 1.0
    tangent.direction_type = 'UV_MAP'
    links.new(coordinates.outputs['UV'], mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'], noise.inputs['Vector'])
    links.new(tangent.outputs['Tangent'], shader.inputs['Tangent'])
    polish = shared._ranged(material, noise, roughness - BRUSH_ROUGHNESS, roughness + BRUSH_ROUGHNESS)
    links.new(polish.outputs['Result'], shader.inputs['Roughness'])
    _bump(material, shader, noise.outputs['Fac'], BRUSH_STRENGTH, 1.0 / BRUSH_SCALE[1])
    if mouth_fade:
        split, fade, darken = nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeVectorMath')
        fade.interpolation_type, darken.operation = 'SMOOTHSTEP', 'SCALE'
        fade.inputs['From Max'].default_value, fade.inputs['To Min'].default_value = MOUTH_DEPTH, MOUTH_REFLECTANCE
        darken.inputs[0].default_value = COPPER[:3]
        links.new(coordinates.outputs['UV'], split.inputs['Vector'])
        links.new(split.outputs['Y'], fade.inputs['Value'])
        links.new(fade.outputs['Result'], darken.inputs['Scale'])
        links.new(darken.outputs['Vector'], shader.inputs['Base Color'])
    return material


def hidden_light(name, strength):
    """Warm emission, the same along the whole strip: any gradient in the glow comes from the cavity, not the source."""
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    warm, tint, paled = nodes.new('ShaderNodeBlackbody'), nodes.new('ShaderNodeVectorMath'), nodes.new('ShaderNodeVectorMath')
    glow, output = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    warm.inputs['Temperature'].default_value = LIGHT_KELVIN
    tint.operation, paled.operation = 'SCALE', 'ADD'
    tint.inputs['Scale'].default_value = LIGHT_SATURATION
    paled.inputs[1].default_value = [1.0 - LIGHT_SATURATION] * 3
    glow.inputs['Strength'].default_value = strength
    links.new(warm.outputs[0], tint.inputs[0])
    links.new(tint.outputs['Vector'], paled.inputs[0])
    links.new(paled.outputs['Vector'], glow.inputs['Color'])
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


def cube_set(channel, aura):
    """Every material the cube's slots name. `channel` is the slit strips' strength, `aura` the lid underside's."""
    return {
        'body': blasted('Bead-Blasted Black', BODY_VALUE, BODY_ROUGHNESS),
        'lip': polished('Polished Black Lip', shared._grey(BODY_VALUE), LIP_ROUGHNESS),
        'copper': brushed_copper('Satin Copper', COPPER_ROUGHNESS, mouth_fade=True),
        'copper_polished': polished('Polished Copper', COPPER, POLISHED_ROUGHNESS),
        'deck': brushed_copper('Deck Copper', DECK_ROUGHNESS),
        'channel_light': hidden_light('Channel Light', channel),
        'aura': refine_aura.material(aura),
    }
