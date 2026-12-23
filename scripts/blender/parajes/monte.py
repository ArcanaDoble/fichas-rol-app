"""Una calzada antigua. Las cuatro orillas encajan en una sola casilla."""

from math import sin, cos, pi, tau
from oficio import Talla, V, polar, punto
from dragon import escultura
from botania import hiedra, mata
from flora import sotobosque, raices, penacho, tocon, helecho, muguete, liquenes

ESQUINAS = [(-3, -2, 0), (3, -2, pi / 2), (3, 2, pi), (-3, 2, -pi / 2)]


def calzada():
    d = Talla("Dovelas de la calzada")
    # Un lecho radial quebrado. Las juntas de la mesa lo dividen de nuevo.
    for i in range(10):
        a, b = (i + 0.27) * tau / 10, (i + 1.27) * tau / 10
        contorno = [
            polar(a + 0.012, 0.43),
            polar(a + 0.009, d.r.uniform(0.78, 0.93)),
            polar(0.53 * a + 0.47 * b, d.r.uniform(0.92, 1.05)),
            polar(b - 0.009, 0.915),
            polar(b - 0.012, 0.43),
        ]
        d.bloque(contorno, 0.009, 1, 0.009, d.r.uniform(0.42, 0.60), alabeo=0.006)
    d.bloque([polar((j + 0.27) * tau / 10, 0.417) for j in range(10)], 0.009, 1, 0.008, 0.495)
    # Piezas de relleno, antaño parte de una calzada de sillares hoy semienterrada.
    for signo in (-1, 1):
        for i in range(3):
            for j in range(2):
                a = 0.76 + i * 0.34 + d.r.uniform(-0.043, 0.034)
                b = 0.015 + j * 0.37 - 0.32
                radio = d.r.uniform(0.18, 0.315)
                if i == 2 and j == (signo + 1) / 2:
                    continue
                x, y = polar(-0.285, signo * a) + polar(1.285, b)
                u, v = polar(-0.31, signo * radio), polar(1.27, 0.28)
                poligono = [
                    V((x, y)) + u * k + v * l
                    for k, l in [
                        (0.05, 0.13),
                        (0.36, 0),
                        (0.89, 0.056),
                        (1, 0.31),
                        (0.84, 0.94),
                        (0.31, 1),
                        (0.025, 0.75),
                    ]
                ]
                d.bloque(poligono, 0.007, 0, 0.009, d.r.uniform(0.32, 0.54), alabeo=0.038)
        for i in range(25):
            p = polar(d.r.uniform(-0.71, 0.053), signo * d.r.uniform(0.78, 1.65))
            rx = d.r.uniform(0.009, 0.051)
            d.canto(
                *p,
                rx,
                0.68 * rx,
                d.r.uniform(0.006, 0.019),
                d.r.choice((7, 0, 1, 5)),
                0.44,
                5,
                suave=True,
            )
    # Dos roturas con tierra y vegetación en las juntas de las dovelas.
    for a in (1.3, 1.63, 3.54, 4.92, 5.63):
        for i in range(10):
            x, y = polar(a + d.r.uniform(-0.255, 0.16), d.r.uniform(0.817, 1.04))
            t = d.r.uniform(0.025, 0.072)
            d.canto(
                x,
                y,
                t,
                0.62 * t,
                d.r.uniform(0.011, 0.026),
                d.r.choice([7, 5]),
                0.53,
                6,
                suave=True,
                angulo=a + 1.57,
            )
    return d


