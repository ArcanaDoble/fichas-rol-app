"""Modelado a escala. Una unidad es el paso de una casilla de Velada."""

import math
from math import cos, sin, tau, pi
from random import Random

from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

import malla

# El índice es el acabado de una pieza del molde. El par UV guarda el valor
# pintado a mano y la oclusión. No se proyecta una lámina sobre el tablero.
TONOS = [
    ("Caliza", "a29477"),
    ("Pizarra", "53564d"),
    ("Piedra de talla", "b19a71"),
    ("Latón", "e7ba68"),
    ("Hendidura", "3b3024"),
    ("Tierra", "755134"),
    ("Raíz", "73492d"),
    ("Musgo", "637433"),
    ("Hoja", "889742"),
    ("Hojarasca", "bc662a"),
    ("Marfil", "f1daa4"),
    ("Pétalo", "e7ab37"),
    ("Concha", "b5a47d"),
    ("Cuarzo", "a6ccbe"),
    ("Esquisto", "54605c"),
    ("Hielo", "639bb0"),
    ("Escarcha", "c5e1e6"),
    ("Lago", "336583"),
    ("Basalto", "4c4240"),
    ("Ascua", "f3641b"),
    ("Azufre", "a26539"),
    ("Arista", "94856e"),
    ("Verdín", "538076"),
    ("Amanita", "aa4020"),
    ("Láminas y pie", "dcc394"),
    ("Escamas del sombrero", "f9ecc4"),
    ("Hiedra", "40623a"),
    ("Brote", "95ac55"),
    ("Duramen", "b77841"),
    ("Grieta de corteza", "483525"),
    ("Musgo", "728337"),
    ("Yesquero", "c47732"),
    ("Malaquita", "368581"),
    ("Cristal de roca", "94dccb"),
    ("Cuarzo ahumado", "465570"),
    ("Pirita", "c08d3b"),
    ("Hielo antiguo", "387c98"),
    ("Hielo transparente", "a7dce5"),
    ("Nieve recién caída", "dce6ed"),
    ("Abeto", "30534a"),
    ("Escaramujo", "bb3425"),
    ("Escoria caliente", "67392a"),
    ("Basalto fracturado", "352b2e"),
    ("Roca fundida", "ed7411"),
    ("Cenizas", "665244"),
    ("Corteza", "855031"),
    ("Botón de oro", "e59c2e"),
    ("Nervadura", "a4b854"),
]


def paleta():
    return [
        malla.material(
            name,
            i,
            tuple((v / 255) ** 2.2 for v in bytes.fromhex(h)),
            metallic=0.62 if name == "Latón" else 0,
            rough=0.37 if name in ("Latón", "Cuarzo", "Hielo") else 0.78,
        )
        for i, (name, h) in enumerate(TONOS)
    ]


def curva(points, n=10):
    """Bézier por tramos con dos tiradores por arco."""
    assert len(points) % 3 == 1
    v = [V(p) for p in points]
    out = [v[0]]
    for i in range(0, len(v) - 1, 3):
        a, b, c, d = v[i : i + 4]
        for j in range(1, n + 1):
            t = j / n
            u = 1 - t
            out.append(a * (u**3) + b * (3 * u * u * t) + c * (3 * u * t * t) + d * (t**3))
    return out


def polar(a, r):
    return V((r * cos(a), r * sin(a)))


def lerp(a, b, t):
    return a + (b - a) * t


def punto(p, h):
    return (p[0], p[1], h)


