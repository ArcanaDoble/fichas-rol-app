"""Caja ensayada en arcilla, construida con fondo, duelas y herrajes propios."""

from math import cos, pi, sin, sqrt

from taller import AMBOS, PASADOR, PERNIO

Z = 185.0
ANCHO = 282.0
FLEJES = [(171, 43, 11), (269, 21, 15)]


def arco(t, extra=0.0):
    return ((147 + extra) * sin(t), Z + (128 + extra) * cos(t))


def fleje(b, nombre, x, w, fondo, cara, mat, bisel=0.4, n=40, rebaje=0):
    return b.barrido(
        nombre,
        [
            [
                (x + s * w / 2, *arco(pi * (k / n - 0.5) + rebaje * (1 - k / n), h))
                for s, h in [(1, fondo), (-1, fondo), (-1, cara), (1, cara)]
            ]
            for k in range(n + 1)
        ],
        mat,
        bisel,
        True,
    )


def caja(b):
    b.grupo = 0
    b.caja("Pie de madera", 0, 0, 9, 570, 303, 18, "raiz", 2.45)
    b.caja("Zapata", 0, 0, 5, 568, 303.7, 4.2, "hierro", 0.78)
    b.caja("Junquillo", 0, 0, 17.4, 566, 302, 4.5, "plata", 0.8)
    b.caja("Rodapié", 0, 0, 22.2, 567, 299, 6.1, "raiz", 0.97)
    # El fondo se ve al abrir. Tablas machihembradas con una sombra delgada en la unión.
    for i in range(-1, 2):
        b.caja("Fondo", 0, i * 85, 25, 529, 84.8, 16, "piso", 0.66)
    for s in AMBOS:
        for i in range(3):
            b.caja("Tabla", 0, 135 * s, 48.5 + i * 49, 559, 18, 48.74, "tabla", 0.8)
            b.caja("Costado", s * 271, 0, 48.5 + i * 49, 18, 254, 48.74, "lado", 0.7)
            b.caja(
                "Ensamedura",
                s * 279,
                135 * (-1) ** i,
                48.5 + i * 49,
                2.4,
                17,
                48.74,
                "lado",
                0.63,
            )
        b.caja("Junquillo interior", 0, 125 * s, 34, 525, 6, 6, "raiz", 1)
        b.caja("Junquillo corto", 262 * s, 0, 34, 6, 245, 6, "raiz", 1)

        # Ensamble de inglete en el borde visible de la caja.
        def junta(longitud, profundidad, recorte, signo=s):
            return [
                (-longitud, profundidad * signo),
                (longitud, profundidad * signo),
                (longitud - recorte, (profundidad - recorte) * signo),
                (recorte - longitud, (profundidad - recorte) * signo),
            ]

        b.perfil("Marco largo", junta(282.5, 148.5, 24), 2, 171, 182, "tabla", 1.25)
        b.perfil(
            "Marco corto",
            [(y, x) for x, y in junta(148.5, 282.5, 24)],
            2,
            171,
            182,
            "lado",
            1.25,
        )
        b.caja("Junta de cierre", 0, s * 143, 182.9, 548, 4.2, 1.8, "raiz", 0.37)
        b.caja("Junta lateral", s * 276, 0, 182.9, 4.2, 290, 1.8, "raiz", 0.37)
        b.caja("Listón", 0, s * 148.5, 178.5, 562, 1.55, 3.8, "hierro", 0.45)
        for t in AMBOS:
            b.caja("Cantonera frontal", s * 277, t * 145, 98, 8, 3, 150, "hierro", 1.1)
            b.caja(
                "Cantonera lateral", s * 280, t * 135, 98, 3.4, 21, 150, "hierro", 1.25
            )
            for z in (39, 156):
                b.remache((s * 281, t * 134, z), (s, 0, 0), 3.7)
    for s in AMBOS:
        for x, w, _ in FLEJES:
            x *= s
            for k in AMBOS:
                b.caja("Abrazadera", x, k * 147, 97.5, w, 6.7, 148, "hierro", 1.34)
                for d in AMBOS:
                    b.caja(
                        "Filete del fleje",
                        x + d * (w / 2 - 2.8),
                        k * 150.4,
                        97.5,
                        2.1,
                        1.7,
                        145.5,
                        "plata",
                        0.63,
                    )
                for z in (37, 155):
                    b.remache((x, k * 150, z), (0, k, 0), 3.91)
                if w > 30:
                    for z in (73, 119):
                        b.perfil(
                            "Tachón",
                            [(x, z - 10), (x - 10, z), (x, z + 10), (x + 10, z)],
                            1,
                            149 * k,
                            152 * k,
                            "acero",
                            0.64,
                        )
                        b.remache((x, k * 152, z), (0, k, 0), 2.73, "hierro")
        asa(b, s)
    escudo(b)


