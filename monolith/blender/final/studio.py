"""The studio for the final film: the hero sweep, a key that grades each face, and a warm spill tied to the vault."""
import bpy

import hero_materials
import hero_stage

SWEEP_GREY = 0.013
SWEEP_ROUGHNESS = 0.45
# Half of the hero stills' fog glow.
GLARE_MIX = hero_stage.GLARE_MIX / 2
# (position, size x, size y, watts). A tall strip off to the left: it runs a soft highlight down the bevels and
# lays a gradient across the left face, where the overhead alone leaves it one flat tone.
STRIP = ((-4.6, -4.4, 0.9), 0.6, 5.0, 150.0)
# Shares of the hero stills' overhead and rim. The rim is raised so the top face runs from a lit back edge to a
# darker front one.
OVERHEAD_SHARE = 0.8
RIM_SHARE = 6.0
# Warm light on the floor at the foot of the front corner, standing in for what the slit and lines throw down.
SPILL_POSITION = (0.0, -2.2, 1.2)
SPILL_SIZE = 1.2
SPILL_WATTS = 40.0


def _only(light, name, receivers):
    """Light linking: the light reaches these objects and nothing else, though everything still shadows it."""
    group = bpy.data.collections.new(name)
    for obj in receivers:
        group.objects.link(obj)
    light.light_linking.receiver_collection = group


def build(scene, vault_parts):
    """Returns the spill light, whose energy the film animates."""
    colour = (SWEEP_GREY, SWEEP_GREY, SWEEP_GREY, 1.0)
    sweep = hero_stage.build_sweep(hero_materials.sweep(colour, SWEEP_ROUGHNESS))
    hero_stage.build_lights(OVERHEAD_SHARE, RIM_SHARE)
    # The strip and the raised rim grade the faces; on the floor they would lay a pool either side of the vault.
    _only(hero_stage._area('strip', STRIP, 1.0), 'strip receivers', vault_parts)
    _only(bpy.data.objects['rim'], 'rim receivers', vault_parts)
    hero_stage.set_world(scene, (0.0, 0.0, 0.0, 1.0), 0.0)
    hero_stage.add_glare(scene, GLARE_MIX)
    data = bpy.data.lights.new('spill', 'AREA')
    data.shape, data.size = 'DISK', SPILL_SIZE
    data.use_temperature, data.temperature = True, hero_materials.SLIT_KELVIN
    data.energy = 0.0
    spill = bpy.data.objects.new('spill', data)
    bpy.context.collection.objects.link(spill)
    # An area light shines along its own -Z, so unrotated it points straight down at the floor.
    spill.location = SPILL_POSITION
    spill.visible_camera = False
    # Mirrored in the floor's sheen the disc shows as a hard-edged blob; only its soft diffuse pool is wanted.
    spill.visible_glossy = False
    _only(spill, 'spill receivers', [sweep])
    return spill
