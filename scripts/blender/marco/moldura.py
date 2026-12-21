"""Sección de la regleta y el faldón en anchos de listón.

La repisa de letras queda 0,001 por debajo de la cota nominal. La vuelta
inferior siempre termina en la mesa, aunque se ensanche el larguero.
"""

import bpy
import herrero
import rosa
from estudio import acabado

# Distancia desde la piedra, altura y material del tramo que llega a la estación.
PERFIL = (
    (0.000, -0.518, "fondo"),
    (0.000, -0.076, "fondo"),
    (0.006, -0.028, "viejo"),
    (0.018, -0.015, "viejo"),
    (0.033, -0.006, "oro"),
    (0.052, 0.000, "ocre"),
    (0.069, 0.002, "plata"),
    (0.082, -0.004, "viejo"),
    (0.089, -0.007, "fondo"),
    (0.451, -0.007, "verde"),
    (0.458, -0.009, "fondo"),
    (0.47, 0.001, "viejo"),
    (0.483, 0.011, "oro"),
    (0.497, 0.015, "plata"),
    (0.513, 0.009, "oro"),
    (0.521, -0.004, "viejo"),
    (0.532, -0.010, "fondo"),
    (0.555, -0.007, "madera"),
    (0.59, -0.001, "madera"),
    (0.67, 0.004, "madera"),
    (0.765, 0.004, "madera"),
    (0.839, -0.002, "madera"),
    (0.854, -0.008, "madera"),
    (0.874, -0.008, "viejo"),
    (0.891, 0.001, "oro"),
    (0.901, -0.002, "ocre"),
    (0.913, -0.009, "viejo"),
    (0.935, -0.007, "madera"),
    (0.951, -0.011, "madera"),
    (0.973, -0.025, "madera"),
    (0.987, -0.043, "madera"),
    (0.992, -0.068, "madera"),
    (0.989, -0.096, "madera"),
    (0.978, -0.113, "madera"),
    (0.967, -0.119, "madera"),
    (0.965, -0.137, "fondo"),
    (0.969, -0.149, "bronce"),
    (0.975, -0.153, "oro"),
    (0.969, -0.167, "ocre"),
    (0.953, -0.18, "viejo"),
    (0.945, -0.194, "madera"),
    (0.94, -0.212, "madera"),
    (0.936, -0.261, "madera"),
    (0.924, -0.291, "madera"),
    (0.904, -0.306, "madera"),
    (0.888, -0.335, "madera"),
    (0.887, -0.364, "madera"),
    (0.906, -0.394, "madera"),
    (0.933, -0.404, "madera"),
    (0.949, -0.416, "viejo"),
    (0.951, -0.43, "oro"),
    (0.946, -0.441, "bronce"),
    (0.932, -0.455, "fondo"),
    (0.945, -0.468, "madera"),
    (0.963, -0.483, "madera"),
    (0.985, -0.512, "madera"),
    (0.987, -0.535, "madera"),
    (0.981, -0.549, "madera"),
    (0.949, -0.570, "madera"),
    (0.000, -0.570, "fondo"),
)
PALETA = (*herrero.PALETA, "madera")


def estuche(textura):
    madera = acabado(textura)
    madera.name = "Nogal al aceite"
    madera.node_tree.nodes.get("Principled BSDF").inputs[
        "Specular IOR Level"
    ].default_value = 0.39
    for node in madera.node_tree.nodes:
        if node.type == "BUMP":
            node.inputs["Distance"].default_value = 0.000047
            node.label = "Fibra del nogal"
        if node.type == "TEX_IMAGE":
            node.extension = "MIRROR"
    puntos, caras, uv, material = [], [], [], []
    for lado in [0, 1]:
        for i, (p, z, mat) in enumerate(PERFIL):
            # La bisectriz se comparte entre el larguero y el travesaño.
            m = p * (1 - 0.13 / 0.576)
            a = p * (1 - 0.13 / 0.288)
            k = len(puntos)
            for x, y in [(-m, -m), (-a, -p), (5, -p)]:
                u, v = (y, x) if lado else (x, y)
                puntos.append(
                    (u * herrero.ANCHO, -v * herrero.ANCHO, z * herrero.ANCHO)
                )
                uv.append(
                    (
                        x * 0.077 + 0.21 + lado * 0.349,
                        1 - (0.058 + p * 0.399 - z * 0.78),
                    )
                )
            if i:
                for j in [0, 1]:
                    ind = [k - 3 + j, k - 2 + j, k + 1 + j, k + j]
                    # El vértice interior es común a ambos hombros.
                    if j == 0 and PERFIL[i - 1][0] == 0:
                        if not p:
                            continue
                        ind = ind[1:]
                    if j == 0 and not p:
                        ind = ind[:-1]
                    caras.append(ind[::-1] if lado else ind)
                    material.append(PALETA.index(mat))
    malla = bpy.data.meshes.new("Larguero · corte a inglete")
    malla.from_pydata(puntos, [], caras)
    malla.update()
    coords = malla.uv_layers.new(name="Veta")
    for l in malla.loops:
        coords.data[l.index].uv = uv[l.vertex_index]
    for mat in PALETA:
        if mat == "madera":
            malla.materials.append(madera)
        else:
            malla.materials.append(
                bpy.data.materials.get(rosa.ACABADOS[mat][0]) or rosa.material(mat)
            )
    for pol, mat in zip(malla.polygons, material):
        pol.material_index = mat
    assert not malla.validate()
    obj = bpy.data.objects.new(malla.name, malla)
    bpy.context.collection.objects.link(obj)
    return obj


def perfil():
    return [[x, z, PALETA.index(mat)] for x, z, mat in PERFIL]
