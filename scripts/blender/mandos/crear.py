"""Fabrica las cajas del tablero y la aguja independiente en Blender 4.5."""

import argparse
import json
import sys
from pathlib import Path

import bpy

aqui = Path(__file__).resolve().parent
sys.path[:0] = [str(aqui), str(aqui.parent / "marco"), str(aqui.parent / "losas")]
import estudio
import exportar
import relojeria as taller
import rosa
from relojeria import UNIDAD as U


def comprobar(x, y, z):
    assert abs(x) < 0.714 and abs(y) < 0.21 and -0.022 < z < 0.122, (x, y, z)


def rotular(txt, x, y, z, w, h, mat):
    letra = bpy.data.curves.new(txt, "FONT")
    letra.body = txt
    letra.font = fuente
    letra.align_x = "CENTER"
    letra.align_y = "CENTER"
    letra.extrude = 0.008
    letra.resolution_u = 4
    letra.bevel_depth = 0
    letra.fill_mode = "BOTH"
    letra.materials.append(
        bpy.data.materials.get(rosa.ACABADOS[mat][0]) or rosa.material(mat)
    )
    obj = bpy.data.objects.new(txt, letra)
    bpy.context.collection.objects.link(obj)
    obj.location = (x * U, -y * U, z * U)
    bpy.context.view_layer.update()
    k = min(w * U / obj.dimensions.x, h * U / obj.dimensions.y)
    obj.scale = (k, k, k)
    return obj


def banco():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.resolution_percentage = 100
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.world = bpy.data.worlds.new("Taller")
    sc.world.color = (0.24, 0.241, 0.23)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -1.24
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"
    sc.camera = estudio.camara(
        "Mapa", (-0.011, -0.080, 0.111), (-0.0008, 0.0001, 0.0016), 0.08
    )
    estudio.camara("Limbo", (-0.061, -0.055, 0.052), (-0.025, 0, 0.0036), 0.041)
    estudio.camara("Regla", (-0.018, -0.104, 0.094), (0, -0.032, 0.002), 0.138)
    estudio.camara("Taquillas", (0.009, -0.058, 0.175), (0, -0.027, 0.0015), 0.159)
    estudio.lampara(
        "Ventana", (-0.11, -0.075, 0.115), 0.067, 0.122, 0.74, (1, 0.9, 0.81)
    )
    estudio.lampara("Seda", (0.11, 0.028, 0.1), 0.093, 0.16, 0.51, (0.92, 0.93, 1.0))
    estudio.lampara("Filo", (-0.09, 0.135, 0.054), 0.13, 0.052, 0.62, (1, 0.94, 0.87))
    estudio.lampara(
        "Espejo", (0.08, 0.14, 0.196), 0.072, 0.152, 0.49, (1.0, 0.95, 0.85)
    )
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.005))
    pie = bpy.context.object
    pie.dimensions = (0.34, 0.36, 0.01)
    pie.name = "Muestra de nogal"
    mat = estudio.acabado(args.nogal.resolve())
    barniz = mat.node_tree.nodes.get("Principled BSDF")
    barniz.inputs["Specular IOR Level"].default_value = 0.23
    entrada = barniz.inputs["Base Color"]
    sombrear = mat.node_tree.nodes.new("ShaderNodeMixRGB")
    sombrear.blend_type = "MULTIPLY"
    sombrear.inputs[0].default_value = 1
    sombrear.inputs[2].default_value = (0.24, 0.24, 0.22, 1.0)
    mat.node_tree.links.new(entrada.links[0].from_socket, sombrear.inputs[1])
    mat.node_tree.links.new(sombrear.outputs[0], entrada)
    for uv in pie.data.uv_layers.active.data:
        uv.uv.x *= 5
        uv.uv.y *= 15
    pie.data.materials.append(mat)
    return sc


p = argparse.ArgumentParser()
p.add_argument(
    "--salida", type=Path, default=Path("output/velada-blender/tablero/mandos")
)
p.add_argument(
    "--nogal",
    type=Path,
    default=aqui.parents[2] / "services/patio-de-ceniza/relieve/moldura.webp",
)
p.add_argument(
    "--fuente",
    type=Path,
    default=aqui.parents[2] / "output/velada-blender/tablero/letras.ttf",
)
p.add_argument("--vistas", nargs="+", default=["Mapa", "Limbo", "Taquillas"])
p.add_argument("--render", action="store_true")
p.add_argument("--ancho", type=int, default=1320)
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
destino = args.salida.resolve()
destino.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = banco()
if not args.fuente.is_file():
    p.error("Genera la tipografía de taller con scripts/blender/mandos/fundir.py")
fuente = bpy.data.fonts.load(str(args.fuente.resolve()))
fuente.pack()
licencia = bpy.data.texts.load(
    str(aqui.parents[2] / "services/patio-de-ceniza/original/arte/cinzel-OFL.txt"),
    internal=True,
)
data = {"largos": taller.LARGOS}
for nombre, pieza in taller.monturas().items():
    obj = pieza.malla(nombre.capitalize())
    data[nombre] = exportar.empaquetar(obj, U, comprobar)
    if nombre == "aguja":
        obj.location.x = -0.51 * U
        obj.rotation_euler.z = -0.36
    elif nombre == "medida":
        obj.location = (-0.61 * U, -0.64 * U, 0)
    elif nombre == "senal":
        obj.location = (0.61 * U, -0.64 * U, 0)
    elif nombre in ("volante", "contador"):
        obj.location = (
            (-0.61 - taller.LARGOS["medida"] * 0.5 + 0.202) * U,
            -0.64 * U,
            0,
        )
        segundo = obj.copy()
        bpy.context.collection.objects.link(segundo)
        segundo.location.x = (0.61 - taller.LARGOS["senal"] * 0.5 + 0.202) * U
        segundo.rotation_euler.z = 1.570796327
    print(nombre, len(obj.data.loop_triangles), "triángulos", flush=True)
rotular("Mapa", -0.096, 0, 0.0228, 0.41, 0.122, "luz")
rotular("6 × 4", 0.344, 0, 0.027, 0.265, 0.098, "fondo")
rotular("Ancho", -0.479, 0.64, 0.0228, 0.55, 0.118, "luz")
rotular("Alto", 0.74, 0.64, 0.0228, 0.625, 0.118, "luz")
rotular(
    "6",
    -0.61 - taller.LARGOS["medida"] * 0.5 + 0.202,
    0.64,
    0.082,
    0.108,
    0.096,
    "fondo",
)
rotular(
    "4", 0.61 - taller.LARGOS["senal"] * 0.5 + 0.202, 0.64, 0.082, 0.108, 0.096, "fondo"
)
(destino / "mandos.json").write_text(
    json.dumps(data, separators=(",", ":")) + "\n", encoding="ascii"
)
bpy.ops.wm.save_as_mainfile(filepath=str(destino / "Mandos.blend"), compress=True)
if args.render:
    estudio.renderizar(scene, destino, args.vistas, args.ancho, 48)