def columna(corta):
    m = Talla("Columna • grada y basa" if not corta else "Columna • basa rota", 66 + int(corta))
    cen = V((0.237, 0.236)) if not corta else V((0.218, 0.218))
    giro = 0.37 if corta else -0.078
    u, v = polar(giro, 1), polar(giro + pi / 2, 1)
    perimetro = [
        (-0.78, -1),
        (0.77, -1),
        (1, -0.77),
        (0.95, 0.83),
        (0.78, 1),
        (-0.78, 1),
        (-1, 0.78),
        (-0.96, -0.79),
    ]
    lado = 0.16 if corta else 0.191
    m.bloque([cen + u * k * lado + v * l * lado for k, l in perimetro], 0.059, 1, 0.017, 0.61)
    m.bloque(
        [cen + u * k * lado * 0.89 + v * l * lado * 0.89 for k, l in perimetro],
        0.088,
        0,
        0.01,
        0.58,
        0.047,
    )
    # Perfil de basa, filete de latón, fuste estriado y fractura oblicua.
    n = 48
    escala = 0.81 if corta else 1.0
    tramo = [
        (0.139, 0.086, 1),
        (0.149, 0.095, 0),
        (0.151, 0.107, 0),
        (0.14, 0.11, 3),
        (0.135, 0.117, 3),
        (0.126, 0.121, 1),
        (0.125, 0.136, 0),
        (0.139, 0.142, 0),
        (0.138, 0.151, 21),
        (0.129, 0.159, 0),
        (0.116, 0.16, 0),
        (0.11, 0.166, 1),
        (0.109, 0.192, 0),
        (0.106, 0.21, 2),
        (0.106, 0.224, 0),
        (0.106, 0.241, 0),
        (0.099, 0.25, 0),
        (0.062, 0.252, 0),
    ]
    fracturas = [m.r.uniform(-0.008, 0.009) for i in range(n)]
    old = None
    for j, (r, h, mat) in enumerate(tramo):
        row = []
        for i in range(n):
            a = tau * i / n
            radio = escala * r
            tono = 0.57
            if j >= 12 and j < 17:
                radio *= 1 - 0.09 * (i % 4 in (1, 2))
                tono -= 0.065 * (i % 4 in (1, 2))
            z = h
            if j >= 13:
                a1 = sin(a) * 0.075 + cos(3 * a) * 0.016 + fracturas[i] + 0.014 * sin(a * 7)
                alto = 0.025 - 0.17 * a1 if corta else 0.139 - a1 * 0.73
                z += (0.0 if corta else alto) * [0.0, 0.38, 1, 1, 1][j - 13]
                if corta:
                    z = z * 0.75 + 0.049 + (0.006 - a1 * 0.19) * [0, 0.21, 1, 1, 1][j - 13]
                if j == 17:
                    z -= 0.006 + 0.011 * cos(5 * a) + 0.006 * sin(3 * a)
                    tono -= 0.12
            row.append(m.vert(punto(cen + polar(a, radio), z), tono))
        if j:
            m.anillos(old, row, mat, j < 11)
        else:
            m.cara(row[::-1], 1, False)
        old = row
    # Fragmentos del núcleo con piedra de otro tono y vetas oscuras.
    # Un plano de fractura excéntrico en varias lascas, en vez de un cono.
    interior = []
    for i, indice in enumerate(row):
        a, b, z = m.xyz[indice]
        x = cen.x + 0.013 + 0.31 * (a - cen.x)
        y = cen.y - 0.004 + 0.31 * (b - cen.y)
        h = 0.231 if corta else 0.379
        interior.append(m.vert((x, y, 0.345 * z + 0.655 * h), m.r.uniform(0.42, 0.64)))
    m.anillos(row, interior, 0, False)
    row = interior
    centro = m.vert(punto(cen + V((0.009, -0.005)), 0.224 if corta else 0.391), 0.55)
    for i, vert in enumerate(row):
        m.cara([centro, row[i - 1], vert], 1 if i % 17 == 0 else 0, True, True)

    # Trenza de latón gastada y dos filos interrumpidos por el derrumbe.
    def vuelta(a, r, h):
        return V(punto(cen + polar(a, r * escala), h))

    for altura, radio in ((0.112, 0.141), (0.15, 0.1395)):
        for inicio, fin in ((0.05, 1.102), (1.19, 3.8), (3.93, 6.32)):
            hilo = [vuelta(inicio + (fin - inicio) * i / 16, radio, altura) for i in range(17)]
            m.cordon(hilo, 0.0038, 3, 5, 0.65)
    for i in range(20):
        if i % 7 == 2:
            continue
        a = i * tau / 20
        centro_o = m.vert(vuelta(a, 0.141, 0.129), 0.72)
        orla = [
            m.vert(vuelta(a + t, 0.132, h), valor)
            for t, h, valor in (
                (0, 0.115, 0.41),
                (0.148, 0.129, 0.45),
                (0, 0.145, 0.76),
                (-0.148, 0.129, 0.55),
            )
        ]
        for j, q in enumerate(orla):
            m.cara([centro_o, orla[j - 1], q], 22 if i % 4 == 0 else 3, False)

    # La hiedra se sujeta al labio. Dos direcciones de crecimiento distintas.
    if corta:
        hiedra(
            m,
            [
                (0.254, 0.266, 0.229),
                (0.318, 0.299, 0.246),
                (0.361, 0.217, 0.132),
                (0.343, 0.128, 0.088),
                (0.353, 0.092, 0.064),
                (0.406, 0.139, 0.029),
                (0.43, 0.11, 0.016),
            ],
            0.033,
            7,
        )
        hiedra(
            m,
            [
                (0.275, 0.194, 0.232),
                (0.219, 0.123, 0.285),
                (0.175, 0.157, 0.265),
                (0.125, 0.154, 0.204),
                (0.085, 0.14, 0.12),
                (0.111, 0.11, 0.057),
                (0.107, 0.048, 0.03),
            ],
            0.026,
            7,
        )
        for i in range(7):
            p = cen + polar(0.45 + i * 0.58, 0.078)
            mata(m, *p, 0.198, 0.029 if i % 2 else 0.044, i % 3 == 1)
        tambor(m)
    else:
        # Caída desde la cresta posterior, y arco en torno a la basa.
        hiedra(
            m,
            [
                (0.18, 0.15, 0.415),
                (0.1, 0.197, 0.38),
                (0.106, 0.297, 0.283),
                (0.159, 0.321, 0.23),
                (0.213, 0.405, 0.177),
                (0.296, 0.363, 0.149),
                (0.359, 0.338, 0.084),
            ],
            0.036,
            8,
        )
        hiedra(
            m,
            [
                (0.124, 0.222, 0.298),
                (0.114, 0.27, 0.189),
                (0.108, 0.32, 0.187),
                (0.124, 0.377, 0.108),
                (0.13, 0.435, 0.048),
                (0.06, 0.434, 0.084),
                (0.094, 0.547, 0.012),
            ],
            0.029,
            8,
        )
        hiedra(
            m,
            [
                (0.315, 0.264, 0.307),
                (0.393, 0.253, 0.251),
                (0.303, 0.379, 0.11),
                (0.388, 0.394, 0.071),
            ],
            0.025,
            8,
        )
        for i in range(12):
            a = 0.21 + i * 0.259
            p = cen + polar(a, m.r.uniform(0.085, 0.124))
            mata(m, *p, 0.14, m.r.uniform(0.014, 0.036), i % 4)
        for x, y, z in ((0.17, 0.179, 0.392), (0.181, 0.157, 0.403), (0.206, 0.148, 0.429)):
            mata(m, x, y, z, 0.026, True)
    # Cascotes desprendidos en la dirección del derrumbe, con esquinas astilladas.
    for i in range(12):
        a = 0.37 + i * 0.149 if not corta else -0.04 + i * 0.082
        r = m.r.uniform(0.235, 0.303) if not corta else m.r.uniform(0.29, 0.50)
        p = cen + polar(a, r)
        t = m.r.uniform(0.012, 0.036)
        m.canto(
            *p, t, t * 0.63, t * 0.94, 0 if i % 3 else 1, 0.61, 6, aleta=7 if i % 6 == 0 else None
        )
    return m


