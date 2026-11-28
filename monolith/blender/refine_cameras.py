"""The cameras of the refine pass: the low closed wide, and four that orbit a target on the cube."""
import math

from mathutils import Matrix, Vector

import bpy
import refine_spec as spec

SENSOR = 36.0
# A long lens from far back: at 85 mm and 3.7 m the near corner was drawn 8 % larger than the far ones and the lid
# looked wider than the body. The camera stands this many degrees above the slit, half of v03's 5.3, so it is a shallow V.
HERO_LENS, HERO_DISTANCE, HERO_CENTRE, HERO_ELEVATION = 200.0, 8.7, 0.2, 2.65
HERO_HEIGHT = spec.EDGE * (1 - spec.SLIT_FROM_TOP) + HERO_DISTANCE * math.tan(math.radians(HERO_ELEVATION))
MACRO_FSTOP = 11.0
# On a 36 mm frame, f/11 at these distances holds about 10 mm in focus, and the interior behind the front corner is
# 300 mm deep. The macros keep f/11 and their angle of view on a frame this share of the size, which holds it all.
MACRO_FORMAT = 0.04
_OPEN = spec.OPEN_ELEVATION_DEGREES
_CORNER = (-spec.HALF, -spec.HALF, spec.BODY_TOP + spec.SLIT_GAP / 2)
# The middle of the deck a 25 degree camera can see, on the diagonal in from the front corner.
_DECK = (-spec.HALF + 0.04, -spec.HALF + 0.04, spec.BODY_TOP + 0.004)
_UNDER = (-spec.HALF + 0.03, -spec.HALF + 0.03, spec.LID_BOTTOM + spec.LID_LIFT)
# name: (lens on a 36 mm frame, target in cube-local metres, bearing in degrees from the front diagonal, elevation,
# distance, frame as a share of 36 mm, f-stop or None for everything sharp). Those with an f-stop focus on the
# front corner. `under_lid` is a check, not a delivered frame: it looks up at the lid's underside from below the gap.
ORBITS = {
    # High enough to look down the recess: at 7 degrees it showed the back wall alone, one even band with no depth.
    'macro_slit': (100.0, _CORNER, 14.0, 13.0, 0.42, MACRO_FORMAT, MACRO_FSTOP),
    'open_wide': (255.0, (0.0, 0.0, 0.215), 0.0, _OPEN, 8.7, 1.0, None),
    'open_macro': (100.0, _DECK, 0.0, _OPEN, 0.5, MACRO_FORMAT, MACRO_FSTOP),
    'under_lid': (100.0, _UNDER, 10.0, -7.0, 0.55, MACRO_FORMAT, MACRO_FSTOP),
}
SHOTS = ('hero', *ORBITS)


def _camera(scene, name, lens):
    data = bpy.data.cameras.new(name)
    data.lens, data.sensor_width = lens, SENSOR
    camera = bpy.data.objects.new(f'camera.{name}', data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    return camera


def hero_camera(scene):
    """Level lens, shifted frame: the verticals stay parallel and the camera looks down on the slit, so it reads as a V."""
    camera = _camera(scene, 'hero', HERO_LENS)
    camera.data.shift_y = HERO_LENS * (HERO_CENTRE - HERO_HEIGHT) / HERO_DISTANCE / SENSOR
    camera.location = (0.0, -HERO_DISTANCE, HERO_HEIGHT)
    camera.rotation_euler = (math.pi / 2, 0.0, 0.0)
    return camera


def orbit_camera(scene, name):
    lens, local, bearing, elevation, distance, frame, fstop = ORBITS[name]
    turn = Matrix.Rotation(math.radians(spec.TURN_DEGREES), 4, 'Z')
    target = turn @ Vector(local)
    azimuth, tilt = math.radians(bearing - 90.0), math.radians(elevation)
    offset = Vector((math.cos(azimuth) * math.cos(tilt), math.sin(azimuth) * math.cos(tilt), math.sin(tilt))) * distance
    camera = _camera(scene, name, lens * frame)
    camera.data.sensor_width = SENSOR * frame
    camera.location = target + offset
    camera.rotation_euler = (-offset).to_track_quat('-Z', 'Y').to_euler()
    if fstop:
        corner = turn @ Vector(_CORNER)
        camera.data.dof.use_dof = True
        camera.data.dof.aperture_fstop = fstop
        camera.data.dof.focus_distance = (corner - camera.location).dot(-offset.normalized())
    return camera


def build(scene, name):
    return hero_camera(scene) if name == 'hero' else orbit_camera(scene, name)
