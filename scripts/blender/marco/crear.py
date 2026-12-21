"""Taller de guarniciones de Velada. Abrir con Blender en segundo plano."""

import argparse
import sys
from pathlib import Path

import bpy

aqui = Path(__file__).resolve().parent
sys.path[:0] = [str(aqui), str(aqui.parent / "losas")]
import estudio
import exportar
import herrero
import moldura
import nogal
import piedra
from herrero import ANCHO


def soporte(nombre, planta, z, tono):
    mesh = bpy.data.meshes.new(nombre)
    v = [(x * ANCHO, -y * ANCHO, h * ANCHO) for h in (z - 0.55, z) for x, y in planta]
    n = len(planta)
    f = [list(range(n, n * 2))[::-1]] + [
        [j + n, (j + 1) % n + n, (j + 1) % n, j] for j in range(n)
    ]
    mesh.from_pydata(v, [], f)
    mesh.update()
    obj = bpy.data.objects.new(nombre, mesh)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.new(nombre)
    mat.diffuse_color = (*tono, 1)
    mat.roughness = 0.69
    mesh.materials.append(mat)
    bevel = obj.modifiers.new("Cuarto de vuelta", "BEVEL")
    bevel.width = 0.018 * ANCHO
    bevel.segments = 3
    return obj


def montar():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.resolution_percentage = 100
    sc.render.resolution_x = args.ancho
    sc.render.resolution_y = round(0.628 * args.ancho)
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.world = bpy.data.worlds.new("Taller")
    sc.world.color = (0.24, 0.241, 0.23)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.87
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"
    sc.camera = estudio.camara(
        "Escuadra", (0, -0.077, 0.104), (0.002, -0.002, 0), 0.049
    )
    estudio.camara("Veta", (0.032, -0.084, 0.057), (0.023, 0.007, -0.002), 0.078)
    estudio.camara("Fundicion", (-0.102, 0.106, 0.066), (0, 0, 0), 0.05)
    estudio.camara("Remate", (-0.032, -0.054, 0.077), (-0.0038, 0.004, 0.0009), 0.026)
    estudio.lampara(
        "Ventana", (-0.11, -0.075, 0.115), 0.067, 0.122, 0.74, (1, 0.9, 0.81)
    )
    estudio.lampara("Seda", (0.11, 0.028, 0.1), 0.093, 0.16, 0.51, (0.92, 0.93, 1.0))
    estudio.lampara("Filo", (-0.09, 0.135, 0.054), 0.13, 0.052, 0.62, (1, 0.94, 0.87))
    estudio.lampara(
        "Espejo", (0.08, 0.14, 0.196), 0.072, 0.152, 0.49, (1.0, 0.95, 0.85)
    )
    soporte("Sobre", [(-4, -4), (5, -4), (5, 5), (-4, 5)], -0.57, (0.042, 0.020, 0.013))
    moldura.estuche(textura)
    soporte(
        "Pizarra",
        [(0.03, 0.024), (3.4, 0.024), (3.4, 3.4), (0.03, 3.4)],
        -0.022,
        (0.04, 0.071, 0.065),
    )
    return sc


p = argparse.ArgumentParser()
p.add_argument("--salida", type=Path, default=Path("output/velada-blender/tablero"))
p.add_argument("--ancho", type=int, default=1250)
p.add_argument("--vistas", nargs="+", default=["Escuadra", "Fundicion", "Remate"])
p.add_argument("--render", action="store_true")
p.add_argument("--reusar", action="store_true")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
destino = args.salida.resolve()
destino.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
textura = destino / "moldura.webp"
if not args.reusar or not textura.exists():
    piedra.grabar(nogal.tablilla(), textura, 95)
scene = montar()
canto = herrero.cantonera()
exportar.guardar(canto, destino / "guarnicion.json")
print(len(canto.data.loop_triangles), "triángulos del original", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(destino / "Guarnicion.blend"), compress=True)
if args.render:
    estudio.renderizar(scene, destino, args.vistas, args.ancho, 48)