def tambor(m):
    """Fuste caído con la misma sección acanalada de la columna."""
    base = V((0.421, 0.115, 0.051))
    eje = V((0.94, 0.34, 0.026)).normalized()
    u = V((-eje.y, eje.x, 0)).normalized()
    v = eje.cross(u)
    n = 48
    anterior = None
    fractura = [0.018 * cos(i * tau * 4 / n) + m.r.uniform(-0.011, 0.023) for i in range(n)]
    for j, (avance, ancho, mat, tono) in enumerate(
        (
            (0.001, 0.069, 1, 0.41),
            (0.018, 0.087, 0, 0.57),
            (0.037, 0.093, 0, 0.68),
            (0.046, 0.093, 3, 0.54),
            (0.048, 0.082, 21, 0.58),
            (0.061, 0.083, 1, 0.38),
            (0.072, 0.089, 0, 0.68),
            (0.078, 0.088, 0, 0.57),
            (0.086, 0.08, 0, 0.46),
            (0.195, 0.08, 0, 0.68),
            (0.204, 0.071, 21, 0.54),
            (0.189, 0.036, 0, 0.46),
        )
    ):
        fila = []
        for i in range(n):
            a = tau * i / n + 0.16
            flauta = j > 7 and i % 4 in (1, 2)
            r = ancho * (0.838 if flauta else 1)
            p = (
                base
                + eje * (avance + (fractura[i] if j > 8 else 0))
                + r * (u * cos(a) + v * sin(a))
            )
            fila.append(m.vert(p, tono - 0.19 * flauta))
        if anterior:
            m.anillos(anterior, fila, mat, j < 7)
        else:
            m.cara(fila[::-1], 1, False)
        anterior = fila
    m.cara(fila, 1, False)
    hiedra(
        m,
        [
            (0.406, 0.174, 0.022),
            (0.422, 0.246, 0.076),
            (0.495, 0.256, 0.172),
            (0.53, 0.165, 0.14),
            (0.563, 0.08, 0.102),
            (0.601, 0.117, 0.037),
            (0.629, 0.062, 0.025),
        ],
        0.028,
        6,
    )
    for i in range(5):
        mata(m, 0.433 + i * 0.035, 0.234 + 0.03 * sin(i), 0.004, 0.035, i % 2)


