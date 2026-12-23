"""Guarnición de Velada. Todas las cotas se expresan en anchos de listón.

Las cuatro esquinas comparten una fundición. El origen coincide con la
unión de las dos primeras losetas. Las filas crecen hacia abajo en la mesa.
"""

from math import acos, cos, hypot, sin, tau

import bpy
import rosa

ANCHO = 0.0144
PALETA = ("fondo", "viejo", "oro", "plata", "bronce", "verde", "piedra", "ocre", "hilo")


def bezier(p, p1, p2, fin, n=12):
    a = p[-1]
    for i in range(1, n + 1):
        u = i / n
        v = 1 - u
        p.append(
            tuple(
                a[j] * v**3
                + 3 * p1[j] * v * v * u
                + 3 * p2[j] * u * u * v
                + fin[j] * u**3
                for j in (0, 1)
            )
        )
    return p


def bisectriz(p):
    def normal(a, b):
        x, y = b[0] - a[0], b[1] - a[1]
        l = hypot(x, y)
        return (-y / l, x / l)

    def union(a, b, c):
        x, y = normal(a, b)
        u, v = normal(b, c)
        k = 1 + x * u + y * v
        return (x + u) / k, (y + v) / k

    return [union(p[i - 1], p[i], p[(i + 1) % len(p)]) for i in range(len(p))]


def simetria(ala):
    return [*ala, *[(y, x) for x, y in reversed(ala[:-1])]]


def recorte(n):
    p = [(-0.945, -0.474), (-0.474, -0.945), (0.878, -0.945)]
    bezier(p, (0.969, -0.945), (0.979, -0.896), (1.054, -0.896), n)
    bezier(p, (1.19, -0.896), (1.237, -0.865), (1.349, -0.736), n)
    bezier(p, (1.217, -0.576), (1.17, -0.55), (1.01, -0.554), n)
    bezier(p, (0.84, -0.559), (0.811, -0.588), (0.691, -0.494), n)
    bezier(p, (0.591, -0.410), (0.438, -0.436), (0.325, -0.408), n)
    bezier(p, (0.106, -0.358), (-0.034, -0.242), (-0.11, -0.11), n * 2)
    return simetria(p[1:])[:-1] + [p[0]]


def alveolo(n):
    p = [(-0.413, -0.859), (0.886, -0.859)]
    bezier(p, (0.72, -0.675), (0.753, -0.643), (0.425, -0.618), n * 2)
    bezier(p, (0.059, -0.596), (-0.132, -0.394), (-0.207, -0.207), n * 2)
    return simetria(p)


