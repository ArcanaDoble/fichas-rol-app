"""Superficies polares y volcánicas. Las líneas son labios de placas en relieve."""

from math import sin, cos, pi, tau, exp, sqrt
from oficio import Talla, V, punto, polar, curva
from monte import ESQUINAS
from piedras import cristal, veta


def repartir(semillas, fondo):
    """Recorta los polígonos de Voronoi al borde irregular de la formación."""
    for centro in semillas:
        borde = fondo[:]
        for otra in semillas:
            if not borde or centro is otra:
                continue
            normal = otra - centro
            mitad = (otra + centro) * 0.5
            lado = lambda p: (p - mitad).dot(normal)
            nuevo = []
            a = borde[-1]
            for b in borde:
                x, y = lado(a), lado(b)
                if (x > 0) != (y > 0):
                    nuevo.append(a.lerp(b, x / (x - y)))
                if y <= 0:
                    nuevo.append(b)
                a = b
            borde = nuevo
        limpio = [p for j, p in enumerate(borde) if (p - borde[j - 1]).length > 0.012]
        if len(limpio) >= 3:
            yield centro, limpio


def escamas(m, centro, radio, mat, cantidad=9):
    for j in range(cantidad):
        a = m.r.random() * tau
        paso = m.r.uniform(0.012, radio)
        w = m.r.uniform(0.006, 0.035)
        q = centro + polar(a, paso)
        m.canto(
            *q, w, 0.62 * w, m.r.uniform(0.008, 0.025), mat, m.r.uniform(0.39, 0.75), 5, angulo=a
        )


def brecha():
    """Una placa translúcida en el centro y una rotura en abanico hacia dos márgenes."""
    f = Talla("Lago • fractura y escarcha de presión", 111)
    centro = V((-0.21, 0.126))

    # Grieta principal con una cara azul a la sombra y un labio opuesto de hielo blanco.
    def abrir(m, camino, ancho, nieve=True, borde=0.0):
        old = None
        altura = 0.0095 + ancho * 0.23
        for i, p in enumerate(camino):
            u = i / (len(camino) - 1)
            eje = camino[min(i + 1, len(camino) - 1)] - camino[max(i - 1, 0)]
            n = V((-eje.y, eje.x)).normalized()
            a = (0.033 + sin(pi * u) ** 0.52) * ancho * m.r.uniform(0.61, 1.42)
            fila = []
            for dx, z, color in [
                (-1.48, -0.009, 0.12),
                (-0.98, 0.77, 0.40),
                (-0.71, 1.0, 0.52),
                (-0.50, 0.34, 0.31),
                (0.32, 0.39, 0.39),
                (0.55, 0.89, 0.79),
                (0.78, 0.94, 0.60),
                (1.60, -0.009, 0.45),
            ]:
                q = p + n * (dx * a)
                fila.append(m.vert(punto(q, borde + z * (altura if z > 0 else 1)), color))
            if old:
                for k, material in enumerate([17, 15, 17, 17, 15, 16 if nieve else 15, 15]):
                    m.cara([old[k], fila[k], fila[k + 1], old[k + 1]], material, False, True)
            old = fila

    puntos = [
        (-1.57, 0.48),
        (-1.36, 0.453),
        (-1.06, 0.512),
        (-0.90, 0.395),
        (-0.745, 0.401),
        (-0.67, 0.268),
        (-0.49, 0.304),
        (-0.393, 0.206),
        (-0.21, 0.126),
        (-0.071, -0.06),
        (0.182, -0.104),
        (0.215, -0.206),
        (0.433, -0.146),
        (0.572, -0.222),
        (0.745, -0.36),
        (1.02, -0.35),
        (1.29, -0.547),
        (1.52, -0.588),
    ]
    linea = [V(p) for p in puntos]
    abrir(f, linea, 0.059)
    # Las fisuras secundarias se bifurcan y desaparecen en el material.
    for i, angle, d in [
        (2, -0.74, 0.35),
        (4, 1.01, 0.428),
        (6, -1.69, 0.55),
        (7, 1.77, 0.44),
        (9, -2.36, 0.573),
        (10, 0.92, 0.794),
        (11, -1.18, 0.41),
        (13, 1.08, 0.56),
        (14, -2.0, 0.40),
        (15, 0.46, 0.32),
    ]:
        rama = [linea[i]]
        for k in range(5):
            rama.append(rama[-1] + polar(angle + f.r.uniform(-0.63, 0.69), d / 5))
        abrir(f, rama, 0.024 * f.r.uniform(0.63, 1.17), True, -0.001)
        for k in range(2, 5, 2):
            end = rama[k] + polar(angle + (-0.85 if k == 4 else 0.63), d * 0.30)
            veta(f, rama[k], end, 0.006, 16, 0.008, 4, 0.015)
    # Lente antigua. Interior más oscuro y planos de distinta altura.
    v = Talla("Lago • placas que emergen", 16)
    o = V((-0.164, 0.127))
    u = polar(-0.31, 1.15)
    p = polar(pi / 2 - 0.31, 0.58)
    bordes = [o + u * cos(tau * i / 12) + p * sin(tau * i / 12) for i in range(12)]
    cristales = [
        o + u * (cos(i * 2.39) * sqrt(i / 27)) + p * (sin(i * 2.39) * sqrt(i / 27))
        for i in range(27)
    ]
    for i, (q, pol) in enumerate(repartir(cristales, bordes)):
        if i not in (2, 4, 8, 11, 13, 16, 19, 21, 23, 26):
            continue
        parte = [q.lerp(y, v.r.uniform(0.61, 0.93)) for y in pol]
        v.bloque(
            parte,
            v.r.uniform(0.003, 0.011),
            15,
            0.0044,
            v.r.uniform(0.15, 0.38),
            -0.024,
            alabeo=0.037,
            lado=17,
        )
    for i in (3, 6, 8, 9, 10, 12, 14, 15):
        centro = linea[i]
        lado = v.r.choice([1, -1])
        for j in range(v.r.randrange(5, 12)):
            radio = v.r.uniform(0.014, 0.059)
            q = centro + V((v.r.uniform(-0.115, 0.115), lado * v.r.uniform(0.034, 0.12)))
            h = radio * v.r.uniform(0.2, 0.82)
            v.canto(
                *q,
                radio,
                radio * 0.61,
                h,
                v.r.choice((15, 15, 16)),
                v.r.uniform(0.45, 0.62),
                5,
                angulo=-0.39,
                aleta=16,
            )
    return [v, f]


