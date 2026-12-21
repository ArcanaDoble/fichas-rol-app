"""Acabados del taller. Tinte y talla se pueden modificar por separado."""

import bmesh
import bpy
import numpy as np
from madera import ALTURA, COLOR, LADO, espacio_uv, madera


def imagen(nombre, pixeles):
    rgb = np.ones((LADO, LADO, 4), dtype="f")
    rgb[:, :, :3] = pixeles
    im = bpy.data.images.new(nombre, LADO, LADO, alpha=False, is_data=True)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(rgb.ravel())
    im.update()
    im.pack()
    return im


class Pincel:
    def __init__(self, m):
        self.arbol = m.node_tree
        self.bs = self.arbol.nodes.get("Principled BSDF")
        self.bs.location = (0, 120)
        self.arbol.nodes.get("Material Output").location = (340, 120)
        self.bs.inputs["Coat Weight"].default_value = 0.0

    def nodo(self, tipo, x, y, **params):
        n = self.arbol.nodes.new("ShaderNode" + tipo)
        n.location = (x, y)
        for k, v in params.items():
            n.inputs[k].default_value = v
        return n

    def unir(self, entrada, campo, salida, destino):
        self.arbol.links.new(entrada.outputs[campo], salida.inputs[destino])

    def rampa(self, x, y, pasos):
        n = self.nodo("ValToRGB", x, y)
        r = n.color_ramp
        r.interpolation = "EASE"
        for i, (l, c) in enumerate(pasos):
            q = r.elements[i] if i < 2 else r.elements.new(l)
            q.position = l
            q.color = (*c, 1)
        return n

    def madera(self, pigmento, altura, factor):
        tinte = self.nodo("TexImage", -1180, 348)
        tinte.image = pigmento
        tinte.extension = "EXTEND"
        alto = self.nodo("TexImage", -1180, 6)
        alto.image = altura
        alto.extension = "EXTEND"
        lineal = self.nodo("Gamma", -804, 353, Gamma=2.2)
        self.unir(tinte, 0, lineal, 0)
        tono = self.nodo("MixRGB", -434, 349)
        tono.blend_type = "MULTIPLY"
        tono.inputs[0].default_value = 1
        tono.inputs[2].default_value = (*factor, 1.0)
        self.unir(lineal, 0, tono, 1)
        self.unir(tono, 0, self.bs, "Base Color")
        asp = self.nodo(
            "MapRange",
            -515,
            76,
            **{"From Min": 0.24, "From Max": 0.8, "To Min": 0.889, "To Max": 0.518},
        )
        self.unir(alto, 0, asp, 0)
        self.unir(asp, 0, self.bs, "Roughness")
        self.bs.inputs["Specular IOR Level"].default_value = 0.142
        gubia = self.nodo("Bump", -362, -261, Distance=0.0025, Strength=0.94)
        self.unir(alto, 0, gubia, "Height")
        self.unir(gubia, 0, self.bs, "Normal")
        # Workbench muestra la imagen activa del material. Dejar el tinte
        # elegido evita que al abrir el archivo se lea la altura como color.
        self.arbol.nodes.active = tinte

    def forja(self, base, acento, metal, aspereza):
        # El ruido sigue a cada pieza aunque gire la aldaba.
        pos = self.nodo("TexCoord", -1520, 182)
        agua = self.nodo(
            "TexNoise", -1260, 410, Scale=53.0, Detail=5.1, Roughness=0.741
        )
        polvo = self.nodo(
            "TexNoise", -1260, -68, Scale=931.0, Detail=3.0, Roughness=0.72
        )
        for n in (agua, polvo):
            self.unir(pos, "Object", n, "Vector")
        mezcla = self.nodo("MixRGB", -964, 309)
        mezcla.inputs[0].default_value = 0.295
        self.unir(agua, 0, mezcla, 1)
        self.unir(polvo, 0, mezcla, 2)
        rampa = self.rampa(
            -688,
            367,
            [
                (0.279, (0.023, 0.008, 0.003)),
                (0.39, np.array(base) * 0.447),
                (0.51, base),
                (0.63, acento),
                (0.74, (0.12, 0.071, 0.038)),
            ],
        )
        self.unir(mezcla, 0, rampa, 0)
        self.unir(rampa, 0, self.bs, "Base Color")
        asp = self.nodo(
            "MapRange",
            -560,
            49,
            **{
                "From Min": 0.29,
                "From Max": 0.677,
                "To Min": aspereza + 0.184,
                "To Max": aspereza - 0.137,
            },
        )
        self.unir(mezcla, 0, asp, 0)
        self.unir(asp, 0, self.bs, "Roughness")
        mella = self.nodo("Bump", -880, -254, Distance=0.0011, Strength=0.69)
        forjado = self.nodo("Bump", -491, -293, Distance=0.00032, Strength=0.61)
        self.unir(agua, 0, mella, "Height")
        self.unir(polvo, 0, forjado, "Height")
        self.unir(mella, 0, forjado, "Normal")
        self.unir(forjado, 0, self.bs, "Normal")
        self.bs.inputs["Metallic"].default_value = metal


