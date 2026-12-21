"""Perfilar la taracea de Blender para las piezas del tablero."""

import argparse
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudio
import rosa

p = argparse.ArgumentParser()
p.add_argument("--salida", type=Path, default=Path("output/velada-blender/tablero"))
p.add_argument("--ancho", type=int, default=1200)
p.add_argument("--render", action="store_true")
p.add_argument("--grabar", action="store_true")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
destino = args.salida.resolve()
destino.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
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
sc.world = bpy.data.worlds.new("Estudio")
sc.world.color = (0.295, 0.284, 0.26)
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.71
sc.unit_settings.system = "METRIC"
sc.unit_settings.length_unit = "MILLIMETERS"
sc.camera = estudio.camara("Troquel", (0.016, -0.182, 0.135), (0, 0, 0), 0.087)
estudio.camara("Grabado", (0.046, -0.125, 0.229), (0.011, -0.014, 0.0008), 0.048)
estudio.lampara("Ventana", (-0.11, -0.075, 0.115), 0.067, 0.122, 0.74, (1, 0.9, 0.81))
estudio.lampara("Pared", (0.11, 0.028, 0.1), 0.093, 0.16, 0.51, (0.92, 0.93, 1.0))
estudio.lampara("Filo", (-0.09, 0.135, 0.054), 0.13, 0.052, 0.62, (1, 0.94, 0.87))
estudio.lampara("Espejo", (0.08, 0.14, 0.196), 0.072, 0.152, 0.49, (1.0, 0.95, 0.85))
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.006))
cubo = bpy.context.object
cubo.name = "Soporte de estudio"
cubo.dimensions = (0.205, 0.132, 0.01045)
fondo = bpy.data.materials.new("Roble ennegrecido")
fondo.diffuse_color = (0.026, 0.018, 0.012, 1)
fondo.roughness = 0.85
cubo.data.materials.append(fondo)
troquel = rosa.modelo()
print(len(troquel.data.loop_triangles), "triángulos del original", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(destino / "Rosa.blend"), compress=True)
if args.render:
    estudio.renderizar(sc, destino, ["Troquel", "Grabado"], args.ancho, 48)
if args.grabar:
    import relieve

    relieve.estampar(troquel, destino)
