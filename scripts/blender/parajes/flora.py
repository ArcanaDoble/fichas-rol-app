"""Vegetación modelada sin planos recortados. Nervio central y haz de cada hoja."""

from math import cos, sin, tau, pi
from oficio import polar, punto, V, curva, Talla
from botania import seta, repisas, hiedra, mata, hojarasca


def hoja(m, inicio, fin, ancho, mat=8, tono=0.56, curva=0.026, nervio=0.009):
    u = V(fin) - V(inicio)
    n = V((-u.y, u.x, 0)).normalized() * ancho
    k = (max(0, u.z) + u.length) * 0.13
    n.z = m.r.uniform(-0.45, 0.45) * min(k, ancho)
    central = V((0, 0, nervio))
    a = m.vert(inicio, tono - 0.19)
    ant = None
    for i, (p, w, z) in enumerate(((0.30, 0.9, 0.76), (0.61, 1.0, 1.0), (0.84, 0.6, 0.62))):
        q = V(inicio) + u * p + V((0, 0, curva * z))
        fila = [
            m.vert(q - n * w, tono - 0.06),
            m.vert(q + central * w, tono + 0.12),
            m.vert(q + n * w, tono),
        ]
        if not i:
            m.cara([a, fila[0], fila[1]], mat, False, True)
            m.cara([a, fila[1], fila[2]], mat, False, True)
        else:
            m.anillos(ant, fila, mat, False, False, True)
        ant = fila
    b = m.vert(fin, tono + 0.04)
    m.cara([fila[0], fila[1], b], mat, False, True)
    m.cara([fila[1], fila[2], b], mat, False, True)


def penacho(m, x, y, z, tam=1.0, mat=8, cantidad=10):
    for i in range(cantidad):
        a = i * 2.39996 + m.r.random() * 0.6
        k = tam * m.r.uniform(0.73, 1.22)
        p = polar(a, 0.02 * k)
        altura = k * m.r.uniform(0.06, 0.17)
        radio = k * m.r.uniform(0.06, 0.13)
        v = polar(a + 0.1, radio)
        tono = m.r.uniform(0.38, 0.76)
        hoja(
            m,
            (x + p.x, y + p.y, z),
            (x + v.x, y + v.y, z + altura),
            k * 0.024,
            mat,
            tono,
            0.043 * k,
            0.011 * k,
        )


def helecho(m, x, y, z, a, k=1.0, mat=8):
    base = V((x, y))
    u, v = polar(a, 0.376 * k), polar(a + 1.57, 0.108 * k)
    ruta = [
        V(
            punto(
                base + u * (i / 15) + v * (i / 15) ** 2,
                z + (sin(i * 0.216) * 0.141 + i * 0.007) * k,
            )
        )
        for i in range(16)
    ]
    m.cordon(ruta, lambda t: k * (0.005 - 0.0037 * t), 47, 4, 0.63)
    for i in range(2, 15):
        r = i / 15
        ancho = 0.17 + 0.86 * sin((r**0.81) * pi)
        for signo in (-1, 1):
            q = ruta[i].lerp(ruta[i - 1], 0.32 if signo > 0 else 0)
            p = q + V(
                punto(u * (0.095 + (0.07 * r)) + v * (signo * ancho), (0.023 - 0.053 * r) * k)
            )
            hoja(m, q, p, (0.006 + 0.010 * ancho) * k, mat, 0.27 + 0.44 * r, 0.015 * k, 0.005 * k)
    hoja(m, ruta[-2], ruta[-1] + V(punto(u * 0.08, 0)), 0.011 * k, mat, 0.69, 0.008 * k, 0.003 * k)