def asa(b, s):
    # La varilla pasa por el eje de ambos soportes y apoya en una pieza corta.
    for k in AMBOS:
        b.perfil(
            "Lágrima del asa",
            [
                (47 * k + u, 127 + v)
                for u, v in [
                    (0, 23),
                    (14, 11),
                    (11, -16),
                    (0, -23),
                    (-11, -16),
                    (-14, 11),
                ]
            ],
            0,
            279 * s,
            285 * s,
            "hierro",
            1.67,
        )
        b.caja("Muñón", 289 * s, k * 47, 126, 11, 16, 14, "acero", 2)
        b.torno(
            "Casquillo del asa",
            (294 * s, k * 47, 126),
            (0, 1, 0),
            [(-10, 6), (-9, 8), (9, 8), (10, 6)],
            "plata",
            14,
        )
        for z in (111, 142):
            b.remache((285 * s, k * 47, z), (s, 0, 0), 2.76)
    # Dos codos y un arco con empuñadura de sección variable.
    pts = [
        (s * 294, 43, 126),
        (s * 294, 57, 126),
        (s * 296, 61, 126),
        (s * 298, 63, 123),
        (s * 299, 63, 118),
    ]
    curva = [
        (s * (299 + 1.5 * sin(a)), 63 * cos(a), 105 - 49 * sin(a))
        for a in (i * pi / 24 for i in range(25))
    ]
    puntos = pts + curva + [(x, -y, z) for x, y, z in reversed(pts)]
    b.alambre(
        "Asa abatida",
        puntos,
        [4.6 + 1.5 * max(0, (86 - z) / 30) for x, y, z in puntos],
        "acero",
        12,
    )
    b.torno(
        "Descanso del asa",
        (s * 279, 0, 56),
        (s, 0, 0),
        [(0, 10), (4, 10), (6, 6), (15, 5.3)],
        "hierro",
        14,
    )


def tapa(b):
    b.grupo = 1
    fleje(b, "Bóveda", 0, 528, -13.6, 0, "boveda", 0.6, n=84)
    for s in AMBOS:
        x = 273 * s
        b.perfil(
            "Testero",
            [arco(pi * (i / 52 - 0.5)) for i in range(53)],
            0,
            x - 9.2,
            x + 9.2,
            "lado",
            1.14,
            True,
        )
        fleje(b, "Remate forjado", s * 281, 5, -12, 1.3, "hierro", 0.64)
        fleje(b, "Cerco del testero", s * 282, 5.6, -4.5, 0.4, "plata", 0.66)
        b.caja("Pie del testero", 282 * s, 0, 191, 4.7, 292, 11.8, "hierro", 0.9)
        for j in [-1, 0, 1]:
            a = j * pi * 0.29
            b.remache((283.5 * s, *arco(a, -8)), (s, 0, 0), 2.66, "acero")
        # En el interior los nervios sólo ocupan los 5 mm bajo el arco.
        fleje(b, "Nervio de la bóveda", s * 171, 13, -18.7, -12.7, "raiz", 1.1)
        for t in (-1.18, 0, 1.18):
            b.remache((s * 171, *arco(t, -18.45)), (0, -sin(t), -cos(t)), 2.55, "acero")
        b.caja("Tajo de tapa", 0, s * 139.4, 188, 528, 15, 5.7, "raiz", 0.7)
        b.caja("Perfil de tapa", 0, s * 147, 189, 562, 2.3, 7.9, "hierro", 0.55)
        for u, w, n in FLEJES:
            x = u * s
            # Dejar espacio al barrilete junto a la tabla trasera. La boca
            # de la tapa sigue apoyando sobre el borde de la caja.
            rebaje = 0.041 if w > 30 else 0
            fleje(
                b, "Fleje de hierro", x, w, -1.3, 3.85, "hierro", 1, n=58, rebaje=rebaje
            )
            for t in AMBOS:
                fleje(
                    b,
                    "Bordón",
                    x + t * (w * 0.5 - 2),
                    2.85,
                    3.35,
                    5.5,
                    "plata",
                    0.55,
                    rebaje=rebaje,
                )
                fleje(
                    b,
                    "Hilo oscuro",
                    x + t * (w * 0.5 - 4.1),
                    1.85,
                    3.4,
                    4.71,
                    "oscuro",
                    0.29,
                    rebaje=rebaje,
                )
            for i in range(n):
                t = (pi - rebaje) * ((i + 0.5) / n - 0.5) + rebaje * 0.5
                a = (pi - rebaje) * 0.46 / n
                h = w / 2 - 5.3
                # La luz corre en zigzag por dos festones troquelados.
                # El bocado del centro se deja en hierro negro.
                if w > 30:
                    for lado in AMBOS:
                        b.malla(
                            "Copete de plata",
                            [
                                (x, *arco(t - a, 3.8)),
                                (x + lado * h, *arco(t - 0.36 * a, 3.8)),
                                (x + lado * h, *arco(t + 0.36 * a, 3.8)),
                                (x, *arco(t + a, 3.8)),
                                (x + lado * 0.42 * h, *arco(t, 3.8)),
                                (x + lado * 0.55 * h, *arco(t - 0.50 * a, 6.6)),
                                (x + lado * 0.55 * h, *arco(t + 0.50 * a, 6.6)),
                                (x + lado * h, *arco(t, 6.2)),
                            ],
                            [
                                [0, 1, 5],
                                [0, 5, 4],
                                [1, 7, 5],
                                [4, 5, 7],
                                [4, 7, 6],
                                [2, 6, 7],
                                [2, 3, 6],
                                [3, 4, 6],
                                [0, 4, 1],
                                [4, 2, 1],
                                [3, 2, 4],
                                [1, 2, 7],
                            ],
                            "plata",
                            0.29,
                        )
                    continue
                b.malla(
                    "Punta de diamante",
                    [
                        (x, *arco(t - a, 3.63)),
                        (x - h, *arco(t, 3.63)),
                        (x, *arco(t + a, 3.63)),
                        (x + h, *arco(t, 3.63)),
                        (x, *arco(t, 7.45)),
                    ],
                    [[j, (j + 1) % 4, 4] for j in range(4)] + [[0, 1, 2, 3]],
                    "plata",
                    0.41,
                )
    rombo(b)


