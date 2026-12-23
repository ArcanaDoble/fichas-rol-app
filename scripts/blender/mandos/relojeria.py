"""Mandos de Velada. Cada unidad son 50 mm en el tablero de seis casillas.

El frente de cada caja parte de la misma orla con el asiento de la brújula,
el carrete, el tintero o la pequeña losa a la izquierda. Todas las cotas se
dan respecto a la madera. Las piezas que se animan tienen su propio eje.
"""

from math import cos, sin, tau

import herrero
import rosa
from herrero import bezier

UNIDAD = 0.05
EXTRAS = {
    "lacre": ("Lacre rubí", (176, 47, 28), 0.4, 0.44),
    "coral": ("Rojo bermellón", (229, 91, 36), 0.32, 0.35),
    "marfil": ("Hueso pulido", (229, 204, 154), 0.04, 0.47),
    "luz": ("Latón bruñido", (249, 222, 158), 0.67, 0.32),
    "azul": ("Acero pavonado", (36, 54, 55), 0.58, 0.47),
    "turquesa": ("Esmalte vivo", (30, 101, 93), 0.36, 0.41),
}
rosa.ACABADOS.update(EXTRAS)
MATERIALES = (*herrero.PALETA, *EXTRAS.keys())
LARGOS = {"mapa": 1.424, "medida": 1.117, "senal": 1.231}


class Pieza(herrero.Taller):
    paleta = MATERIALES
    unidad = UNIDAD

    def circulo(self, x, y, r, n, z, material):
        k = self.pieza(
            [(x + r * cos(tau * j / n), y + r * sin(tau * j / n), z) for j in range(n)]
        )
        self.cara(material, range(k, k + n))

    def sello(self, x, y, z, escala, angulo):
        # El plano y la ranura están hundidos en el ala de sujeción.
        r = herrero.Taller()
        herrero.tornillo(r, 0, 0, angulo, 7)
        k = self.pieza(
            [
                (
                    x + escala * a / herrero.ANCHO,
                    y - escala * b / herrero.ANCHO,
                    z + escala * c / herrero.ANCHO,
                )
                for a, b, c in r.p
            ]
        )
        for cara, mat, suave in zip(r.caras, r.mats, r.suaves):
            self.cara(herrero.PALETA[mat], [k + i for i in reversed(cara)], suave)

    def rombo(self, x, y, w, h, z, alto, izq="plata", der="oro"):
        k = self.pieza(
            [
                (x - w, y, z),
                (x, y - h, z),
                (x + w, y, z),
                (x, y + h, z),
                (x, y, z + alto),
            ]
        )
        for i, mat in enumerate((izq, der, der, izq)):
            self.cara(mat, [k + i, k + (i + 1) % 4, k + 4])


def trazar_anilla(t, x, y, golpes, interior, exterior, base, cresta, ancho):
    def punto(a, r, z):
        return x + r * cos(a), y + r * sin(a), z

    for i in range(golpes):
        a = tau * i / golpes
        d = tau * ancho / golpes
        k = t.pieza(
            [
                punto(a - d, interior, base),
                punto(a - d, exterior, base),
                punto(a, exterior, cresta),
                punto(a, interior, cresta),
                punto(a + d, interior, base),
                punto(a + d, exterior, base),
            ]
        )
        t.cara("oro", [k, k + 1, k + 2, k + 3])
        t.cara("viejo", [k + 3, k + 2, k + 5, k + 4])