def florecillas(m, x, y, h, cantidad, base=0):
    for i in range(cantidad):
        v = polar(i * 2.4, 0.098 * (i / max(1, cantidad - 1)) ** 0.45)
        origen = V((x, y, base))
        p = V((x + v.x, y + v.y, base + m.r.uniform(0.46, 1.15) * h))
        m.cordon([origen, origen.lerp(p, 0.68) + V((0.012, 0.025, 0)), p], 0.0027, 7, 4, 0.65)
        size = m.r.uniform(0.022, 0.038)
        petalos = 7 if i % 2 else 6
        for j in range(petalos):
            n = polar(j * tau / petalos + i, size)
            q = V((n.x, n.y, 0.62 * size))
            u = V((-n.y, n.x, 0.003)) * 0.42
            # Receptáculo cóncavo, un lóbulo redondeado y una cresta.
            cresta = m.vert(p + q * 0.5 + V((0, 0, 0.002)), 0.72)
            ids = [
                m.vert(p + q * t + u * l, tono)
                for t, l, tono in (
                    (0.08, 0, 0.39),
                    (0.52, -0.80, 0.64),
                    (0.86, -0.72, 0.79),
                    (1, -0.28, 0.73),
                    (0.987, 0.43, 0.7),
                    (0.70, 0.92, 0.75),
                    (0.38, 0.57, 0.53),
                )
            ]
            for k, vert in enumerate(ids):
                m.cara([cresta, vert, ids[k - 1]], 10 if i % 3 == 0 else 46, True, True)
        m.canto(
            p.x,
            p.y,
            size * 0.31,
            size * 0.31,
            p.z + 0.011,
            11 if i % 3 == 0 else 28,
            0.7,
            7,
            p.z - 0.003,
            True,
        )


def raices(m, x, y, fin, ancho=0.053, h=0.077):
    for i, (px, py) in enumerate(fin):
        a = V((x, y, h))
        b = V((px, py, 0.001))
        normal = V((b.y - a.y, a.x - b.x, 0.0)).normalized()
        signo = 1 if i % 2 else -1
        e = a.lerp(b, 0.35) + normal * (0.082 * signo) + V((0, 0, -h * 0.23))
        f = a.lerp(b, 0.6) - normal * (0.065 * signo) + V((0, 0, -h * 0.11))
        curva0 = curva([a, e, f, b], 13)
        # Costillas quebradas que acompañan la curva y se apagan en la tierra.
        # Compartir aristas evita que los surcos se oculten dentro de la raíz.
        anterior = None
        n = 20 if ancho > 0.06 else 16
        for paso, q in enumerate(curva0):
            t = paso / 13
            rumbo = (curva0[min(paso + 1, 13)] - curva0[max(paso - 1, 0)]).normalized()
            transversal = V((-rumbo.y, rumbo.x, 0)).normalized()
            arriba = rumbo.cross(transversal)
            fila = []
            for j in range(n):
                a = tau * j / n + 0.19 * sin(4 * t + i) + 0.236 * t + 0.04 * cos(j + paso)
                hueco = j % 3 == 0 and j < n - 1
                talla = (
                    1
                    + 0.101 * cos(a * 3 + paso * 0.18)
                    + 0.048 * sin(6 * a + paso * 0.14)
                    - 0.17 * hueco
                )
                radio = ancho * (0.062 + (1 - t) ** 1.39) * talla
                lado = (
                    0.49
                    + 0.035 * (i % 3)
                    + 0.054 * sin(j * 4 + paso * 0.42)
                    - 0.31 * hueco
                    + 0.118 * (j % 3 == 1)
                )
                v = transversal * cos(a) + arriba * 0.81 * sin(a)
                fila.append(m.vert(q + radio * v, lado))
            if anterior:
                m.anillos(anterior, fila, 6, True)
            else:
                m.cara(fila[::-1], 6, False)
            anterior = fila
        m.cara(fila, 6, False)
        u = curva0[8]
        yema = u.lerp(b, 0.3) + normal * 0.074 * signo
        m.cordon(
            curva([u, u.lerp(f, 0.52), yema, yema.lerp(b, 0.62)], 7),
            lambda t: ancho * (0.26 - 0.24 * t),
            6,
            5,
            0.48,
            0.68,
        )


