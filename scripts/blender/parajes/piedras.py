"""Caliza fosilífera, placas de esquisto, prismas y diaclasas de basalto."""

from math import cos, sin, tau, pi, exp
from oficio import polar, punto, V, Talla
from flora import helecho, penacho
from botania import hiedra, mata
from monte import ESQUINAS


def cristal(m, x, y, h, r, a, paso=0.0, hielo=False, base=-0.008, corto=False):
    """Prisma crecido sobre la roca. El hábito de cada cristal cambia con su veta."""
    eje = V((paso * cos(a), paso * sin(a), h)).normalized()
    u = V((-sin(a), cos(a), 0))
    v = eje.cross(u)
    pie = V((x, y, base))
    avance = V((paso * cos(a), paso * sin(a), h))
    fase = m.r.uniform(-0.6, 0.6)
    excentricidad = m.r.uniform(0.61, 0.91)
    n = 5 if hielo or r < 0.013 else 6
    lados = []
    radio_terminacion = m.r.uniform(0.08, 0.47) if not corto else m.r.uniform(0.53, 0.86)
    opaco = m.r.random() < 0.19
    raiz = 36 if hielo else (34 if opaco else 32)
    luz = 37 if hielo else 33
    hombro = m.r.uniform(0.53, 0.73) if not hielo else m.r.uniform(0.58, 0.8)
    sesgo = m.r.uniform(-0.16, 0.19)
    deriva = m.r.uniform(0.31, 0.75) * r
    for i in range(n):
        radian = tau * i / n + fase
        p = (u * cos(radian) + v * sin(radian) * excentricidad) * r * m.r.uniform(0.89, 1.083)
        f = 0.62 + 0.29 * cos(radian + 0.21) + m.r.uniform(-0.16, 0.11)
        lados.append((p, sesgo * cos(radian), m.r.uniform(0.018, 0.058) * (-1 if i % 2 else 1), f))
    secciones = [
        (0.0, 0.68, 0.14),
        (0.32, 1.0, 0.34),
        (hombro, 1.0, 0.52),
        (0.963, radio_terminacion + 0.085, 0.66),
        (1.0, radio_terminacion, 0.75),
    ]
    if corto:
        secciones.pop(3)
    ant = None
    for j, (k, s, luz_k) in enumerate(secciones):
        fila = []
        for i, (p, oblicuo, arista, f) in enumerate(lados):
            if j < 2:
                fraccion = k
            elif j == 2:
                fraccion = k + 0.48 * oblicuo + arista
            else:
                fraccion = k + oblicuo
            q = pie + avance * fraccion + p * s + (u * deriva * (1 - s) if j >= 3 else V((0, 0, 0)))
            fila.append(m.vert(q, luz_k + 0.33 * (f - 0.5)))
        if ant:
            for i, vert in enumerate(fila):
                mat = raiz
                if j >= 3 and (i + opaco) % 3 != 0 or j == 2 and i % 3 == 0 and not opaco:
                    mat = luz
                m.cara([ant[i - 1], ant[i], vert, fila[i - 1]], mat, False)
        else:
            m.cara(fila[::-1], raiz, False)
        ant = fila
    m.cara(fila, luz, False)
    # Escalones de crecimiento en las caras, quiebros por penetración mutua.
    if r > 0.037 and not corto:
        for i in [0, 2, 4]:
            p = lados[i][0]
            q = lados[(i + 1) % n][0]
            for t in (0.397, 0.452, 0.493) if i == 0 else (0.445,):
                t += m.r.uniform(-0.017, 0.018)
                p0 = pie + avance * t + p.lerp(q, 0.09) * 1.02
                p1 = pie + avance * (t + 0.016) + p.lerp(q, 0.94) * 1.02
                m.cara(
                    [
                        m.vert(p0, 0.46),
                        m.vert(p1, 0.56),
                        m.vert(p1 + avance * 0.014, 0.71),
                        m.vert(p0 + avance * 0.024, 0.7),
                    ],
                    luz,
                    False,
                )


