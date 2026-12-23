"""Muestrario de la talla B1, sin interpolar imágenes ni añadir postizos.

Para el estudio se usan los 61 fotogramas de la bisagra guardados en el
archivo de Blender. La presentación de detalle y la vuelta a la posición
de reposo son tomas de la misma escena.
"""

import argparse
import sys
from math import cos, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from taller import suave

cli = argparse.ArgumentParser()
cli.add_argument("--salida", type=Path)
cli.add_argument("--prueba", action="store_true")
cli.add_argument("--desde", type=int, default=0)
cli.add_argument("--hasta", type=int, default=299)
cli.add_argument("--ancho", type=int, default=1536)
cli.add_argument("--muestras", type=int, default=18)
args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
salida = args.salida or Path(bpy.data.filepath).parent / (
    "planos" if args.prueba else "secuencia"
)
salida.mkdir(exist_ok=True, parents=True)
sc = bpy.context.scene
# La película tiene su propia puesta en cámara. Partir de la fija para
# que el movimiento F12 del archivo de trabajo no cambie ningún plano.
cam = sc.camera = bpy.data.objects["cerrado"]
sc.render.resolution_x = args.ancho
sc.render.resolution_y = round(args.ancho * 45 / 128) * 2
sc.render.image_settings.compression = 11
sc.render.use_persistent_data = True
sc.cycles.samples = args.muestras
sc.render.fps = 24
prefs = bpy.context.preferences.addons["cycles"].preferences
for modo in ("OPTIX", "CUDA", "HIP", "METAL"):
    try:
        prefs.compute_device_type = modo
        prefs.refresh_devices()
        if any(d.type == modo for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == modo
            sc.cycles.device = "GPU"
            break
    except (RuntimeError, TypeError):
        pass


def vista(i):
    if i < 78:
        k = suave(i, 3, 82)
        frente = -35 * k
        elevacion = 87 - 54 * k
        mira = (0, 0, 0.146)
        ancho = 0.701 + 0.148 * k + 0.052 * sin(k * pi)
        pose = 0
    elif i < 128:
        # Primer plano del giro de la aldaba antes de que se abra la tapa.
        k = suave(i, 74, 132)
        frente = -27 + 33 * k
        elevacion = 14 + 6 * k
        mira = (0, 0.137, 0.166 + 0.012 * k)
        ancho = 0.369 - 0.055 * k
        pose = min(16, max(0, (i - 90) // 2))
    else:
        pose = min(60, 16 + i - 128, max(0, 262 - i))
        p = suave(pose, 8, 60)
        k = suave(i, 124, 206)
        c = suave(i, 200, 295)
        frente = 16 + 23 * sin(pi * k) - 42 * k + 59 * c
        elevacion = 22 + 37 * k - 28 * c
        mira = (0, -0.076 * p, 0.147 + 0.092 * p)
        ancho = 0.883 + 0.373 * p + 0.071 * sin(p * pi) - 0.051 * c
    sc.frame_set(1 + pose)
    az, el = radians(frente), radians(elevacion)
    cam.location = Vector(mira) + 1.85 * Vector(
        (sin(az) * cos(el), cos(az) * cos(el), sin(el))
    )
    cam.rotation_euler = (
        (Vector(mira) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    cam.data.ortho_scale = ancho
    sc.render.filepath = str(salida.resolve() / f"{i:04d}.png")
    bpy.context.view_layer.update()
    print("Plano", i, pose, flush=True)
    bpy.ops.render.render(write_still=True)


for i in (
    [0, 40, 77, 78, 112, 127, 128, 154, 176, 201, 224, 239, 254, 272, 299]
    if args.prueba
    else range(args.desde, args.hasta + 1)
):
    vista(i)