def ventisquero(m, x, y, h, rx, ry, z=0.0, a=0.0, n=14):
    """Cojín de nieve. La cornisa cae de modo irregular y sobresale de la roca."""
    u, v = polar(a, rx), polar(a + pi * 0.5, ry)
    centro = V((x, y))
    fase = m.r.random() * 5
    solape = []
    for i in range(n):
        t = tau * i / n
        perfil = (
            1 + 0.088 * sin(3 * t + fase) + 0.078 * cos(5 * t - 0.7) + m.r.uniform(-0.041, 0.038)
        )
        solape.append((u * cos(t) + v * sin(t)) * perfil)
    ant = None
    for j, (k, r, luz) in enumerate(
        (
            (0.04, 0.78, 0.31),
            (0.23, 0.963, 0.408),
            (0.54, 1.0, 0.48),
            (0.83, 0.786, 0.563),
            (0.971, 0.48, 0.56),
            (1.0, 0.206, 0.57),
        )
    ):
        fila = []
        for i, p in enumerate(solape):
            t = tau * i / n
            viento = (0.145 * cos(t + 0.43) + 0.041 * sin(3 * t + fase) + 0.12 * sin(2 * t)) * r
            labio = (
                0.168 + 0.071 * cos(4 * t + fase) + 0.12 * sin(2 * t + 1.0) + 0.052 * sin(7 * t)
            ) * (1 - k) ** 1.85
            l = centro + p * r + v * (0.138 * (1 - k)) - u * 0.15 * k
            fila.append(
                m.vert(punto(l, z + (k * (1 + viento) - labio) * h), luz + 0.042 * sin(t * 4) * r)
            )
        if ant:
            m.anillos(ant, fila, 38, True)
        else:
            m.cara(fila[::-1], 38)
        ant = fila
    m.cara(fila, 38)


def carambano(m, p, radio, h):
    """Gota congelada estirada hacia la base. El filo claro se forma por refracción."""
    antiguo = None
    sede = V(p)
    for j, (k, r, t) in enumerate(
        ((0.0, 0.078, 0.65), (0.33, 0.36, 0.8), (0.78, 0.76, 0.64), (1, 1.08, 0.61))
    ):
        fila = []
        for i in range(6):
            a = i * tau / 6
            q = sede + V(punto(polar(a, radio * r * (1.0 + 0.21 * sin(i * 3))), (k - 1) * h))
            fila.append(m.vert(q, t + 0.17 * cos(a + 0.78)))
        if antiguo:
            m.anillos(antiguo, fila, 37, False)
        antiguo = fila
    m.cara(fila, 37)


def acebo(m, centro, semilla):
    """Frutos de invierno, pedúnculos y sépalos oscuros."""
    p = V(centro)
    z = V((0, 0, 1))
    for j in range(6):
        a = j * 2.39996 + semilla
        r = m.r.uniform(0.014, 0.023)
        q = p + V(punto(polar(a, 0.036 + 0.014 * (j % 3)), 0.046 + 0.036 * sin(a * 1.6)))
        m.cordon([p - z * 0.012, q], 0.0032, 6, 5, 0.37)
        m.canto(q.x, q.y, r, r, q.z + r, 40, 0.62, 11, q.z - r, True, 0.042, angulo=a)
        q += z * 0.89 * r
        for i in range(5):
            p1 = q + V(punto(polar(a + tau * i / 5, r * 0.31), 0.033 * r))
            n = V(punto(polar(a + tau * i / 5 + 1.57, 0.14 * r), 0.045 * r))
            m.cara([m.vert(q + n, 0.51), m.vert(q - n, 0.52), m.vert(p1, 0.52)], 4, True, True)
        if j == 2:
            ventisquero(m, q.x - 0.012, q.y, 0.008, 0.015, 0.013, q.z - 0.007, n=8)