def pernios(b):
    # Dos placas. Los extremos del barrilete están unidos a la base, el
    # casquillo central se mueve con la tapa alrededor del mismo pasador.
    for s in AMBOS:
        x = 171 * s
        y, z = PERNIO[1:]
        b.grupo = 0
        b.caja("Placa trasera", x, -151, 157, 48, 5, 39, "hierro", 1.55)
        b.torno(
            "Pasador",
            (x, y, z),
            (1, 0, 0),
            [
                (-28, 2.5),
                (-27, 3.11),
                (-25, 3.11),
                (-24.6, 1.52),
                (24.6, 1.52),
                (25, 3.11),
                (27, 3.11),
                (28, 2.5),
            ],
            "plata",
        )
        for d in AMBOS:
            b.caja(
                "Lengua del pernio",
                x + 17.25 * d,
                -152.1,
                172.5,
                13.3,
                6.1,
                17.4,
                "acero",
                0.71,
            )
            b.torno(
                "Pernio fijo",
                (x + 17.25 * d, y, z),
                (1, 0, 0),
                [(-7.3, 3.3), (-6.9, 3.8), (6.9, 3.8), (7.3, 3.3)],
                "acero",
                taladro=1.97,
            )
            b.remache((x + d * 14, -153, 148), (0, -1, 0), 3.7)
        b.grupo = 1
        b.caja("Lengua móvil", x, -152, 196, 17.4, 6.4, 20.2, "acero", 0.81)
        b.torno(
            "Pernio móvil",
            (x, y, z),
            (1, 0, 0),
            [(-9.65, 3.24), (-9.3, 3.8), (9.3, 3.8), (9.65, 3.24)],
            "acero",
            taladro=1.97,
        )
        b.remache((x, -155, 201), (0, -1, 0), 3.2)


def recorte(b, nombre, pts, y0, y1, mat, bevel):
    return b.perfil(nombre, pts, 1, y0, y1, mat, bevel)


