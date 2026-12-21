"""Taracea de la rosa de los vientos. Modelo maestro en relieve.

El reverso se deja plano en la mesa. El troquel se usa para imprimir las
inclinaciones de cada cara sin dejar fragmentos sueltos entre dos losas.
"""

from math import cos, sin, tau

import bpy
from cantera import PASO

# Nombre, albedo de fundición (sRGB), metal, rugosidad.
ACABADOS = {
    "fondo": ("Línea de asiento", (26, 31, 26), 0.24, 0.72),
    "piedra": ("Serpentina oscura", (36, 58, 51), 0.08, 0.58),
    "verde": ("Pátina verde", (30, 50, 45), 0.27, 0.61),
    "viejo": ("Latón oxidado", (104, 77, 46), 0.76, 0.52),
    "oro": ("Latón dorado", (205, 158, 88), 0.86, 0.38),
    "plata": ("Oro pálido", (222, 186, 113), 0.82, 0.375),
    "bronce": ("Cobre", (153, 89, 51), 0.87, 0.43),
    "ocre": ("Oro viejo", (166, 125, 68), 0.83, 0.51),
    "hilo": ("Hilo de latón", (151, 133, 81), 0.67, 0.54),
}


def srgb(a):
    s = a / 255
    return s / 12.92 if s < 0.04045 else ((s + 0.055) / 1.055) ** 2.4


def material(nombre):
    tag, c, metal, rug = ACABADOS[nombre]
    mat = bpy.data.materials.new(tag)
    mat.diffuse_color = tuple(srgb(v) for v in c) + (1,)
    mat.metallic = metal
    mat.roughness = rug
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = rug
    shader.inputs["Metallic"].default_value = metal
    nodos = mat.node_tree.nodes
    conectar = mat.node_tree.links.new

    def nuevo(tipo, x, y):
        n = nodos.new("ShaderNode" + tipo)
        n.location = (x, y)
        return n

    superficie = nuevo("NewGeometry", -1390, 380)

    def grano(escala, y):
        n = nuevo("TexNoise", -1160, y)
        n.inputs["Scale"].default_value = escala
        n.inputs["Roughness"].default_value = 0.68
        n.inputs["Detail"].default_value = 4.0
        conectar(superficie.outputs["Position"], n.inputs["Vector"])
        return n.outputs["Fac"]

    mancha = grano(188, 420)
    grano_fino = grano(1435, 55)
    golpe = grano(9850, -315)

    def suma(a, b, q, x, y):
        n = nuevo("MixRGB", x, y)
        n.inputs[0].default_value = q
        conectar(a, n.inputs[1])
        conectar(b, n.inputs[2])
        return n.outputs[0]

    oxido = suma(mancha, grano_fino, 0.48, -919, 502)
    mezclado = suma(oxido, golpe, 0.42, -708, 502)
    ramp = nuevo("ValToRGB", -492, 502)
    ramp.label = "Pátina y desgaste"
    r = ramp.color_ramp

    def tono(elemento, v, canales):
        elemento.position = v
        elemento.color = tuple(srgb(a * b) for a, b in zip(c, canales)) + (1,)

    tono(
        r.elements[0], 0.326, (0.28, 0.45, 0.59) if metal > 0.5 else (0.48, 0.71, 0.75)
    )
    tono(r.elements[1], 0.664, (1.16, 1.15, 1.22))
    tono(r.elements.new(0.44), 0.44, (0.783, 0.76, 0.72))
    tono(r.elements.new(0.53), 0.53, (1.0, 1.0, 1.0))
    conectar(mezclado, ramp.inputs[0])
    conectar(ramp.outputs[0], shader.inputs["Base Color"])
    alto = suma(grano_fino, golpe, 0.66, -703, -163)
    picado = nuevo("Bump", -472, -60)
    picado.label = "Huellas del martillo"
    picado.inputs["Distance"].default_value = 0.000047
    picado.inputs["Strength"].default_value = 0.56 if metal > 0.55 else 0.28
    conectar(alto, picado.inputs["Height"])
    conectar(picado.outputs[0], shader.inputs["Normal"])
    rango = nuevo("MapRange", -218, 107)
    for i, valor in enumerate([0.33, 0.68, rug + 0.197, rug - 0.094]):
        rango.inputs[i + 1].default_value = valor
    conectar(mezclado, rango.inputs[0])
    conectar(rango.outputs[0], shader.inputs["Roughness"])
    return mat