def abeto(m, start, end, semilla):
    """La nervadura se curva sobre la piedra. Detrás quedan las acículas en sombra."""
    a, b = V(start), V(end)
    d = b - a
    u = d.normalized()
    normal = V((-u.y, u.x, 0)).normalized()
    arriba = V((0.0, 0.0, 1.0))
    tallo = [
        a
        + d * i / 8
        + normal * (0.017 * sin(i * 0.88 + semilla))
        + arriba * (0.056 * sin(i * pi / 8))
        for i in range(9)
    ]
    m.cordon(tallo, lambda f: 0.014 - 0.011 * f, 6, n=6, tono=0.47)
    for j in range(1, 9):
        for lado in (-1, 1):
            t = m.r.uniform(0.16, 0.76)
            base = tallo[j - 1].lerp(tallo[j], t)
            sesgo = normal * (0.129 - 0.011 * j) * lado
            v = base + u * 0.098 + sesgo + arriba * m.r.uniform(0.015, 0.046)
            m.cordon([base, v], 0.0042, 39, 4, 0.34)
            rumbo = (v - base).normalized()
            transversal = arriba.cross(rumbo).normalized()
            for i in range(13):
                k = i / 13
                p = base.lerp(v, k * 0.91)
                tam = (0.076 - 0.032 * k) * m.r.uniform(0.84, 1.28)
                giro = (-0.84 if i % 2 else 0.86) * m.r.uniform(0.75, 1.18)
                q = p + (rumbo + transversal * giro + arriba * m.r.uniform(0.11, 0.62)) * tam
                n = arriba.cross(q - p).normalized()
                raiz = m.vert(p, 0.16)
                punta = m.vert(q, 0.71)
                pie = p.lerp(q, 0.35)
                r = 0.0092 * (1.17 - 0.33 * k)
                l = m.vert(pie + n * r, 0.37)
                dcha = m.vert(pie - n * r, 0.51)
                nervio = m.vert(pie + arriba * 0.011, 0.56)
                mat = 39 if i % 5 != 1 else 22
                m.cara([raiz, nervio, punta, l], mat, False, True)
                m.cara([raiz, dcha, punta, nervio], mat, False, True)
            if (j * 5 + lado + semilla) % 7 in (2, 4, 6):
                q = base.lerp(v, 0.74)
                ventisquero(
                    m,
                    q.x,
                    q.y,
                    0.020,
                    0.043,
                    0.027,
                    q.z + 0.016,
                    1.19 * lado + 0.61 * semilla,
                    n=11,
                )
    acebo(m, tallo[3] + arriba * 0.031, semilla)


def frio(m, k):
    """Dos crestas distintas, una rota hacia el lago y una cornisa con témpanos."""
    c = V((0.237, 0.226)) if k == 0 else V((0.239, 0.256))
    if k == 0:
        for i, (x, y, ancho, alto, paso, a) in enumerate(
            (
                (0.078, 0.018, 0.073, 0.286, 0.203, 0.166),
                (0.00, 0.072, 0.077, 0.361, 0.129, 1.06),
                (0.071, 0.134, 0.059, 0.203, 0.198, 0.96),
                (-0.052, 0.096, 0.053, 0.213, 0.194, 1.48),
                (0.017, -0.011, 0.052, 0.252, 0.161, -0.54),
                (-0.06, 0.033, 0.062, 0.197, 0.082, 2.29),
                (0.163, 0.067, 0.041, 0.164, 0.186, 0.52),
            )
        ):
            cristal(m, c.x + x, c.y + y, alto, ancho, a, paso, True, 0.027, corto=i == 4)
        ventisquero(m, 0.153, 0.173, 0.082, 0.135, 0.105, 0.127, -0.87)
        ventisquero(m, 0.158, 0.246, 0.05, 0.077, 0.067, 0.175, 0.48)
    else:
        u, v = polar(-0.42, 0.235), polar(1.15, 0.161)
        forma = [
            (-0.85, -0.46),
            (-0.33, -0.74),
            (0.22, -0.92),
            (0.96, -0.3),
            (0.89, 0.43),
            (0.35, 0.76),
            (-0.23, 0.86),
            (-0.82, 0.54),
        ]
        m.bloque(
            [c + u * x + v * y for x, y in forma], 0.208, 36, 0.024, 0.52, alabeo=0.134, lado=17
        )
        m.bloque(
            [c + u * x * 1.03 + v * y * 1.22 for x, y in forma],
            0.23,
            37,
            0.018,
            0.56,
            base=0.166,
            alabeo=0.067,
            lado=36,
        )
        # El borde exterior mira a cámara tras el medio giro de esta esquina.
        for lado in range(3):
            a, b = forma[lado : lado + 2]
            for i in range(6):
                t = (i + m.r.uniform(0.07, 0.96)) / 6
                x, y = V(a).lerp(V(b), t)
                q = c + u * (1.061 * x) + v * (1.247 * y)
                carambano(m, punto(q, 0.207), m.r.uniform(0.009, 0.021), m.r.uniform(0.096, 0.183))
        for i in range(4):
            q = c + polar(-1.91 + 0.43 * i, 0.123)
            ventisquero(m, *q, 0.051, 0.07, 0.07, 0.192, -0.69)
        ventisquero(m, *c, 0.117, 0.235, 0.161, 0.188, -0.56)
        for x, y, alto in ((0.162, 0.181, 0.14), (0.23, 0.198, 0.124), (0.141, 0.206, 0.105)):
            ventisquero(m, x, y, alto, 0.114, 0.087, 0.201, -0.81)
        for i in range(6):
            p = c + polar(-0.38 + i * 0.12, 0.177)
            cristal(m, *p, 0.168 + 0.018 * i, 0.037, 0.27 * i, 0.136, True, corto=i % 4 == 0)
        abeto(m, (0.114, 0.295, 0.176), (0.13, 0.617, 0.085), 10)
    for i in range(22 if k == 0 else 10):
        a = m.r.uniform(-0.17, 1.94)
        p = c + polar(a, m.r.uniform(0.15, 0.256))
        r = m.r.uniform(0.012, 0.039)
        cristal(m, *p, r * m.r.uniform(2.4, 4.0), r, a, 0.103, True, 0.008, corto=i % 3 == 0)
    escamas(m, V((0.35, 0.35)), 0.15, 37, 8)


