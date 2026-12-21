"""Convierte el patrón de Velada en objetos editables de Blender.

La mesa de la web usa Y hacia abajo. Aquí se refleja el mismo eje y se
conservan el origen de cada caja, las normales del bisel y el despiece.
"""

from base64 import b64decode
from math import atan2

import bmesh
import bpy
import estudio
import numpy as np
import relojeria
import rosa
import taracea
from cantera import PASO as U
from mathutils import Vector

MATERIALES = {
    4: "viejo",
    8: "piedra",
    11: "pizarra",
    12: "pizarra",
    13: "nogal",
    19: "oro",
    40: "verde",
    42: "hilo",
    43: "plata",
    44: "lacre",
    51: "guijarro",
    54: "azul",
}


def enlazar(nombre, data, coleccion):
    obj = bpy.data.objects.new(nombre, data)
    coleccion.objects.link(obj)
    return obj


def sobre(obj, padre):
    obj.parent = padre
    obj.matrix_parent_inverse = padre.matrix_basis.inverted()


def posicion(x, y, z):
    return Vector(((x - 3) * U, (2 - y) * U, z * U))


def entonar(mat, tinte):
    mat.node_tree.nodes.active = next(
        n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE"
    )
    base = mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
    mezcla = mat.node_tree.nodes.new("ShaderNodeMixRGB")
    mezcla.location = (-108, 682)
    mezcla.label = "Tinte al aceite"
    mezcla.blend_type = "MULTIPLY"
    mezcla.inputs[0].default_value = 1
    mezcla.inputs[2].default_value = (*tinte, 1)
    mat.node_tree.links.new(base.links[0].from_socket, mezcla.inputs[1])
    mat.node_tree.links.new(mezcla.outputs[0], base)


def texturas(arte):
    piedra = estudio.acabado(arte / "pizarra.webp")
    nogal = estudio.acabado(arte / "moldura.webp")
    nogal.name = "Nogal · largueros al aceite"
    for nodo in nogal.node_tree.nodes:
        if nodo.type == "TEX_IMAGE":
            nodo.extension = "MIRROR"
        if nodo.type == "BUMP":
            nodo.inputs["Distance"].default_value = 0.000047
            nodo.label = "Veta y poro del listón"
    entonar(nogal, (0.56, 0.54, 0.51))
    nogal.diffuse_color = (0.145, 0.058, 0.021, 1)
    piedra.diffuse_color = (0.078, 0.109, 0.106, 1)
    muestra = next(n for n in piedra.node_tree.nodes if n.type == "TEX_IMAGE")
    piedra.node_tree.nodes.active = muestra
    guijarro = piedra.copy()
    guijarro.name = "Guijarros · lecho"
    entonar(guijarro, (0.565, 0.623, 0.724))
    agua = estudio.acabado(arte / "rio.webp")
    agua.name = "Muestrario de Zonas · río"
    bsdf = agua.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Coat Weight"].default_value = 0.044
    bsdf.inputs["Specular IOR Level"].default_value = 0.091
    agua.diffuse_color = (0.064, 0.15, 0.19, 1)
    entonar(agua, (0.48, 0.687, 0.806))
    textura = next(n for n in agua.node_tree.nodes if n.type == "TEX_IMAGE")
    textura.label = "Agua fría"
    barniz = next(n for n in agua.node_tree.nodes if n.type == "MIX_RGB")
    luz = agua.node_tree.nodes.new("ShaderNodeBrightContrast")
    luz.location = (-340, 650)
    luz.inputs["Contrast"].default_value = 0.125
    agua.node_tree.links.new(textura.outputs["Color"], luz.inputs["Color"])
    agua.node_tree.links.new(luz.outputs["Color"], barniz.inputs[1])
    relieve = next(n for n in agua.node_tree.nodes if n.type == "BUMP")
    relieve.inputs["Distance"].default_value = 0.000225
    agua.node_tree.links.new(textura.outputs["Color"], relieve.inputs["Height"])
    bsdf.inputs["Coat Roughness"].default_value = 0.28
    return {"nogal": nogal, "pizarra": piedra, "agua": agua, "guijarro": guijarro}


def material(nombre):
    tag = rosa.ACABADOS[nombre][0]
    return bpy.data.materials.get(tag) or rosa.material(nombre)


def datos(patron):
    v = np.frombuffer(b64decode(patron["v"]), "<f4").reshape(-1, 9)
    f = np.frombuffer(b64decode(patron["f"]), "<u4").reshape(-1, 3)
    assert np.isfinite(v).all() and f.max() < len(v)
    return v, f