def tocon(m, x, y):
    # El labio del tronco, las astillas radiales, la albura y el corazón
    # comparten la misma sección. Cada arruga sube desde la raíz hasta el corte.
    n = 48
    fases = [m.r.uniform(0.4, 4) for _ in range(3)]

    def corte(i, h):
        a = tau * i / n + 0.19 * h + 0.038 * sin(3 * i + 0.83 * h)
        r = (
            1
            + 0.101 * sin(5 * a + fases[0])
            + 0.057 * cos(3 * a + fases[1])
            + 0.036 * sin(8 * a + fases[2])
        )
        z = 0.267 + 0.018 * sin(a * 2) + 0.014 * cos(a * 3 + 1.3) + 0.008 * sin(11 * a + 0.6)
        tono = 0.56 + 0.091 * cos(3 * a) + 0.026 * sin(8 * a)
        canal = 0.5 + 0.5 * cos(a * 16 + 0.28 * h)
        return a, r, z, canal, tono

    prev = None
    for j, (k, r, mat) in enumerate(
        (
            (0, 0.149, 6),
            (0.27, 0.138, 6),
            (0.5, 0.113, 45),
            (0.86, 0.111, 45),
            (1.0, 0.112, 6),
            (1.025, 0.103, 45),
            (1.01, 0.094, 28),
            (0.975, 0.091, 28),
        )
    ):
        fila = []
        for i in range(n):
            a, c, z, f, luz = corte(i, k)
            q = polar(a, r * c * (1 - f * (0.13 if j < 6 else 0.03)))
            h = k * (z + (0.017 * f if j in (3, 4, 5) else 0.0)) - 0.006
            p = V((x + q.x + h * 0.13, y + q.y - h * 0.04, h))
            fila.append(
                m.vert(p, luz + (0.11 if j > 4 else -0.02) - 0.33 * f * (j < 6) - 0.27 * (1 - k))
            )
        if prev:
            m.anillos(prev, fila, mat, j < 5)
        else:
            m.cara(fila[::-1], 6, False)
        prev = fila
    # Elipse excéntrica de anillos finos y fisuras claras.
    for j, (r, luz) in enumerate(
        (
            (0.86, 0.8),
            (0.79, 0.58),
            (0.76, 0.72),
            (0.59, 0.70),
            (0.55, 0.45),
            (0.5, 0.61),
            (0.39, 0.66),
            (0.355, 0.39),
            (0.26, 0.65),
            (0.13, 0.41),
            (0.10, 0.27),
        )
    ):
        fila = []
        for i in range(n):
            a, c, z, f, _ = corte(i, 1)
            q = polar(a, 0.091 * r * c)
            h = 0.969 * (z * r + 0.266 * (1 - r)) - 0.007 + 0.001 * (j % 2)
            v = (x + q.x + h * 0.13 + (1 - r) * 0.015, y + q.y - h * 0.04, h)
            fila.append(m.vert(v, luz - 0.24 * (i in [14, 27, 42] and r > 0.52)))
        m.anillos(prev, fila, 28, True)
        prev = fila
    m.cara(prev, 29, False)
    ruta = curva(
        [
            (x, y, 0.102),
            (x - 0.071, y + 0.063, 0.126),
            (x - 0.087, y + 0.15, 0.191),
            (x - 0.098, y + 0.19, 0.218),
        ],
        7,
    )
    m.cordon(ruta, lambda t: 0.063 - 0.031 * t, 45, 11, 0.47, estrias=0.19)
    m.cordon(ruta[-2:] + [ruta[-1] + V((-0.001, 0.003, 0.003))], 0.027, 28, 11, 0.79)
    repisas(m, x + 0.084, y + 0.034, 0.17, 0.071, 0.29)
    repisas(m, x - 0.034, y + 0.084, 0.137, 0.063, 1.76)
    hiedra(
        m,
        [
            (x + 0.092, y - 0.01, 0.248),
            (x + 0.155, y + 0.08, 0.176),
            (x + 0.053, y + 0.173, 0.098),
            (x + 0.157, y + 0.277, 0.027),
        ],
        0.04,
        10,
    )
    for i in range(6):
        a = 0.49 + 0.45 * i
        q = polar(a, m.r.uniform(0.119, 0.177))
        mata(m, x + q.x, y + q.y, 0.034, m.r.uniform(0.027, 0.047), i % 2)