def morrena(k):
    m = Talla("Morrena • roca, nieve y hielo vivo " + str(k + 1), 47 + k * 332)
    for j in range(14):
        s = 0.126 + 0.696 * j / 14
        x = m.r.uniform(0.115, 0.227) - 0.071 * s
        y = s
        if j % 2:
            x, y = y, x
        r = min(0.95 * min(x, y), m.r.uniform(0.083, 0.138) * (1.27 - 0.62 * s))
        if k == 2 and x < 0.525 and y < 0.22:
            continue
        h = r * m.r.uniform(0.53, 1.33)
        m.canto(x, y, r, r * 0.75, h, 14, 0.49, 9, aleta=36)
        if j % 5 != 4:
            ventisquero(m, x, y, 0.54 * r, r * 1.065, r * 0.74, h * 0.735, a=j * 0.43)
    if k in (0, 2):
        frio(m, k)
    else:
        m.canto(0.224, 0.21, 0.169, 0.154, 0.181, 14, 0.56, 10, aleta=36)
        ventisquero(m, 0.196, 0.183, 0.105, 0.186, 0.157, 0.127, a=-0.31)
        abeto(m, (0.132, 0.128, 0.223), (0.589, 0.156, 0.082), 5 + k)
        abeto(m, (0.246, 0.224, 0.198), (0.173, 0.633, 0.08), k)
        if k == 3:
            abeto(m, (0.115, 0.107, 0.177), (0.372, 0.317, 0.082), 12)
        for j in range(4):
            q = V((0.198 + 0.058 * j, 0.205 + 0.025 * j))
            cristal(m, *q, m.r.uniform(0.084, 0.145), 0.032, 0.46, 0.113, True, 0.04)
        ventisquero(m, 0.133, 0.16, 0.09, 0.133, 0.084, 0.162, 0.76)
    # El viento separa la grava de la pared. Las esquirlas pequeñas se
    # rompen a los pies de la cornisa en vez de quedar dentro del macizo.
    base = m.apoyo()
    for lado in range(2):
        for i in range(5):
            largo = 0.23 + i * 0.144
            corto = 0.16 + 0.276 * (1.0 - largo) ** 2 + m.r.uniform(-0.027, 0.026)
            x, y = (largo, corto) if lado else (corto, largo)
            for j in range(4):
                q = V((x, y)) + polar(m.r.uniform(0, tau), m.r.uniform(0.018, 0.117))
                if min(q) < 0.046 or max(q) > 0.885:
                    continue
                z, mat = base(*q)
                if z > 0.109 or mat in (39, 40):
                    continue
                r = m.r.uniform(0.024, 0.051) * (1.0 - 0.191 * j)
                if z > 0.016 or (i + j + lado) % 4 == 2:
                    # Nieve granulada acumulada en los resquicios.
                    m.canto(
                        *q,
                        1.3 * r,
                        r * 0.9,
                        z + 0.65 * r,
                        38,
                        0.59,
                        6,
                        max(-0.012, z - 0.73 * r),
                        suave=True,
                        angulo=lado + i,
                    )
                else:
                    # Placas translúcidas con un borde fino y luminoso.
                    m.canto(
                        *q,
                        r,
                        0.48 * r,
                        r * m.r.uniform(0.68, 1.27),
                        36,
                        0.64,
                        5,
                        aleta=37,
                        angulo=0.41 + i * 0.6,
                    )
    return m


def hielo():
    yield (0, 0, 0), brecha()
    for i, pos in enumerate(ESQUINAS):
        yield pos, [morrena(i)]