def convertir(nombre, marca, v, indices, textura, offset=(0, 0, 0)):
    # Los dos lados del mismo filo pueden tener normales distintas.
    ids, remap = np.unique(indices, return_inverse=True)
    data = v[ids]
    xyz = (data[:, :3] - offset) * (U, -U, U)
    ns = data[:, 3:6] * (1, -1, 1)
    uv = data[:, 6:8] * (1, -1) + (0, 1)
    if marca == "calce-muestra":
        uv = uv * 0.337 + (0.17, 0.48)
    caras = remap.reshape(-1, 3)
    tris = xyz[caras]
    normales = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    validas = np.linalg.norm(normales, axis=1) > 1.0e-16
    caras = caras[validas]
    invertir = (normales[validas] * ns[caras].sum(axis=1)).sum(axis=1) < 0
    caras[invertir] = caras[invertir, ::-1]
    clases = data[caras[:, 0], 8].astype(int)
    ids = data[caras[:, 0], 6]
    metales = relojeria.MATERIALES

    def clave(k, u):
        if k == 45:
            return metales[round(u * 10 - 0.5)]
        if marca == "calce-muestra":
            if k == 12:
                return "azul"
            if k == 8:
                return "agua"
        return MATERIALES[k]

    ac = [clave(k, u) for k, u in zip(clases, ids, strict=True)]
    m = bpy.data.meshes.new(nombre)
    m.from_pydata(xyz.tolist(), [], caras.tolist())
    m.update()
    paleta = {k: i for i, k in enumerate(dict.fromkeys(ac))}
    for mat in paleta:
        m.materials.append(textura.get(mat) or material(mat))
    for pol, mat in zip(m.polygons, ac, strict=True):
        pol.material_index = paleta[mat]
        pol.use_smooth = True
    if set(paleta) & textura.keys():
        capa = m.uv_layers.new(name="Desarrollo")
        capa.data.foreach_set(
            "uv", np.ascontiguousarray(uv[caras].ravel(), dtype=np.float32)
        )
    assert not m.validate(), "Volver a revisar " + nombre
    m.normals_split_custom_set_from_vertices(ns.tolist())
    return m


def entarimar(coleccion, cortes, textura):
    v, f = datos(cortes)
    centros = v[f, :2].mean(axis=1).astype(int)
    piezas = {}
    for j in range(4):
        for i in range(6):
            caras = f[(centros[:, 0] == i) & (centros[:, 1] == j)]
            assert len(caras) == 226
            nombre = f"Pizarra {chr(65 + i)}{j + 1}"
            origen = (i + 0.5, j + 0.5, 0)
            m = convertir(nombre, "pizarra", v, caras, textura, origen)
            obj = enlazar(nombre, m, coleccion)
            obj.location = posicion(*origen)
            piezas[i, j] = obj
    return piezas


def cuadrantes(original, coleccion, piedras):
    # La prensa usa el original de la rosa. Llevar su luz hasta la arista
    # de la pizarra, dejando 0,94 mm libres a cada lado de la junta.
    for a, b in [(1, 1), (-1, 1), (-1, -1), (1, -1)]:
        bm = bmesh.new()
        bm.from_mesh(original.data)
        for normal in [(a, 0, 0), (0, b, 0)]:
            bmesh.ops.bisect_plane(
                bm,
                geom=[*bm.verts, *bm.edges, *bm.faces],
                dist=1.0e-8,
                plane_co=Vector(normal) * 0.0188 * U,
                plane_no=normal,
                clear_inner=True,
            )
        obj = original.copy()
        obj.data = original.data.copy()
        coleccion.objects.link(obj)
        bm.to_mesh(obj.data)
        bm.free()
        obj.scale.z = 0.29
        obj.location.z = 0.00442 * U
        piedra = piedras[3 if a == 1 else 2, 1 if b == 1 else 2]
        obj.name = "Rosa · " + piedra.name[-2:]
        sobre(obj, piedra)
        assert len(obj.data.polygons) > 900
    bpy.data.objects.remove(original, do_unlink=True)


def esquinas(textura, coleccion, piedras):
    mat = bpy.data.materials.new("Taracea · creciente y hojas")
    mat.use_nodes = True
    nodos = mat.node_tree.nodes
    conectar = mat.node_tree.links.new
    shader = nodos["Principled BSDF"]
    imagen = nodos.new("ShaderNodeTexImage")
    imagen.location = (-610, 140)
    imagen.image = bpy.data.images.load(str(textura))
    imagen.image.pack()
    conectar(imagen.outputs["Color"], shader.inputs["Base Color"])
    mat.diffuse_color = (0.54, 0.35, 0.103, 1)
    nodos.active = imagen
    shader.inputs["Metallic"].default_value = 0.65
    shader.inputs["Roughness"].default_value = 0.51
    bump = nodos.new("ShaderNodeBump")
    bump.location = (-258, -257)
    bump.inputs["Strength"].default_value = 0.57
    bump.inputs["Distance"].default_value = 0.00014
    conectar(imagen.outputs["Color"], bump.inputs["Height"])
    conectar(bump.outputs["Normal"], shader.inputs["Normal"])
    troquel = taracea.troquel(imagen.image, 0.75 * U)
    troquel.materials.append(mat)
    for a, b in [(1, 1), (-1, 1), (-1, -1), (1, -1)]:
        piedra = piedras[0 if a == 1 else 5, 0 if b == 1 else 3]
        nombre = "Creciente · " + piedra.name[-2:]
        obj = enlazar(nombre, troquel, coleccion)
        obj.location = posicion(0 if a == 1 else 6, 0 if b == 1 else 4, 0.0005)
        obj.scale = (a, b, 1)
        sobre(obj, piedra)