def cascajo(m, seleccion=(0, 1, 7), n=19):
    for i in range(n):
        mat = m.r.choice(seleccion)
        x = m.r.uniform(0.08, 0.88)
        y = m.r.uniform(0.04, 0.104) + m.r.random() * 0.12 * (1 - x)
        if i % 2:
            x, y = y, x
        r = min(m.r.uniform(0.024, 0.081), 0.84 * x, 0.84 * y)
        m.canto(
            x,
            y,
            r,
            r * m.r.uniform(0.63, 0.98),
            r * m.r.uniform(0.55, 1.23),
            mat,
            m.r.uniform(0.34, 0.66),
            5,
            angulo=m.r.random() * 5,
            suave=mat == 7,
        )


def sotobosque(k):
    m = Talla("Monte • rincón " + str(k + 1), 83 + k)
    cascajo(m)
    if k == 1:
        raices(
            m,
            0.203,
            0.196,
            [(0.052, 0.64), (0.165, 0.868), (0.49, 0.464), (0.70, 0.206), (0.87, 0.094)],
            0.088,
            0.156,
        )
        tocon(m, 0.204, 0.174)
        penacho(m, 0.134, 0.43, 0.0, 0.81)
        helecho(m, 0.256, 0.237, 0.035, 0.23, 1.05)
        seta(m, 0.536, 0.169, 0.142, 0.077, 0.04, 0.021)
        seta(m, 0.658, 0.171, 0.087, 0.049, 1.05, 0.014)
        seta(m, 0.477, 0.251, 0.078, 0.042, 2.1, 0.035)
        hiedra(
            m,
            [
                (0.19, 0.175, 0.064),
                (0.26, 0.488, 0.124),
                (0.075, 0.695, 0.038),
                (0.126, 0.816, 0.009),
            ],
            0.044,
            10,
        )
    elif k == 3:
        raices(m, 0.118, 0.145, [(0.076, 0.65), (0.229, 0.625), (0.445, 0.37), (0.84, 0.09)])
        for x, y, r in (
            (0.28, 0.17, 0.114),
            (0.141, 0.2, 0.125),
            (0.173, 0.38, 0.068),
            (0.54, 0.092, 0.057),
        ):
            m.canto(x, y, r, r * 0.79, r * 1.16, 0, 0.49, 9, aleta=7)
        helecho(m, 0.204, 0.164, 0.035, 0.66, 1.23)
        penacho(m, 0.117, 0.448, 0.008, 0.76)
        florecillas(m, 0.155, 0.48, 0.16, 6, 0.036)
        penacho(m, 0.453, 0.082, 0.0, 0.66, 7)
        florecillas(m, 0.468, 0.096, 0.134, 4, 0.022)
    elif k == 0:
        raices(
            m,
            0.174,
            0.135,
            [(0.09, 0.94), (0.31, 0.53), (0.71, 0.164), (0.92, 0.072)],
            0.067,
            0.096,
        )
        penacho(m, 0.098, 0.403, 0.005, 0.9)
        helecho(m, 0.31, 0.162, 0.065, 0.49, 0.79)
        florecillas(m, 0.09, 0.63, 0.112, 3)
    else:
        penacho(m, 0.14, 0.338, 0.008, 0.81)
        helecho(m, 0.228, 0.186, 0.08, 1.15, 0.84)
        penacho(m, 0.575, 0.104, 0.01, 0.75, 7)
        for i in range(7):
            v = polar(m.r.uniform(0.30, 1.45), m.r.uniform(0.25, 0.42))
            m.canto(v.x, v.y, 0.036, 0.022, 0.03, 7, 0.55, 6, suave=True)
    if k == 3:
        seta(m, 0.12, 0.25, 0.135, 0.059, 0.84, 0.042, False)
        seta(m, 0.18, 0.326, 0.065, 0.037, 0.13, 0.055, False)
        helecho(m, 0.215, 0.165, 0.025, 0.165, 0.87)
    if k != 1:
        for i in range(7):
            a = 0.21 + i * 0.09
            r = m.r.uniform(0.023, 0.043)
            mata(m, a, 0.095 + 0.05 * sin(i * 1.3), 0.018, r, i % 3 == 1)
    hojarasca(m, k, 25)
    return m