class Troquel:
    def __init__(self):
        self.p = []
        self.caras = []
        self.suaves = []
        self.material = []
        self.nombres = list(ACABADOS)

    def pieza(self, p):
        i = len(self.p)
        self.p.extend([(x * PASO, y * PASO, z * PASO) for x, y, z in p])
        return i

    def cara(self, mat, indices, suave=False):
        self.caras.append(tuple(indices))
        self.material.append(self.nombres.index(mat))
        self.suaves.append(suave)

    def anillo(self, mat, perfil, n=288, suave=True):
        """Revolución de un perfil con radio creciente."""
        k = self.pieza(
            [
                (r * cos(i * tau / n), r * sin(i * tau / n), z)
                for r, z in perfil
                for i in range(n)
            ]
        )
        for fila in range(len(perfil) - 1):
            base = k + n * fila
            for i in range(n):
                j = (i + 1) % n
                self.cara(mat, [base + i, base + n + i, base + n + j, base + j], suave)
        if perfil[0][0] < 0.006:
            self.cara(mat, range(k, k + n))

    def hilo(self, mat, r, w, z, h, n=288):
        self.anillo(
            mat,
            [
                (r - w, z),
                (r - w * 0.7, z + h * 0.72),
                (r, z + h),
                (r + w * 0.7, z + h * 0.72),
                (r + w, z),
            ],
            n,
        )

    def puntas(self, mat, a, r, arriba, abajo, ancho, z, altura, borde=0):
        """Dos aguas, filo y engaste oscuro. r es el radio del pliegue."""
        cx, cy = cos(a), sin(a)

        def local(dx, dy, cota):
            return cx * dx - cy * dy, cy * dx + cx * dy, cota

        def contorno(d, cota):
            return [
                local(abajo - d, 0, cota),
                local(r, -ancho - d, cota),
                local(arriba + d, 0, cota),
                local(r, ancho + d, cota),
            ]

        if borde:
            k = self.pieza(contorno(borde, z - 0.0005))
            self.cara("fondo", range(k, k + 4))
        k = self.pieza(contorno(0, z) + [local(r, 0, z + altura)])
        for i in range(4):
            self.cara(mat, [k + i, k + (i + 1) % 4, k + 4])

    def buril(self, a, r, arriba, ancho, z, h):
        # Surcos paralelos al filo. Siguen la pendiente del metal en las
        # dos aguas, sin atravesar la base de las puntas contiguas.
        c, s = cos(a), sin(a)
        for signo in [-1, 1]:
            for v, w, mat in [(0.17, 0.032, "viejo"), (0.093, 0.024, "oro")]:

                def punto(u, b, signo=signo):
                    x = r + u * (arriba - r)
                    y = signo * ancho * (1 - u) * b
                    return (
                        c * x - s * y,
                        s * x + c * y,
                        z + h * (1 - u) * (1 - b) + 0.00013,
                    )

                k = self.pieza(
                    [
                        punto(0.085, v),
                        punto(0.111, v - w),
                        punto(0.527, v - w),
                        punto(0.62, v),
                        punto(0.527, v + w),
                        punto(0.111, v + w),
                    ]
                )
                self.cara(mat, list(range(k, k + 6))[::signo])

    def indice(self, mat, a, r0, r1, ancho, z, h):
        c, s = cos(a), sin(a)
        k = self.pieza(
            [
                (c * r - s * d, s * r + c * d, v)
                for r in (r0, r1)
                for d, v in [(-ancho, z), (0, z + h), (ancho, z)]
            ]
        )
        for i in (0, 1):
            self.cara(mat, [k + i, k + i + 3, k + i + 4, k + i + 1])

    def montar(self):
        m = bpy.data.meshes.new("Rosa · troquel del cartógrafo")
        m.from_pydata(self.p, [], self.caras)
        m.update()
        for nombre in self.nombres:
            m.materials.append(material(nombre))
        for pol, mat, suave in zip(m.polygons, self.material, self.suaves):
            pol.material_index = mat
            pol.use_smooth = suave
        assert not m.validate()
        m.calc_loop_triangles()
        obj = bpy.data.objects.new(m.name, m)
        bpy.context.collection.objects.link(obj)
        return obj