def drusa(t):
    """Cristalización anular de calcedonia, con el centro hundido."""
    c = V((0.226, 0.267))
    n = 32
    u = polar(-0.67, 0.218)
    v = polar(0.90, 0.165)
    fac = [m * tau / n + t.r.uniform(-0.041, 0.041) for m in range(n)]
    base = [(u * cos(a) + v * sin(a)) * (1 + 0.09 * sin(3 * a) + 0.035 * cos(7 * a)) for a in fac]
    costra = [t.r.uniform(-0.009, 0.008) for _ in range(n)]
    seccion = [
        (1.0, 0.025, 14, 0.32),
        (0.965, 0.103, 14, 0.46),
        (0.903, 0.139, 14, 0.57),
        (0.84, 0.15, 34, 0.52),
        (0.807, 0.157, 13, 0.48),
        (0.768, 0.161, 32, 0.56),
        (0.751, 0.164, 33, 0.49),
        (0.713, 0.164, 32, 0.48),
        (0.684, 0.159, 33, 0.51),
        (0.61, 0.145, 32, 0.54),
        (0.534, 0.124, 34, 0.45),
        (0.32, 0.08, 34, 0.28),
    ]
    ant = None

    def techo(i):
        return 0.035 * cos(fac[i] + 1.92) + costra[i]

    for j, (r, h, mat, luz) in enumerate(seccion):
        fila = []
        for i, a in enumerate(fac):
            q = c + base[i] * (r + 0.015 * sin(j + i))
            z = h + techo(i) * (1 if j > 1 else 0.27)
            fila.append(t.vert(punto(q, z), luz + 0.075 * cos(3 * a)))
        if ant:
            t.anillos(ant, fila, mat, j >= 3)
        ant = fila
    t.cara(fila, 34, False)
    for i, a in enumerate(fac):
        p = c + base[i] * t.r.uniform(0.52, 0.65)
        r = t.r.uniform(0.012, 0.029)
        alto = t.r.uniform(0.042, 0.103) * (0.83 + 0.29 * sin(a + 1.4))
        cristal(t, *p, alto, r, a + 2.55, 0.019, base=0.1 + techo(i), corto=True)
        p = c + base[i] * 0.32
        cristal(
            t, *p, t.r.uniform(0.034, 0.079), 0.016, a, 0.026, base=0.066 + techo(i), corto=True
        )
    for i in range(7):
        a = 0.49 * i - 0.893
        p = c + polar(a, 0.057)
        cristal(t, *p, t.r.uniform(0.055, 0.078), 0.031, a, 0.047, base=0.05)
    for i, a in enumerate((-0.91, -0.22, 0.325, 1.025, 1.33)):
        p = c + polar(a, 0.178)
        cristal(t, *p, (0.08, 0.12, 0.19, 0.09, 0.067)[i], 0.033, a, 0.074, base=0.028)


def filon(t):
    """La placa superior se rompe y da paso a un abanico de puntas divergentes."""
    c = V((0.205, 0.213))
    for x, y, h, r, a, paso in (
        (0.21, 0.187, 0.369, 0.068, 1.31, 0.119),
        (0.225, 0.216, 0.345, 0.051, 0.365, 0.168),
        (0.217, 0.17, 0.205, 0.048, -0.57, 0.14),
        (0.149, 0.162, 0.249, 0.048, 2.127, 0.112),
        (0.245, 0.259, 0.196, 0.056, 1.024, 0.21),
        (0.13, 0.236, 0.267, 0.043, 1.66, 0.111),
        (0.254, 0.176, 0.143, 0.044, 0.036, 0.275),
        (0.232, 0.309, 0.159, 0.044, 1.30, 0.154),
        (0.181, 0.148, 0.234, 0.055, -1.23, 0.076),
    ):
        cristal(t, x, y, h, r, a, paso, base=0.04)
    for j in range(29):
        a = t.r.uniform(-0.6, 2.28)
        x, y = c + polar(a, t.r.uniform(0.13, 0.202))
        r = t.r.uniform(0.011, 0.033)
        cristal(
            t,
            x,
            y,
            r * t.r.uniform(2.5, 4.78),
            r,
            a,
            t.r.uniform(0.035, 0.087),
            base=0.032,
            corto=j % 4 == 0,
        )