def resquebrar(m, centro, corona, indice, r, rescoldo):
    """Abrir una junta irregular en V en la tapa del prisma hasta el desconchón lateral."""
    medio = V(m.xyz[centro])
    borde = V(m.xyz[corona[indice]])
    izq = V(m.xyz[corona[indice - 1]])
    der = V(m.xyz[corona[indice + 1]])
    eje = (der - izq).normalized()
    arriba = V((0, 0, r))
    anterior = None
    for t, giro, abertura in (
        (0.16, 0, 0.008),
        (0.37, -0.047, 0.029),
        (0.49, 0.06, 0.041),
        (0.65, -0.025, 0.047),
        (0.78, 0.093, 0.053),
    ):
        p = medio.lerp(borde, t) + eje * r * giro
        fila = [
            m.vert(medio.lerp(izq, t), 0.55),
            m.vert(p - eje * (r * abertura * 1.6) + arriba * abertura * 0.56, 0.74),
            m.vert(p - eje * (r * abertura * 0.67) - arriba * abertura * 0.395, 0.28),
            m.vert(p + eje * (r * abertura * 0.66) - arriba * abertura * 0.395, 0.26),
            m.vert(p + eje * (r * abertura * 1.6) + arriba * abertura * 0.27, 0.65),
            m.vert(medio.lerp(der, t), 0.56),
        ]
        if anterior:
            for j, mat in enumerate((42, 41, 43 if rescoldo and t > 0.4 else 4, 41, 42)):
                m.cara([anterior[j], anterior[j + 1], fila[j + 1], fila[j]], mat, False, True)
        else:
            for j in range(len(fila) - 1):
                m.cara([centro, fila[j], fila[j + 1]], 42, True, True)
        anterior = fila
    # El vértice de cierre también pertenece a la pared lateral.
    punta = corona[indice]
    m.cara([fila[0], fila[1], punta, corona[indice - 1]], 42, False, True)
    m.cara([fila[4], fila[5], corona[indice + 1], punta], 42, False, True)
    for j in (1, 2, 3):
        m.cara([fila[j], fila[j + 1], punta], 41, False, True)


def piton(m, x, y, h, r, a, desplome, carbon=False):
    """Prisma basáltico resquebrajado. La fractura penetra por una única cara."""
    n = m.r.choice([5, 6, 6, 7])
    c = V((x, y))
    fase = m.r.uniform(0.15, 1.39)
    flexion = polar(a, desplome)
    fisura = m.r.randrange(0, n)
    forma = []
    for i in range(n):
        radian = tau * (i + m.r.uniform(-0.135, 0.121)) / n + fase
        p = polar(radian, r * m.r.uniform(0.81, 1.108))
        corte = 0.139 * sin(radian - fase) + m.r.uniform(-0.084, 0.11)
        forma.append((p, corte))
    # Cada lado tiene su propio bisel, con pequeños saltos por meteorización.
    cantos = []
    for i, (p, corte) in enumerate(forma):
        anterior = forma[i - 1][0]
        siguiente = forma[(i + 1) % n][0]
        cantos.append((p.lerp(anterior, 0.105), corte, 0.015))
        if i == fisura:
            cantos.append((p * 0.76, corte - 0.12, -0.16))
        cantos.append((p.lerp(siguiente, 0.077), corte, 0.025))
    ant = None
    fila_alta = None
    for j, (k, ancho, luz) in enumerate(
        (
            (0.0, 1.02, 0.16),
            (0.217, 1.04, 0.345),
            (0.503, 0.92, 0.35),
            (0.668, 0.977, 0.52),
            (0.862, 0.922, 0.53),
            (0.968, 0.862, 0.647),
            (1.0, 0.685, 0.567),
        )
    ):
        fila = []
        for i, (p, corte, tono) in enumerate(cantos):
            q = (
                c
                + flexion * k**1.36
                + p * (ancho + 0.045 * sin(i * 0.88 + j) + m.r.uniform(-0.032, 0.045))
            )
            altura = h * k - 0.014 * (1 - k) + r * corte * k + 0.034 * r * cos(2 * i + 1.6 * j) * k
            fila.append(m.vert(punto(q, altura), luz + tono + 0.12 * sin(2 * i + j)))
        if ant:
            for i, vert in enumerate(fila):
                fondo = 41 if j < 3 else 42
                if j == 6:
                    fondo = 44 if carbon else 18
                if (i - 1) // 2 == fisura and j <= 3 and not carbon:
                    fondo = 41
                m.cara([ant[i - 1], ant[i], vert, fila[i - 1]], fondo, False)
        else:
            m.cara(fila[::-1], 42, False)
        if j == 1:
            fila_alta = fila
        ant = fila
    p = c + flexion + polar(1.34, 0.09 * r)
    centro = m.vert(punto(p, h - 0.031 * r), 0.47)
    rotura = 2 * fisura + 1
    for i, vert in enumerate(fila):
        if r > 0.065 and i in (rotura, rotura + 1):
            continue
        m.cara([centro, fila[i - 1], vert], 44 if i % 7 == 0 else 42, True, True)
    if r > 0.065:
        resquebrar(m, centro, fila, rotura, r, not carbon)
    if r > 0.055:
        for i in range(2):
            q = p + polar(i * 2.4, r * m.r.uniform(0.21, 0.60))
            f = r * m.r.uniform(0.045, 0.126)
            m.canto(
                *q,
                f,
                0.72 * f,
                h + m.r.uniform(0.031, 0.134) * r,
                44 if i % 2 else 42,
                0.59,
                6,
                h - 0.14 * r,
            )
        # Esquirla de vidrio sobre la junta de la cara rota.
        if not carbon:
            q = V(m.xyz[fila_alta[2 * fisura]])
            v = V(m.xyz[fila_alta[2 * fisura + 1]])
            t = q.lerp(v, 0.51) + V(punto(flexion * 0.19, h * 0.326))
            m.cara([m.vert(q, 0.43), m.vert(v, 0.21), m.vert(t, 0.15)], 43, False, True)