def modelo():
    t = Troquel()
    # Canal de la piedra y dos limbos de latón con una gola más oscura.
    t.anillo("fondo", [(0.003, -0.012), (0.779, -0.012), (0.784, -0.015)])
    t.anillo(
        "piedra", [(0.003, -0.007), (0.638, -0.007), (0.673, -0.006), (0.687, -0.012)]
    )
    t.anillo(
        "verde", [(0.69, -0.011), (0.704, -0.004), (0.746, -0.004), (0.761, -0.009)]
    )
    t.hilo("oro", 0.773, 0.005, -0.011, 0.0056)
    t.anillo(
        "oro",
        [
            (0.746, -0.007),
            (0.75, -0.002),
            (0.753, 0.0005),
            (0.759, 0.0005),
            (0.764, -0.001),
            (0.765, -0.008),
        ],
    )
    t.hilo("viejo", 0.701, 0.005, -0.008, 0.003)
    t.hilo("plata", 0.693, 0.006, -0.007, 0.006)
    t.hilo("hilo", 0.678, 0.0025, -0.006, 0.002)
    for r in [0.285, 0.42, 0.465]:
        t.hilo("hilo", r, 0.0022, -0.007, 0.0017, n=192)
    for i in range(120):
        a = tau * i / 120
        if not i % 15:
            t.indice("hilo", a, 0.18, 0.669, 0.0027, -0.0069, 0.0008)
            t.puntas("plata", a, 0.721, 0.744, 0.698, 0.016, 0.0009, 0.006, 0.003)
            t.puntas("oro", a, 0.604, 0.642, 0.566, 0.023, -0.0045, 0.009, 0.005)
        elif not i % 5:
            t.indice("plata", a, 0.711, 0.742, 0.004, -0.0039, 0.0038)
        else:
            t.indice("ocre", a, 0.727, 0.742, 0.0024, -0.0037, 0.0025)
    # Puntas intermedias, vientos de cobre y los cuatro vientos de oro.
    # El giro de 22,5º evita tapar la punta principal con una junta del 6×4.
    for i in range(16):
        a = (i + 3) * tau / 16
        rank = 2 if i % 2 else 1 if i % 4 else 0
        largo = (0.682, 0.534, 0.384)[rank]
        ancho = (0.100, 0.082, 0.051)[rank]
        h = (0.018, 0.012, 0.008)[rank]
        z = (0.012, -0.0005, -0.0046)[rank]
        mat = ("plata", "bronce", "ocre")[rank]
        t.puntas(mat, a, 0.151, largo, 0.052, ancho, z, h, 0.011)
        if rank < 2:
            t.buril(a, 0.151, largo, ancho, z, h)
    t.anillo("fondo", [(0.003, 0.032), (0.147, 0.032), (0.155, 0.006)])
    t.hilo("oro", 0.139, 0.006, 0.032, 0.0056)
    t.hilo("plata", 0.11, 0.003, 0.032, 0.0032)
    t.hilo("viejo", 0.094, 0.008, 0.032, 0.0052)
    t.anillo(
        "oro",
        [
            (0.002, 0.061),
            (0.023, 0.06),
            (0.051, 0.056),
            (0.074, 0.046),
            (0.08, 0.036),
            (0.083, 0.027),
        ],
        n=96,
    )
    return t.montar()