class Talla:
    """Trabajar en planta de izquierda a derecha y de norte a sur."""

    def __init__(self, titulo, semilla=4):
        self.titulo = titulo
        self.r = Random(semilla)
        self.xyz, self.tono, self.caras, self.acabados, self.suaves = [], [], [], [], []

    def vert(self, p, tono=0.56):
        self.xyz.append(tuple(p))
        self.tono.append(max(0, min(1, tono)))
        return len(self.xyz) - 1

    def cara(self, ids, mat, suave=True, arriba=False):
        if arriba:
            p = [self.xyz[i] for i in ids]
            if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) < 0:
                ids = ids[::-1]
        self.caras.append(tuple(ids))
        self.acabados.append(mat)
        self.suaves.append(suave)

    def anillos(self, a, b, mat, suave=True, cerrado=True, arriba=False):
        for j in range(len(a) - int(not cerrado)):
            k = (j + 1) % len(a)
            self.cara([a[j], a[k], b[k], b[j]], mat, suave, arriba)

    def apoyo(self):
        """Proyecta los detalles sobre la roca antes de añadir la capa siguiente."""
        relieve = BVHTree.FromPolygons(self.xyz, self.caras)
        abajo = V((0, 0, -1))

        def suelo(x, y):
            p, _, cara, _ = relieve.ray_cast(V((x, y, 1)), abajo, 1.0)
            if p is None:
                return 0.0, None
            return p.z, self.acabados[cara]

        return suelo

    def objeto(self, materiales):
        mesh = malla.Mesh()
        # Invertir Y al pasar al taller y conservar la cara exterior.
        mesh.pos = [(x, -y, z) for x, y, z in self.xyz]
        for ids, mat in zip(self.caras, self.acabados):
            mesh.face(ids[::-1], [(self.tono[i], 0) for i in ids[::-1]], mat)
        obj = mesh.obj(self.titulo, materiales)
        for f, suave in zip(obj.data.polygons, self.suaves):
            f.use_smooth = suave
        obj.data.validate(verbose=True)
        obj.data.update()
        return obj

    def bloque(
        self,
        borde,
        altura,
        mat=0,
        bisel=0.013,
        tono=0.55,
        base=-0.014,
        alabeo=0.0,
        suave=False,
        lado=None,
    ):
        """Perfil con talud y labio sobre un polígono convexo en sentido horario."""
        p = [V(a) for a in borde]
        if sum(a.x * b.y - b.x * a.y for a, b in zip(p, p[1:] + p[:1])) < 0:
            p.reverse()
        centro = sum(p, V((0.0, 0.0))) / len(p)
        dx, dy = self.r.uniform(-alabeo, alabeo), self.r.uniform(-alabeo, alabeo)
        h = [
            altura
            + dx * (v.x - centro.x)
            + dy * (v.y - centro.y)
            + self.r.uniform(-0.14, 0.14) * bisel
            for v in p
        ]
        bajos, medios, altos, tapa = [], [], [], []
        for v, z in zip(p, h):
            n = (centro - v).normalized()
            bajos.append(self.vert(punto(v + n * 0.003, base), tono - 0.29))
            medios.append(self.vert(punto(v, z - bisel * 0.85), tono - 0.08))
            altos.append(self.vert(punto(v + n * (0.47 * bisel), z - bisel * 0.24), tono + 0.085))
            tapa.append(self.vert(punto(v + n * (1.15 * bisel), z), tono))
        self.cara(bajos[::-1], mat, False)
        self.anillos(bajos, medios, lado if lado is not None else mat, suave)
        self.anillos(medios, altos, mat, suave)
        self.anillos(altos, tapa, mat, suave)
        self.cara(tapa, mat, False)
        return tapa

    def canto(
        self,
        x,
        y,
        rx,
        ry,
        z,
        mat=0,
        tono=0.5,
        n=7,
        base=-0.012,
        suave=False,
        desorden=0.23,
        angulo=0,
        aleta=None,
    ):
        """Canto rodado con base enterrada, perfil quebrado y una cara de fractura."""
        u, v = polar(angulo, rx), polar(angulo + pi / 2, ry)
        perfil = []
        for i in range(n):
            a = tau * (i + self.r.uniform(-0.16, 0.16)) / n
            radio = self.r.uniform(1 - desorden, 1 + desorden)
            perfil.append((u * cos(a) + v * sin(a)) * radio)
        centro = V((x, y))
        altura = z - base
        giro = polar(self.r.random() * tau, 1)
        tapa = self.r.uniform(0.33, 0.63)
        old = None
        for paso, (r, h, c) in enumerate(
            ((0.86, 0, -0.31), (1, 0.40, -0.12), (0.83, 0.78, 0.02), (tapa, 1, 0))
        ):
            row = []
            for j, p in enumerate(perfil):
                k = p.normalized().dot(giro)
                xy = centro + p * r + giro * (min(rx, ry) * 0.23 * h)
                al = base + altura * (h + h * (k * 0.17 + self.r.uniform(-0.085, 0.085)))
                row.append(self.vert(punto(xy, al), tono + c))
            if old:
                self.anillos(old, row, aleta if aleta is not None and paso == 3 else mat, suave)
            else:
                self.cara(row[::-1], mat, False)
            old = row
        self.cara(old, aleta if aleta is not None else mat, False)

    def cordon(self, linea, radios, mat=6, n=7, tono=0.5, h=1.0, giro=0.0, estrias=0.0, suave=True):
        """Sección perpendicular a una raíz, un tallo o un hilo de metal."""
        prev = None
        old = None
        for i, p in enumerate(linea):
            t = (linea[min(i + 1, len(linea) - 1)] - linea[max(0, i - 1)]).normalized()
            if prev is None:
                prev = V((0, 0, 1)) if abs(t.z) < 0.91 else V((0, 1, 0))
            v = t.cross(prev).normalized()
            u = v.cross(t).normalized()
            prev = u
            r = radios(i / (len(linea) - 1)) if callable(radios) else radios
            row = []
            for j in range(n):
                a = tau * j / n + giro
                f = cos(a * 3 + i * 0.18)
                d = (u * cos(a) + v * sin(a)) * (r * (1 + estrias * f))
                d.z *= h
                row.append(self.vert(p + d, tono + 0.38 * estrias * f))
            if i:
                self.anillos(old, row, mat, suave)
            else:
                self.cara(row[::-1], mat, False)
            old = row
        self.cara(old, mat, False)


