"""The film's shots: each a camera drifting slowly from one position to another, cut by timeline markers."""
import bpy
from mathutils import Vector

import timeline

SENSOR = 36.0
# (name, starts at second, eye from, eye to, target, focal length mm, f-stop or None for everything sharp)
SHOTS = (
    ('establish', 0.0, (0.0, -20.0, 3.6), (0.0, -18.2, 3.35), (0.0, 0.0, -0.15), 100.0, None),
    ('slit', 3.0, (1.5, -5.4, 0.62), (1.1, -5.0, 0.6), (0.0, -1.25, 0.47), 100.0, 2.8),
    ('think', 6.4, (-3.6, -10.5, 1.7), (-2.6, -10.9, 1.6), (0.0, -0.5, 0.5), 100.0, 4.0),
    ('result', 11.2, (0.0, -13.0, 2.2), (0.0, -12.4, 2.1), (0.0, 0.0, 0.25), 100.0, 5.6),
    ('rest', 13.2, (0.0, -18.2, 3.35), (0.0, -20.0, 3.6), (0.0, 0.0, -0.15), 100.0, None),
)


def _frame(second):
    return round(second * timeline.FPS)


def _camera(scene, name, lens, fstop):
    data = bpy.data.cameras.new(name)
    data.lens, data.sensor_width = lens, SENSOR
    if fstop is not None:
        data.dof.use_dof, data.dof.aperture_fstop = True, fstop
    camera = bpy.data.objects.new(f'camera.{name}', data)
    scene.collection.objects.link(camera)
    return camera


def _place(camera, eye, target, frame):
    camera.location = eye
    camera.rotation_euler = (Vector(target) - eye).to_track_quat('-Z', 'Y').to_euler()
    camera.data.dof.focus_distance = (Vector(target) - eye).length
    camera.keyframe_insert('location', frame=frame)
    camera.keyframe_insert('rotation_euler', frame=frame)
    camera.data.keyframe_insert('dof.focus_distance', frame=frame)


def build(scene):
    """One camera per shot, keyed on every frame of its shot, with a marker that cuts to it."""
    ends = [start for _, start, *_ in SHOTS[1:]] + [timeline.DURATION]
    for (name, start, eye_from, eye_to, target, lens, fstop), end in zip(SHOTS, ends):
        camera = _camera(scene, name, lens, fstop)
        first, last = _frame(start), _frame(end)
        for frame in range(first, last + 1):
            # A steady drift, not an eased move: easing would stop the camera dead at each cut.
            share = (frame - first) / (last - first)
            _place(camera, Vector(eye_from).lerp(Vector(eye_to), share), target, frame)
        scene.timeline_markers.new(name, frame=first).camera = camera
    scene.camera = scene.objects[f'camera.{SHOTS[0][0]}']