def ganga(t, x, y, r, a, z):
    # La pirita forma cubos oblicuos entre las placas de esquisto.
    u = polar(a, r)
    v = polar(a + 1.57, 0.83 * r)
    p = V((x, y))
    t.bloque(
        [p - u - v, p + u - v, p + u + v, p - u + v],
        z + r * 1.41,
        35,
        0.18 * r,
        0.61,
        z - r * 0.68,
        0.74,
    )


def veta(m, a, b, apertura, mat=3, z=0.02, detalle=15, arrugas=0.034):
    """Una línea quebrada con un dorso triangular. Cada tramo es sólido."""
    u = V(b) - V(a)
    n = V((-u.y, u.x)).normalized()
    old = None
    for i in range(detalle + 1):
        t = i / detalle
        v = V(a).lerp(V(b), t) + n * m.r.uniform(-arrugas, arrugas) * sin(t * pi)
        s = apertura * (0.08 + sin(t * pi) ** 0.65) * m.r.uniform(0.7, 1.35)
        fila = [
            m.vert(punto(v + n * s, 0.001), 0.45),
            m.vert(punto(v, z * m.r.uniform(0.8, 1)), 0.86),
            m.vert(punto(v - n * s, 0.001), 0.43),
        ]
        if i:
            m.anillos(old, fila, mat, False, False, True)
        old = fila


def esquirlas(m, mat, cuantas=16, color=0.5):
    for i in range(cuantas):
        x = m.r.uniform(0.087, 0.92)
        y = m.r.uniform(0.061, 0.108) + 0.23 * (1 - x) * m.r.random()
        if i % 2:
            x, y = y, x
        r = min(m.r.uniform(0.031, 0.102), 0.74 * min(x, y))
        m.canto(x, y, r, 0.86 * r, 0.82 * r, mat, color + m.r.uniform(-0.13, 0.14), 6)


def estratos(m, xy, radio, pasos=3, mat=14, a=0.0):
    x, y = xy
    forma = [
        (-1, -0.28),
        (-0.58, -0.83),
        (0.25, -0.79),
        (0.95, -0.22),
        (0.9, 0.38),
        (-0.06, 0.76),
        (-0.73, 0.71),
    ]
    for j in range(pasos):
        giro = a + m.r.uniform(-0.17, 0.17)
        u = polar(giro, radio * (1 - j * 0.102))
        v = polar(giro + 1.57, radio * (0.76 - 0.052 * j))
        centro = V((x - j * 0.013, y + j * 0.006))
        pol = [centro + u * w + v * l for w, l in forma]
        tapa = m.bloque(
            pol,
            radio * (0.38 + 0.247 * j),
            mat,
            0.011,
            0.51 + m.r.random() * 0.22,
            base=max(-0.023, radio * (j * 0.244 - 0.061)),
            alabeo=0.051,
        )

        # Crecimiento laminar de la pizarra en aristas muy finas.
        if j == pasos - 1:
            eje = (V(m.xyz[tapa[2]]) + V(m.xyz[tapa[4]])) * 0.5
            v3 = V(m.xyz[tapa[0]])
            inicio = eje.lerp(v3, 0.19)
            fin = eje.lerp(v3, 0.83)
            n = V((-u.y, u.x, 0)).normalized()
            for l in range(3):
                op = m.r.uniform(-0.24, 0.24) * radio
                alto = V((0, 0, 0.0016))
                o = inicio + alto + n * op
                ant = o
                for i in range(1, 8):
                    p = (
                        inicio.lerp(fin, i / 7)
                        + n * (op + m.r.uniform(-0.042, 0.042) * radio)
                        + alto
                    )
                    q = n * 0.019 * radio * sin(i * pi / 7) + V((0, 0, 0.0001))
                    m.cara(
                        [
                            m.vert(ant - q, 0.47),
                            m.vert(p - q, 0.57),
                            m.vert(p + q, 0.73),
                            m.vert(ant + q, 0.59),
                        ],
                        13 if l == 1 else 1,
                        False,
                        True,
                    )
                    ant = p