def oclusion(grupo, muestras=14):
    """Oclusión por rayos en vértice, sin luz de cámara ni sombras pintadas."""
    puntos, caras = [], []
    for obj in grupo:
        base = len(puntos)
        puntos.extend(v.co for v in obj.data.vertices)
        caras.extend([i + base for i in f.vertices] for f in obj.data.polygons)
    bvh = BVHTree.FromPolygons(puntos, caras)
    direcciones = []
    for i in range(muestras):
        z = (i + 0.35) / muestras
        r = (1 - z * z) ** 0.5
        a = i * 2.39996323
        direcciones.append(V((cos(a) * r, sin(a) * r, z)))
    for obj in grupo:
        m = obj.data
        uv = m.uv_layers.active.data
        sombras = []
        for v in m.vertices:
            o = v.co + v.normal * 0.0013 + V((0, 0, 0.00036))
            cerrado = 0.0
            for d in direcciones:
                distancia = bvh.ray_cast(o, d, 0.15)[3]
                if distancia is not None:
                    cerrado += (1 - distancia / 0.15) ** 0.6
            sombras.append(min(0.94, 0.88 * cerrado / muestras))
        for loop in m.loops:
            uv[loop.index].uv.y = sombras[loop.vertex_index]


def encajar(piezas):
    """Retirar la talla del junquillo sin cortar ramas ni cabezas de columnas.

    La vista de juego tiene una inclinación fija de 52°. El lado que queda
    arriba cambia en vertical. Conservar un único apoyo para todo el conjunto
    y dejar una holgura frente a las letras en ambos sentidos.
    """
    import itertools

    puntos = list(itertools.chain.from_iterable(pieza.xyz for pieza in piezas))
    proyeccion = math.tan(math.radians(38))
    # La silueta puede pisar el filo oscuro y nunca la regleta de coordenadas.
    dz = 0.84 if max(v[2] for v in puntos) > 0.28 else 0.94
    desplazar = []
    escala = 1.0
    for j in (0, 1):
        cercano = min(p[j] for p in puntos)
        borde = min(p[j] - proyeccion * dz * max(0, p[2]) for p in puntos)
        traslado = max(0, 0.026 - cercano, -0.034 - borde)
        desplazar.append(traslado)
        escala = min(escala, 0.963 / (max(p[j] for p in puntos) + traslado))
    dx, dy = desplazar
    for pieza in piezas:
        # La superficie se deprime hasta 0,024 entre las vetas. Cerrar la
        # falda por debajo evita la luz bajo las piedras pequeñas. La casilla
        # más pequeña escala el modelo a 0,48 y la base de madera queda a -0,108.
        pieza.xyz = [
            (
                (x + dx) * escala + 0.006,
                (y + dy) * escala + 0.006,
                min(-0.054, z * dz * escala) if z < 0 else z * dz * escala,
            )
            for x, y, z in pieza.xyz
        ]