def caja(largo):
    """Caja de fundición con guardapolvo e incrustación verde hundida."""
    t = Pieza()
    # La tangencia redondeada de la izquierda nace del aro del instrumento.
    a = -largo * 0.5 + 0.202
    b = largo * 0.5
    p = [(a - 0.20, 0)]
    bezier(p, (a - 0.20, -0.111), (a - 0.11, -0.20), (a, -0.20), 9)
    bezier(p, (a + 0.089, -0.20), (a + 0.129, -0.161), (a + 0.225, -0.161), 6)
    p.append((b - 0.16, -0.161))
    bezier(p, (b - 0.137, -0.161), (b - 0.123, -0.133), (b - 0.107, -0.126), 3)
    bezier(p, (b - 0.043, -0.102), (b - 0.009, -0.092), (b - 0.009, 0), 6)
    p += [(x, -y) for x, y in p[-2:0:-1]]
    t.plancha(
        p,
        [
            (0.008, -0.021, "fondo"),
            (0, -0.013, "viejo"),
            (0, 0.005, "bronce"),
            (0.006, 0.013, "oro"),
            (0.012, 0.017, "plata"),
            (0.019, 0.017, "ocre"),
            (0.023, 0.014, "viejo"),
            (0.032, 0.014, "viejo"),
        ],
        "viejo",
    )
    t.sello(b - 0.062, 0, 0.001, 0.34, 0.65)
    # Pluma incisa del terminal. La garganta del esmalte nunca la pisa.
    for sign in (-1, 1):
        p = [(b - 0.132, sign * 0.122)]
        bezier(
            p,
            (b - 0.088, sign * 0.084),
            (b - 0.036, sign * 0.095),
            (b - 0.033, sign * 0.032),
            7,
        )
        t.hilo(p, 0.004, 0.014, "oro", afilar=True)
        t.hoja(
            (b - 0.108, sign * 0.039),
            (b - 0.066, sign * 0.083),
            (b - 0.045, sign * 0.051),
            0.011,
            0.0146,
            "plata",
        )
    # Escudo de esmalte. El marco sobrevuela el asiento del útil a la izquierda.
    r = b - 0.111
    p = [
        (a - 0.011, -0.139),
        (r - 0.055, -0.139),
        (r, -0.088),
        (r, 0.088),
        (r - 0.055, 0.139),
        (a - 0.011, 0.139),
    ]
    t.plancha(
        p,
        [
            (0, 0.013, "viejo"),
            (0.002, 0.021, "fondo"),
            (0.009, 0.028, "oro"),
            (0.014, 0.029, "plata"),
            (0.019, 0.027, "oro"),
            (0.024, 0.022, "viejo"),
            (0.030, 0.023, "verde"),
            (0.033, 0.023, "hilo"),
            (0.036, 0.022, "verde"),
        ],
        "verde",
    )
    t.torneado(
        a,
        0,
        [
            (0.113, 0.046, "fondo"),
            (0.155, 0.043, "fondo"),
            (0.169, 0.037, "azul"),
            (0.171, 0.032, "viejo"),
            (0.177, 0.035, "oro"),
            (0.18, 0.034, "plata"),
            (0.185, 0.029, "oro"),
            (0.190, 0.026, "viejo"),
            (0.191, 0.021, "viejo"),
            (0.196, 0.018, "oro"),
            (0.199, 0.012, "viejo"),
        ],
        48,
        "fondo",
    )
    return t


def ventanilla(t):
    x = 0.344
    w = 0.387
    h = 0.219
    p = [
        (x - w / 2 + 0.033, -h / 2),
        (x + w / 2 - 0.033, -h / 2),
        (x + w / 2, -h / 2 + 0.033),
        (x + w / 2, h / 2 - 0.033),
        (x + w / 2 - 0.033, h / 2),
        (x - w / 2 + 0.033, h / 2),
        (x - w / 2, h / 2 - 0.033),
        (x - w / 2, -h / 2 + 0.033),
    ]
    t.plancha(
        p,
        [
            (0, 0.022, "fondo"),
            (0.006, 0.032, "viejo"),
            (0.014, 0.039, "oro"),
            (0.019, 0.040, "plata"),
            (0.025, 0.038, "ocre"),
            (0.031, 0.029, "viejo"),
            (0.034, 0.026, "fondo"),
        ],
        "marfil",
    )


def limbo(t, x, y):
    # La corona estriada y el anillo que circunda el cristal pertenecen a la caja.
    t.torneado(
        x,
        y,
        [
            (0.125, 0.052, "azul"),
            (0.135, 0.052, "azul"),
            (0.138, 0.055, "viejo"),
            (0.14, 0.066, "viejo"),
            (0.143, 0.07, "oro"),
            (0.147, 0.073, "luz"),
            (0.152, 0.073, "oro"),
            (0.155, 0.069, "viejo"),
            (0.159, 0.066, "viejo"),
            (0.168, 0.065, "oro"),
            (0.175, 0.067, "oro"),
            (0.179, 0.064, "plata"),
            (0.183, 0.059, "oro"),
            (0.182, 0.042, "viejo"),
            (0.176, 0.039, "bronce"),
            (0.171, 0.034, "viejo"),
        ],
        64,
        "azul",
    )
    trazar_anilla(t, x, y, 72, 0.156, 0.176, 0.065, 0.071, 0.38)

    def polar(a, r, z):
        return x + r * cos(a), y + r * sin(a), z

    # Minutero. Alternan picas de los rumbos mayores e índices cincelados.
    for i in range(48):
        a = tau * i / 48
        if i % 6 == 0:
            k = t.pieza(
                [
                    polar(a, 0.099, 0.053),
                    polar(a - 0.069, 0.132, 0.053),
                    polar(a + 0.069, 0.132, 0.053),
                ]
            )
            t.cara("luz" if not i % 12 else "plata", range(k, k + 3))
        else:
            d = 0.014 if i % 3 else 0.018
            r = 0.117 if i % 3 else 0.111
            k = t.pieza(
                [
                    polar(a - d, r, 0.053),
                    polar(a - d, 0.131, 0.053),
                    polar(a + d, 0.131, 0.053),
                    polar(a + d, r, 0.053),
                ]
            )
            t.cara("plata" if i % 3 else "luz", range(k, k + 4))
    t.torneado(x, y, [(0.057, 0.0527, "hilo"), (0.060, 0.0527, "hilo")], 40)
    for i in range(8):
        a = tau * i / 8
        k = t.pieza(
            [
                polar(a, 0, 0.056),
                polar(a - 0.392, 0.033, 0.053),
                polar(a, 0.093 if i % 2 == 0 else 0.072, 0.053),
                polar(a + 0.392, 0.033, 0.053),
            ]
        )
        t.cara("hilo", [k, k + 1, k + 2])
        t.cara("verde", [k, k + 2, k + 3])