class Taller:
    paleta = PALETA
    unidad = ANCHO

    def __init__(self):
        self.p = []
        self.caras = []
        self.mats = []
        self.suaves = []
        self.reves = False

    def pieza(self, p):
        i = len(self.p)
        for x, y, z in p:
            a, b = (y, x) if self.reves else (x, y)
            self.p.append((a * self.unidad, -b * self.unidad, z * self.unidad))
        return i

    def cara(self, mat, f, suave=False):
        # Cambio de mano del espacio de pantalla al eje Y de Blender.
        self.caras.append(tuple(f)[:: 1 if self.reves else -1])
        self.mats.append(self.paleta.index(mat))
        self.suaves.append(suave)

    def plancha(self, p, perfil, tapa):
        """Bordes de una tapa a inglete, ordenados de fuera hacia dentro."""
        ns = bisectriz(p)
        n = len(p)
        for a, (d, z, mat) in enumerate(perfil):
            k = self.pieza(
                [(x + d * nx, y + d * ny, z) for (x, y), (nx, ny) in zip(p, ns)]
            )
            if a:
                for i in range(n):
                    j = (i + 1) % n
                    self.cara(mat, [k - n + i, k - n + j, k + j, k + i])
        self.cara(tapa, range(k, k + n))

    def torneado(self, x, y, perfil, n=48, fondo=None):
        """Perfil del centro hacia el exterior, con radios crecientes."""
        for a, (r, z, mat) in enumerate(perfil):
            k = self.pieza(
                [
                    (x + r * cos(tau * j / n), y + r * sin(tau * j / n), z)
                    for j in range(n)
                ]
            )
            if a == 0 and fondo:
                self.cara(fondo, range(k, k + n))
            if a:
                for i in range(n):
                    j = (i + 1) % n
                    self.cara(mat, [k - n + i, k + i, k + j, k - n + j], True)

    def hilo(self, p, w, z, mat="plata", h=None, afilar=False):
        # Alambre de sección ojival, con una arista clara al cambiar de luz.
        h = h or w * 0.82
        for i, (x, y) in enumerate(p):
            x0, y0 = p[max(0, i - 1)]
            x1, y1 = p[min(len(p) - 1, i + 1)]
            dx, dy = x1 - x0, y1 - y0
            l = hypot(dx, dy)
            u = i / (len(p) - 1)
            sw = (0.07 + 0.93 * sin(u * 3.14159265) ** 0.55) if afilar else 1
            k = self.pieza(
                [
                    (x - dy / l * d * w * sw, y + dx / l * d * w * sw, z + b * h * sw)
                    for d, b in [(-1, 0), (0, 1), (1, 0)]
                ]
            )
            if i:
                for j in (0, 1):
                    self.cara(mat, [k - 3 + j, k + j, k + j + 1, k - 2 + j])

    def hoja(self, a, b, c, ancho, z, mat="oro"):
        pasos = 7
        for i in range(pasos + 1):
            t = i / pasos
            u = 1 - t
            x, y = [a[j] * u * u + 2 * b[j] * t * u + c[j] * t * t for j in (0, 1)]
            vx, vy = [u * (b[j] - a[j]) + t * (c[j] - b[j]) for j in (0, 1)]
            l = hypot(vx, vy)
            w = (0.05 + 0.95 * sin(t * tau * 0.5) ** 0.87) * ancho
            k = self.pieza(
                [
                    (x - vy / l * w * d, y + vx / l * w * d, z + e * w * 0.56)
                    for d, e in [(-1, 0), (0.1, 1), (1, 0)]
                ]
            )
            if i:
                for j in (0, 1):
                    self.cara(mat, [k - 3 + j, k + j, k + j + 1, k - 2 + j], True)

    def malla(self, nombre):
        m = bpy.data.meshes.new(nombre)
        m.from_pydata(self.p, [], self.caras)
        m.update()
        for mat in self.paleta:
            m.materials.append(
                bpy.data.materials.get(rosa.ACABADOS[mat][0]) or rosa.material(mat)
            )
        for pol, mat, suave in zip(m.polygons, self.mats, self.suaves):
            pol.material_index = mat
            pol.use_smooth = suave
        assert not m.validate(), "Guarnición no válida"
        m.calc_loop_triangles()
        obj = bpy.data.objects.new(m.name, m)
        bpy.context.collection.objects.link(obj)
        return obj


def tornillo(t, x, y, giro, n):
    t.torneado(
        x,
        y,
        [
            (0.046, 0.072, "fondo"),
            (0.074, 0.073, "fondo"),
            (0.085, 0.068, "viejo"),
            (0.091, 0.077, "oro"),
            (0.100, 0.073, "plata"),
            (0.112, 0.054, "viejo"),
        ],
        n,
        "fondo",
    )
    # Dos medias cabezas dejan una ranura con fondo y paredes de verdad.
    r = 0.067
    da = 0.009
    phi = acos(da / r)

    def arco(a, rad):
        return [
            (
                x + rad * cos(giro + a + phi * (2 * i / n - 1)),
                y + rad * sin(giro + a + phi * (2 * i / n - 1)),
            )
            for i in range(n + 1)
        ]

    for lado in [0, tau * 0.5]:
        p = arco(lado, r)
        t.plancha(
            p,
            [(0, 0.069, "viejo"), (0.003, 0.084, "viejo"), (0.009, 0.09, "plata")],
            "oro",
        )