def rotular(coleccion, txt, fuente, x, y, z, w, h, mat, padre):
    letra = bpy.data.curves.new(txt, "FONT")
    letra.body = txt
    letra.font = fuente
    letra.align_x = "CENTER"
    letra.align_y = "CENTER"
    letra.extrude = 0.006
    letra.resolution_u = 4
    letra.materials.append(material(mat))
    obj = enlazar("Letra · " + txt, letra, coleccion)
    obj.location = posicion(x, y, z)
    bpy.context.view_layer.update()
    k = min(w * U / obj.dimensions.x, h * U / obj.dimensions.y)
    obj.scale = (k, k, k)
    sobre(obj, padre)


def referencia(coleccion, fuente, padre):
    for i in range(6):
        for y in [-0.0795, 4.0795]:
            rotular(
                coleccion,
                chr(65 + i),
                fuente,
                i + 0.5,
                y,
                0.0089,
                0.086,
                0.068,
                "plata",
                padre,
            )
    for j in range(4):
        for x in [-0.0795, 6.0795]:
            rotular(
                coleccion,
                str(j + 1),
                fuente,
                x,
                j + 0.5,
                0.0089,
                0.086,
                0.078,
                "plata",
                padre,
            )


def montaje(plano, colecciones, textura, fuente):
    piezas = plano["geometria"]
    originales = {}
    lista = {
        "marco": "Listones de nogal y taracea",
        "fundicion/mapa": "Brújula",
        "fundicion/aguja": "Aguja imantada",
        "fundicion/contador": "Esfera de marfil",
        "fundicion/volante": "Corona moleteada",
        "calce-muestra": "Muestra del río · zócalo y agua",
        "zona": "Muestra del río · guijarros",
        "herraje/carrete": "Carrete de medida",
        "herraje/tintero": "Tintero",
        "herraje/pluma": "Pluma de señales",
        "cantonera-taller": "Cantonera",
    }
    # Los elementos auxiliares usan su propio pivote local. Al mover
    # la caja completa deben viajar con ella la aguja, el útil y la letra.
    cajas = {"fundicion/mapa", "fundicion/medida", "fundicion/senal"}
    contadores = {}
    for modo in ("juego", "regla"):
        lamina = modo == "regla"
        caja = None
        for p in plano[modo]:
            tipo = p["nombre"]
            if tipo == "pizarra":
                continue
            x, y, z = p["centro"]
            coleccion = colecciones[
                "regla"
                if lamina
                else "juego"
                if y > 4
                else "norte"
                if y < 0
                else "marco"
            ]
            if tipo == "cifra-rueda":
                rotular(
                    coleccion,
                    "6" if x < 3 else "4",
                    fuente,
                    x,
                    y,
                    z + 0.082,
                    0.108,
                    0.096,
                    "fondo",
                    contadores[x, y],
                )
                continue
            if tipo not in originales:
                originales[tipo] = convertir(
                    lista.get(tipo, tipo), tipo, *datos(piezas[tipo]), textura
                )
            pieza = enlazar(lista.get(tipo, tipo), originales[tipo], coleccion)
            pieza.location = posicion(x, y, z)
            base = p["base"]
            pieza.scale = (base[8],) * 3
            pieza.rotation_euler.z = -atan2(base[1], base[0])
            assert base[8] > 0 and abs(base[2]) + abs(base[5]) < 1e-6
            if tipo in cajas or tipo == "marco":
                caja = pieza
            else:
                assert caja is not None
                sobre(pieza, caja)
            if tipo == "fundicion/contador":
                contadores[x, y] = pieza
            if tipo == "marco":
                referencia(coleccion, fuente, pieza)
            if tipo == "fundicion/mapa":
                rotular(
                    coleccion,
                    "Mapa",
                    fuente,
                    x - 0.096,
                    y,
                    z + 0.023,
                    0.41,
                    0.122,
                    "luz",
                    pieza,
                )
                rotular(
                    coleccion,
                    "6 × 4",
                    fuente,
                    x + 0.344,
                    y,
                    z + 0.027,
                    0.265,
                    0.098,
                    "fondo",
                    pieza,
                )
            if tipo in {"fundicion/medida", "fundicion/senal"}:
                izquierdo = tipo.endswith("medida")
                txt = (
                    ("Ancho" if lamina else "Medir")
                    if izquierdo
                    else ("Alto" if lamina else "Señalar")
                )
                if y < 0:
                    txt = "Zonas"
                pieza.name = "Alojamiento · " + txt
                rotular(
                    coleccion,
                    txt,
                    fuente,
                    x + 0.132,
                    y,
                    z + 0.023,
                    0.543 if izquierdo else 0.65,
                    0.114,
                    "luz",
                    pieza,
                )
