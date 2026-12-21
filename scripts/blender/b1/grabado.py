"""Talla generada en la superficie curva. Las cotas del dibujo se refieren
a la silueta vista desde arriba. El buril se aplica en el desarrollo de la
madera, una sola vez por cuarto, antes de añadir la veta y el desgaste.
"""

from itertools import pairwise
from math import cos, pi, sin

import numpy as np


def sat(v):
    return np.clip(v, 0, 1)


def escalon(a, b, v):
    t = sat((v - a) / (b - a))
    return t * t * (3 - 2 * t)


def curva(p, q, r, s, n=18):
    def bezier(t):
        k = 1 - t
        return tuple(
            v * k**3 + 3 * j * t * k * k + 3 * l * t * t * k + u * t**3
            for v, j, l, u in zip(p, q, r, s)
        )

    return [bezier(i / n) for i in range(n + 1)]


class Gubia:
    """La sección de la herramienta deja una cresta, dos flancos en V
    y un fondo mate. Se recorta cada pasada a su tramo de duela."""

    def __init__(self, w, h):
        self.x = (np.arange(w, dtype="f") + 0.5) / w * 156.0
        ang = (np.arange(h, dtype="f") + 0.5) / h * (pi / 2)
        self.y = 68 * (0.83 * np.sin(ang) + 0.17 * ang / (pi / 2))
        self.relieve = np.zeros((h, w), dtype="f")
        self.patina = self.relieve.copy()
        self.filo = self.relieve.copy()
        self.oro = self.relieve.copy()
        self.suelo = self.relieve.copy()

    def surco(self, puntos, ancho, oro=0.2, fuerza=1.0, zanja=0.9):
        """ancho = semiancho del nervio central. Una punta afilada admite
        ancho variable. Con ancho cero se hace una incisión simple."""
        pts = np.asarray(puntos, dtype="f")
        radio = np.broadcast_to(np.array(ancho, dtype="f"), (len(pts),))
        borde = max(radio) + zanja * 2.7
        xa, xb = self.x.searchsorted([min(pts[:, 0]) - borde, max(pts[:, 0]) + borde])
        ya, yb = self.y.searchsorted([min(pts[:, 1]) - borde, max(pts[:, 1]) + borde])
        distancia = np.full((yb - ya, xb - xa), 100, dtype="f")
        for i, ((ax, ay), (bx, by)) in enumerate(pairwise(pts)):
            dx, dy = bx - ax, by - ay
            if (l := dx * dx + dy * dy) < 1.0e-7:
                continue
            x0, x1 = self.x.searchsorted([min(ax, bx) - borde, max(ax, bx) + borde])
            y0, y1 = self.y.searchsorted([min(ay, by) - borde, max(ay, by) + borde])
            x = self.x[None, x0:x1] - ax
            y = self.y[y0:y1, None] - ay
            t = sat((x * dx + y * dy) / l)
            d = (
                np.hypot(x - dx * t, y - dy * t)
                - radio[i]
                - t * (radio[i + 1] - radio[i])
            )
            bloque = distancia[y0 - ya : y1 - ya, x0 - xa : x1 - xa]
            np.minimum(bloque, d, out=bloque)
        d = distancia / zanja
        lomo = escalon(0.44, -0.64, d) if max(radio) > 0 else np.zeros_like(d)
        trazo = np.exp(-(((d - (0.68 if max(radio) > 0 else 0.0)) / 0.62) ** 2))
        polvo = escalon(2.42, 0.51, d) * (1 - lomo)
        a = np.s_[ya:yb, xa:xb]

        def marcar(campo, v):
            np.maximum(campo[a], v, out=campo[a])

        marcar(self.relieve, fuerza * lomo)
        marcar(self.filo, trazo * fuerza)
        marcar(self.patina, polvo * fuerza)
        marcar(self.oro, lomo * oro)

    def almendra(self, x, y, rx, ry, angulo, oro):
        a, b = cos(angulo), sin(angulo)
        linea = [(x - rx * a, y - rx * b), (x + rx * a, y + rx * b)]
        self.surco(linea, ry, oro, 0.94, 1.12)

    def traceria(self):
        # Tres cercos, con las esquinas de los paños en reserva.
        s = self.surco
        x, y = self.x[None, :], self.y[:, None]
        v = np.maximum(x - 76.0, (y + 0.452 * x - 60.0) * 0.911)
        self.suelo = escalon(0.68, -1.7, v) * 0.38
        for altura, lateral, r, brillo, calado in [
            (79, 88, 0.87, 0.41, 0.82),
            (74, 87, 0.0, 0.0, 1.45),
            (70.1, 85, 1.13, 0.37, 1.1),
            (66.1, 82, 1.5, 0.4, 1.13),
            (61, 77, 1.02, 0.58, 1.32),
        ]:
            s(
                [(0, altura), (lateral, altura - lateral * 0.452), (lateral, 0)],
                r,
                brillo,
                1,
                calado,
            )
        # Tréboles, espirales y semillas rehundidas del paño central.
        s(
            curva((6, 7), (15, 5), (21, 10), (25, 13)),
            [0.21 + i * 0.047 for i in range(19)],
            0.16,
            0.83,
            0.68,
        )
        s(
            curva((11, 16), (15, 22), (17, 31), (12, 32))
            + curva((12, 32), (20, 38), (33, 33), (40, 22)),
            1.28,
            0.14,
            0.95,
            0.97,
        )
        s(
            curva((16.5, 19), (23, 3), (50, 13), (38, 27))
            + curva((38, 27), (34, 33), (27, 29), (25, 26)),
            1.49,
            0.18,
            1.0,
            1.16,
        )
        self.almendra(27.5, 21, 0.78, 2.52, 0.98, 0.71)
        self.almendra(42.4, 33.4, 2.82, 1.77, 0.22, 0.85)
        s(
            curva((34, 32), (38, 28), (45, 27), (50, 29)),
            [0.21 + i * 0.08 for i in range(19)],
            0.25,
            0.84,
            0.68,
        )
        s(
            curva((42, 10), (49, 5), (58, 6), (55, 12))
            + curva((55, 12), (54, 14), (51, 13), (52, 11)),
            1.04,
            0.36,
            0.91,
            0.7,
        )
        s(curva((60, 15), (60, 9), (56, 6), (45, 4.2)), 0.49, 0.52, 0.86, 0.61)
        s([(49, 1.5), (40, 4), (30, 2.3), (25, 0)], 0.79, 0.21, 0.76, 0.76)
        s([(21, 0), (32, 1), (39, 0)], [1.3, 1.47, 0.5], 0.87, 0.85, 0.77)
        s(
            curva((74, 7), (77, 13), (71, 22), (67, 18.3))
            + curva((67, 18.3), (64, 15), (66, 12), (69, 14)),
            1.34,
            0.26,
            0.88,
            0.88,
        )
        s(
            curva((53, 22), (53, 30), (68, 31), (68, 25))
            + curva((68, 25), (68, 22), (65, 21), (63, 24)),
            0.97,
            0.11,
            0.73,
            0.81,
        )
        s(
            curva((68, 0), (60, 1), (57, 3), (53, 4)),
            [1 - i / 25 for i in range(19)],
            0.58,
            0.71,
            0.55,
        )
        # Dos cornucopias se tocan en el eje y terminan en espiral.
        s(
            curva((4, 33), (8, 36), (12, 48), (6, 49))
            + curva((6, 49), (3, 49), (3, 44), (6.1, 44.5)),
            1.33,
            0.45,
            0.97,
            0.99,
        )
        s([(0, 51), (2, 40), (0, 36)], [0.18, 0.85, 0.43], 0.3, 0.8, 0.66)
        s([(0, 23), (6, 19), (0, 15)], 1.26, 0.39, 0.85, 0.76)
        s([(0, 17.1), (2.3, 19), (0, 20.55)], 0.68, 0.74, 0.92, 0.75)
        # Cinta de cuatro puntas y sus dos contravueltas. El bisel dorado
        # describe el cruce al disminuir la escala en el tablero.
        s(
            [
                (32, 46.6),
                (14, 39),
                (4, 29),
                (15.3, 18.4),
                (3.1, 12.7),
                (13.1, 6.6),
                (6, 2.3),
                (0, 4.2),
            ],
            [0.52, 1.12, 1.33, 1.56, 1.25, 1.4, 0.95, 0.5],
            0.84,
            1.1,
            1.21,
        )
        s(
            [
                (0, 5),
                (10, 1.1),
                (16, 2.1),
                (46, 16.9),
                (54.6, 20.5),
                (59, 20),
                (66.9, 4.6),
                (73, 10),
                (77, 6.5),
            ],
            [1.01, 1.39, 1.41, 1.54, 1.61, 1.44, 1.11, 1.23, 0.87],
            0.99,
            1.16,
            1.14,
        )
        s([(0, 1.7), (1.6, 0)], 0.68, 0.82, 0.82, 0.7)
        # Friso estrecho entre las dos virolas.
        self.suelo += 0.37 * escalon(107, 117, x)
        s([(101, 0), (101, 66)], 1.23, 0.62, 0.91, 1.8)
        s([(115.6, 0), (115.6, 66)], 1.03, 0.82, 0.98, 1.53)
        s([(121, 0), (121, 66)], 1.37, 0.3, 0.85, 1.0)
        s(
            curva((154, 0), (137, 0), (124, 7), (129, 21))
            + curva((129, 21), (134, 36), (150, 30), (150, 16))
            + curva((150, 16), (150, 10), (142, 7), (140, 14)),
            1.45,
            0.64,
            1.1,
            1.23,
        )
        s(
            curva((131, 4), (150, 4), (143, 21), (134, 23)),
            [0.25 + i * 0.12 for i in range(19)],
            0.75,
            0.95,
            1.2,
        )
        s(curva((124, 6), (133, 17), (125, 31), (143, 35)), 0.86, 0.48, 0.96, 1.17)
        s(
            curva((151, 25), (151, 40), (138, 48), (133, 43))
            + curva((133, 43), (129, 40), (132, 34), (136, 37)),
            1.55,
            0.39,
            1.0,
            1.28,
        )
        s(curva((120, 62), (123, 44), (132, 29), (125, 28)), 1.21, 0.38, 0.84, 1.0)
        s(curva((124, 62), (137, 45), (144, 65), (148, 45)), 1.4, 0.31, 0.89, 1.15)
        s(curva((128, 53), (136, 45), (143, 55), (151, 40)), 0.87, 0.22, 0.85, 0.85)
        s([(126, 1), (134, 0)], [0.37, 2.1], 0.46, 0.92, 0.83)
        # Crestas compartidas. El flanco desaparece bajo la otra pasada.
        l = sat(self.relieve)
        v = self.filo * (1 - l)
        h = 0.47 + 0.298 * l - 0.285 * v - 0.296 * self.suelo
        tono = (
            1
            + 0.127 * l
            - 0.324 * self.patina * (1 - l)
            - 0.19 * v
            - 0.489 * self.suelo
        )

        def sim(a):
            b = np.concatenate((a[:, ::-1], a), axis=1)
            return np.concatenate((b[::-1, :], b), axis=0)

        return sim(h), sim(tono), sim(self.oro)