def relieve_real(b, nivel):
    """La malla de juego se exporta antes de aumentar la densidad de la
    cúpula. Cycles desplaza sus vértices al renderizar, también en sombra."""
    m = b.acabados["boveda"]
    m.displacement_method = "BOTH"
    n = m.node_tree
    disp = n.nodes.new("ShaderNodeDisplacement")
    disp.location = (35, -615)
    disp.inputs["Midlevel"].default_value = 0.47
    disp.inputs["Scale"].default_value = 0.0047
    disp.space = "OBJECT"
    buril = n.nodes.get("Bump")
    alto = buril.inputs["Height"].links[0].from_socket
    n.links.new(alto, disp.inputs["Height"])
    n.links.new(disp.outputs[0], n.nodes.get("Material Output").inputs["Displacement"])
    n.nodes.remove(buril)
    for ob in b.partes[1].objects:
        if ob.type != "MESH" or ob["acabado"] != "boveda":
            continue
        data = ob.data
        bm = bmesh.new()
        bm.from_mesh(data)
        bordes = [e for e in bm.edges if e.calc_length() > 0.49]
        bmesh.ops.subdivide_edges(bm, edges=bordes, cuts=107, use_grid_fill=True)
        bm.to_mesh(data)
        bm.free()
        data.update()
        mod = ob.modifiers.new("Densidad de la talla", "SUBSURF")
        mod.subdivision_type = "SIMPLE"
        mod.levels = 0
        mod.render_levels = nivel
        mod.uv_smooth = "NONE"


def tintar(b, brillo):
    espacio_uv(b)
    tinta, buril, surcos = madera(brillo)
    im = imagen(COLOR, tinta)
    talla = imagen(ALTURA, buril[:, :, None])
    for mat, factor in {
        "boveda": (1.0, 1.0, 1.0),
        "tabla": (0.89, 1.21, 1.08),
        "lado": (0.98, 1.15, 1.06),
        "raiz": (0.52, 0.67, 0.67),
        "piso": (1.21, 1.94, 1.87),
    }.items():
        m = b.acabados[mat]
        m.diffuse_color = (0.17, 0.071, 0.039, 1.0)
        Pincel(m).madera(im, talla, factor)
    for metal, base, acento, reflector, aspereza in [
        ("hierro", (0.023, 0.021, 0.022), (0.096, 0.081, 0.072), 0.817, 0.497),
        ("acero", (0.164, 0.157, 0.146), (0.343, 0.339, 0.311), 0.823, 0.538),
        ("plata", (0.368, 0.362, 0.329), (0.642, 0.636, 0.621), 0.882, 0.446),
    ]:
        m = b.acabados[metal]
        m.diffuse_color = (*base, 1)
        Pincel(m).forja(base, acento, reflector, aspereza)
    return tinta, surcos
