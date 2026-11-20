"""Body materials for the offline cube. Values are linear; names match the live cube's families where one exists."""
import bpy

SIGNAL = (1.0, 0.254, 0.022, 1.0)  # brand signal #FF8A29, linear
GRAPHITE = (0.0194, 0.0185, 0.0176, 1.0)  # brand graphite #262524, linear
CARBON = (0.0273, 0.0284, 0.0307, 1.0)  # palette carbon #2E2F31, linear


def _principled(name):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    return material, shader


def _set(shader, values):
    for socket, value in values.items():
        if socket not in shader.inputs:
            raise KeyError(f"Principled BSDF has no input '{socket}' in this Blender version")
        shader.inputs[socket].default_value = value


def _grey(level):
    return (level, level, level, 1.0)


def _noise(material, scale, detail):
    nodes = material.node_tree.nodes
    coordinates = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = detail
    material.node_tree.links.new(coordinates.outputs['Object'], noise.inputs['Vector'])
    return noise


def _ranged(material, source, low, high):
    ranged = material.node_tree.nodes.new('ShaderNodeMapRange')
    ranged.inputs['To Min'].default_value = low
    ranged.inputs['To Max'].default_value = high
    material.node_tree.links.new(source.outputs['Fac'], ranged.inputs['Value'])
    return ranged


def concrete():
    """Honed graphite stone: the look comes from slow changes in sheen, not from visible grain."""
    material, shader = _principled('Concrete')
    _set(shader, {'Base Color': GRAPHITE, 'Roughness': 0.6})
    sheen = _ranged(material, _noise(material, 2.2, 6.0), 0.48, 0.72)
    material.node_tree.links.new(sheen.outputs['Result'], shader.inputs['Roughness'])
    return material


FLAKE_SCALE = 1800.0
FLAKE_TILT = 0.22


def carbon():
    """Black metallic under a deep clear coat: fine flakes tilt the under-layer (the grain), the coat mirrors the studio."""
    material, shader = _principled('Black Carbon')
    nodes, links = material.node_tree.nodes, material.node_tree.links
    _set(shader, {'Base Color': CARBON, 'Metallic': 0.9, 'Roughness': 0.32, 'Coat Weight': 1.0, 'Coat Roughness': 0.05})
    flakes = nodes.new('ShaderNodeTexVoronoi')
    flakes.inputs['Scale'].default_value = FLAKE_SCALE
    links.new(nodes.new('ShaderNodeTexCoord').outputs['Object'], flakes.inputs['Vector'])
    centre, tilt, lean, unit = (nodes.new('ShaderNodeVectorMath') for _ in range(4))
    centre.operation, tilt.operation, lean.operation, unit.operation = 'SUBTRACT', 'SCALE', 'ADD', 'NORMALIZE'
    links.new(flakes.outputs['Color'], centre.inputs[0])
    centre.inputs[1].default_value = (0.5, 0.5, 0.5)
    links.new(centre.outputs[0], tilt.inputs[0])
    tilt.inputs['Scale'].default_value = FLAKE_TILT
    links.new(nodes.new('ShaderNodeNewGeometry').outputs['Normal'], lean.inputs[0])
    links.new(tilt.outputs[0], lean.inputs[1])
    links.new(lean.outputs[0], unit.inputs[0])
    links.new(unit.outputs[0], shader.inputs['Normal'])
    return material


def black_chrome():
    material, shader = _principled('Black Chrome')
    _set(shader, {'Base Color': _grey(0.105), 'Metallic': 1.0, 'Roughness': 0.18})
    return material


def full_chrome():
    material, shader = _principled('Full Black Chrome')
    _set(shader, {'Base Color': _grey(0.27), 'Metallic': 1.0, 'Roughness': 0.03})
    return material


def iridescent():
    """Black chrome under an oil-thin film whose thickness drifts, so the reflected colour flows across a face."""
    material, shader = _principled('Iridescent Chrome')
    _set(shader, {'Base Color': _grey(0.35), 'Metallic': 1.0, 'Roughness': 0.04, 'Thin Film IOR': 1.45})
    film = _ranged(material, _noise(material, 0.9, 2.0), 260.0, 620.0)
    material.node_tree.links.new(film.outputs['Result'], shader.inputs['Thin Film Thickness'])
    return material


def glass():
    material, shader = _principled('Optical Glass')
    _set(shader, {'Base Color': _grey(1.0), 'Roughness': 0.0, 'IOR': 1.52, 'Transmission Weight': 1.0})
    return material


def core(strength):
    material, shader = _principled('Signal Core')
    _set(shader, {'Base Color': _grey(0.0), 'Emission Color': SIGNAL, 'Emission Strength': strength})
    return material


# Share of the seam light a body's core keeps: clear glass shows the whole core, where an opaque body shows a slit.
CORE_SHARE = {'glass': 0.03}

BODIES = {
    'concrete': concrete, 'carbon': carbon, 'blackChrome': black_chrome,
    'fullChrome': full_chrome, 'iridescent': iridescent, 'glass': glass,
}
