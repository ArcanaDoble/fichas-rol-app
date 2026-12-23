"""Detalles de sotobosque a escala de la loseta. Una cara de juego por hoja."""

from math import cos, sin, tau, pi
from oficio import polar, punto, V, curva

Z = V((0.0, 0.0, 1.0))


def disco(m, p, a, b, radio, mat, tono=0.56, n=7, altura=0.16):
    """Pequeño casquete orientado sobre el tronco, el sombrero o la piedra."""
    centro = m.vert(p + Z * radio * altura, min(1, tono + 0.14))
    orla = [
        m.vert(p + radio * (cos(tau * i / n) * a + sin(tau * i / n) * b), tono - 0.06)
        for i in range(n)
    ]
    for i, c in enumerate(orla):
        m.cara([centro, orla[i - 1], c], mat, True, True)


def seta(m, x, y, h, r, angulo, z=0.0, manchas=True):
    """Seta de pie arqueado, con las láminas visibles bajo la orla levantada."""
    tallo = V((x, y, z))
    inclinacion = V(punto(polar(angulo, 1.0), 0))
    u = (inclinacion - Z * 0.20).normalized()
    v = Z.cross(inclinacion)
    cima = tallo + h * Z + r * 0.31 * inclinacion
    eje = u.cross(v)
    ruta = curva(
        [tallo, tallo + h * 0.62 * Z - r * 0.12 * inclinacion, cima - Z * h * 0.27, cima], 5
    )
    m.cordon(
        ruta, lambda k: r * (0.118 + 0.137 * (1 - k) ** 2 + 0.075 * k**5), 24, 7, 0.63, estrias=0.08
    )
    n = 21 if r > 0.05 else 14
    giro = m.r.random() * tau
    lados = [
        (u * cos(i * tau / n) + v * sin(i * tau / n))
        * (1 + 0.029 * cos(i * tau * 5 / n) + 0.042 * sin(i * tau * 3 / n + giro))
        for i in range(n)
    ]
    prev = None
    for j, (k, cota, mat, tono) in enumerate(
        (
            (0.13, -0.147, 24, 0.21),
            (0.79, -0.08, 24, 0.67),
            (0.945, -0.02, 24, 0.77),
            (1, 0.054, 24, 0.80),
            (0.93, 0.237, 23, 0.66),
            (0.74, 0.455, 23, 0.61),
            (0.446, 0.611, 23, 0.58),
            (0.17, 0.648, 23, 0.55),
        )
    ):
        fila = []
        for i, d in enumerate(lados):
            psi = i * tau / n
            onda = 0.046 * sin(psi * 4 + giro) + 0.072 * sin(psi * 2 + 0.92)
            p = cima + (d * k + eje * (cota + onda * k**2.5)) * r
            fila.append(m.vert(p, tono + 0.08 * sin(psi * 3) + 0.048 * sin(psi * 8)))
        if prev is not None:
            m.anillos(prev, fila, mat, j not in (2, 3))
        prev = fila
    m.cara(prev, 23)
    if r > 0.045:
        for i, d in enumerate(lados):
            a = cima + d * r * 0.21 - eje * r * 0.15
            b = cima + d * r * 0.85 + eje * r * (-0.083 + 0.072 * sin(i * tau * 2 / n + 0.92))
            t = (Z.cross(d)) * 0.032 * r
            m.cara(
                [
                    m.vert(a, 0.24),
                    m.vert(b + t, 0.7),
                    m.vert(b - eje * r * 0.07, 0.51),
                    m.vert(b - t, 0.69),
                ],
                24,
                False,
                True,
            )
    if manchas:
        # Cada escama se inclina con el sombrero.
        for j in range(13 if r > 0.055 else 7):
            a = giro + j * 2.399963
            s = 0.09 + 0.72 * (j / 13) ** 0.50
            d = u * cos(a) + v * sin(a)
            normal = (
                0.695
                - 0.325 * s * s
                - 0.228 * s**4
                + 0.046 * sin(a * 4 + giro) * s**2.5
                + 0.072 * sin(a * 2 + 0.92) * s**2.5
            )
            p = cima + r * (d * s + eje * normal)
            tangente = (d - eje * (0.8 * s + 1.16 * s**3)).normalized()
            disco(
                m,
                p,
                tangente,
                u * (-sin(a)) + v * cos(a),
                r * m.r.uniform(0.041, 0.096),
                25,
                0.72,
                6,
                0.24,
            )


def repisas(m, x, y, z, radio, fase):
    """Pequeños políporos en abanico adheridos a la corteza."""
    for j, (ang, alto, r) in enumerate(((0, 0.3, 1.0), (0.37, 0, 0.68), (-0.28, -0.45, 0.54))):
        centro = V((x, y, z + radio * alto))
        previo = None
        ruido = m.r.uniform(0.1, 0.77)
        for k, (borde, altura, mat, luz) in enumerate(
            (
                (0.13, 0.07, 31, 0.27),
                (0.51, 0.28, 31, 0.46),
                (0.73, 0.18, 31, 0.74),
                (0.89, 0.14, 31, 0.46),
                (0.98, 0.113, 24, 0.71),
                (1.0, 0.04, 24, 0.57),
                (0.69, -0.12, 24, 0.31),
                (0.14, -0.24, 24, 0.24),
            )
        ):
            fila = []
            for i in range(12):
                a = fase + ang + 1.33 * (2 * i / 11 - 1)
                onda = 1 + 0.088 * sin(9 * a + ruido)
                p = (
                    centro
                    + V(
                        punto(
                            polar(a, borde * onda), altura - 0.12 * cos(i / 3) + 0.05 * sin(i * 1.6)
                        )
                    )
                    * radio
                    * r
                )
                fila.append(m.vert(p, luz + 0.036 * sin(4 * i + j)))
            if previo:
                m.anillos(previo, fila, mat, True, False, k <= 5)
            previo = fila


