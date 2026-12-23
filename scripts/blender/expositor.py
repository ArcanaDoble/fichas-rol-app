"""Vuelta de estudio reproducible con la malla, los materiales y la bisagra de Cofre-B1.blend."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

scene = bpy.context.scene
hinge = next(o for o in scene.objects if o.name.startswith("Abrir ·"))
path = Path(bpy.data.filepath).parent / "secuencia"
path.mkdir(exist_ok=True)
scene.render.resolution_x = 1440
scene.render.resolution_y = 1008
scene.render.use_persistent_data = True
scene.cycles.samples = 12
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.compression = 12
scene.render.fps = 24
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
except TypeError:
    pass
cam = scene.camera


def ease(frame, start, end):
    t = max(0, min(1, (frame - start) / (end - start)))
    return t * t * (3 - 2 * t)


# La cámara encuadra primero el trabajo de la tapa, antes de abrirla y de
# examinar el interior. El giro de la bisagra respeta el tope de la mesa.
def expose(i):
    frac = ease(i, 0, 74)
    opening = ease(i, 73, 109)
    orbit = ease(i, 80, 164)
    closing = ease(i, 154, 188)
    u = opening - closing
    scene.frame_set(1 + round(u * 47))
    hinge.rotation_euler.x = 1.77 * u
    heading = math.radians(3 - 39 * frac + 73 * orbit)
    height = math.radians(81 - 49 * frac + 15 * opening - 20 * closing)
    focus = Vector((0, -0.076 * u, 0.136 + 0.077 * u))
    cam.location = (
        focus
        + Vector(
            (
                math.sin(heading) * math.cos(height),
                math.cos(heading) * math.cos(height),
                math.sin(height),
            )
        )
        * 1.76
    )
    cam.rotation_euler = (focus - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = (
        0.766
        + 0.105 * math.sin(math.pi * frac)
        + 0.079 * frac
        + 0.352 * (ease(i, 58, 99) - ease(i, 165, 197))
    )
    bpy.context.view_layer.update()
    scene.render.filepath = str(path / f"{i:04d}.png")
    bpy.ops.render.render(write_still=True)


for i in (
    (0, 38, 72, 93, 110, 128, 154, 172, 198) if "--prueba" in sys.argv else range(199)
):
    expose(i)