def escudo(b):
    forma = [
        (-43, 160),
        (-23, 169),
        (0, 164),
        (23, 169),
        (43, 160),
        (37, 141),
        (38, 106),
        (16, 94),
        (0, 80),
        (-16, 94),
        (-38, 106),
        (-37, 141),
    ]
    hueco = [
        (5.1 * cos(t * pi / 16), 122 + 5.1 * sin(t * pi / 16)) for t in range(-5, 22)
    ] + [(-4.3, 106), (4.3, 106)]
    b.caja("Mortaja", 0, 144.23, 116, 16, 0.91, 28, "oscuro", 0.3)
    for k, y0, y1, material in [
        (1, 144.7, 148.4, "hierro"),
        (0.87, 148, 150.6, "acero"),
    ]:
        contorno = [(x * k, 126 + (z - 126) * k) for x, z in forma]
        placa = recorte(b, "Escudo calado", contorno, y0, y1, material, 0.96)
        b.vaciar(placa, recorte(b, "Bocado", hueco, 139, 157, "oscuro", 0))
    aro = b.torno(
        "Cerco de la llave",
        (0, 150.15, 121),
        (0, 1, 0),
        [(0, 10.2), (0.79, 10.5), (1.72, 8.35)],
        "plata",
        24,
    )
    b.vaciar(aro, recorte(b, "Bocado", hueco, 139, 158, "oscuro", 0))
    for s in AMBOS:
        for z in (111, 151):
            b.remache((s * 26.7, 150.55, z), (0, 1, 0), 3.27, "plata")
    # El cuadradillo asoma por la ventana de la aldaba.
    b.caja("Cerradero", 0, 158.6, 152, 8.8, 18, 9.4, "hierro", 1.3)
    recorte(
        b,
        "Saliente",
        [(0, 157.8), (5.5, 152), (0, 146.2), (-5.5, 152)],
        166,
        168.85,
        "plata",
        0.85,
    )


def rombo(b):
    # La chapa abraza el radio del arco. No asoma un taco rectangular al
    # observar de lado la unión entre el ornamento y la bóveda de madera.
    def superficie(z):
        return 147 * sqrt(max(0, 1 - ((z - Z) / 128) ** 2))

    def chapa(w, h, espesor, mat, alto):
        filas = []
        for i in range(-10, 11):
            a = max(0.03, 1 - abs(i) / 10) * w
            z = 217 + i * h / 10
            filas.append(
                [
                    (sign * a, superficie(z) + alto + t, z)
                    for sign, t in [(1, 0), (-1, 0), (-1, espesor), (1, espesor)]
                ]
            )
        b.barrido("Rombo", filas, mat, 1, True)

    chapa(28, 32, 5.7, "hierro", -0.8)
    chapa(23, 26, 2.7, "plata", 4.38)
    chapa(13, 18, 1.56, "hierro", 6.6)
    chapa(8.7, 13, 1.39, "acero", 7.9)
    for s in AMBOS:
        v = [
            (
                s * (41 + 18 * (1 - i / 72) * cos(i * 0.13 - 1.6)),
                216 + 18 * (1 - i / 72) * sin(i * 0.13 - 1.6),
            )
            for i in range(57)
        ]
        v = [(s * 15, 213), (s * 26, 203), (s * 32, 200)] + v
        b.alambre(
            "Voluta de la chapa",
            [(x, superficie(z) + 2.05, z) for x, z in v],
            3.05,
            "plata",
        )
        x, z = v[-1]
        b.remache((x, superficie(z) + 4, z), (0, 1, 0), 3.57, "acero")
    b.caja("Apoyo de charnela", 0, 151, 195, 46, 9.1, 14.4, "hierro", 1.6)
    _, y, z = PASADOR
    for s in AMBOS:
        b.caja("Uña", s * 16, 156.2, 192, 11, 6.7, 9, "acero", 0.83)
        b.torno(
            "Gozne exterior",
            (s * 16, y, z),
            (1, 0, 0),
            [(-6, 4.9), (-5.4, 5.8), (5.4, 5.8), (6, 4.9)],
            "plata",
            14,
            taladro=2.25,
        )
    b.torno(
        "Bulón de la aldaba",
        PASADOR,
        (1, 0, 0),
        [(-23.3, 3), (-22, 3), (-21.8, 1.7), (21.8, 1.7), (22, 3), (23.3, 3)],
        "hierro",
        14,
    )
    b.grupo = 2
    b.torno(
        "Gozne central",
        PASADOR,
        (1, 0, 0),
        [(-9.55, 4.74), (-9.1, 5.84), (9.1, 5.84), (9.55, 4.74)],
        "acero",
        16,
        taladro=2.25,
    )
    ventana = [(-6.6, 144), (6.6, 144), (6.6, 159), (-6.6, 159)]
    for k, v0, v1, mat in [(1, 158.8, 162.6, "hierro"), (0.79, 162, 164.6, "plata")]:
        contorno = [
            (k * x, z)
            for x, z in [
                (-9, 186),
                (-9, 172),
                (-17, 157),
                (-17, 148),
                (0, 134),
                (17, 148),
                (17, 157),
                (9, 172),
                (9, 186),
            ]
        ]
        a = recorte(b, "Lengüeta recortada", contorno, v0, v1, mat, 0.76)
        b.vaciar(a, recorte(b, "Ventana", ventana, 151, 168, "oscuro", 0))
    b.remache((0, 164.6, 174), (0, 1, 0), 3.54, "acero")
