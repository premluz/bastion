"""Materials for the Bastion hero stills: a matt black vault, the warm light inside it, and the studio it stands in."""
import bpy

import materials as shared

SLIT_KELVIN = 2400.0
# Linear reflectance of polished copper.
COPPER = (0.955, 0.638, 0.538, 1.0)
PLASTER = (0.62, 0.56, 0.48, 1.0)


def _grain(material, shader, scale, strength):
    """Relief far finer than the slit: it only breaks up the highlight, it is never seen as a pattern."""
    bump = material.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = 1.0 / scale
    material.node_tree.links.new(shared._noise(material, scale, 2.0).outputs['Fac'], bump.inputs['Height'])
    material.node_tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])


def _drift(material, shader, low, high):
    """Slow change in polish across a face, as on any honed or anodised surface."""
    polish = shared._ranged(material, shared._noise(material, 0.9, 3.0), low, high)
    material.node_tree.links.new(polish.outputs['Result'], shader.inputs['Roughness'])


def stone():
    material, shader = shared._principled('Honed Black Stone')
    shared._set(shader, {'Base Color': shared._grey(0.015), 'Roughness': 0.6})
    _drift(material, shader, 0.55, 0.65)
    _grain(material, shader, 420.0, 0.06)
    return material


def aluminium():
    material, shader = shared._principled('Anodised Black Aluminium')
    shared._set(shader, {'Base Color': shared._grey(0.03), 'Metallic': 1.0, 'Roughness': 0.45})
    _drift(material, shader, 0.42, 0.48)
    _grain(material, shader, 900.0, 0.03)
    return material


def slit(strength):
    """Emission by colour temperature, so the light is one physical colour at every strength."""
    material = bpy.data.materials.new('Slit Light')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    warm, glow, output = nodes.new('ShaderNodeBlackbody'), nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeOutputMaterial')
    warm.inputs['Temperature'].default_value = SLIT_KELVIN
    glow.inputs['Strength'].default_value = strength
    links.new(warm.outputs[0], glow.inputs['Color'])
    links.new(glow.outputs[0], output.inputs['Surface'])
    return material


def copper():
    material, shader = shared._principled('Copper Hairline')
    shared._set(shader, {'Base Color': COPPER, 'Metallic': 1.0, 'Roughness': 0.22})
    return material


def sweep(colour, roughness):
    material, shader = shared._principled('Studio Sweep')
    shared._set(shader, {'Base Color': colour, 'Roughness': roughness})
    return material


def water():
    """A film of still black water: a calm mirror, softened a little so the reflection is not razor-cut."""
    material, shader = shared._principled('Still Water')
    shared._set(shader, {'Base Color': shared._grey(0.002), 'Roughness': 0.05, 'IOR': 1.33})
    return material


BODIES = {'stone': stone, 'aluminium': aluminium}
