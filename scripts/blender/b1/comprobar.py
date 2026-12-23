"""Comprobar el barrido completo entre cuerpos rígidos."""

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from taller import ALZADA, PASADOR, PERNIO, TOPE, metros


def cuerpos_del_visor(buffer):
    """Comprobar también los vértices cuantizados, después de quitar biseles."""
    from visor import CABECERA, REDUCCION, VERTICE

    cabecera = CABECERA.unpack_from(buffer)
    ejes = [v * REDUCCION * 0.001 for v in PERNIO + PASADOR] + [TOPE, ALZADA]
    if any(abs(a - b) > 1e-6 for a, b in zip(cabecera[3:], ejes)):
        raise ValueError("Los ejes de la mesa y de Blender difieren")
    offset = CABECERA.size
    for cantidad in cabecera[:3]:
        final = offset + cantidad * VERTICE.size
        indices = {}
        vs, fs, nombres = [], [], []
        cara = []
        for punto in VERTICE.iter_unpack(memoryview(buffer)[offset:final]):
            xyz = punto[:3]
            if xyz not in indices:
                indices[xyz] = len(vs)
                vs.append(Vector(xyz) / (60000 * REDUCCION))
            cara.append(indices[xyz])
            if not 0.99 < Vector(punto[3:6]).length / 127 < 1.01:
                raise ValueError("Normal de vértice inválida")
            if len(cara) == 3:
                a, b, c = (vs[i] for i in cara)
                if (b - a).cross(c - a).length_squared < 1e-22:
                    raise ValueError("Triángulo degenerado en la exportación")
                fs.append(cara)
                nombres.append("Material " + str(punto[6]))
                cara = []
        if cara or not fs:
            raise ValueError("Sólido incompleto")
        yield vs, fs, nombres
        offset = final
    if offset != len(buffer):
        raise ValueError("Longitud incorrecta")


def cuerpos_de_estudio(b):
    deps = bpy.context.evaluated_depsgraph_get()
    for grupo in b.partes[:3]:
        vs, fs, nombres = [], [], []
        for ob in grupo.objects:
            if ob.type != "MESH":
                continue
            o = ob.evaluated_get(deps)
            mesh = o.data
            start = len(vs)
            vs.extend(o.matrix_world @ v.co for v in mesh.vertices)
            mesh.calc_loop_triangles()
            fs.extend(
                tuple(start + i for i in tri.vertices) for tri in mesh.loop_triangles
            )
            nombres.extend([ob.name] * len(mesh.loop_triangles))
        print("Parte", grupo.name, len(fs), flush=True)
        yield vs, fs, nombres


def validar(b, n, buffer=None):
    b.pose(0.0)
    datos = list(cuerpos_de_estudio(b) if buffer is None else cuerpos_del_visor(buffer))
    total = {}
    fijo = BVHTree.FromPolygons(*datos[0][:2], all_triangles=True)
    for i in range(n + 1):
        b.pose(i / n)
        arboles = [fijo]
        for j in (1, 2):
            pivot = metros(PERNIO if j == 1 else PASADOR)
            m = b.ejes[j].matrix_world
            vs, fs, _ = datos[j]
            arboles.append(
                BVHTree.FromPolygons(
                    [m @ (v - pivot) for v in vs], fs, all_triangles=True
                )
            )
        for j, k in [(0, 1), (0, 2), (1, 2)]:
            for a, c in arboles[j].overlap(arboles[k]):
                key = datos[j][2][a] + " / " + datos[k][2][c]
                if key not in total:
                    total[key] = [i, i]
                total[key][1] = i
    print(
        "Barrido",
        "estudio" if buffer is None else "visor",
        n + 1,
        "poses",
        total if total else "limpio",
        flush=True,
    )
    b.pose(0.0)
    return total


def validar_encuadre(sc, grupos):
    """Medir las cuatro holguras de la cámara ortográfica en cada pose."""
    import numpy as np

    deps = bpy.context.evaluated_depsgraph_get()
    cuerpos = []
    for grupo in grupos:
        for obj in grupo.objects:
            if obj.type != "MESH":
                continue
            puntos = obj.evaluated_get(deps).data.vertices
            xyz = np.empty(3 * len(puntos), dtype="f")
            puntos.foreach_get("co", xyz)
            datos = np.ones((len(puntos), 4), dtype="f")
            datos[:, :3] = xyz.reshape(-1, 3)
            cuerpos.append((obj, datos))
    menor = 1.0
    proporcion = sc.render.resolution_y / sc.render.resolution_x
    cam = sc.camera
    for f in range(sc.frame_start, sc.frame_end + 1):
        sc.frame_set(f)
        vista = cam.matrix_world.inverted()
        escala = cam.data.ortho_scale * np.array([1.0, proporcion])
        for obj, puntos in cuerpos:
            xy = puntos @ np.array(vista @ obj.matrix_world).T[:, :2]
            margen = 0.5 - np.max(np.abs(xy) / escala)
            if margen < 0.05:
                raise RuntimeError(
                    f"El plano de {obj.name} queda justo en el fotograma {f}"
                )
            menor = min(menor, margen)
    sc.frame_set(sc.frame_start)
    print(
        "Encuadre",
        sc.frame_end - sc.frame_start + 1,
        "poses con margen mínimo",
        f"{menor:.1%}",
    )