def ruinas():
    yield (0, 0, 0), [calzada()] + escultura()
    for i, pos in enumerate(ESQUINAS):
        piezas = [sotobosque(i)]
        if i in (0, 2):
            piezas.append(columna(i == 2))
        yield pos, piezas
    yield (0, 3, 0), [paso()]
    for i in (0, 2):
        x, y, a = ESQUINAS[i]
        yield (x, y + 5, a), [arboleda(i)]


def arboleda(i):
    m = sotobosque(i)
    if i == 0:
        raices(m, 0.182, 0.234, [(0.387, 0.39), (0.19, 0.62), (0.66, 0.09)], 0.085, 0.152)
        tocon(m, 0.18, 0.194)
        helecho(m, 0.16, 0.283, 0.042, 0.85, 0.85)
    if i == 2:
        for x, y, z in ((0.156, 0.131, 0.17), (0.112, 0.263, 0.093), (0.31, 0.1, 0.11)):
            m.canto(x, y, z * 0.76, z * 0.65, z, 1, 0.6, 9, aleta=7)
        liquenes(m)
        muguete(m, V((0.495, 0.095, 0.024)), 0.17, 0.347)
        muguete(m, V((0.123, 0.396, 0.015)), 1.54, 0.256)
        helecho(m, 0.224, 0.128, 0.048, -0.107, 0.74)
        penacho(m, 0.145, 0.154, 0.038, 0.97, 8)
    return m


def paso():
    d = Talla("Los dos márgenes del sendero", 51)
    for signo in (-1, 1):
        for i in range(32):
            a = d.r.uniform(0.27, 1.56)
            q = polar(-0.28, signo * a) + polar(1.29, d.r.choice((-1, 1)) * d.r.uniform(0.42, 0.64))
            r = d.r.uniform(0.009, 0.062)
            d.canto(
                *q, r, 0.62 * r, r * 0.46, d.r.choice([0, 5, 7]), 0.48, 5, suave=True, angulo=-0.5
            )
            if i % 7 == 0:
                u = polar(d.r.random() * 5, 0.082)
                desde = V(punto(q, 0.008))
                hasta = desde + V(punto(u, 0.009))
                from flora import hoja

                hoja(d, desde, hasta, 0.026, 9, 0.62, 0.007, 0.004)
    return d