def muguete(m, p, a, longitud):
    """Campanillas a un lado de una vara arqueada, con la boca vuelta hacia el suelo."""
    z = V((0, 0, 1))
    u = V(punto(polar(a, 1), 0))
    v = z.cross(u)
    for i, lado in enumerate((-1, 1)):
        final = p + longitud * (u * (0.53 + 0.15 * i) + v * (0.33 * lado) + z * 0.095)
        hoja(m, p, final, longitud * 0.119, 26 if i else 7, 0.47, 0.23 * longitud)
    tallo = curva(
        [
            p,
            p + longitud * (u * 0.16 + z * 0.38),
            p + longitud * (u * 0.49 + z * 0.61),
            p + longitud * (u + z * 0.31),
        ],
        16,
    )
    m.cordon(tallo, lambda t: longitud * (0.014 - 0.007 * t), 27, n=5)
    for j in range(6):
        pie = tallo[6 + 2 * j]
        lado = -1 if j % 3 == 2 else 1
        r = (0.084 - 0.0065 * j) * longitud
        centro = pie + v * (0.99 * r * lado) - z * r * 0.42
        m.cordon([pie, pie + v * (0.8 * r * lado) + z * r * 0.17, centro], r * 0.115, 27, n=4)
        eje = (v * (0.53 * lado) - z).normalized()
        normal = eje.cross(u)
        ant = None
        for altura, ancho, tono in (
            (0, 0.22, 0.4),
            (0.36, 0.94, 0.74),
            (1.09, 0.96, 0.69),
            (1.48, 0.75, 0.57),
            (1.64, 1.04, 0.82),
        ):
            fila = []
            for i in range(10):
                t = tau * i / 10
                borde = (i % 2) * 0.25 if altura > 1.5 else 0
                q = centro + r * (
                    eje * (altura + borde) + (u * cos(t) + normal * sin(t)) * (ancho + borde * 0.44)
                )
                fila.append(m.vert(q, tono))
            if ant:
                m.anillos(ant, fila, 25)
            else:
                m.cara(fila[::-1], 27)
            ant = fila


def liquenes(m):
    """Rosetas sobre la piedra húmeda y tallos de musgo en las grietas."""
    apoyo = m.apoyo()
    for i in range(28):
        x, y = polar(i * 2.39, m.r.uniform(0.01, 0.123))
        x += 0.169
        y += 0.166
        z, mat = apoyo(x, y)
        if z < 0.064 or mat not in (7, 1):
            continue
        r = m.r.uniform(0.013, 0.037)
        mata(m, x, y, z - 0.006, r, i % 3 == 0)
        if i % 2:
            q = V((x, y, z - 0.004))
            punta = q + V((r * 0.36, 0, r * 1.35))
            m.cordon([q, punta], 0.0019, 27, n=4)
            m.cordon([punta, punta + V((r * 0.21, 0.0, r * 0.28))], 0.0048, 46, n=5)
