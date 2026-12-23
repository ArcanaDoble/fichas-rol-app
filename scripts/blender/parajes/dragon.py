"""Despiece del dragón de Velada. Curvas trazadas a mano sobre el estudio Viento."""

from math import sin, cos, pi
from oficio import Talla, V, curva, lerp


# Coordenadas del dibujo preparatorio, con base en el centro del pavimento.
def planta(x, y, z):
    return V(((x - 340) / 386, (y - 340) / 386, z))


def escultura():
    d = Talla("El guardián • alas, escamas y testuz")
    oro = Talla("El guardián • hilo de latón")
    muesca = Talla("El guardián • ojo y boca")

    def nervio(a, b, h, alto, mat=2, tono=0.59, n=11, pasos=5, sesgo=0.5, pieza=d):
        # Espina quebrada, con hombros asimétricos. Cada arco tiene su perfil.
        iz, de = curva(a, n), curva(b, n)
        assert len(iz) == len(de)
        prev = None
        lados = {}
        for i, (l, r) in enumerate(zip(iz, de)):
            t = i / (len(iz) - 1)
            base = h(t) if callable(h) else h
            alto0 = alto(t) if callable(alto) else alto
            fila = []
            for j in range(pasos + 1):
                k = j / pasos
                q = k / (2 * sesgo) if k < sesgo else 0.5 + (k - sesgo) / max(0.001, 2 - 2 * sesgo)
                v = sin(q * pi) ** 0.7
                p = lerp(l, r, k)
                fila.append(
                    pieza.vert(
                        planta(p.x, p.y, base + alto0 * v), tono - 0.22 + v * 0.27 - 0.05 * (1 - t)
                    )
                )
            if prev:
                pieza.anillos(prev, fila, mat, True, False, True)
            prev = fila
            # Los dos costados del bajorrelieve llegan hasta la piedra.
            for j, k in ((0, 1), (-1, -2)):
                v = fila[j]
                u = fila[k]
                p = pieza.xyz[v]
                w = pieza.vert((p[0], p[1], 0.001), tono - 0.29)
                if i:
                    av, aw = lados[j]
                    if (pieza.xyz[u][0] - p[0]) * (p[1] - pieza.xyz[av][1]) - (
                        pieza.xyz[u][1] - p[1]
                    ) * (p[0] - pieza.xyz[av][0]) > 0:
                        pieza.cara([av, v, w, aw], mat, False)
                    else:
                        pieza.cara([av, aw, w, v], mat, False)
                lados[j] = (v, w)

    def veta(coords, z, r, mat=3, tono=0.7, obj=oro, n=9):
        pts = curva(coords, n)
        path = [
            planta(p.x, p.y, z(i / (len(pts) - 1)) if callable(z) else z) for i, p in enumerate(pts)
        ]
        obj.cordon(path, lambda a: r * (0.10 + 0.90 * (sin(a * pi) ** 0.48)), mat, 6, tono, 0.58)

    # Cola. Las placas se solapan como tejas. La línea que las separa
    # sigue una curva oblicua bajo el vientre.
    exterior = curva(
        [(25, 367), (1, 517), (173, 668), (332, 661), (525, 660), (624, 518), (636, 374)], 33
    )
    interior = curva(
        [(45, 337), (20, 477), (196, 597), (300, 595), (384, 595), (496, 547), (468, 371)], 33
    )
    for k in range(13):
        anterior = None
        pies = {}
        for i in range(6):
            row = []
            for j in range(8):
                r = j / 7
                t = (k + (i / 5) * 1.03 + 0.29 * cos(r * pi)) / 13
                t = min(0.9999, max(0, t))
                v = t * (len(exterior) - 1)
                a = int(v)
                p = lerp(
                    lerp(exterior[a], exterior[a + 1], v - a),
                    lerp(interior[a], interior[a + 1], v - a),
                    r,
                )
                c = (0.13 + 0.87 * sin(r * pi) ** 0.58) * (0.66 + 0.34 * t)
                h = 0.011 + c * (0.012 + 0.011 * (1 - i / 5) + 0.003 * sin(i * pi / 5))
                row.append(d.vert(planta(p.x, p.y, h), 0.24 + 0.32 * c + 0.075 * (1 - i / 5)))
            if anterior:
                d.anillos(anterior, row, 2, True, False, True)
            if i == 0 or i == 5:
                pie = [d.vert((*d.xyz[v][:2], 0.001), 0.2) for v in row]
                d.anillos(pie, row, 2, False, False) if i == 0 else d.anillos(
                    row, pie, 2, False, False
                )
            for j in (0, -1):
                f = row[j]
                bajo = d.vert((*d.xyz[f][:2], 0.001), 0.2)
                if i:
                    pair = [anterior[j], pies[j], bajo, f]
                    d.cara(pair if j == 0 else pair[::-1], 2, True)
                pies[j] = bajo
            anterior = row
    nervio(
        [(25, 367), (26, 332), (56, 308), (86, 298)],
        [(30, 366), (38, 338), (47, 325), (86, 299)],
        0.012,
        lambda t: 0.013 * (1 - t),
        3,
        0.76,
        n=9,
        pasos=4,
        pieza=oro,
    )
    # Cuello en placas y puntas de la nuca.
    for i, (a, b) in enumerate(
        [
            (
                [(138, 178), (170, 111), (238, 89), (310, 87)],
                [(137, 229), (164, 205), (201, 188), (224, 201)],
            ),
            (
                [(179, 160), (212, 105), (277, 90), (303, 89)],
                [(186, 183), (204, 163), (232, 152), (257, 162)],
            ),
            (
                [(215, 131), (248, 58), (310, 42), (365, 53)],
                [(238, 149), (243, 117), (278, 96), (309, 114)],
            ),
            (
                [(253, 144), (302, 77), (349, 72), (389, 100)],
                [(245, 154), (289, 145), (309, 158), (318, 211)],
            ),
            (
                [(296, 113), (350, 71), (401, 126), (414, 139)],
                [(284, 138), (343, 161), (301, 219), (302, 260)],
            ),
            (
                [(321, 142), (364, 121), (396, 166), (408, 199)],
                [(300, 264), (312, 266), (316, 280), (321, 311)],
            ),
            (
                [(316, 292), (335, 201), (359, 148), (426, 171)],
                [(321, 312), (304, 265), (354, 287), (364, 320)],
            ),
            (
                [(332, 269), (360, 179), (407, 185), (419, 194)],
                [(322, 286), (365, 287), (388, 333), (410, 367)],
            ),
        ]
    ):
        # Desvanecer al llegar al extremo de la escama.
        nervio(
            a,
            b,
            0.010,
            lambda t: 0.017 * (0.48 + 0.52 * sin(pi * t)),
            2,
            0.55 + (i % 3) * 0.033,
            n=9,
            pasos=5,
        )
    # Curva continua de la garganta. Los escalones de la armadura quedan
    # fundidos sobre ella, sin un hueco triangular entre cabeza y crin.
    nervio(
        [(132, 174), (196, 72), (376, 109), (372, 293)],
        [(151, 215), (209, 146), (298, 145), (326, 313)],
        0.014,
        lambda t: 0.011 + 0.005 * sin(pi * t),
        2,
        0.645,
        n=20,
        pasos=7,
        sesgo=0.38,
    )
    # El filete interior se interrumpe antes de tocar el ala.
    veta(
        [(152, 211), (221, 141), (305, 168), (326, 301)],
        lambda t: 0.022 + 0.004 * sin(pi * t),
        0.005,
        1,
        0.42,
        muesca,
        18,
    )
    for i, coords in enumerate(
        [
            [(165, 181), (189, 164), (192, 136), (229, 126)],
            [(195, 164), (211, 140), (217, 124), (256, 118)],
            [(226, 158), (239, 136), (250, 127), (277, 125)],
            [(253, 162), (264, 143), (281, 139), (299, 137)],
            [(278, 175), (288, 162), (301, 158), (321, 160)],
            [(296, 196), (309, 186), (325, 185), (340, 187)],
            [(308, 224), (320, 211), (341, 218), (346, 224)],
            [(316, 250), (333, 245), (342, 248), (351, 257)],
        ]
    ):
        veta(
            coords, lambda t: 0.024 + 0.003 * sin(pi * t), 0.0058, 2, 0.81 if i % 2 else 0.72, d, 8
        )
    # Dos placas talladas en la mejilla.
    nervio(
        [(143, 186), (166, 169), (193, 157), (218, 149)],
        [(143, 208), (160, 193), (169, 188), (214, 167)],
        0.024,
        lambda t: 0.013 * (1 - t),
        2,
        0.68,
        n=9,
        pasos=4,
    )
    nervio(
        [(126, 204), (156, 192), (184, 175), (212, 174)],
        [(126, 219), (148, 214), (170, 191), (211, 176)],
        0.020,
        lambda t: 0.009 * (1 - t),
        2,
        0.66,
        n=10,
        pasos=5,
    )

    # Membranas tensadas entre los dedos del ala.
    pliegues = [
        [(368, 67), (448, 67), (438, 175), (366, 206), (332, 226), (325, 264), (323, 286)],
        [(394, 49), (488, 97), (480, 227), (444, 298), (432, 335), (419, 374), (402, 395)],
        [(416, 52), (530, 107), (551, 328), (502, 447), (498, 474), (478, 514), (441, 525)],
        [(430, 54), (598, 115), (655, 391), (563, 572), (552, 598), (534, 627), (514, 643)],
        [(442, 54), (614, 124), (719, 358), (627, 529), (593, 588), (548, 626), (515, 644)],
    ]
    caida = [-0.053, -0.068, -0.054, -0.008]
    for k in range(4):
        prev = None
        for j, (a, b) in enumerate(zip(curva(pliegues[k], 12), curva(pliegues[k + 1], 12))):
            row = []
            t = j / 24
            for i in range(8):
                s = i / 7
                perfil = sin(s * pi)
                p = lerp(a, b, s)
                p.y += caida[k] * 1020 * perfil**0.63 * t**1.9
                h = 0.012 + (0.016 - 0.008 * perfil) * (0.7 + 0.30 * sin(pi * t)) + 0.003 * (1 - t)
                row.append(
                    d.vert(planta(p.x, p.y, h), 0.58 - 0.18 * perfil - 0.10 * t + 0.05 * (k % 2))
                )
            if prev:
                d.anillos(prev, row, 2, True, False, True)
            prev = row
        foot = [d.vert((*d.xyz[v][:2], 0.002), 0.22) for v in row]
        d.anillos(row, foot, 2, False, False)
    for k, pliegue in enumerate(pliegues):
        veta(
            pliegue,
            lambda t: 0.027 + 0.007 * sin(pi * t) - 0.007 * t,
            [0.012, 0.014, 0.010, 0.008, 0.01][k],
            2,
            0.65,
            d,
            14,
        )
    veta(
        [(433, 52), (553, 95), (645, 237), (657, 362), (665, 480), (602, 592), (523, 634)],
        lambda t: 0.029 + 0.006 * sin(t * 4.2),
        0.0068,
        3,
        0.77,
        oro,
        14,
    )
    nervio(
        [(365, 70), (379, 43), (425, 30), (466, 52)],
        [(373, 69), (409, 71), (421, 43), (466, 53)],
        0.021,
        0.013,
        2,
        0.61,
        n=8,
    )
    # Hocico con dos planos, ceja, órbita y mandíbula.
    nervio(
        [(93, 286), (57, 246), (102, 231), (98, 179), (108, 142), (165, 120), (209, 112)],
        [(98, 287), (116, 271), (156, 208), (183, 204), (196, 180), (207, 157), (223, 149)],
        lambda t: 0.014 + 0.006 * sin(pi * t),
        lambda t: 0.014 + 0.012 * sin(pi * t),
        2,
        0.71,
        n=12,
        pasos=8,
        sesgo=0.38,
    )
    nervio(
        [(97, 219), (80, 153), (141, 167), (178, 81)],
        [(105, 210), (131, 149), (155, 189), (215, 124)],
        lambda t: 0.028 - 0.009 * t,
        0.022,
        2,
        0.74,
        n=10,
        pasos=6,
    )
    nervio(
        [(108, 185), (76, 138), (137, 85), (171, 53)],
        [(111, 185), (124, 116), (122, 93), (174, 54)],
        0.023,
        lambda t: 0.018 * (1 - t),
        2,
        0.66,
        n=10,
    )
    nervio(
        [(114, 177), (126, 106), (183, 80), (193, 65)],
        [(134, 151), (158, 125), (185, 108), (193, 66)],
        0.027,
        lambda t: 0.018 * (1 - t),
        2,
        0.68,
        n=10,
    )
    nervio(
        [(147, 149), (180, 42), (246, 72), (263, 17)],
        [(164, 151), (201, 64), (262, 70), (264, 19)],
        0.022,
        lambda t: 0.015 * (1 - t),
        2,
        0.70,
        n=12,
    )
    nervio(
        [(173, 125), (200, 11), (342, 84), (361, 4)],
        [(189, 116), (226, 49), (354, 99), (363, 5)],
        0.022,
        lambda t: 0.021 * (1 - t),
        2,
        0.68,
        n=16,
        pasos=6,
    )
    veta(
        [(187, 113), (228, 36), (331, 101), (361, 6)],
        lambda t: 0.038 - 0.012 * t,
        0.010,
        3,
        0.84,
        oro,
        18,
    )
    veta([(100, 191), (115, 147), (155, 168), (181, 139)], 0.048, 0.008, 2, 0.81, d)
    nervio(
        [(112, 209), (120, 181), (142, 187), (151, 175)],
        [(112, 209), (133, 205), (148, 186), (151, 175)],
        0.042,
        0.003,
        4,
        0.27,
        n=8,
        pasos=3,
        pieza=muesca,
    )
    veta([(122, 200), (125, 192), (134, 193), (138, 188)], 0.046, 0.0039, 3, 0.9, oro)
    veta(
        [(95, 280), (100, 265), (124, 259), (125, 247), (136, 232), (147, 222), (173, 214)],
        lambda t: 0.027 + 0.011 * sin(t * pi),
        0.003,
        4,
        0.35,
        muesca,
    )
    veta([(93, 264), (91, 259), (97, 251), (99, 249)], 0.034, 0.005, 4, 0.31, muesca)
    return [d, oro, muesca]
