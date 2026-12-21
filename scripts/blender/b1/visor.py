"""Malla de tres sólidos para la bóveda de Velada. Enviar los puntos de
giro junto con las piezas evita una segunda toma de medidas en Javascript.
"""

import gzip
import struct

import bpy
import numpy as np
from madera import LADO
from taller import ALZADA, PASADOR, PERNIO, TOPE

REDUCCION = 0.498 / 0.570
MATERIALES = {
    "boveda": 101,
    "tabla": 102,
    "lado": 103,
    "raiz": 104,
    "piso": 105,
    "hierro": 106,
    "acero": 107,
    "plata": 108,
    "oscuro": 109,
}
CABECERA = struct.Struct("<III8f")
VERTICE = struct.Struct("<hhhbbbBHH")


def atlas(sc, dest, tinta, buril):
    """Un único texel por muestra. El alfa almacena la altura del buril
    y no se mezcla con la madera cuando WebP comprime los colores."""
    datos = np.empty((LADO, LADO, 4), dtype="f")
    datos[:, :, :3] = tinta[::-1]
    datos[:, :, 3] = (36 + np.round(buril[::-1] * 216)) / 255
    im = bpy.data.images.new("Desarrollo", LADO, LADO, alpha=True, is_data=True)
    im.colorspace_settings.name = "Non-Color"
    im.alpha_mode = "CHANNEL_PACKED"
    im.pixels.foreach_set(datos.ravel())
    im.update()
    vista = sc.view_settings
    fmt = sc.render.image_settings
    prev = (
        vista.view_transform,
        vista.look,
        fmt.file_format,
        fmt.color_mode,
        fmt.quality,
    )
    archivo = dest / "cofre.webp"
    try:
        vista.view_transform = "Raw"
        vista.look = "None"
        fmt.file_format = "WEBP"
        fmt.color_mode = "RGBA"
        fmt.quality = 93
        im.save_render(str(archivo), scene=sc)
    finally:
        (
            vista.view_transform,
            vista.look,
            fmt.file_format,
            fmt.color_mode,
            fmt.quality,
        ) = prev
        bpy.data.images.remove(im)
    return archivo.read_bytes()


def cuerpo(salida, grupo, deps):
    start = len(salida)
    for ob in grupo.objects:
        if ob.type != "MESH" or not ob["visor"]:
            continue
        original = ob["acabado"]
        data = ob.evaluated_get(deps).data
        data.calc_loop_triangles()
        uv = data.uv_layers[0].data if data.uv_layers else None
        normals = data.corner_normals
        vertices = data.vertices
        for tri in data.loop_triangles:
            p = [vertices[i].co for i in tri.vertices]
            if (p[1] - p[0]).cross(p[2] - p[0]).length_squared < 1.0e-19:
                continue
            for i, v in zip(tri.loops, p):
                normal = normals[i].vector
                if normal.length_squared < 0.1:
                    normal = tri.normal
                u, vv = uv[i].uv if uv else (0.0, 0.0)
                salida.extend(
                    VERTICE.pack(
                        *(round(c * REDUCCION * 60000.0) for c in v),
                        *(round(127.0 * c) for c in normal),
                        MATERIALES[original],
                        round(max(0, min(1, u)) * 65535),
                        round(max(0, min(1, vv)) * 65535),
                    )
                )
    return (len(salida) - start) // VERTICE.size


def exportar(sc, b, dest, mapas, comprobaciones):
    salida = bytearray(CABECERA.size)
    cambios = []
    # Eliminar los biseles menores a un milímetro en el visor. Se conservan
    # los quiebros que alteran el perfil del contorno, el cierre y las asas.
    for grupo in b.partes[:3]:
        for ob in grupo.objects:
            if ob.type != "MESH":
                continue
            canto = ob.modifiers.get("Canto")
            if canto:
                cambios.append((canto, canto.segments, canto.show_viewport))
                canto.segments = 1
                canto.show_viewport = canto.width >= 0.001 or ob.name.startswith(
                    ("Escudo", "Lengüeta")
                )
    try:
        b.pose(0.0)
        deps = bpy.context.evaluated_depsgraph_get()
        cantidades = [cuerpo(salida, grupo, deps) for grupo in b.partes[:3]]
    finally:
        for canto, n, visible in cambios:
            canto.segments = n
            canto.show_viewport = visible
        bpy.context.view_layer.update()
    CABECERA.pack_into(
        salida,
        0,
        *cantidades,
        *(v * 0.001 * REDUCCION for v in PERNIO + PASADOR),
        TOPE,
        ALZADA,
    )
    if comprobaciones:
        from comprobar import validar

        if validar(b, comprobaciones, salida):
            raise RuntimeError("La exportación contiene intersecciones")
    imagen = atlas(sc, dest, *mapas)
    salida.extend(imagen)
    final = dest / "cofre-tallado.bin"
    temporal = final.with_suffix(".tmp")
    temporal.write_bytes(salida)
    temporal.replace(final)
    print("Malla", cantidades, sum(cantidades) // 3, "triángulos")
    print(
        "Atlas",
        len(imagen),
        "total",
        len(salida),
        "gzip",
        len(gzip.compress(salida, 4)),
    )