def estrella(t, x, y, n):
    # Centro convexo de esmalte y una estrella de ocho brazos burilados.
    t.torneado(
        x,
        y,
        [
            (0.035, 0.112, "verde"),
            (0.147, 0.104, "piedra"),
            (0.202, 0.096, "verde"),
            (0.214, 0.083, "verde"),
            (0.228, 0.086, "plata"),
            (0.236, 0.084, "oro"),
            (0.241, 0.079, "viejo"),
            (0.259, 0.079, "viejo"),
            (0.268, 0.091, "oro"),
            (0.277, 0.095, "plata"),
            (0.292, 0.091, "oro"),
            (0.309, 0.079, "viejo"),
            (0.316, 0.067, "bronce"),
            (0.322, 0.056, "fondo"),
        ],
        n,
        "piedra",
    )

    def radial(a, r, h):
        return x + r * cos(a), y + r * sin(a), h

    for j in range(32):
        a = tau * j / 32
        d = 0.014 if j % 4 else 0.030
        k = t.pieza(
            [
                radial(a - d, 0.239, 0.08),
                radial(a - d, 0.264, 0.086),
                radial(a, 0.259, 0.093),
                radial(a, 0.24, 0.086),
                radial(a + d, 0.239, 0.08),
                radial(a + d, 0.264, 0.086),
            ]
        )
        t.cara("oro", [k, k + 1, k + 2, k + 3])
        t.cara("ocre", [k + 3, k + 2, k + 5, k + 4])
    for i in range(8):
        a = tau * i / 8
        k = t.pieza(
            [
                radial(a, 0.008, 0.151),
                radial(a - 0.39, 0.059, 0.113),
                radial(a, 0.205 if not i % 2 else 0.133, 0.105),
                radial(a + 0.39, 0.059, 0.113),
            ]
        )
        t.cara("plata" if not i % 2 else "oro", [k, k + 1, k + 2])
        t.cara("oro" if not i % 2 else "bronce", [k, k + 2, k + 3])
    t.torneado(
        x,
        y,
        [
            (0.007, 0.163, "plata"),
            (0.022, 0.157, "oro"),
            (0.029, 0.141, "oro"),
            (0.035, 0.132, "viejo"),
        ],
        n // 3,
        "plata",
    )


def cantonera(ligera=False):
    t = Taller()
    n = 4 if ligera else 8
    p = recorte(n)
    # Pestaña inferior, bisel de desgaste y campo de latón. Los brazos
    # terminan sobre la madera, fuera de la regleta de coordenadas.
    t.plancha(
        p,
        [
            (0, -0.013, "fondo"),
            (0, 0.014, "viejo"),
            (0.008, 0.025, "oro"),
            (0.018, 0.027, "viejo"),
            (0.020, 0.042, "bronce"),
            (0.034, 0.055, "plata"),
            (0.051, 0.055, "oro"),
            (0.057, 0.053, "viejo"),
        ],
        "oro",
    )
    t.plancha(
        alveolo(n),
        [
            (0, 0.054, "oro"),
            (0.009, 0.065, "plata"),
            (0.022, 0.065, "oro"),
            (0.035, 0.057, "viejo"),
        ],
        "verde",
    )
    estrella(t, -0.43, -0.43, 40 if ligera else 64)
    for reflejo in (False, True):
        t.reves = reflejo
        tornillo(t, 1.083, -0.728, 0.95 if reflejo else 0.72, 8 if ligera else 14)
        tallo = bezier(
            [(-0.267, -0.654)], (-0.047, -0.782), (0.32, -0.694), (0.747, -0.763), n * 4
        )
        t.hilo(tallo, 0.010, 0.0575, "oro", afilar=True)
        t.hoja(tallo[n // 2], (-0.071, -0.573), (0.063, -0.648), 0.034, 0.058)
        t.hoja(tallo[n + n // 4], (0.103, -0.8), (0.243, -0.782), 0.030, 0.058, "plata")
        t.hoja(tallo[2 * n], (0.298, -0.652), (0.46, -0.697), 0.032, 0.058)
        t.hoja(tallo[3 * n], (0.533, -0.802), (0.665, -0.781), 0.024, 0.058, "plata")
        bajo = bezier(
            [(-0.012, -0.371)], (0.326, -0.596), (0.591, -0.421), (0.802, -0.63), n * 3
        )
        t.hilo(bajo, 0.014, 0.056, "viejo", afilar=True)
        t.hilo([(x, y + 0.016) for x, y in bajo], 0.008, 0.056, "plata", afilar=True)
    obj = t.malla("Cantonera de latón · " + ("mesa" if ligera else "maestra"))
    return obj
