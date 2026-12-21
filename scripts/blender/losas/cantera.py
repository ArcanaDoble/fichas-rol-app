"""Malla de una loseta a escala y sus dos resoluciones para Velada."""

import json
from math import cos, radians, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from piedra import CAMPO, LADO

PASO = 0.05  # metros por casilla en el estudio de Blender
ALZADA = 0.0625
# Semiancho, cota, ángulo respecto a la cara superior y distancia de
# desarrollo del UV. El pliegue oscuro de la base queda bajo el canto.
PERFIL = (
    (0.4815, 0, 0, 0),
    (0.4887, -0.0018, 24, 0.0003),
    (0.4940, -0.0072, 60, 0.0026),
    (0.4957, -0.0147, 89, 0.0084),
    (0.4957, -0.0332, 91, 0.0241),
    (0.4940, -0.0365, 129, 0.028),
    (0.4910, -0.0385, 102, 0.034),
    (0.4910, -0.0880, 90, 0.072),
    (0.4883, -0.102, 122, 0.084),
    (0.4815, -0.108, 159, 0.095),
)
LIGERA = (0, 2, 3, 5, 9)


def objeto(nombre, reducida=False):
    """Tramos convexos de una piedra rectificada, con una vuelta sin costura."""
    perfil = [PERFIL[i] for i in LIGERA] if reducida else PERFIL
    segmentos = 1 if reducida else 2
    ancho = 4 * (segmentos + 1)
    vertices, uv, normales, caras = [], [], [], []
    for radio, z, angulo, extension in perfil:
        a = radians(angulo)
        radio_esquina = 0.016 + (radio - perfil[0][0]) * 0.59
        recto = radio - radio_esquina
        for k in range(4):
            cx, cy = ((1, 1), (-1, 1), (-1, -1), (1, -1))[k]
            for j in range(segmentos + 1):
                phi = radians(90 * (k + j / segmentos))
                nx, ny = cos(phi), sin(phi)
                x = cx * recto + nx * radio_esquina
                y = cy * recto + ny * radio_esquina
                vertices.append((x * PASO, y * PASO, z * PASO))
                uv.append(
                    (
                        0.5 + CAMPO * (x + extension * nx),
                        0.5 + CAMPO * (y + extension * ny),
                    )
                )
                normales.append((nx * sin(a), ny * sin(a), cos(a)))
    caras.append(tuple(range(ancho)))
    for i in range(len(perfil) - 1):
        for j in range(ancho):
            p = i * ancho + j
            q = i * ancho + (j + 1) % ancho
            caras.append((p, p + ancho, q + ancho, q))
    caras.append(tuple(range(len(vertices) - 1, len(vertices) - ancho - 1, -1)))
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(vertices, [], caras)
    malla.update()
    assert not malla.validate(), "Geometría degenerada"
    bm = bmesh.new()
    bm.from_mesh(malla)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert bm.calc_volume(signed=True) > 0
    bm.free()
    coords = malla.uv_layers.new(name="Corte")
    for l in malla.loops:
        coords.data[l.index].uv = uv[l.vertex_index]
    for pol in malla.polygons:
        pol.use_smooth = pol.index < len(caras) - 1
    malla.normals_split_custom_set_from_vertices(normales)
    malla.update()
    return malla


def modelo(malla):
    """Recoger las posiciones y normales de Blender sin exportar la cara oculta."""
    malla.calc_loop_triangles()
    uv = malla.uv_layers.active.data
    caras = []
    puntos = [None] * len(malla.vertices)
    for pol in list(malla.polygons)[:-1]:
        assert pol.area > 0
        caras.append(list(pol.vertices))
        for l in pol.loop_indices:
            i = malla.loops[l].vertex_index
            n = malla.corner_normals[l].vector
            co = malla.vertices[i].co / PASO + Vector((0.5, 0.5, 0))
            assert 0 < co.x < 1 and 0 < co.y < 1 and -0.109 < co.z <= 0
            u, v = uv[l].uv
            assert 0 < u < 1 and 0 < v < 1
            p = [round(x, 5) for x in (*co, *n, u, v)]
            assert puntos[i] is None or puntos[i] == p
            puntos[i] = p
    assert all(puntos)
    return {"p": puntos, "f": caras}


def exportar(destino: Path):
    malla = objeto("Pizarra · corte de cantería")
    ligera = objeto("Pizarra · vista general", True)
    with destino.open("w", encoding="utf-8") as f:
        json.dump(
            {"lado": LADO, "cerca": modelo(malla), "lejos": modelo(ligera)},
            f,
            separators=(",", ":"),
            allow_nan=False,
        )
        f.write("\n")
    for obj in [malla, ligera]:
        print(
            obj.name,
            len(obj.vertices),
            "vértices",
            len(obj.loop_triangles),
            "triángulos",
        )
    return malla


def muestra(malla, material, x, y, corte, realce=False):
    """Asignar uno de los cortes de la plancha a la pieza de exposición."""
    m = malla.copy()
    for c in m.uv_layers.active.data:
        u, v = c.uv
        c.uv = ((u + corte % LADO) / LADO, 1 - (v + corte // LADO) / LADO)
    m.materials.append(material)
    obj = bpy.data.objects.new(f"Losa {corte + 1:02d}", m)
    obj.location = (x * PASO, -y * PASO, ALZADA * PASO if realce else 0)
    bpy.context.collection.objects.link(obj)
    return obj