def iman():
    t = Pieza()
    # La aguja bascula alrededor de su centro, con dos lomos bien diferenciados.
    for signo, par in ((1, ("luz", "oro")), (-1, ("coral", "lacre"))):
        k = t.pieza(
            [
                (x * signo, y * signo, z)
                for x, y, z in [
                    (-0.030, 0.002, 0.071),
                    (0, -0.129, 0.071),
                    (0.030, 0.002, 0.071),
                    (0, 0, 0.092),
                    (-0.030, 0.002, 0.064),
                    (0, -0.129, 0.064),
                    (0.030, 0.002, 0.064),
                ]
            ]
        )
        t.cara(par[0], [k, k + 1, k + 3])
        t.cara(par[1], [k + 3, k + 1, k + 2])
        t.cara("viejo", [k + 4, k + 5, k + 1, k])
        t.cara("viejo", [k + 5, k + 6, k + 2, k + 1])
        t.cara("viejo", [k + 6, k + 5, k + 4])
    t.torneado(
        0,
        0,
        [
            (0.006, 0.116, "luz"),
            (0.013, 0.113, "plata"),
            (0.018, 0.106, "oro"),
            (0.019, 0.102, "viejo"),
            (0.021, 0.101, "fondo"),
            (0.025, 0.101, "plata"),
            (0.028, 0.097, "viejo"),
            (0.029, 0.074, "viejo"),
            (0.026, 0.066, "fondo"),
        ],
        24,
        "luz",
    )
    return t


def volante():
    t = Pieza()
    # La corona gira sobre el índice fijo, rodeando al disco de hueso.
    t.torneado(
        0,
        0,
        [
            (0.089, 0.069, "fondo"),
            (0.093, 0.074, "viejo"),
            (0.099, 0.081, "oro"),
            (0.104, 0.082, "plata"),
            (0.108, 0.077, "oro"),
            (0.112, 0.074, "viejo"),
            (0.116, 0.074, "verde"),
            (0.131, 0.071, "verde"),
            (0.136, 0.075, "oro"),
            (0.14, 0.072, "plata"),
            (0.145, 0.065, "oro"),
            (0.146, 0.047, "viejo"),
            (0.143, 0.039, "bronce"),
        ],
        48,
    )
    trazar_anilla(t, 0, 0, 36, 0.111, 0.135, 0.073, 0.082, 0.34)
    for i in range(4):
        a = i * tau / 4
        t.rombo(
            cos(a) * 0.122, sin(a) * 0.122, 0.013, 0.013, 0.081, 0.006, "luz", "oro"
        )
    return t


def contador():
    t = Pieza()
    t.torneado(
        0,
        0,
        [
            (0.082, 0.081, "marfil"),
            (0.089, 0.078, "marfil"),
            (0.09, 0.07, "ocre"),
            (0.095, 0.066, "viejo"),
            (0.098, 0.044, "fondo"),
        ],
        48,
        "marfil",
    )
    # Los dos índices fijos apuntan hacia fuera en el sentido del gesto.
    for s in (-1, 1):
        k = t.pieza(
            [
                (x * s, y * s, z)
                for x, y, z in [
                    (0.149, -0.036, 0.053),
                    (0.182, 0, 0.053),
                    (0.149, 0.036, 0.053),
                    (0.157, 0, 0.072),
                    (0.149, -0.036, 0.024),
                    (0.182, 0, 0.025),
                    (0.149, 0.036, 0.024),
                ]
            ]
        )
        for mat, indices in [
            ("luz", [0, 1, 3]),
            ("oro", [3, 1, 2]),
            ("bronce", [0, 3, 2]),
            ("viejo", [4, 5, 1, 0]),
            ("viejo", [5, 6, 2, 1]),
            ("viejo", [6, 4, 0, 2]),
        ]:
            t.cara(mat, [k + i for i in indices])
    return t


def monturas():
    mapa = caja(LARGOS["mapa"])
    ventanilla(mapa)
    limbo(mapa, -LARGOS["mapa"] * 0.5 + 0.202, 0)
    return {
        "mapa": mapa,
        "aguja": iman(),
        "medida": caja(LARGOS["medida"]),
        "senal": caja(LARGOS["senal"]),
        "volante": volante(),
        "contador": contador(),
    }