def desague(m, puntos, ancho):
    """Costra en cordones con brillo por debajo. El cauce se estrecha al enfriarse."""
    linea = curva(puntos, 22)
    ant = None
    for i, p in enumerate(linea):
        rumbo = (linea[min(i + 1, len(linea) - 1)] - linea[max(i - 1, 0)]).normalized()
        n = V((-rumbo.y, rumbo.x, 0)).normalized()
        t = i / (len(linea) - 1)
        r = ancho * (1 - 0.91 * t**1.45) * (0.98 + 0.13 * sin(i * 0.63) + 0.064 * cos(i + 0.37))
        centro = p + n * 0.115 * r * sin(i * 0.83)
        fila = []
        for j, (lado, z, luz) in enumerate(
            (
                (-1.28, -0.35, 0.17),
                (-1, 0.11, 0.41),
                (-0.87, 0.09, 0.38),
                (-0.55, 0.18, 0.51),
                (-0.14, 0.28, 0.84),
                (0.5, 0.183, 0.64),
                (0.84, 0.079, 0.35),
                (0.99, 0.06, 0.33),
                (1.2, -0.33, 0.16),
            )
        ):
            q = centro + n * r * (lado + 0.047 * sin(i * 1.7 + j * 0.39))
            q.z += r * (z + 0.079 * sin(i * 1.66 + j * 0.56))
            fila.append(m.vert(q, luz - 0.216 * t + 0.13 * cos(0.62 * i + 0.724 * j)))
        if ant:
            for j in range(len(fila) - 1):
                mat = 41 if j in (0, 7) else 43
                m.cara([ant[j], ant[j + 1], fila[j + 1], fila[j]], mat, True, True)
        ant = fila
        if 1 < i < len(linea) - 1 and m.r.random() < 0.43:
            patron = m.r.choice([-1, 1])
            a = m.r.uniform(0.19, 0.872)
            opuesto = m.r.uniform(-0.78, 0.09)
            labio = []
            for j in range(9):
                s = opuesto + (a - opuesto) * j / 8
                q = centro + n * (s * r * patron) + rumbo * (r * (0.314 - 0.328 * s * s))
                q.z += r * (0.292 - 0.218 * s * s)
                labio.append(q)
            m.cordon(
                labio,
                lambda f: r * (0.037 + 0.136 * sin(pi * f)),
                41 if i % 3 else 42,
                n=4,
                tono=0.45,
                h=0.77,
            )

        # La colada se solidifica desde el borde. Las placas conservan
        # un núcleo al rojo vivo y dejan canales desiguales entre ellas.
        if i % 2 == 1 or i > len(linea) - 7:
            lado = m.r.choice([-0.97, -0.72, 0.88, 0.57]) if t < 0.69 else m.r.uniform(-0.64, 0.75)
            q = centro + n * r * lado
            q.z += r * (0.28 - 0.196 * abs(lado))
            radio = r * (0.53 if t < 0.73 else 0.861)
            m.canto(
                q.x,
                q.y,
                radio,
                radio * 0.72,
                q.z + 0.024 * r,
                41,
                0.30,
                6,
                q.z - 0.32 * r,
                aleta=42,
            )
            if t > 0.5:
                r2 = m.r.uniform(0.007, 0.019)
                u = centro - n * r * lado
                m.canto(u.x, u.y, r2, 0.84 * r2, q.z + 0.006, 41, 0.38, 6, q.z - 0.02, aleta=44)


def respiradero(m, x, y, r, altura, abertura):
    """Una boca quebrada, con dos niveles de enfriamiento y el labio abierto."""
    c = V((x, y))
    n = 36
    fase = m.r.uniform(0.32, 0.68)
    perimetro = []
    for i in range(n):
        a = tau * i / n
        q = polar(
            a,
            r * (1.0 + 0.118 * sin(3 * a + fase) + 0.054 * cos(7 * a) + m.r.uniform(-0.047, 0.048)),
        )
        h = altura * (
            0.91
            - 0.58 * max(0.0, cos(a - abertura)) ** 14
            + 0.113 * sin(4 * a + fase)
            + m.r.uniform(-0.142, 0.11)
        )
        perimetro.append((q, h))
    ant = None
    for j, (k, s, luz, mat) in enumerate(
        (
            (0.0, 1.32, 0.19, 42),
            (0.47, 1.11, 0.41, 42),
            (0.8, 0.924, 0.52, 42),
            (0.947, 0.84, 0.59, 44),
            (1.0, 0.73, 0.65, 42),
            (0.873, 0.653, 0.41, 41),
            (0.45, 0.55, 0.44, 41),
            (0.20, 0.47, 0.68, 43),
        )
    ):
        fila = []
        for i, (q, h) in enumerate(perimetro):
            p = c + q * (s + 0.058 * sin((i + j) * 1.71))
            fila.append(m.vert(punto(p, h * k - 0.012 * (1 - k)), luz + 0.14 * cos(i * 0.571 + j)))
        if ant:
            m.anillos(ant, fila, mat, j == 7)
        else:
            m.cara(fila[::-1], 42, False)
        ant = fila
    cen = m.vert(punto(c, altura * 0.448), 0.862)
    for i, q in enumerate(fila):
        m.cara([cen, fila[i - 1], q], 43, True, True)
    for i in range(14):
        d = m.r.uniform(0.008, 0.027)
        p = c + polar(i * 2.399, r * m.r.uniform(0.04, 0.44))
        m.canto(
            *p,
            d,
            0.84 * d,
            altura * 0.418 + m.r.uniform(-0.008, 0.011),
            42 if i % 3 else 43,
            0.44,
            6,
            0.006,
            True,
        )
    for j in range(18):
        p, h = perimetro[2 * j]
        q = c + p * 0.838
        if h < 0.69 * altura:
            continue
        d = m.r.uniform(0.094, 0.241) * r
        m.canto(*q, d, d * 0.61, h + m.r.uniform(-0.01, 0.021), 42, 0.52, 7, h * 0.52)