def amonite():
    p = Talla("Ammonites • tabiques de calcita", 77)
    # La espira crece una fracción fija por vuelta. Cada cámara tiene su
    # propio labio y la cara que se pierde en la matriz de piedra.
    n = 55
    inicio = V((-0.137, 0.132))
    for k in range(n):
        anterior = None
        pies = {}
        grande = k > n * 0.60
        tono = p.r.uniform(0.43, 0.58)
        for j in range(6):
            row = []
            for l in range(10):
                v = l / 9
                g = sin(pi * v) ** 0.78
                t = (k + j / 5 * 0.974 + 0.33 * cos(v * pi) + 0.34 * sin(v * pi)) / n
                a = t * 3.07 * tau - 1.11
                r = 0.028 * exp(3.55 * t)
                radio = r * (0.328 + 0.672 * v)
                xy = inicio + polar(a, radio)
                alto = 0.043 * (0.34 + 0.66 * t) * (0.89 + 0.11 * sin(a * 2))
                recorte = (0.46 * sin(pi * j / 5) ** 0.59 + 0.54) * (1 - 0.18 * (l == 9))
                h = 0.001 + alto * (0.24 + 0.76 * g) * recorte
                row.append(p.vert(punto(xy, h), tono - 0.18 + 0.32 * g + 0.24 * (recorte - 0.75)))
            if anterior:
                p.anillos(anterior, row, 12, True, False, True)
            if j in (0, 5):
                pie = [p.vert((*p.xyz[v][:2], -0.012), 0.21) for v in row]
                p.anillos(pie, row, 12, False, False) if j == 0 else p.anillos(
                    row, pie, 12, False, False
                )
            for s in (0, -1):
                f = row[s]
                bajo = p.vert((*p.xyz[f][:2], -0.012), 0.18)
                if j:
                    pair = [anterior[s], pies[s], bajo, f]
                    p.cara(pair if s == 0 else pair[::-1], 12, True)
                pies[s] = bajo
            anterior = row
        if grande and k % 7 == 4:
            for i in range(3):
                x, y, z = p.xyz[row[5 + i]]
                p.canto(x, y, 0.014, 0.011, z + 0.002, 3, 0.54, 4, z - 0.013)
    # Las últimas costillas asoman por debajo de la roca fracturada.
    otro = Talla("Ammonites • esquirlas en la matriz", 52)
    for j in range(44):
        a = otro.r.uniform(-1.5, 2.4)
        radio = 0.87 - 0.087 * a + otro.r.uniform(-0.06, 0.16)
        p0 = inicio + polar(a, radio)
        if j % 5 == 1:
            otro.canto(*p0, 0.133, 0.071, 0.022, 14, 0.62, 8, angulo=a + 0.82)
        else:
            r = otro.r.uniform(0.012, 0.06)
            otro.canto(
                *p0, r, 0.63 * r, r * 0.37, otro.r.choice((0, 14, 14, 21)), 0.44, 6, angulo=a + 1.7
            )
    return [p, otro]


