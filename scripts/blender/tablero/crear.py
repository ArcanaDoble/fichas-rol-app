"""Ensamblaje de estudio a partir del patrón del tablero D de seis por cuatro."""

import argparse
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

aqui = Path(__file__).resolve().parent
raiz = aqui.parents[2]
arte = raiz / "services/patio-de-ceniza/relieve"
sys.path[:0] = [str(aqui)] + [
    str(aqui.parent / d) for d in ("marco", "losas", "mandos")
]
import estudio
import piezas
import rosa


def vitrina(sc):
    sc.render.engine = "CYCLES"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.resolution_percentage = 100
    sc.render.resolution_x = 1728
    sc.render.resolution_y = 1084
    sc.cycles.use_denoising = True
    sc.cycles.samples = 64
    sc.cycles.max_bounces = 5
    sc.world = bpy.data.worlds.new("Plata del cielo")
    sc.world.color = (0.27, 0.28, 0.30)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - High Contrast"
    sc.view_settings.exposure = -1.145
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "MILLIMETERS"
    sc.camera = estudio.camara("Velada", (0.115, -0.59, 0.48), (0, -0.003, 0), 0.419)
    estudio.camara("Planta", (0.0001, -0.001, 0.62), (0, -0.001, 0), 0.466)
    estudio.camara("Medir", (-0.018, -0.203, 0.082), (-0.003, -0.117, 0.005), 0.171)
    estudio.camara("Mapa", (0.088, -0.028, 0.137), (0.112, 0.111, 0.001), 0.14)
    estudio.camara("Canto", (0.282, -0.378, 0.12), (0.133, -0.085, 0.0005), 0.101)
    estudio.camara("Rosa", (0.104, -0.252, 0.18), (0, 0, 0.001), 0.132)
    estudio.camara("Zonas", (-0.078, -0.027, 0.133), (-0.114, 0.11, 0.002), 0.142)
    estudio.lampara(
        "Ventana", (-0.24, -0.145, 0.32), 0.198, 0.25, 6.6, (1, 0.894, 0.791)
    )
    estudio.lampara(
        "Reflejo de seda", (0.28, 0.155, 0.19), 0.14, 0.33, 2.1, (0.96, 0.955, 1)
    )
    estudio.lampara(
        "Filo", (-0.191, 0.316, 0.145), 0.31, 0.064, 1.96, (1, 0.953, 0.795)
    )
    estudio.lampara(
        "Rebote", (0.066, -0.26, 0.343), 0.24, 0.19, 1.73, (1, 0.972, 0.923)
    )


def soporte(nombre, ubicacion, dimensiones, mat, coleccion):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ubicacion)
    obj = bpy.context.object
    obj.name = nombre
    obj.dimensions = dimensiones
    obj.data.materials.append(mat)
    bpy.context.collection.objects.unlink(obj)
    coleccion.objects.link(obj)
    return obj