def chimenea(k):
    m = Talla("Calzada de basalto • chimenea " + str(k + 1), 82 + k * 425)
    # La corriente atraviesa una fisura distinta en cada esquina.
    if k == 0:
        respiradero(m, 0.226, 0.237, 0.157, 0.169, 0.92)
        desague(
            m,
            [
                (0.226, 0.246, 0.05),
                (0.39, 0.437, 0.066),
                (0.163, 0.528, 0.014),
                (0.304, 0.715, 0.004),
            ],
            0.061,
        )
        posiciones = [
            (0.115, 0.165, 0.208, 0.057, 1.48, 0.078),
            (0.126, 0.378, 0.262, 0.064, 1.88, 0.046),
            (0.401, 0.16, 0.139, 0.132, -0.13, 0.027),
            (0.481, 0.123, 0.22, 0.076, 0.57, 0.093),
            (0.164, 0.532, 0.109, 0.066, 0.84, 0.037),
        ]
    elif k == 1:
        desague(
            m,
            [
                (0.102, 0.154, 0.052),
                (0.41, 0.058, 0.068),
                (0.362, 0.228, 0.029),
                (0.651, 0.185, 0.002),
            ],
            0.068,
        )
        desague(
            m,
            [
                (0.282, 0.124, 0.047),
                (0.148, 0.338, 0.036),
                (0.282, 0.43, 0.042),
                (0.077, 0.668, 0.004),
            ],
            0.054,
        )
        posiciones = [
            (0.126, 0.131, 0.157, 0.108, 0.83, 0.016),
            (0.132, 0.323, 0.278, 0.093, 1.97, 0.047),
            (0.106, 0.484, 0.194, 0.054, 1.38, 0.054),
            (0.337, 0.305, 0.237, 0.093, 0.37, 0.075),
            (0.352, 0.266, 0.21, 0.066, 1.59, 0.092),
            (0.484, 0.237, 0.13, 0.06, 0.38, 0.034),
        ]
    elif k == 2:
        respiradero(m, 0.241, 0.205, 0.117, 0.146, 0.535)
        desague(
            m,
            [
                (0.24, 0.199, 0.051),
                (0.395, 0.353, 0.078),
                (0.578, 0.076, 0.023),
                (0.815, 0.214, 0.004),
            ],
            0.049,
        )
        posiciones = [
            (0.12, 0.134, 0.277, 0.084, 1.71, 0.064),
            (0.132, 0.274, 0.348, 0.093, 1.24, 0.096),
            (0.255, 0.392, 0.235, 0.093, 0.82, 0.057),
            (0.354, 0.378, 0.105, 0.069, 1.0, 0.059),
            (0.161, 0.583, 0.174, 0.071, 0.963, 0.031),
            (0.417, 0.157, 0.195, 0.061, 0.16, 0.079),
        ]
    else:
        desague(
            m,
            [
                (0.127, 0.412, 0.009),
                (0.112, 0.129, 0.054),
                (0.364, 0.059, 0.044),
                (0.658, 0.178, 0.003),
            ],
            0.076,
        )
        desague(
            m,
            [
                (0.226, 0.124, 0.021),
                (0.39, 0.278, 0.048),
                (0.239, 0.419, 0.03),
                (0.342, 0.591, 0.001),
            ],
            0.029,
        )
        posiciones = [
            (0.276, 0.28, 0.315, 0.112, 0.933, 0.092),
            (0.33, 0.145, 0.263, 0.086, 0.36, 0.065),
            (0.154, 0.387, 0.212, 0.088, 1.752, 0.088),
            (0.099, 0.106, 0.133, 0.067, 0.4, 0.051),
            (0.288, 0.479, 0.14, 0.063, 0.87, 0.024),
            (0.591, 0.213, 0.106, 0.104, 0.68, 0.052),
        ]
    # Grietas capilares que conectan la lava con la piedra de la propia loseta.
    juntas = [
        [
            (0.251, 0.527, 0.072, 0.571),
            (0.257, 0.549, 0.429, 0.612),
            (0.29, 0.69, 0.129, 0.791),
            (0.29, 0.691, 0.344, 0.775),
        ],
        [(0.18, 0.464, 0.326, 0.537), (0.549, 0.182, 0.596, 0.307), (0.456, 0.151, 0.572, 0.057)],
        [(0.455, 0.248, 0.347, 0.392), (0.701, 0.194, 0.832, 0.082), (0.134, 0.364, 0.24, 0.402)],
        [(0.307, 0.46, 0.115, 0.616), (0.59, 0.157, 0.775, 0.284), (0.16, 0.322, 0.058, 0.451)],
    ]
    for x, y, u, v in juntas[k]:
        veta(m, (x, y), (u, v), 0.0051, 41, 0.007, 7, 0.013)
        veta(m, (x, y), (0.3 * x + 0.7 * u, 0.3 * y + 0.7 * v), 0.0025, 43, 0.006, 5, 0.008)
    for i, vals in enumerate(posiciones):
        piton(m, *vals, carbon=i % 3 == 2)
    for i in range(19):
        x = 0.117 + 0.714 * (i / 19)
        y = m.r.uniform(0.074, 0.141) + (0.868 - x) * 0.131
        if i % 2:
            x, y = y, x
        r = m.r.uniform(0.048, 0.107) * (1.12 - 0.69 * max(x, y))
        altura = m.r.uniform(0.36, 1.22) * r
        if i % 5 == 1:
            piton(m, x, y, altura, r, 0.786, 0.012, True)
        else:
            m.canto(x, y, r, 0.78 * r, altura, 41, 0.51, 7, aleta=42)
    # Límite quebrado en la tierra y manchas de escoria.
    suelo = m.apoyo()
    for i in range(60):
        a = m.r.uniform(-0.052, 1.607)
        p = V((0.097, 0.097)) + polar(a, m.r.uniform(0.354, 0.72) * (1 - 0.32 * sin(2 * a)))
        r = m.r.uniform(0.008, 0.037)
        z, mat = suelo(*p)
        if z > 0.089:
            continue
        m.canto(
            *p,
            r,
            r * m.r.uniform(0.54, 1.03),
            z + r * m.r.uniform(0.57, 1.17),
            43 if mat == 43 else 41,
            0.36,
            5,
            base=max(z - r * 0.67, -0.012),
            aleta=42 if i % 8 else 44,
        )
    return m


