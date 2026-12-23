"""Calado del creciente. Sigue el contorno de la impresión del propio juego."""

from collections import defaultdict

import bpy
import numpy as np


def simplificar(arco, tolerancia=0.34):
    # Se conserva cualquier inflexión de más de 12 micras en la talla.
    if len(arco) < 3:
        return arco
    a, b = arco[0], arco[-1]
    x, y = b[0] - a[0], b[1] - a[1]
    dist, i = max(
        (abs(x * (py - a[1]) - y * (px - a[0])), i)
        for i, (px, py) in enumerate(arco[1:-1], 1)
    )
    if dist * dist < tolerancia**2 * (x * x + y * y):
        return [a, b]
    return simplificar(arco[: i + 1])[:-1] + simplificar(arco[i:])


def trazados(im):
    w, h = im.size
    rgba = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(rgba)
    alfa = rgba.reshape(h, w, 4)[:, :, 3].astype(float)
    nivel = 0.47
    mascara = alfa > nivel
    assert not mascara[[0, -1]].any() and not mascara[:, [0, -1]].any()
    # Los dos cruces de una celda están en los mismos hilos que los de
    # sus dos vecinas. Registrar la posición sólo una vez por hilo.
    hilos = defaultdict(list)
    for j, i in zip(*np.where(mascara[:, 1:] != mascara[:, :-1]), strict=True):
        x = i + (nivel - alfa[j, i]) / (alfa[j, i + 1] - alfa[j, i])
        vertice = (float(x) + 0.5, float(j) + 0.5)
        hilos[i, j].append(vertice)
        hilos[i, j - 1].append(vertice)
    for j, i in zip(*np.where(mascara[1:] != mascara[:-1]), strict=True):
        y = j + (nivel - alfa[j, i]) / (alfa[j + 1, i] - alfa[j, i])
        vertice = (float(i) + 0.5, float(y) + 0.5)
        hilos[i, j].append(vertice)
        hilos[i - 1, j].append(vertice)
    vecinos = defaultdict(list)

    def tramo(a, b):
        vecinos[a].append(b)
        vecinos[b].append(a)

    for (i, j), n in hilos.items():
        if len(n) == 2:
            tramo(*n)
        else:
            assert len(n) == 4
            # Los dos primeros puntos están en los cortes horizontales.
            unir = bool(mascara[j, i]) == (alfa[j : j + 2, i : i + 2].mean() >= nivel)
            tramo(n[0], n[3 if unir else 2])
            tramo(n[1], n[2 if unir else 3])
    while vecinos:
        origen = next(iter(vecinos))
        recorrido, vertice = [], origen
        while True:
            a, b = vecinos.pop(vertice)
            otro = b if recorrido and a == recorrido[-1] else a
            recorrido.append(vertice)
            if otro == origen:
                break
            vertice = otro
        if len(recorrido) < 12:
            continue
        medio = len(recorrido) // 2
        arco = (
            simplificar(recorrido[: medio + 1])[:-1]
            + simplificar(recorrido[medio:] + [origen])[:-1]
        )
        if len(arco) > 2:
            yield [(x / w, y / h - 1) for x, y in arco]


def troquel(im, lado):
    curva = bpy.data.curves.new("Calado del latón", "CURVE")
    curva.dimensions = "2D"
    curva.fill_mode = "BOTH"
    curva.extrude = 0.000022
    for contorno in trazados(im):
        hilo = curva.splines.new("POLY")
        hilo.points.add(len(contorno) - 1)
        for vertice, (x, y) in zip(hilo.points, contorno, strict=True):
            vertice.co = (x * lado, y * lado, 0, 1)
        hilo.use_cyclic_u = True
    obj = bpy.data.objects.new("Patrón", curva)
    bpy.context.collection.objects.link(obj)
    sistema = bpy.context.evaluated_depsgraph_get()
    m = bpy.data.meshes.new_from_object(obj.evaluated_get(sistema))
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curva)
    mapa = m.uv_layers.active or m.uv_layers.new()
    mapa.name = "Esquinas"
    for cara in m.polygons:
        for i in cara.loop_indices:
            v = m.vertices[m.loops[i].vertex_index].co
            mapa.data[i].uv = (v.x / lado, 1 + v.y / lado)
    assert len(m.polygons) > 100 and not m.validate()
    return m