def mesa(coleccion):
    # La cama sostiene las losas. El tablero asienta en el último pliegue
    # de la moldura. La madera de la mesa es sólo apoyo de estudio.
    base = -0.007858
    asiento = -0.0054
    soporte(
        "Lecho de la pizarra",
        (0, 0, (base + asiento) * 0.5),
        (0.3007, 0.2007, asiento - base),
        piezas.material("fondo"),
        coleccion,
    )
    # El paño exterior se ve en varias cámaras. Dar continuidad a la veta
    # tal como cruza la mesa de Velada en vez de repetir la franja del marco.
    mat = estudio.acabado(arte.parent / "original/arte/nogal-de-mesa.webp")
    mat.name = "Mesa del taller"
    mat.diffuse_color = (0.049, 0.021, 0.009, 1)
    nodos = mat.node_tree.nodes
    corte = next(n for n in nodos if n.type == "TEX_IMAGE")
    corte.extension = "MIRROR"
    corte.label = "Nogal de la mesa"
    nodos.active = corte
    nodos.remove(next(n for n in nodos if n.type == "MAP_RANGE"))
    shader = nodos["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.59
    shader.inputs["Specular IOR Level"].default_value = 0.177
    rallado = next(n for n in nodos if n.type == "BUMP")
    rallado.inputs["Distance"].default_value = 0.000142
    mat.node_tree.links.new(corte.outputs["Color"], rallado.inputs["Height"])
    piezas.entonar(mat, (0.53, 0.62, 0.75))
    pie = soporte("Sobre", (0, 0, base - 0.01), (0.92, 0.9, 0.02), mat, coleccion)
    uv = pie.data.uv_layers.active
    for lazo in pie.data.loops:
        v = pie.data.vertices[lazo.vertex_index].co
        uv.data[lazo.index].uv = (0.5 + v.x * 1.465, 0.5 + v.y * 2.15)


def banco(sombra):
    sombra.type = "SOLID"
    sombra.light = "STUDIO"
    sombra.studio_light = "paint.sl"
    sombra.color_type = "TEXTURE"
    sombra.show_object_outline = False
    sombra.show_specular_highlight = False
    sombra.show_shadows = True
    sombra.shadow_intensity = 0.38
    sombra.show_cavity = True
    sombra.cavity_type = "BOTH"
    sombra.curvature_ridge_factor = 0.6
    sombra.curvature_valley_factor = 1.48
    sombra.cavity_ridge_factor = 0.88
    sombra.cavity_valley_factor = 1.54


def preparar(patron, fuente):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    sc = bpy.context.scene
    sc.name = "01 · Partida"
    vitrina(sc)
    colecciones = {}
    for clave, nombre in [
        ("marco", "01 · Bastidor"),
        ("piedra", "02 · Veinticuatro losas"),
        ("taracea", "03 · Rosa y crecientes"),
        ("norte", "04 · Zonas y Mapa"),
        ("juego", "05 · Medir y Señalar"),
        ("regla", "06 · Ancho y Alto"),
    ]:
        c = bpy.data.collections.new(nombre)
        sc.collection.children.link(c)
        colecciones[clave] = c
    letra = bpy.data.fonts.load(str(fuente))
    letra.pack()
    bpy.data.texts.load(
        str(arte.parent / "original/arte/cinzel-OFL.txt"), internal=True
    )
    flor = rosa.modelo()
    textura = piezas.texturas(arte)
    mesa(colecciones["marco"])
    piedras = piezas.entarimar(
        colecciones["piedra"], patron["geometria"]["pizarra"], textura
    )
    piezas.cuadrantes(flor, colecciones["taracea"], piedras)
    piezas.esquinas(fuente.parent / "creciente.png", colecciones["taracea"], piedras)
    piezas.montaje(patron, colecciones, textura, letra)
    for obj in bpy.context.scene.objects:
        obj.select_set(False)
    bpy.context.view_layer.objects.active = None
    sc.display.light_direction = (0.52, 0.46, 0.91)
    banco(sc.display.shading)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            vista = area.spaces.active
            vista.region_3d.view_distance = 0.42
            vista.region_3d.view_location = Vector((0, 0, 0))
            vista.region_3d.view_rotation = sc.camera.rotation_euler.to_quaternion()
            vista.clip_start = 0.0008
            vista.clip_end = 8
            vista.overlay.show_overlays = False
            vista.region_3d.view_perspective = "ORTHO"
            banco(vista.shading)
    bpy.context.view_layer.update()
    # El mismo bastidor y el mismo suelo en dos escenas. Cambia sólo el
    # par de mandos del sur. Así se puede alternar sin tocar la visibilidad.
    taller = sc.copy()
    taller.name = "02 · Cartografía"
    # Una escena nueva mediante copy() queda sin usuario al guardar en
    # segundo plano. Conservar ambas aunque se guarde con la otra activa.
    sc.use_fake_user = True
    taller.use_fake_user = True
    sc.collection.children.unlink(colecciones["regla"])
    taller.collection.children.unlink(colecciones["juego"])
    taller.camera = bpy.data.objects["Medir"]
    bpy.context.window.scene = sc
    bpy.ops.file.pack_all()
    return sc, taller, piedras


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument(
        "--salida", type=Path, default=raiz / "output/velada-blender/tablero/talla-D"
    )
    p.add_argument("--ancho", type=int, default=1728)
    p.add_argument("--muestras", type=int, default=48)
    p.add_argument("--vistas", nargs="*", default=[])
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    destino = args.salida.resolve()
    sc, taller, piedras = preparar(
        json.loads((destino / "patron.json").read_text(encoding="utf-8")),
        destino / "letras.ttf",
    )
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(
        filepath=str(destino / "Tablero-D.blend"), compress=True
    )
    pedidos = [v for v in args.vistas if v not in {"Regla", "Alzado", "Banco"}]
    if pedidos:
        estudio.renderizar(sc, destino, pedidos, args.ancho, args.muestras)
    if "Regla" in args.vistas:
        bpy.context.window.scene = taller
        bpy.data.objects["Medir"].name = "Regla"
        estudio.renderizar(taller, destino, ["Regla"], args.ancho, args.muestras)
    if "Alzado" in args.vistas:
        bpy.context.window.scene = sc
        piedras[2, 2].location.z += piezas.U * 0.0625
        bpy.data.objects["Rosa"].name = "Alzado"
        estudio.renderizar(sc, destino, ["Alzado"], args.ancho, args.muestras)
        piedras[2, 2].location.z = 0
    if "Banco" in args.vistas:
        bpy.context.window.scene = sc
        sc.camera = bpy.data.objects["Velada"]
        sc.render.engine = "BLENDER_WORKBENCH"
        sc.view_settings.look = "None"
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.exposure = 0
        sc.render.resolution_x = args.ancho
        sc.render.resolution_y = round(0.628 * args.ancho)
        sc.render.filepath = str(destino / "banco.png")
        bpy.ops.render.render(write_still=True)
