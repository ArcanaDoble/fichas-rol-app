"""Dos pases ortográficos de Cycles sin iluminar.

Izquierda: color con oclusión de contacto. Derecha: normal XY y respuesta
metálica. Se reutiliza el canal de la serpentina del tablero A. Los reflejos
y las sombras que arrojen los jugadores se resuelven en el navegador.
"""

from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import estudio
import numpy as np
import piedra
from cantera import PASO

RES = 1024
ANCHO = 1.6


def pasar(mat, normal):
    n = mat.node_tree.nodes
    conectar = mat.node_tree.links.new
    shader = n.get("Principled BSDF")
    salida = n.get("Material Output")
    emisor = n.new("ShaderNodeEmission")
    if normal:
        mapa = n.new("ShaderNodeVectorMath")
        mapa.operation = "MULTIPLY_ADD"
        # El norte de Blender apunta hacia arriba y las filas crecen hacia abajo.
        mapa.inputs[1].default_value = (0.5, -0.5, 0.0)
        mapa.inputs[2].default_value = (0.5, 0.5, mat.metallic)
        conectar(shader.inputs["Normal"].links[0].from_socket, mapa.inputs[0])
        conectar(mapa.outputs[0], emisor.inputs[0])
    else:
        oclusion = n.new("ShaderNodeAmbientOcclusion")
        oclusion.samples = 6
        oclusion.inputs["Distance"].default_value = 0.0028
        oclusion.only_local = True
        producto = n.new("ShaderNodeMixRGB")
        producto.blend_type = "MULTIPLY"
        producto.inputs[0].default_value = 0.87
        conectar(shader.inputs["Base Color"].links[0].from_socket, producto.inputs[1])
        conectar(oclusion.outputs["AO"], producto.inputs[2])
        conectar(producto.outputs[0], emisor.inputs[0])
    conectar(emisor.outputs[0], salida.inputs[0])


def estampar(troquel, destino):
    # La escena .blend ya está guardada en su estado de exposición.
    sc = bpy.context.scene
    estudio.acelerador(sc)
    sc.camera = estudio.camara("Punzón", (0, 0, 0.2), (0, 0, 0), PASO * ANCHO)
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "32"
    sc.render.filter_size = 1.12
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.samples = 10
    sc.cycles.max_bounces = 0
    sc.render.film_transparent = True
    for o in sc.objects:
        o.hide_render = o not in [troquel, sc.camera]

    def pase(temporal, normales):
        for mat in troquel.data.materials:
            pasar(mat, normales)
        archivo = Path(temporal) / "impresion.exr"
        sc.render.filepath = str(archivo)
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(str(archivo), check_existing=False)
        datos = np.empty((RES, RES, 4), dtype="f")
        im.pixels.foreach_get(datos.ravel())
        bpy.data.images.remove(im)
        if normales:
            datos[:, :, :3] += (1 - datos[:, :, 3:4]) * np.array(
                [0.5, 0.5, 0], dtype="f"
            )
        else:
            c = np.maximum(0, datos[:, :, :3])
            datos[:, :, :3] = np.where(
                c > 0.0031308, 1.055 * c ** (1 / 2.4) - 0.055, c * 12.92
            )
        assert np.isfinite(datos).all()
        datos[:, :, 3] = 1
        return np.clip(datos[::-1], 0, 1)

    with TemporaryDirectory() as temporal:
        color = pase(temporal, False)
        normal = pase(temporal, True)
        assert color[RES // 2, RES // 2, 0] > 0.25
        assert normal[RES // 2, RES // 2, 2] > 0.5
        assert normal[:, :, 0].std() > 0.033
        sc.render.image_settings.file_format = "WEBP"
        piedra.grabar(
            np.concatenate((color, normal), axis=1), destino / "rosa.webp", 98
        )