def esquisto(k):
    t = Talla("Esquisto • veta " + str(k + 1), 1431 + k)
    esquirlas(t, 14, 18)
    estratos(t, (0.208, 0.194), 0.174, 1 if k == 0 else 3, 14, -0.33 + 0.31 * k)
    estratos(t, (0.126, 0.40), 0.122, 2, 14, 1.85)
    estratos(t, (0.41, 0.108), 0.124, 2, 14, -0.1)
    for j in range(20):
        x, y = polar(t.r.uniform(0.2, 1.24), t.r.uniform(0.33, 0.51))
        if min(x, y) < 0.073:
            continue
        r = t.r.uniform(0.016, 0.043)
        t.canto(x, y, r, r * 0.75, r * 0.90, t.r.choice((3, 21, 0, 14)), 0.64, 5)
    if k == 0:
        drusa(t)
    elif k == 2:
        filon(t)
    else:
        helecho(t, 0.236, 0.195, 0.072, 0.78, 0.85, 7)
        helecho(t, 0.142, 0.372, 0.03, 1.175, 0.76, 8)
        penacho(t, 0.28, 0.138, 0.047, 0.79, 7)
        hiedra(
            t,
            [
                (0.092, 0.142, 0.082),
                (0.103, 0.061, 0.161),
                (0.207, 0.173, 0.179),
                (0.234, 0.292, 0.147),
                (0.262, 0.4, 0.066),
                (0.161, 0.417, 0.02),
                (0.162, 0.62, 0.015),
            ],
            0.037,
            8,
        )
        for i in range(7):
            x = 0.208 + 0.045 * i
            mata(t, x, 0.158, 0.138 - 0.016 * i, 0.062, i % 2)
        for i in range(13):
            a = 0.252 + i * 0.105
            q = V((0.207, 0.185)) + polar(a, 0.136)
            u = V((0.207, 0.185)) + polar(a, 0.194)
            cristal(
                t, *q, 0.122 + 0.042 * cos(i * 0.8), 0.025, a, 0.09, base=0.022, corto=i % 4 == 0
            )
            mata(t, *u, 0.006, 0.051)
    for i in range(7):
        a = 0.31 + i * 0.286
        q = V((0.18, 0.187)) + polar(a, 0.227)
        for j in range(3 + i % 2):
            c = q + polar(0.722 * j + t.r.random(), t.r.uniform(0.013, 0.072))
            r = t.r.uniform(0.008, 0.028)
            t.canto(
                *c,
                r,
                r * 0.75,
                r * 0.83,
                14,
                0.62,
                5,
                aleta=(13 if j == 2 else 32) if j % 3 != 0 else None,
            )
        if i % 2 == 0 and k % 2 == 1:
            mata(t, *q, 0.003, 0.053)
    apoyo = t.apoyo()
    # La pirita brota en grupos de la roca oscura. Parte de las escamas
    # de cuarzo queda prendida sobre el esquisto, el resto en el suelo.
    for i in range(41):
        x = t.r.uniform(0.235, 0.822)
        y = 0.083 + t.r.uniform(0.032, 0.158) + 0.197 * (1.0 - x) ** 2
        if i % 2:
            x, y = y, x
        z, mat = apoyo(x, y)
        if z > 0.124 or mat not in (14, 1, 0, 21, 22, None):
            continue
        r = t.r.uniform(0.011, 0.032)
        if i % 4 == 0 and z > 0.019:
            giro = t.r.random()
            ganga(t, x, y, r * 0.67, giro, z)
            for a in (giro + 0.08, giro - 1.42):
                q = V((x, y)) + polar(a, r * 0.91)
                h, _ = apoyo(*q)
                if abs(z - h) < r:
                    ganga(t, *q, r * t.r.uniform(0.30, 0.51), a + 0.48, h)
        elif i % 3 == 0:
            cristal(
                t, x, y, r * 1.71, r, t.r.uniform(0.12, 0.95), 0.029, base=z - r * 0.56, corto=True
            )
        else:
            t.canto(
                x,
                y,
                r,
                0.55 * r,
                z + 0.51 * r,
                14,
                0.62,
                5,
                base=z - r * 0.73,
                aleta=22 if i % 4 == 0 else None,
            )
    return t


def roca():
    yield (0, 0, 0), amonite()
    for k, pos in enumerate(ESQUINAS):
        yield pos, [esquisto(k)]