def hiedra(m, puntos, ancho=0.038, vueltas=9):
    """Las hojas dentadas siguen el tallo y se pliegan por la nervadura."""
    linea = curva(puntos, vueltas)
    m.cordon(linea, lambda t: ancho * (0.125 - 0.092 * t), 26, 5, 0.57)
    for j, p in enumerate(linea[1:], 1):
        rumbo = (p - linea[j - 1]).normalized()
        signo = -1 if j % 2 else 1
        normal = V((-rumbo.y, rumbo.x, 0)).normalized() * signo
        d = (rumbo * 0.43 + normal * 0.84 + Z * 0.13).normalized()
        v = Z.cross(d).normalized()
        a = ancho * m.r.uniform(0.84, 1.21) * (1 - 0.33 * j / len(linea))
        raiz = p + d * (a * 0.25) + Z * 0.003
        vena = raiz + d * (a * 0.36) + Z * a * 0.14
        punta = raiz + d * (a * 1.19) - Z * 0.002
        c = m.vert(vena, 0.65)
        perfiles = [
            (-0.08, 0.04, 0.07),
            (-0.23, 0.54, -0.05),
            (0.19, 0.46, 0.05),
            (0.26, 0.71, 0.12),
            (0.59, 0.27, 0.11),
            (1.19, 0, -0.045),
        ]
        tinte = 26 if j % 5 not in (2, 4) else 27
        for lado in (-1, 1):
            orla = []
            for s, l, h in perfiles:
                q = raiz + (d * s + v * lado * l + Z * h) * a
                orla.append(m.vert(q, 0.43 + 0.25 * s + lado * 0.077))
            for i in range(len(orla) - 1):
                m.cara([orla[i], orla[i + 1], c], tinte, True, True)
        if a > 0.027:
            vena.z += 0.001
            m.cara(
                [
                    m.vert(raiz + Z * 0.001),
                    m.vert(vena + 0.043 * a * v, 0.71),
                    m.vert(punta + Z * 0.001, 0.74),
                    m.vert(vena - 0.043 * a * v, 0.76),
                ],
                47,
                False,
                True,
            )


def mata(m, x, y, z, r, alegre=False):
    """Cojín de musgo con crestas alternas y puntas separadas."""
    p = V((x, y, z))
    for j in range(7):
        a = j * 2.4
        k = m.r.uniform(0.58, 1.22)
        inicio = p + V(punto(polar(a, r * 0.206), -0.004))
        u = V(punto(polar(a, r * 0.54 * k), r * m.r.uniform(0.52, 1.3)))
        v = V(punto(polar(a + pi * 0.5, r * 0.186), r * 0.025))
        q = inicio + u * 0.58 + Z * r * 0.21
        mat = 27 if alegre and j % 2 else 30
        l = m.vert(inicio, 0.18)
        t = m.vert(inicio + u, 0.74)
        i = m.vert(q - v, 0.45)
        d = m.vert(q + v, 0.62)
        m.cara([l, i, t], mat, False, True)
        m.cara([l, t, d], mat, False, True)


def hojarasca(m, semilla=0, cantidad=17):
    """Límite irregular entre el canto de la madera y la tierra jugable."""
    for j in range(cantidad):
        a = j / cantidad
        d = 0.088 + m.r.uniform(0.02, 0.18) * (1 - a)
        x, y = 0.06 + 0.79 * a, d
        if (j + semilla) % 2:
            x, y = y, x
        r = m.r.uniform(0.016, 0.052) * (1 - 0.31 * a)
        if j % 5 == 1:
            mata(m, x, y, 0.005, r * 1.37, True)
            continue
        p = V((x, y, 0.005))
        giro = m.r.uniform(-0.28, 0.6) + (j % 2) * 1.57
        u = V(punto(polar(giro, r), 0.003))
        v = V(punto(polar(giro + 1.57, 0.37 * r), 0.006))
        mat = m.r.choice([9, 9, 28, 30, 7])
        centro = m.vert(p + Z * 0.011, 0.65)
        borde = [
            m.vert(p + u * t + v * s, 0.33 + 0.38 * (t + 1) / 2)
            for t, s in [
                (-1.0, 0),
                (-0.4, 0.84),
                (0.26, 1.0),
                (1.0, 0),
                (0.46, -0.69),
                (-0.31, -0.93),
            ]
        ]
        for i, c in enumerate(borde):
            m.cara([centro, c, borde[i - 1]], mat, True, True)