def costra():
    """Un lecho incandescente asoma entre las placas frías de una colada."""
    m = Talla("Colada • grietas y piedra volcánica", 125)
    cen = V((-0.069, 0.026))
    # Una sola lengua torcida que cruza varias losas. El interior del borde
    # sigue el flujo de la colada, interrumpido en los cruces de la cuadrícula.
    u, v = polar(0.438, 1.52), polar(0.438 + pi / 2, 0.67)
    semillas = []
    for i in range(65):
        a = i * 2.39996323
        r = sqrt(i / 67)
        semillas.append(
            cen
            + u * (cos(a) * r + m.r.uniform(-0.055, 0.055))
            + v * (sin(a) * r + m.r.uniform(-0.08, 0.08))
        )
    contorno = [
        cen + u * cos(0.17 + tau * i / 23) + v * sin(0.17 + tau * i / 23) for i in range(23)
    ]

    def cauce(p):
        return sin(4 * p.x + 0.6) * 0.141 + p.x * 0.437 + 0.02

    def lava(p):
        return exp(-((cauce(p) - p.y) ** 2 * 10 + abs(p.x) ** 2 * 0.81))

    def canal(p):
        return V((p.x + 0.087 * sin(4 * p.y), p.y + 0.091 * sin(4 * p.x + 0.6)))

    for i, (p, b) in enumerate(repartir(semillas, contorno)):
        l = lava(p)
        if l < m.r.uniform(0.06, 0.285) and i > 13:
            if l > 0.037 and i % 3 == 0:
                escamas(m, p, 0.15, 18, 5)
            continue
        centro = sum(b, V((0, 0))) / len(b)
        borde = [canal(a) for a in b]
        centro = canal(centro)
        w = 1.03 - l * 0.64 + m.r.uniform(-0.22, 0.08)
        forma = [q.lerp(centro, max(0.029, 0.17 - w * 0.15)) for q in borde]
        # El lago está entre la roca de fondo y los labios del basalto.
        if l > 0.39:
            m.bloque(borde, 0.003, 19, 0.004, 0.23 + l * 0.47, base=-0.018)
        h = 0.009 + m.r.uniform(0.003, 0.026) * (0.38 + 0.62 * l)
        if i in (0, 4, 5):
            h *= 1.24
        m.bloque(
            forma, h, 18, 0.008, m.r.uniform(0.40, 0.73), alabeo=0.057, lado=20 if l > 0.77 else 18
        )
        if l > 0.57 and i % 3:
            j = m.r.randrange(len(forma))
            q = forma[j]
            otra = forma[(j + 1) % len(forma)]
            if (q - otra).length > 0.12:
                for k in range(3):
                    a = q.lerp(otra, 0.15 + k * 0.25).lerp(centro, 0.24)
                    m.canto(*a, 0.020, 0.011, h + 0.006, 18, 0.61, 6, h - 0.014, angulo=0.63)
    carbon = Talla("Colada • cenizas y rescoldos", 6451)
    for i in range(135):
        a = carbon.r.uniform(0, tau)
        vec = cen + u * cos(a) + v * sin(a)
        q = canal(vec * carbon.r.uniform(0.63, 1.07))
        r = carbon.r.uniform(0.012, 0.049)
        mat = carbon.r.choice([18, 18, 18, 18, 20, 19])
        carbon.canto(
            *q,
            r,
            0.74 * r,
            carbon.r.uniform(0.007, 0.026),
            mat,
            carbon.r.uniform(0.33, 0.56),
            5,
            angulo=0.31,
        )
    return [m, carbon]


def lava():
    yield (0, 0, 0), costra()
    for i, pos in enumerate(ESQUINAS):
        yield pos, [chimenea(i)]
