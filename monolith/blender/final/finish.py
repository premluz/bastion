"""Finishes for the vault: a satin black body, the slit's light, and the deck's lines driven by one shader."""
import hero_materials
import materials as shared
import timeline
import vault

BODY_GREY = 0.02
# A little sheen: each face carries a soft gradient of the studio instead of a flat matt tone.
BODY_ROUGHNESS = (0.5, 0.6)
SLIT_STRENGTH = 3.5
# Concentric rectangles, measured in from the deck's edge.
LINE_FIRST = 0.11
LINE_PITCH = 0.14
LINE_WIDTH = 0.005
LINE_ROUGHNESS = 0.25
# Low on purpose: lit lines are copper hairlines, and their light on the lid's underside is a faint wash.
LINE_STRENGTH = 4.0
# What the lines throw on the lid's underside and the deck, against what the camera sees of them directly: a
# hairline is too small a source to light the lid at a strength that still photographs as copper, not white.
LINE_THROW = 10.0
WAVE_WIDTH = 0.8  # in rings
# Values the film animates, read by the shaders from the deck object's custom properties.
DRIVEN = ('slit', 'reveal', 'level', 'floor', 'wave', 'amp')


def body():
    material, shader = shared._principled('Satin Black')
    shared._set(shader, {'Base Color': shared._grey(BODY_GREY), 'Roughness': sum(BODY_ROUGHNESS) / 2})
    hero_materials._drift(material, shader, *BODY_ROUGHNESS)
    hero_materials._grain(material, shader, 420.0, 0.05)
    return material


def _math(tree, operation, *inputs):
    node = tree.nodes.new('ShaderNodeMath')
    node.operation = operation
    for index, value in enumerate(inputs):
        if isinstance(value, (int, float)):
            node.inputs[index].default_value = value
        else:
            tree.links.new(value, node.inputs[index])
    return node.outputs[0]


def _driven(tree, name):
    node = tree.nodes.new('ShaderNodeAttribute')
    node.attribute_type, node.attribute_name = 'OBJECT', name
    return node.outputs['Fac']


def slit():
    material = hero_materials.slit(0.0)
    tree = material.node_tree
    glow = next(node for node in tree.nodes if node.type == 'EMISSION')
    tree.links.new(_math(tree, 'MULTIPLY', _driven(tree, 'slit'), SLIT_STRENGTH), glow.inputs['Strength'])
    return material


def _rings(tree):
    """(x, y, ring index, 1 on a line else 0) from the distance-from-edge field of the deck's top."""
    axes = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs['Object'], axes.inputs[0])
    x, y = axes.outputs['X'], axes.outputs['Y']
    reach = _math(tree, 'MAXIMUM', _math(tree, 'ABSOLUTE', x), _math(tree, 'ABSOLUTE', y))
    step = _math(tree, 'DIVIDE', _math(tree, 'SUBTRACT', vault.DECK_HALF - LINE_FIRST, reach), LINE_PITCH)
    index = _math(tree, 'ROUND', step)
    near = _math(tree, 'LESS_THAN', _math(tree, 'ABSOLUTE', _math(tree, 'SUBTRACT', step, index)), LINE_WIDTH / 2 / LINE_PITCH)
    exists = _math(tree, 'MULTIPLY', _math(tree, 'GREATER_THAN', index, -0.5), _math(tree, 'LESS_THAN', index, timeline.RINGS - 0.5))
    return x, y, index, _math(tree, 'MULTIPLY', near, exists)


def _drawn(tree, x, y, index):
    """1 where the ring has been drawn: it starts at the front corner and runs both ways round to the back one."""
    half = _math(tree, 'SUBTRACT', vault.DECK_HALF - LINE_FIRST, _math(tree, 'MULTIPLY', index, LINE_PITCH))
    # Along a rectangle's edge, the path from the corner (-half, -half) is x + y + 2 half long either way round.
    path = _math(tree, 'DIVIDE', _math(tree, 'ADD', _math(tree, 'ADD', x, y), _math(tree, 'MULTIPLY', half, 2.0)),
                 _math(tree, 'MULTIPLY', half, 4.0))
    since = _math(tree, 'SUBTRACT', _driven(tree, 'reveal'), _math(tree, 'MULTIPLY', index, timeline.RING_STAGGER))
    # Past 1 once done, so the last point at the back corner is drawn too.
    return _math(tree, 'LESS_THAN', path, _math(tree, 'DIVIDE', since, timeline.RING_DRAW * 0.98))


def _glow(tree, index):
    """Brightness of a ring: the floor every ring holds, plus the one wave travelling across them."""
    offset = _math(tree, 'DIVIDE', _math(tree, 'SUBTRACT', index, _driven(tree, 'wave')), WAVE_WIDTH)
    bell = _math(tree, 'EXPONENT', _math(tree, 'MULTIPLY', _math(tree, 'MULTIPLY', offset, offset), -1.0))
    lit = _math(tree, 'ADD', _driven(tree, 'floor'), _math(tree, 'MULTIPLY', _driven(tree, 'amp'), bell))
    return _math(tree, 'MULTIPLY', lit, _driven(tree, 'level'))


def lines():
    """The deck's top: copper hairlines inlaid in the body's finish, lit by the values in DRIVEN."""
    material, shader = shared._principled('Vault Lines')
    tree = material.node_tree
    x, y, index, line = _rings(tree)
    stone = shared._grey(BODY_GREY)
    tint = tree.nodes.new('ShaderNodeVectorMath')
    tint.operation = 'SCALE'
    tint.inputs[0].default_value = [copper - grey for copper, grey in zip(hero_materials.COPPER[:3], stone[:3])]
    tree.links.new(line, tint.inputs['Scale'])
    colour = tree.nodes.new('ShaderNodeVectorMath')
    colour.inputs[1].default_value = stone[:3]
    tree.links.new(tint.outputs[0], colour.inputs[0])
    warm = tree.nodes.new('ShaderNodeBlackbody')
    warm.inputs['Temperature'].default_value = hero_materials.SLIT_KELVIN
    seen = tree.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray']
    throw = _math(tree, 'SUBTRACT', LINE_THROW, _math(tree, 'MULTIPLY', seen, LINE_THROW - 1.0))
    lit = _math(tree, 'MULTIPLY', _math(tree, 'MULTIPLY', line, _drawn(tree, x, y, index)), _glow(tree, index))
    strength = _math(tree, 'MULTIPLY', lit, _math(tree, 'MULTIPLY', throw, LINE_STRENGTH))
    polish = _math(tree, 'SUBTRACT', sum(BODY_ROUGHNESS) / 2, _math(tree, 'MULTIPLY', line, sum(BODY_ROUGHNESS) / 2 - LINE_ROUGHNESS))
    for source, socket in ((colour.outputs[0], 'Base Color'), (line, 'Metallic'), (polish, 'Roughness'),
                           (warm.outputs[0], 'Emission Color'), (strength, 'Emission Strength')):
        tree.links.new(source, shader.inputs[socket])
    return material
